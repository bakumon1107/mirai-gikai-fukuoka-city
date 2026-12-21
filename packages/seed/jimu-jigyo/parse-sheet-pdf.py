"""福岡市「事務事業マネジメントシート」（点検結果・重点事業の個票）PDF
-> JimuJigyoData 形式（jimu_jigyo_items.raw_data と同じ形）の局別 JSON。

令和7年度実施分（R7）で作成。表の見出し（「事業名」「目標」「実績」等）を
手がかりにセルを拾うので、様式が同じなら他年度にも使える。

usage: python3 -P parse-sheet-pdf.py <pdf_dir> <out_dir>
  - pdf_dir: 市サイトから取得した局別PDF（例: 03R7soumu.pdf）を置いたディレクトリ
  - 出力: <out_dir>/jimu-jigyo-r{N}-{局コード}.json
    （_source / _budget_notes は確認用。リポジトリに置く前に除くこと）
  - 本文が読めないページ（R4 様式など）は事業名・指標・事業費だけを拾い、
    "_partial": true を付ける（過年度の推移を補う用途のみ）
requires: pdfplumber
"""
import glob
import json
import os
import re
import sys

import pdfplumber

BULLET_START = re.compile(
    r"^([・○〇◯●■□◆◇◎※①②③④⑤⑥⑦⑧⑨⑩⑪⑫【\-－＊\*]|[0-9０-９]+[\.．、]|[（\(][0-9０-９]+[）\)]|[ア-ン][\.．、])"
)

# 市のPDFファイル名（例: 03R7soumu.pdf）の局部分 → jimu_jigyo_bureaus.bureau_code
# 年度によって綴りが揺れる
# （R4: kankyou/zyuto・小文字の r4, R6: somu/juto/kyouiku, R7: soumu/jyuto/kyoui）
FILE_CODE = {
    "somu": "somu",
    "soumu": "somu",
    "shimin": "shimin",
    "kodomo": "kodomo",
    "fukushi": "fukushi",
    "hoken": "hoken",
    "kankyo": "kankyo",
    "kankyou": "kankyo",
    "keizai": "keizai",
    "nousui": "nousui",
    "juto": "juto",
    "jyuto": "juto",
    "zyuto": "juto",
    "douge": "douge",
    "kouwan": "kouwan",
    "kyouiku": "kyouiku",
    "kyoui": "kyouiku",
}


def zen2han(s):
    return s.translate(str.maketrans("０１２３４５６７８９", "0123456789"))

EMPTY = {"", "―", "－", "-", "‐", "—", "ー", "−", "–"}


RADICAL_MAP = {
    "⺠": "民", "⻑": "長", "⻄": "西", "⻘": "青", "⻝": "食", "⻤": "鬼",
    "⻁": "虎", "⻆": "角", "⻩": "黄", "⻭": "歯", "⻯": "竜", "⻲": "亀",
    "⺟": "母", "⺣": "火", "⻖": "阝", "⻌": "辶",
}
UNMAPPED = set()


def fix_chars(s):
    import unicodedata

    out = []
    for ch in s:
        o = ord(ch)
        if 0x2F00 <= o <= 0x2FDF:
            out.append(unicodedata.normalize("NFKC", ch))
        elif ch in RADICAL_MAP:
            out.append(RADICAL_MAP[ch])
        else:
            if 0x2E80 <= o <= 0x2EFF or 0xF900 <= o <= 0xFAFF or ch == "�":
                UNMAPPED.add(ch)
            out.append(ch)
    return "".join(out)


def join_text(s):
    """Join PDF cell lines: keep line breaks only before bullet-like starts."""
    if s is None:
        return ""
    import unicodedata

    def vw(t):
        return sum(2 if unicodedata.east_asian_width(c) in "WFA" else 1 for c in t)

    s = fix_chars(s)
    lines = [l.strip() for l in s.split("\n") if l.strip()]
    maxw = max((vw(l) for l in lines), default=0)
    out = ""
    prev = None
    for l in lines:
        # keep the break before a bullet, or after a line clearly shorter than
        # the cell's wrap width (a real line end, e.g. a sub-heading)
        if out and (BULLET_START.match(l) or (prev is not None and vw(prev) <= maxw - 6)):
            out += "\n" + l
        else:
            out += l
        prev = l
    return out.strip()


def join_flat(s):
    if s is None:
        return ""
    s = fix_chars(s)
    return "".join(l.strip() for l in s.split("\n")).strip()


def text_or_none(s):
    t = join_text(s) if s is not None else ""
    return None if t in EMPTY else t


def concat(parts):
    """Concatenate joined text pieces (from separate rows)."""
    out = ""
    for p in parts:
        if not p:
            continue
        if out and BULLET_START.match(p):
            out += "\n" + p
        else:
            out += p
    return out


def cell(row, i):
    if i is None or i < 0 or i >= len(row):
        return None
    return row[i]


def num_or_none(s):
    """Budget number (千円)."""
    if s is None:
        return None
    t = join_flat(s).replace(",", "").replace("，", "").replace(" ", "")
    if t in EMPTY:
        return None
    t = t.replace("△", "-").replace("▲", "-")
    try:
        return int(float(t))
    except ValueError:
        pass
    # 1つの事業費欄に内訳が「15070（センター）16855（推進事業）…」と並ぶ様式は合計する
    part = r"(-?[0-9]+)（[^）]*）"
    parts = re.findall(part, t)
    if parts and re.sub(part, "", t) == "":
        return sum(int(p) for p in parts)
    return None


# 数値＋短い単位。「78,427台/12ｈ」のような「/時間」付きの単位も数値として読む
UNIT_RE = re.compile(
    r"^(-?[0-9]+(?:\.[0-9]+)?)\s*([^\d（(）)\s]{0,4}(?:/[0-9]{0,3}[^\d\s/]{1,2})?)$"
)


def kpi_value(s):
    """KPI 目標/実績 value: number when it is a plain number (optionally with a
    short unit), otherwise the original string; empty -> None."""
    if s is None:
        return None
    t = join_flat(s)
    if t in EMPTY:
        return None
    t2 = (
        t.replace(",", "")
        .replace("，", "")
        .replace("％", "%")
        .translate(str.maketrans("０１２３４５６７８９．", "0123456789."))
    )
    m = UNIT_RE.match(t2)
    if m:
        unit = m.group(2)
        # 「万人」等の桁付き単位も数値部分だけにする。同じ指標の中では単位が揃って
        # いるので推移の比較は崩れない（文字列で残すとグラフが出なくなる）
        v = float(m.group(1))
        # 単位（%・人・件 等）は指標名側に含まれるので数値として保持する
        # （analysis.ts の toNum は "52.9%" を数値化できないため）
        del unit
        return int(v) if v.is_integer() else v
    return t


def rate_value(s):
    if s is None:
        return None
    t = join_flat(s).replace("％", "%")
    if t in EMPTY:
        return None
    return t


def final_year(s):
    if s is None:
        return None
    t = join_flat(s).replace(" ", "").replace("　", "")
    t = t.translate(str.maketrans("０１２３４５６７８９", "0123456789"))
    if t in EMPTY:
        return None
    return t


def find_table(tables, needle):
    for t in tables:
        for row in t:
            for c in row:
                if c and needle in c:
                    return t
    return None


def rows_after(t, needle, col=1, stop=None):
    """Collect joined text in column `col` for rows after the row containing
    needle, stopping at a row containing `stop`."""
    start = None
    for i, row in enumerate(t):
        if any(c and needle in c for c in row):
            start = i
            break
    if start is None:
        return None
    parts = []
    for row in t[start + 1 :]:
        if stop and any(c and stop in c for c in row):
            break
        parts.append(join_text(cell(row, col)))
    v = concat(parts)
    return None if v in EMPTY else v


def label_value(rows, label):
    """label の右にある値セルを返す。結合セル（None）は飛ばし、空文字のセルに
    当たったら空欄として None を返す（その先の縦書きラベル「果」「指標」等を
    値として拾わないため）"""
    for row in rows:
        cells = [c for c in row if c not in (None, "")]
        if not cells:
            continue
        for idx, c in enumerate(row):
            if c is not None and join_flat(c) == label:
                for c2 in row[idx + 1 :]:
                    if c2 is None:
                        continue
                    return c2 if c2 != "" else None
                return None
    return None


def parse_header(t):
    # 事業名: column 1 of the rows between the title row and the 所管局 row
    # (the name cell is vertically merged; the 事業名 label may sit in either row)
    kyoku_row = next(i for i, r in enumerate(t) if r and r[0] and join_flat(r[0]) == "所管局")
    name_lines = [
        l.strip()
        for r in t[1:kyoku_row]
        if cell(r, 1)
        for l in fix_chars(cell(r, 1)).split("\n")
        if l.strip()
    ]
    name = ""
    for l in name_lines:
        # two separate names stacked (e.g. 構想推進事業 / プロモーション事業)
        if (
            name
            and re.search(r"(事業|経費|支援|）|\)|プロジェクト)$", name)
            and not re.match(r"^([（(・、]|事業|経費)", l)
        ):
            name += "・" + l
        else:
            name += l
    kyoku = join_flat(label_value(t, "所管局"))
    ka = join_flat(label_value(t, "所管課"))
    law = text_or_none(label_value(t, "根拠法令"))
    start = text_or_none(label_value(t, "開始年度"))
    plan = text_or_none(label_value(t, "行政計画"))
    # きっかけ: column of the cell with 事業を始めた理由, following rows
    kikkake = None
    for i, row in enumerate(t):
        for ci, c in enumerate(row):
            if c and "事業を始めた理由" in c:
                parts = [join_text(cell(r, ci)) for r in t[i + 1 :]]
                kikkake = concat(parts) or None
    return name, kyoku, ka, law, start, plan, kikkake


def parse_logic(t):
    hdr = t[0]
    content = t[1]
    keys = {
        "①": "活動アウトプット",
        "②": "結果アウトプット",
        "③": "中間アウトカム",
        "④": "最終アウトカム",
    }
    logic = {}
    for ci, c in enumerate(hdr):
        if not c:
            continue
        for mark, key in keys.items():
            if c.startswith(mark):
                logic[key] = text_or_none(cell(content, ci))
    return logic


def parse_kpis(t):
    # header rows
    name_cols = []
    year_row_idx = None
    for i, row in enumerate(t):
        for ci, c in enumerate(row):
            if c and c.startswith("指標の内容"):
                name_cols.append(ci)
        if any(c == "年度" for c in row):
            year_row_idx = i
            break
    if year_row_idx is None or len(name_cols) != 2:
        raise ValueError(f"KPI header not found name_cols={name_cols}")
    yr = t[year_row_idx]
    label_cols = [ci for ci, c in enumerate(yr) if c == "年度"]
    if len(label_cols) != 2:
        raise ValueError(f"year label cols {label_cols}")
    sides = []
    for si, L in enumerate(label_cols):
        end = label_cols[1] if si == 0 else len(yr)
        labeled = []
        for ci in range(L + 1, end):
            c = yr[ci]
            if c is None or not join_flat(c):
                continue
            k = join_flat(c).replace(" ", "")
            k = k.translate(str.maketrans("０１２３４５６７８９Ｒ", "0123456789R"))
            labeled.append((k, ci))
        if len(labeled) != 4 or not labeled[3][0].startswith("最終"):
            raise ValueError(f"year cols side{si} {labeled}")
        ykeys = []
        for k, _ in labeled[:3]:
            m = re.match(r"^R(\d+)年度?$", k)
            if not m:
                raise ValueError(f"bad year label {k}")
            ykeys.append("R" + m.group(1))
        cols = {
            "y1": labeled[0][1],
            "y2": labeled[1][1],
            "y3": labeled[2][1],
            "最終年度": labeled[3][1],
            "keys": ykeys,
        }
        sides.append((name_cols[si], L, cols))

    result = []
    data_rows = t[year_row_idx + 1 :]
    for name_col, L, cols in sides:
        kpis = []
        i = 0
        while i < len(data_rows):
            row = data_rows[i]
            lab = join_flat(cell(row, L))
            if lab == "目標" and i + 2 < len(data_rows):
                g = data_rows[i : i + 3]
                labs = [join_flat(cell(r, L)) for r in g]
                if labs != ["目標", "実績", "達成率"]:
                    raise ValueError(f"unexpected labels {labs}")
                name = "".join(
                    join_flat(cell(r, name_col)) for r in g if cell(r, name_col)
                )
                tg, ac, rt = g
                k1, k2, k3 = cols["keys"]
                # 目標 0 を落とさないよう、None のときだけ実績行の同じ列で補う
                r8 = kpi_value(cell(tg, cols["y3"]))
                if r8 is None:
                    r8 = kpi_value(cell(ac, cols["y3"]))
                fy = final_year(cell(tg, cols["最終年度"]))
                fv = kpi_value(cell(ac, cols["最終年度"]))
                vals = [
                    kpi_value(cell(tg, cols["y1"])),
                    kpi_value(cell(tg, cols["y2"])),
                    kpi_value(cell(ac, cols["y1"])),
                    kpi_value(cell(ac, cols["y2"])),
                    r8,
                    fv,
                ]
                if name or any(v is not None for v in vals):
                    kpi = {
                        "内容": name,
                        "目標": {
                            k1: vals[0],
                            k2: vals[1],
                            k3: r8,
                            "最終年度": fy,
                            "最終年度目標値": fv,
                        },
                        "実績": {k1: vals[2], k2: vals[3]},
                        "達成率": {
                            k1: rate_value(cell(rt, cols["y1"])),
                            k2: rate_value(cell(rt, cols["y2"])),
                        },
                    }
                    kpis.append(kpi)
                i += 3
            else:
                i += 1
        result.append(kpis)
    return result[0], result[1]


def parse_kihon(all_rows):
    get = lambda lab: label_value(all_rows, lab)
    kubun = text_or_none(get("事業区分"))
    main = None
    sai = None
    for ri, row in enumerate(all_rows):
        for ci, c in enumerate(row):
            if c and join_flat(c) == "主":
                main = text_or_none(cell(row, ci + 1))
            if c and join_flat(c) == "再":
                v = text_or_none(cell(row, ci + 1))
                sai = [x.strip() for x in re.split(r"[、,，\n]", v) if x.strip()] if v else None
    # 施策成果指標: the column right of the vertical label 施/策成/果/指標
    seika_parts = []
    for row in all_rows:
        for ci, c in enumerate(row):
            if c and join_flat(c) in ("施", "策成", "果", "指標", "施策成果指標"):
                seika_parts.append(join_text(cell(row, ci + 1)))
                break
    seika = concat(seika_parts) or None
    if seika in EMPTY:
        seika = None
    return {
        "事業区分": kubun,
        "施策コード": {"主": main, "再": sai},
        "分野別目標": text_or_none(get("分野別目標")),
        "施策": text_or_none(get("施策")),
        "事業群": text_or_none(get("事業群")),
        "施策成果指標": seika,
    }, {
        "取組方針": text_or_none(get("取組方針")),
        "推進項目": text_or_none(get("推進項目")),
    }


def parse_budget(t, n):
    """n: 実施年度（令和）。当年度=決算見込, 前年度=決算, 翌年度=予算"""
    flat = [[join_flat(c) if c else "" for c in row] for row in t]
    # current year block: rows between '令和N年度決算額' and '前年度決算額'
    cur_start = next(
        (i for i, r in enumerate(flat) if any("決算額" in c and "令和" in c for c in r)),
        0,
    )
    prev_start = next(i for i, r in enumerate(flat) if any(c.startswith("前年度決算額") for c in r))

    def pick(rows, label):
        # R4 様式は「歳出合計」
        labels = (label, "歳出合計") if label == "歳出" else (label,)
        for r in rows:
            for ci, c in enumerate(r):
                if c in labels:
                    nums = [x for x in r[ci + 1 :] if x]
                    return nums
        return None

    cur = flat[cur_start + 1 : prev_start]
    meisai = []
    cur_vals = {lab: pick(cur, lab) for lab in ("歳出", "特定財源", "一般財源")}
    # 空欄（「－」等）の当年度は 0 にせず行ごと出さない（前年度・翌年度と同じ扱い）
    if cur_vals["歳出"] and num_or_none(cur_vals["歳出"][0]) is not None:
        meisai.append(
            {
                "年度": f"R{n}",
                "種別": "決算見込",
                "会計区分": None,
                "歳出": num_or_none(cur_vals["歳出"][0]) or 0,
                "特定財源": num_or_none((cur_vals["特定財源"] or ["0"])[0]) or 0,
                "一般財源": num_or_none((cur_vals["一般財源"] or ["0"])[0]) or 0,
            }
        )
    prev = flat[prev_start + 1 :]
    yr_row = next(r for r in prev if "年度" in r)
    years = [c for c in yr_row[yr_row.index("年度") + 1 :] if c]
    years = [zen2han(y) for y in years]
    vals = {lab: pick(prev, lab) for lab in ("歳出", "特定財源", "一般財源")}
    for yi, y in enumerate(years):
        kind = "決算" if y == f"R{n - 1}" else "予算" if y == f"R{n + 1}" else None
        if kind is None:
            raise ValueError(f"unexpected budget year {y}")
        ex = num_or_none(vals["歳出"][yi]) if vals["歳出"] and yi < len(vals["歳出"]) else None
        if ex is None:
            continue
        meisai.append(
            {
                "年度": y,
                "種別": kind,
                "会計区分": None,
                "歳出": ex,
                "特定財源": (num_or_none(vals["特定財源"][yi]) if vals["特定財源"] and yi < len(vals["特定財源"]) else 0) or 0,
                "一般財源": (num_or_none(vals["一般財源"][yi]) if vals["一般財源"] and yi < len(vals["一般財源"]) else 0) or 0,
            }
        )
    meisai.sort(key=lambda m: int(m["年度"][1:]))
    other = [r for r in flat if any("会計" in c or "※" in c for c in r)]
    notes = [c.lstrip("※") for r in flat for c in r if c.startswith("※")]
    return {"明細": meisai, "備考": "。".join(notes) or None}, other


def parse_page(page):
    tables = [t.extract() for t in page.find_tables()]
    hdr = find_table(tables, "事業名")
    title = join_flat(hdr[0][0])
    m = re.search(r"令和(\d+)年度実施分", zen2han(title))
    if not m:
        raise ValueError(f"title year not found: {title}")
    n = int(m.group(1))
    name, kyoku, ka, law, start, plan, kikkake = parse_header(hdr)
    t_target = find_table(tables, "誰（何）を対象として")
    taisho = rows_after(t_target, "誰（何）を対象として", stop="対象をどのような状態")
    mezasu = rows_after(t_target, "対象をどのような状態")
    t_jisshi = find_table(tables, "何を行ったのか")
    jisshi = rows_after(t_jisshi, "何を行ったのか")
    t_seika = find_table(tables, "どのような状態になったら")
    kijun = rows_after(t_seika, "終了）するのか")
    t_logic = find_table(tables, "①活動")
    logic = parse_logic(t_logic)
    act, out = parse_kpis(t_logic)
    t_budget = find_table(tables, "事業費（千円）")
    budget, budget_notes = parse_budget(t_budget, n)
    kihon_rows = []
    for t in tables:
        if t is t_budget or t is hdr:
            continue
        if any(c and "基本計画" in c for r in t for c in r):
            # only rows from 基本計画 onwards
            idx = next(i for i, r in enumerate(t) if any(c and "基本計画" in c for c in r))
            kihon_rows.extend(t[idx:])
    kihon, unei = parse_kihon(kihon_rows)
    return {
        "事業名": name,
        "所管局": kyoku,
        "所管課": ka,
        "根拠法令": law,
        "開始年度": start,
        "行政計画": plan,
        "事業きっかけ": kikkake,
        "事業概要": {
            "対象": taisho,
            "対象の目指す状態": mezasu,
            "実施内容": jisshi,
            "成果見直し判断基準": kijun,
        },
        "ロジックモデル": logic,
        "指標": {"活動指標": act, "成果指標": out},
        "基本計画": kihon,
        "行政運営プラン": unei,
        "事業費_千円": budget,
    }, budget_notes, n


def parse_page_history(page):
    """本文の表が読めないページ（R4 様式や崩れた個票）から、過年度の推移に
    使う事業名・KPI・事業費だけを拾う。本文の項目は持たない。"""
    tables = [t.extract() for t in page.find_tables()]
    lines = (page.extract_text() or "").split("\n")
    m = re.search(r"令和(\d+)年度実施分", zen2han(lines[0] if lines else ""))
    if not m:
        raise ValueError("title year not found")
    n = int(m.group(1))
    # 表の「事業名」欄（右隣のセル）を優先し、無ければ本文2行目から取る
    name = ""
    hdr = find_table(tables, "事業名")
    for row in hdr or []:
        if row and row[0] and join_flat(row[0]) == "事業名" and cell(row, 1):
            name = join_flat(cell(row, 1))
            break
    if not name and len(lines) > 1:
        name = fix_chars(lines[1]).replace("事業を始めた理由（きっかけ）は何か", "").strip()
    if not name:
        raise ValueError("name not found")
    act, out = parse_kpis(find_table(tables, "①活動"))
    budget, _ = parse_budget(find_table(tables, "事業費（千円）"), n)
    return {
        "事業名": name,
        "指標": {"活動指標": act, "成果指標": out},
        "事業費_千円": budget,
        "_partial": True,
    }, n


def main():
    pdf_dir, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    report = []
    for path in sorted(glob.glob(os.path.join(pdf_dir, "*.pdf"))):
        stem = os.path.basename(path)[:-4]
        fm = re.match(r"^\d+[Rr](\d+)([a-z]+)$", stem)
        if not fm or fm.group(2) not in FILE_CODE:
            raise ValueError(f"unknown PDF file name: {stem}（FILE_CODE に追加すること）")
        code = FILE_CODE[fm.group(2)]
        year = fm.group(1)
        items = []
        with pdfplumber.open(path) as pdf:
            for pi, page in enumerate(pdf.pages):
                try:
                    try:
                        item, notes, n = parse_page(page)
                    except Exception:  # noqa: BLE001
                        item, n = parse_page_history(page)
                        notes = None
                    if str(n) != year:
                        raise ValueError(f"sheet year R{n} != file year R{year}")
                    item["_source"] = {"file": stem + ".pdf", "page": pi + 1}
                    if notes:
                        item["_budget_notes"] = notes
                    items.append(item)
                except Exception as e:  # noqa: BLE001
                    report.append(f"ERROR {stem} p{pi + 1}: {e!r}")
        with open(os.path.join(out_dir, f"jimu-jigyo-r{year}-{code}.json"), "w", encoding="utf-8") as f:
            json.dump(items, f, ensure_ascii=False, indent=2)
        report.append(f"{stem} -> {code}: {len(items)} items")
    print("\n".join(report))
    print("UNMAPPED chars:", sorted(UNMAPPED))


if __name__ == "__main__":
    main()
