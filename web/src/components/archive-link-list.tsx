import { ChevronRight } from "lucide-react";
import Link from "next/link";

export type ArchiveLinkItem = {
  href: string;
  label: string;
  note?: string;
};

interface ArchiveLinkListProps {
  items: ArchiveLinkItem[];
}

/** 過去分などへのリンク一覧。スマホ幅は区切り線の1列、md以上はカードを2〜3列に並べる */
export function ArchiveLinkList({ items }: ArchiveLinkListProps) {
  return (
    <ul className="flex flex-col divide-y divide-mirai-border md:grid md:grid-cols-2 md:gap-3 md:divide-y-0 pc:grid-cols-3">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className="group flex h-full items-center justify-between rounded-lg px-2 py-4 transition-colors hover:bg-mirai-surface-grouped md:gap-2 md:rounded-2xl md:border md:border-mirai-border md:bg-white md:px-4"
          >
            <span className="flex flex-col gap-0.5">
              <span className="text-base font-bold text-mirai-text">
                {item.label}
              </span>
              {item.note && (
                <span className="text-xs text-mirai-text-secondary">
                  {item.note}
                </span>
              )}
            </span>
            <ChevronRight className="h-5 w-5 flex-shrink-0 text-mirai-text-muted transition-transform group-hover:translate-x-0.5" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
