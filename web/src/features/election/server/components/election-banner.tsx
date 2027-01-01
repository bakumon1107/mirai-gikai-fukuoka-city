import "server-only";
import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layouts/container";
import { RERUN_CANDIDATES } from "../../shared/data/candidates";
import { DEBATES } from "../../shared/data/debates";
import { ISSUES } from "../../shared/data/issues";
import { ELECTION_SCHEDULE } from "../../shared/data/schedule";
import { getCountdown } from "../../shared/utils/countdown";
import {
  debatePath,
  findNewDebate,
  formatDebateMonthDay,
} from "../../shared/utils/debate-routes";
import {
  getCandidateNoun,
  getElectionPhase,
} from "../../shared/utils/election-phase";
import { isElectionPageHidden } from "../../shared/utils/visibility";

/**
 * TOPページに置く特設ページへの導線。
 * 特設ページの非公開日時（hiddenAt）を過ぎたら非表示にする。
 *
 * 配信から一定期間の討論会があれば、バナーの下に新着の行を付けて討論会ページへ直接案内する。
 * バナー本体がひとつのリンクなので、新着の行は入れ子にせず別のリンクにする。
 */
export function ElectionBanner() {
  const now = new Date();
  const phase = getElectionPhase(now, ELECTION_SCHEDULE);
  if (phase === "after-vote" || isElectionPageHidden(now, ELECTION_SCHEDULE)) {
    return null;
  }

  const noun = getCandidateNoun(phase);
  // 再選挙の期日が決まるまでは、残り日数の代わりに「未定」を出す
  const days =
    ELECTION_SCHEDULE.voteClosesAt === null
      ? null
      : getCountdown(now, ELECTION_SCHEDULE.voteClosesAt).days;
  const newDebate = findNewDebate(DEBATES, now);

  return (
    <Container wide className="pt-4">
      <div className="overflow-hidden rounded-[14px] border border-primary-darkest/20 bg-mirai-gradient transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-election-banner-hover">
        {/* 非公開時刻をまたいで先読み済みのページが表示されないよう prefetch しない */}
        <Link
          href="/election/2026"
          prefetch={false}
          className="relative block p-[22px]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-1 top-3 select-none font-lexend text-[76px] font-black leading-none tracking-[-0.055em] text-white/45"
          >
            2026
          </span>

          <span className="relative block">
            <span className="inline-block rounded-[5px] bg-primary-accent px-2.5 py-1 text-[10.5px] font-bold tracking-[0.1em] text-white">
              特設ページ
            </span>
            <span className="mt-3 block text-[21px] font-bold leading-[1.4] tracking-[-0.02em] text-mirai-text">
              福岡市長選挙（再選挙）
              <br />
              {noun}と争点
            </span>
            <span className="mt-2.5 block max-w-[400px] text-xs leading-[1.85] text-mirai-text-secondary">
              {phase === "before-kokuji"
                ? "再選挙への出馬の意向を示した"
                : "立候補した"}
              {RERUN_CANDIDATES.length}
              人の公表内容を、{ISSUES.length}
              の分野で同じ物差しに並べています。評価や推薦は行いません。
            </span>

            <span className="mt-4 flex flex-wrap items-center gap-4">
              <span className="inline-flex h-[42px] items-center gap-1.5 rounded-full border border-mirai-text bg-card px-5 text-[12.5px] font-bold text-mirai-text">
                特設ページを見る
                <ArrowRight className="size-4" />
              </span>
              {days === null ? (
                <span className="flex items-baseline gap-1.5">
                  <span className="text-[11px] font-bold text-primary-deep">
                    投票日
                  </span>
                  <span className="text-[15px] font-bold text-mirai-text">
                    {ELECTION_SCHEDULE.voteDateLabel}
                  </span>
                </span>
              ) : (
                <span className="flex items-baseline gap-1.5">
                  <span className="text-[11px] font-bold text-primary-deep">
                    投票日まで
                  </span>
                  <span className="font-lexend text-2xl font-black tracking-[-0.04em] text-mirai-text">
                    {days}
                  </span>
                  <span className="text-[11px] font-bold text-mirai-text-secondary">
                    日
                  </span>
                </span>
              )}
            </span>
          </span>
        </Link>
        {newDebate && (
          <Link
            href={debatePath(newDebate.id)}
            prefetch={false}
            className="flex items-center gap-3 border-t border-primary-darkest/15 bg-white/70 px-[22px] py-3 transition-colors hover:bg-white"
          >
            <span className="shrink-0 rounded-[4px] bg-primary-accent px-1.5 py-0.5 text-[9.5px] font-bold tracking-[0.08em] text-white">
              NEW
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-bold text-mirai-text">
                討論会を読む：{newDebate.shortTitle}（
                {formatDebateMonthDay(newDebate.date)}）
              </span>
              <span className="block text-[10.5px] text-mirai-text-subtle">
                出演{newDebate.participantIds.length}人・
                {newDebate.questions.length}
                の問いを、問いごとに整理
              </span>
            </span>
            <ChevronRight className="size-3.5 shrink-0 text-primary" />
          </Link>
        )}
      </div>
    </Container>
  );
}
