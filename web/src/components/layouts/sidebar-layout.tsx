import type { ReactNode } from "react";

interface SidebarLayoutProps {
  /** PC幅だけに出す左の列。なければ本文だけを出す */
  sidebar: ReactNode;
  children: ReactNode;
}

/** PC幅で左に目次などを固定し、右に本文を置く。スマホ幅では本文だけを出す */
export function SidebarLayout({ sidebar, children }: SidebarLayoutProps) {
  if (!sidebar) return <div className="min-w-0">{children}</div>;

  return (
    <div className="pc:grid pc:grid-cols-[260px_minmax(0,1fr)] pc:gap-8">
      <aside className="sticky top-28 hidden max-h-[calc(100dvh-8rem)] self-start overflow-y-auto pc:block">
        {sidebar}
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export type TocItem = {
  /** 移動先の要素の id */
  id: string;
  label: string;
};

interface PageTocProps {
  title: string;
  items: TocItem[];
}

/** ページ内の目次。リンク先には `scroll-mt-28` を付けてヘッダーを避ける */
export function PageToc({ title, items }: PageTocProps) {
  return (
    <nav
      aria-label={title}
      className="rounded-2xl border border-mirai-border bg-white p-4"
    >
      <p className="mb-2 text-sm font-bold text-mirai-text">{title}</p>
      <ol className="flex flex-col">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className="block rounded-lg px-2 py-1.5 text-sm leading-snug text-mirai-text-secondary transition-colors hover:bg-mirai-surface-grouped hover:text-mirai-text"
            >
              {item.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
