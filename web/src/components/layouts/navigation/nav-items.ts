export type NavItem = {
  href: string;
  label: string;
  /** `href` の配下以外に、現在地とみなすパス */
  alsoActiveOn?: RegExp;
  /** `href` の配下でも、別の項目が担当するため現在地とみなさないパス */
  excludes?: RegExp;
};

/** 一般質問の一覧（`/questions` はここへリダイレクトされる） */
const SESSION_QUESTIONS_RE = /^\/sessions\/[^/]+\/questions(\/|$)/;

/** PC のヘッダーに横並びで出すナビゲーション */
export const PC_NAV_ITEMS: NavItem[] = [
  { href: "/", label: "ホーム" },
  { href: "/questions", label: "質問", alsoActiveOn: SESSION_QUESTIONS_RE },
  { href: "/committees", label: "委員会" },
  {
    href: "/sessions",
    label: "議案",
    alsoActiveOn: /^\/bills\//,
    excludes: SESSION_QUESTIONS_RE,
  },
  { href: "/press-conferences", label: "市長会見" },
  // 事務事業評価は専用の項目がないため、お金の使い道として予算に含める
  { href: "/budget", label: "予算", alsoActiveOn: /^\/jimu-jigyo(\/|$)/ },
];

/** ナビ項目が現在地かどうか。トップは完全一致、ほかは配下のページも含める */
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.alsoActiveOn?.test(pathname)) return true;
  if (item.excludes?.test(pathname)) return false;
  if (item.href === "/") return pathname === "/";
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
