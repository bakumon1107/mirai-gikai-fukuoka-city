/**
 * ページレイアウトに関するユーティリティ
 *
 * TOPページと議案詳細ページは「メインページ」として扱い、
 * - DifficultySelectorを表示
 * - チャットサイドバー用のオフセットレイアウトを使用
 */

/** メインページ（TOP、議案詳細、予算概要）かどうかを判定 */
export function isMainPage(pathname: string): boolean {
  // トップページ
  if (pathname === "/") return true;
  // 議案詳細ページ（/bills/[id]）- サブパスは除外
  if (/\/bills\/[^/]+$/.test(pathname)) return true;
  // 予算概要ページ（/budget/...）
  if (pathname.startsWith("/budget/")) return true;
  return false;
}

/**
 * 幅広ページ。中身は `<Container wide>`（1200px）などで包む。
 * 規約・よくあるご質問などの文章だけのページは、読みやすい700pxのままにする。
 */
const WIDE_PAGE_PATTERNS = [
  // 定例会ごとの一般質問
  /^\/sessions\/[^/]+\/questions$/,
  // 事務事業評価
  /^\/jimu-jigyo(\/|$)/,
];

/** PC表示で横幅を広く使うページかどうかを判定 */
export function isWidePage(pathname: string): boolean {
  return WIDE_PAGE_PATTERNS.some((pattern) => pattern.test(pathname));
}

/** インタビューチャットページかどうかを判定 */
export function isInterviewPage(pathname: string): boolean {
  // /bills/[id]/interview/chat
  return /\/bills\/[^/]+\/interview\/chat$/.test(pathname);
}

/** インタビューセクション（LP・チャット含む）かどうかを判定 */
export function isInterviewSection(pathname: string): boolean {
  // /bills/[id]/interview 以下すべて
  return /\/bills\/[^/]+\/interview(\/|$)/.test(pathname);
}

/** インタビューページからbillIdを抽出 */
export function extractBillIdFromPath(pathname: string): string | null {
  const match = pathname.match(/\/bills\/([^/]+)/);
  return match ? match[1] : null;
}
