"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isNavItemActive, PC_NAV_ITEMS } from "./nav-items";

/** PC幅（1000px以上）でヘッダーに並べるナビ。それ未満はハンバーガーメニューに任せる */
export function DesktopNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="グローバルナビゲーション"
      className="hidden items-center gap-1 pc:flex"
    >
      {PC_NAV_ITEMS.map((item) => {
        const isActive = isNavItemActive(item, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              // 1400px未満は難易度の切り替えと並ぶと窮屈なため、余白を詰める
              "whitespace-nowrap rounded-full px-3 py-2.5 text-sm transition-colors pcl:px-4",
              isActive
                ? "bg-mirai-gradient-start font-medium text-primary-darkest"
                : "text-mirai-text hover:bg-mirai-surface-grouped"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
