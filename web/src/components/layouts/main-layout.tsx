"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { siteConfig } from "@/config/site.config";
import {
  isInterviewSection,
  isMainPage,
  isWidePage,
} from "@/lib/page-layout-utils";
import { cn } from "@/lib/utils";

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const pathname = usePathname();
  const useSidebarLayout = isMainPage(pathname) && siteConfig.features.aiChat;
  const isInterview = isInterviewSection(pathname);
  const isWide = isWidePage(pathname);

  return (
    <div
      className={cn(
        "relative mx-auto md:mt-24",
        // 幅広ページはヘッダーと同じ幅まで使う
        isWide ? "max-w-[1440px]" : "max-w-[700px]",
        // 中央に1列で置くページだけshadowを表示（インタビューページを除く）
        !isWide && !isInterview && "sm:shadow-lg",
        // TOPページと法案詳細ページのみ、チャットサイドバー用のオフセット
        useSidebarLayout &&
          (isWide
            ? // 幅広ページは左寄せにせず、チャット欄の分だけ右を空ける
              "pc:mr-[500px] xl:mr-[calc(calc(100vw-1180px)/2+480px)]"
            : "pc:mr-[500px] xl:ml-[calc(calc(100vw-1180px)/2)]")
      )}
    >
      {children}
    </div>
  );
}
