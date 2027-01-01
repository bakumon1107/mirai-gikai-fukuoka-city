"use client";

import Link from "next/link";
import { ArchiveLinkList } from "@/components/archive-link-list";
import { Button } from "@/components/ui/button";
import type { PressConference } from "../../shared/types";

type Props = {
  pressConferences: PressConference[];
};

export function PressConferenceArchiveSection({ pressConferences }: Props) {
  if (pressConferences.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-[22px] font-bold text-black leading-[1.48]">
          市長記者会見
        </h2>
        <p className="text-xs text-mirai-text-secondary">
          高島市長が記者の皆さんと直接やりとりした内容をわかりやすくお届けします
        </p>
      </div>

      <ArchiveLinkList
        items={pressConferences.map((pc) => {
          const formattedDate = new Date(pc.heldAt).toLocaleDateString(
            "ja-JP",
            { year: "numeric", month: "long", day: "numeric" }
          );
          return {
            href: `/press-conferences/${pc.slug}`,
            label: `${formattedDate} 定例記者会見`,
          };
        })}
      />

      <div className="flex justify-center">
        <Button variant="outline" size="lg" asChild className="rounded-full">
          <Link href="/press-conferences">市長記者会見を一覧で表示</Link>
        </Button>
      </div>
    </div>
  );
}
