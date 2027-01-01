import type { ReactNode } from "react";
import { HeaderClient } from "@/components/header/header-client";
import { SiteShell } from "@/components/layouts/site-shell";
import { DEFAULT_DIFFICULTY } from "@/features/bill-difficulty/shared/types";

/**
 * 事務事業評価は数百ページを静的生成しているため、`(main)` の外に置いたまま
 * 共通の枠だけを付ける（`(main)` のヘッダーは Cookie を読むので動的になる）。
 * 難易度の切り替えはこの配下では表示されないため、既定値を渡してよい。
 */
export default function JimuJigyoLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <SiteShell header={<HeaderClient difficultyLevel={DEFAULT_DIFFICULTY} />}>
      {/* スマホ幅で固定ヘッダーに隠れない余白（各ページの py-8 と合わせて 96px） */}
      <div className="max-md:pt-16">{children}</div>
    </SiteShell>
  );
}
