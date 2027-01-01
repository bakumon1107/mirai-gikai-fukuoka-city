import "server-only";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Mic,
  Scale,
  Video,
} from "lucide-react";
import Link from "next/link";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CandidateNumber } from "../../client/components/candidate-number";
import { DisclaimerBar } from "../../client/components/disclaimer-bar";
import { PositionBody } from "../../client/components/position-body";
import { SnsChannels } from "../../client/components/sns-channels";
import { StancePill } from "../../client/components/stance-pill";
import { UpdateHistoryList } from "../../client/components/update-history-list";
import { DEBATES } from "../../shared/data/debates";
import {
  CANDIDATE_INTERVIEWS,
  INTERVIEW_SERIES,
} from "../../shared/data/interviews";
import { ISSUES } from "../../shared/data/issues";
import { getCandidateUpdates } from "../../shared/data/update-history";
import type {
  Candidate,
  CandidateTab,
  ElectionPhase,
} from "../../shared/types";
import { CANDIDATE_TABS } from "../../shared/utils/candidate-tab";
import { collectCandidateStatements } from "../../shared/utils/debate";
import {
  attachDebateLinks,
  debatePath,
  formatDebateMonthDay,
} from "../../shared/utils/debate-routes";
import {
  getCandidateNoun,
  getOrderLabel,
} from "../../shared/utils/election-phase";
import {
  findInterviewLink,
  formatInterviewLinkLabel,
} from "../../shared/utils/interviews";
import { formatMonthDayJa } from "../../shared/utils/month-day";
import { describeRerunIntent } from "../../shared/utils/rerun";

type Props = {
  candidate: Candidate;
  phase: ElectionPhase;
  tab: CandidateTab;
};

export function CandidateDetailView({ candidate, phase, tab }: Props) {
  const noun = getCandidateNoun(phase);
  const orderLabel = getOrderLabel(phase);
  const updates = getCandidateUpdates(candidate.id);
  const interview = findInterviewLink(
    CANDIDATE_INTERVIEWS,
    INTERVIEW_SERIES,
    candidate.id
  );
  // 出演した討論会だけを出す。出演しなかった討論会はここでは触れない
  const debates = DEBATES.filter((debate) =>
    debate.participantIds.includes(candidate.id)
  );

  return (
    <div className="overflow-hidden rounded-2xl bg-card shadow-lg">
      <div className="border-b border-mirai-border bg-mirai-surface px-4 sm:px-6 py-3.5">
        <Breadcrumb
          items={[
            { label: "福岡市長選挙", href: "/election/2026" },
            { label: candidate.name },
          ]}
        />
      </div>

      <section className="px-4 sm:px-6 py-6">
        <div className="flex items-center gap-3.5">
          <CandidateNumber no={candidate.no} size="lg" label={orderLabel} />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-mirai-text-muted">{candidate.kana}</p>
            <h1 className="mt-px text-[28px] font-bold leading-tight tracking-[-0.02em] text-mirai-text">
              {candidate.name}
            </h1>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {candidate.age !== null && (
            <span className="rounded-[5px] bg-mirai-surface-grouped px-2 py-1 text-[11.5px] font-medium text-mirai-text-secondary">
              {candidate.age}歳
            </span>
          )}
          <span className="rounded-[5px] bg-mirai-surface-grouped px-2 py-1 text-[11.5px] font-medium text-mirai-text-secondary">
            {candidate.title}
          </span>
          <span className="rounded-[5px] bg-mirai-gradient px-2 py-1 text-[11.5px] font-medium text-primary-darkest">
            {candidate.party}
          </span>
        </div>
        {candidate.rerun ? (
          <p className="mt-2.5 text-[11.5px] leading-[1.7] text-mirai-text-subtle">
            {describeRerunIntent(candidate.rerun)}（
            {formatMonthDayJa(candidate.rerun.date)}・
            <a
              href={candidate.rerun.url}
              target="_blank"
              rel="noreferrer"
              className="font-bold text-primary-accent"
            >
              {candidate.rerun.source}
            </a>
            ）
          </p>
        ) : candidate.rerunDeclined ? (
          <p className="mt-2.5 rounded-lg bg-mirai-surface-grouped px-3.5 py-2.5 text-[11.5px] leading-[1.7] text-mirai-text-subtle">
            11月15日の選挙に立候補した人です。再選挙には出馬しない意向を表明しています（
            {formatMonthDayJa(candidate.rerunDeclined.date)}・
            <a
              href={candidate.rerunDeclined.url}
              target="_blank"
              rel="noreferrer"
              className="font-bold text-primary-accent"
            >
              {candidate.rerunDeclined.source}
            </a>
            ）。
          </p>
        ) : (
          // 再選挙の特設ページの中にあるため、再選挙の立候補予定者と読まれないよう位置づけを示す。
          // 確認できていないことだけを書き、「出ない」とは書かない
          <p className="mt-2.5 rounded-lg bg-mirai-surface-grouped px-3.5 py-2.5 text-[11.5px] leading-[1.7] text-mirai-text-subtle">
            11月15日の選挙に立候補した人です。再選挙への出馬の意向は、このページでは確認できていません。
          </p>
        )}
        {candidate.links.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {candidate.links.map((link) => (
              <Button
                key={link.url}
                asChild
                variant="outline"
                size="sm"
                className="h-8 border-mirai-border text-[11.5px] font-bold"
              >
                <a href={link.url} target="_blank" rel="noreferrer">
                  {link.label}
                  <ArrowUpRight className="size-3.5" />
                </a>
              </Button>
            ))}
          </div>
        )}
        {debates.length > 0 && (
          <div className="mt-3 flex flex-col gap-2">
            {debates.map((debate) => (
              <Link
                key={debate.id}
                href={debatePath(debate.id, candidate.id)}
                className="flex items-center gap-3 rounded-xl border border-mirai-border bg-mirai-light-gradient px-3.5 py-3 transition-colors hover:border-primary"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-card text-primary-deep">
                  <Mic className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-bold leading-[1.5] text-mirai-text">
                    {debate.shortTitle}（{formatDebateMonthDay(debate.date)}
                    ）に出演
                  </span>
                  <span className="block text-[10.5px] text-mirai-text-subtle">
                    この人の発言{" "}
                    {collectCandidateStatements(debate, candidate.id).length}
                    件を、討論会の順に読む
                  </span>
                </span>
                <ChevronRight className="size-3.5 shrink-0 text-primary" />
              </Link>
            ))}
          </div>
        )}
        {interview && (
          <a
            href={interview.href}
            target="_blank"
            rel="noreferrer"
            className="mt-2 flex items-center gap-3 rounded-xl border border-mirai-border bg-card px-3.5 py-3 text-mirai-text no-underline transition-colors hover:border-primary"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-mirai-light-gradient text-primary-deep">
              <Video className="size-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12.5px] font-bold leading-[1.5]">
                インタビュー「なんで立候補するんですか？」
              </span>
              <span className="block text-[10.5px] text-mirai-text-subtle">
                {INTERVIEW_SERIES.channel}・
                {formatInterviewLinkLabel(interview)}
              </span>
            </span>
            <ArrowUpRight className="size-3.5 shrink-0 text-primary" />
          </a>
        )}
      </section>

      <DisclaimerBar>
        本ページは非公式サイトによる整理です。以下は報道および公表資料をもとにAIで要約し、人が確認したものです。分野の分類は記述にもとづく整理であり、優劣を示すものではありません。特定の
        {noun}への投票を呼びかけるものではありません。
      </DisclaimerBar>

      {/* タブはURLに反映する（リンク共有とブラウザバックのため） */}
      <nav className="flex flex-wrap gap-[7px] border-b border-mirai-surface-muted bg-card px-4 sm:px-6 py-3.5">
        {CANDIDATE_TABS.map((candidateTab) => {
          const isActive = candidateTab.id === tab;
          return (
            <Link
              key={candidateTab.id}
              href={`/election/2026/candidates/${candidate.id}?tab=${candidateTab.id}`}
              aria-current={isActive ? "page" : undefined}
              scroll={false}
              className={cn(
                "rounded-full border px-4 py-2 text-xs font-bold transition-colors",
                isActive
                  ? "border-mirai-text bg-mirai-gradient text-mirai-text"
                  : "border-mirai-border bg-card text-mirai-text-note hover:border-primary"
              )}
            >
              {candidateTab.label}
            </Link>
          );
        })}
      </nav>

      {tab === "profile" && (
        <div className="pc:grid pc:grid-cols-2">
          <section className="px-4 sm:px-6 py-7">
            <h2 className="text-base font-bold text-mirai-text">経歴</h2>
            <dl className="mt-3">
              {candidate.bio.map((row, rowIndex) => (
                <div
                  key={`${row.label}-${rowIndex}`}
                  className="grid grid-cols-[64px_1fr] gap-3.5 border-b border-mirai-surface-grouped py-[11px] last:border-b-0"
                >
                  <dt className="font-lexend text-[11px] font-medium text-mirai-text-muted">
                    {row.label}
                  </dt>
                  <dd className="text-[12.5px] leading-[1.8] text-mirai-text-secondary">
                    {row.text}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[10.5px] leading-[1.7] text-mirai-text-muted">
              出典：{candidate.bioSource}
            </p>
          </section>

          <section className="px-4 sm:px-6 pb-7 pc:pt-7">
            <SnsChannels sns={candidate.sns} candidateName={candidate.name} />
          </section>
        </div>
      )}

      {tab === "policies" && (
        <>
          <section className="px-4 sm:px-6 pb-7">
            <div className="overflow-hidden rounded-xl border border-mirai-border">
              <div className="bg-mirai-light-gradient px-4 py-3.5">
                <p className="font-lexend text-[8.5px] font-bold tracking-[0.2em] text-primary">
                  STATED SO FAR
                </p>
                <h2 className="mt-1 text-base font-bold text-mirai-text">
                  これまでに表明していること
                </h2>
              </div>
              {candidate.claims.map((claim, claimIndex) => (
                <div
                  key={`${claim.label}-${claimIndex}`}
                  className="grid grid-cols-1 gap-1 border-t border-mirai-surface-grouped px-4 py-3.5 sm:grid-cols-[88px_1fr] sm:gap-3.5"
                >
                  <p className="text-[11.5px] font-bold text-primary-deep">
                    {claim.label}
                  </p>
                  <p className="text-[12.5px] leading-[1.85] text-mirai-text-secondary">
                    {claim.text}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="px-4 sm:px-6 pb-7">
            <div className="overflow-hidden rounded-xl border border-mirai-border">
              <div className="bg-mirai-light-gradient px-4 py-3.5">
                <p className="font-lexend text-[8.5px] font-bold tracking-[0.2em] text-primary">
                  ON THE TAKASHIMA ADMINISTRATION
                </p>
                <h2 className="mt-1 text-base font-bold text-mirai-text">
                  高島市政への評価
                </h2>
              </div>
              <div className="border-t border-mirai-surface-grouped px-4 py-3.5">
                {candidate.takashimaAssessment ? (
                  <PositionBody
                    summary={candidate.takashimaAssessment.summary}
                    updated={candidate.takashimaAssessment.updated}
                    log={attachDebateLinks(
                      DEBATES,
                      candidate.takashimaAssessment.log
                    )}
                  />
                ) : (
                  <p className="text-[12.5px] leading-[1.9] text-mirai-text-muted">
                    高島市政について述べている内容は、まだ確認できていません。
                  </p>
                )}
                <p className="mt-3 text-[10.5px] leading-[1.7] text-mirai-text-muted">
                  高島宗一郎市長は不出馬を表明しています。ここでの評価の対象は4期16年の市政であり、「継承」「転換」といった分類はこちらでは付けていません。
                </p>
              </div>
            </div>
          </section>

          <section className="px-4 sm:px-6 pb-7">
            <h2 className="text-base font-bold text-mirai-text">
              分野別の言及
            </h2>
            <p className="mt-1.5 text-[11.5px] leading-[1.8] text-mirai-text-muted">
              {ISSUES.length}
              分野すべてを同じ並び順で掲載しています。言及が確認できていない分野も「未表明」として省略せずに並べています。
            </p>
            <div className="mt-4 grid items-start gap-2.5 pc:grid-cols-2">
              {ISSUES.map((issue) => {
                const position = candidate.positions[issue.id];
                return (
                  <div
                    key={issue.id}
                    className="overflow-hidden rounded-[10px] border border-mirai-border"
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-mirai-surface-muted bg-mirai-surface px-3.5 py-3">
                      <p className="flex items-center gap-2 text-[13px] font-bold text-mirai-text">
                        <span className="font-lexend text-[10px] font-bold text-primary">
                          {issue.no}
                        </span>
                        {issue.label}
                      </p>
                      <StancePill stance={position.stance} />
                    </div>
                    <div className="px-3.5 py-3.5">
                      <PositionBody
                        summary={position.summary}
                        updated={position.updated}
                        log={attachDebateLinks(DEBATES, position.log)}
                      />
                      <Link
                        href={`/election/2026/issues/${issue.id}`}
                        className="mt-2.5 inline-block text-[10.5px] text-mirai-text-subtle"
                      >
                        この分野で比べる
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {updates.length > 0 && (
        <section className="px-4 sm:px-6 pb-7">
          <h2 className="text-base font-bold text-mirai-text">更新履歴</h2>
          <p className="mt-1.5 text-[11.5px] leading-[1.8] text-mirai-text-muted">
            このページに反映した日と内容です。発言や公表の日付は、「政策・主張」タブの
            {candidate.takashimaAssessment
              ? "高島市政への評価と各分野"
              : "各分野"}
            にある「発言の記録」に載せています。
          </p>
          <div className="mt-3 rounded-[10px] border border-mirai-border px-3.5 py-2">
            <UpdateHistoryList entries={updates} />
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2.5 px-4 sm:px-6 pb-10 sm:flex-row">
        <Button asChild variant="outline" className="h-11 flex-1">
          <Link href="/election/2026">
            <ArrowLeft className="size-4" />
            {noun}一覧
          </Link>
        </Button>
        <Button asChild className="h-11 flex-1">
          <Link href={`/election/2026/issues/${ISSUES[0].id}`}>
            <Scale className="size-4" />
            争点別に比べる
          </Link>
        </Button>
      </section>
    </div>
  );
}
