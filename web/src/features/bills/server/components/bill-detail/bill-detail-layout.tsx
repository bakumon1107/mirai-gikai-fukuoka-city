import { siteConfig } from "@/config/site.config";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { InterviewLandingSection } from "@/features/interview-config/client/components/interview-landing-section";
import { getInterviewConfig } from "@/features/interview-config/server/loaders/get-interview-config";
import { BillInterviewOpinionsSection } from "@/features/interview-report/server/components/bill-interview-opinions-section";
import { getPublicReportsByBillId } from "@/features/interview-report/server/loaders/get-public-reports-by-bill-id";
import { BillDetailClient } from "../../../client/components/bill-detail/bill-detail-client";
import { BillDisclaimer } from "../../../client/components/bill-detail/bill-disclaimer";
import { BillStatusProgress } from "../../../client/components/bill-detail/bill-status-progress";
import { FactionStanceCard } from "../../../client/components/bill-detail/faction-stance-card";
import type { BillWithContent } from "../../../shared/types";
import { BillShareButtons } from "../share/bill-share-buttons";
import { getBillDiscussions } from "../../loaders/get-bill-discussions";
import { BillContent } from "./bill-content";
import { BillDetailHeader } from "./bill-detail-header";
import { BillDiscussionsSection } from "./bill-discussions-section";

interface BillDetailLayoutProps {
  bill: BillWithContent;
  currentDifficulty: DifficultyLevelEnum;
}

export async function BillDetailLayout({
  bill,
  currentDifficulty,
}: BillDetailLayoutProps) {
  const showStances =
    bill.status === "preparing" ||
    (bill.faction_stances && bill.faction_stances.length > 0);

  const [interviewConfig, publicReportsResult, discussions] = await Promise.all(
    [
      getInterviewConfig(bill.id),
      getPublicReportsByBillId(bill.id),
      getBillDiscussions(bill.id),
    ]
  );

  return (
    <div className="mx-auto max-w-[1200px] pb-8 md:px-6 md:pt-8 lg:px-8">
      {/*
        テキスト選択機能とチャット連携の実装パターン:
        - BillContentはServer Componentのまま保持（SSRによる高速な初期レンダリング）
        - BillDetailClientでクライアントサイド機能（テキスト選択、チャット連携）を提供
        - このパターンによりSSRを保持しつつインタラクティブ機能を実装
      */}
      <BillDetailClient
        bill={bill}
        currentDifficulty={currentDifficulty}
        hasInterviewConfig={interviewConfig != null}
      >
        <BillDetailHeader
          bill={bill}
          hasInterviewConfig={interviewConfig != null}
        />
        {/* PC幅では、左に本文、右に各会派の賛否などを並べる */}
        <div className="px-4 sm:px-6 md:px-0 pc:grid pc:grid-cols-[minmax(0,1fr)_340px] pc:gap-8">
          <div className="min-w-0">
            {/* 議案ステータス進捗 */}
            <div className="my-8">
              <BillStatusProgress
                status={bill.status}
                statusNote={bill.status_note}
              />
            </div>

            <BillContent bill={bill} />
            {discussions.length > 0 && (
              <div className="my-8">
                <BillDiscussionsSection
                  discussions={discussions}
                  overviewPoints={bill.discussion_overview_points ?? []}
                />
              </div>
            )}
            {siteConfig.features.aiInterview && interviewConfig != null && (
              <div className="my-8">
                <InterviewLandingSection
                  billId={bill.id}
                  estimatedDuration={interviewConfig.estimated_duration}
                />
              </div>
            )}
            {publicReportsResult.totalCount > 0 && (
              <div className="my-8">
                <BillInterviewOpinionsSection
                  billId={bill.id}
                  reports={publicReportsResult.reports}
                  totalCount={publicReportsResult.totalCount}
                />
              </div>
            )}
          </div>
          <div className="min-w-0">
            {showStances && (
              <div className="my-8">
                <FactionStanceCard
                  stances={bill.faction_stances ?? []}
                  billStatus={bill.status}
                />
              </div>
            )}
            {/* シェアボタン */}
            <div className="my-8">
              <BillShareButtons bill={bill} />
            </div>

            {/* データの出典と免責事項 */}
            <div className="my-8">
              <BillDisclaimer />
            </div>
          </div>
        </div>
      </BillDetailClient>
    </div>
  );
}
