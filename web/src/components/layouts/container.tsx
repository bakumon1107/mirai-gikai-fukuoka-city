import type { ReactNode } from "react";
interface ContainerProps {
  children: ReactNode;
  className?: string;
  /**
   * ページの先頭に置くときに指定する。スマホ幅では固定ヘッダーが本文に重なるため、
   * その分の上余白を付ける（md以上は MainLayout が余白を確保している）。
   */
  clearHeader?: boolean;
}

export function Container({
  children,
  className = "",
  clearHeader = false,
}: ContainerProps) {
  return (
    <div
      className={`max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 ${className} ${clearHeader ? "max-md:pt-24" : ""}`}
    >
      {children}
    </div>
  );
}
