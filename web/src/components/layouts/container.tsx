import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ContainerProps {
  children: ReactNode;
  className?: string;
  /** 幅を1200pxまで使う。`isWidePage` に該当するページで指定する */
  wide?: boolean;
  /**
   * ページの先頭に置くときに指定する。スマホ幅では固定ヘッダーが本文に重なるため、
   * その分の上余白を付ける（md以上は MainLayout が余白を確保している）。
   */
  clearHeader?: boolean;
}

export function Container({
  children,
  className,
  wide = false,
  clearHeader = false,
}: ContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto px-4 sm:px-6 lg:px-8",
        wide ? "max-w-[1200px]" : "max-w-4xl",
        className,
        clearHeader && "max-md:pt-24"
      )}
    >
      {children}
    </div>
  );
}
