import { notFound, redirect } from "next/navigation";
import { Container } from "@/components/layouts/container";
import { TranscriptView } from "@/features/committee-minutes/server/components/transcript-view";
import { getCommitteeMeeting } from "@/features/committee-minutes/server/loaders/get-committee-meeting";
import { filterReadableSpeeches } from "@/features/committee-minutes/shared/utils/public-speeches";

type Props = {
  params: Promise<{ slug: string; documentId: string }>;
};

export default async function CommitteeTranscriptPage({ params }: Props) {
  const { slug, documentId } = await params;
  const documentIdNumber = Number(documentId);
  if (!Number.isInteger(documentIdNumber)) {
    notFound();
  }

  const meeting = await getCommitteeMeeting(documentIdNumber);
  if (!meeting || meeting.committeeSlug !== slug) {
    notFound();
  }

  // わかりやすい表現が未作成の会議は、公式会議録への案内がある会議のまとめへ送る
  if (filterReadableSpeeches(meeting.speeches).length === 0) {
    redirect(`/committees/${slug}/${documentIdNumber}`);
  }

  return (
    <Container className="py-8">
      <TranscriptView meeting={meeting} />
    </Container>
  );
}
