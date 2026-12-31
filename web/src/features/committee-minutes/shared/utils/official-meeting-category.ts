import type { CommitteeType } from "../types";

/**
 * 会議録検索システムの「会議名でさがす」に並ぶ分類名を返す。
 * 分科会と常任委員会は、アプリでの委員会名と分類名が異なる。
 */
export function getOfficialMeetingCategory(
  committeeName: string,
  committeeType: CommitteeType
): string {
  if (committeeName.includes("分科会")) {
    if (committeeName.startsWith("条例予算特別委員会")) {
      return "条例予算分科会質疑・意見";
    }
    if (committeeName.startsWith("決算特別委員会")) {
      return "決算分科会質疑・意見";
    }
  }
  if (committeeType === "standing") {
    return `${committeeName}・委員協議会記録`;
  }
  return committeeName;
}
