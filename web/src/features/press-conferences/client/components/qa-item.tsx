"use client";

import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOpenOnHash } from "@/hooks/use-open-on-hash";
import type { PressConferenceItem } from "../../shared/types";
import { TurnBubble } from "./turn-bubble";

type Props = {
  /** 目次から飛んでくるための要素の id */
  id: string;
  item: PressConferenceItem;
  defaultOpen?: boolean;
};

export function QaItem({ id, item, defaultOpen = false }: Props) {
  const [isOpen, setIsOpen] = useOpenOnHash(id, defaultOpen);

  return (
    <div
      id={id}
      className={`scroll-mt-28 rounded-2xl overflow-hidden transition-shadow ${
        isOpen
          ? "shadow-md border border-primary/30"
          : "border border-mirai-border bg-white hover:border-primary/40 hover:shadow-sm"
      }`}
    >
      <Button
        type="button"
        variant="ghost"
        onClick={() => setIsOpen((v) => !v)}
        className={`w-full h-auto justify-start rounded-none font-normal whitespace-normal flex items-center gap-3 !px-4 py-3.5 text-left ${
          isOpen
            ? "bg-mirai-gradient-end hover:bg-mirai-gradient-end"
            : "bg-white hover:bg-mirai-surface"
        }`}
      >
        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary-accent text-xs font-bold flex items-center justify-center">
          Q
        </span>
        <span className="flex-1 text-sm font-medium text-mirai-text">
          {item.title}
        </span>
        <ChevronDown
          className={`flex-shrink-0 w-4 h-4 text-primary-accent transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </Button>
      {isOpen && (
        <div className="px-4 pb-5 bg-white border-t border-primary/20">
          <div className="pt-4 flex flex-col gap-4">
            {item.turns.map((turn) => (
              <TurnBubble key={turn.id} turn={turn} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
