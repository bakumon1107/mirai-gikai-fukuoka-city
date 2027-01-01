import { GoogleAnalytics } from "@next/third-parties/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { ReactNode } from "react";
import { Footer } from "@/components/layouts/footer/footer";
import { MainLayout } from "@/components/layouts/main-layout";
import { env } from "@/lib/env";
import { RubyfulInitializer } from "@/lib/rubyful";
import { TextSizeInitializer } from "@/lib/text-size";

interface SiteShellProps {
  /**
   * 固定ヘッダー。Cookie を読む `Header` を使うと配下のページは動的になるため、
   * 静的生成するページでは `HeaderClient` を直接渡す。
   */
  header: ReactNode;
  children: ReactNode;
}

/** 全ページ共通の枠（ヘッダー・本文・フッター） */
export function SiteShell({ header, children }: SiteShellProps) {
  return (
    <>
      <SpeedInsights />
      <GoogleAnalytics gaId={env.analytics.gaTrackingId ?? ""} />
      <TextSizeInitializer />
      <RubyfulInitializer />

      <MainLayout>
        {header}
        <main className="min-h-dvh md:min-h-[calc(100dvh-96px)] bg-mirai-surface">
          {children}
        </main>
        <Footer />
      </MainLayout>
    </>
  );
}
