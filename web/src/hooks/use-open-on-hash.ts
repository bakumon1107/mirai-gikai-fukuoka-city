"use client";

import { useEffect, useState } from "react";

/** 折りたたみの開閉。目次から `#id` で飛んできたときは自動で開く */
export function useOpenOnHash(id: string, defaultOpen = false) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  useEffect(() => {
    const hash = `#${id}`;
    const openIfTarget = () => {
      if (window.location.hash === hash) setIsOpen(true);
    };
    // 閉じたあとに同じ目次をもう一度選ぶと hashchange が起きないため、選択も見る
    const openIfLinkClicked = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      if (event.target.closest("a")?.getAttribute("href") === hash) {
        setIsOpen(true);
      }
    };

    openIfTarget();
    window.addEventListener("hashchange", openIfTarget);
    document.addEventListener("click", openIfLinkClicked);
    return () => {
      window.removeEventListener("hashchange", openIfTarget);
      document.removeEventListener("click", openIfLinkClicked);
    };
  }, [id]);

  return [isOpen, setIsOpen] as const;
}
