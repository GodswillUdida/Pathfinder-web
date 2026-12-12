import { CohortAnnouncementsPage } from "@/features/learner/components/CohortAnnouncementsPage";
type Props = { params: Promise<{ cohortId: string }> };
export default async function Page({ params }: Props) { const { cohortId } = await params; return <CohortAnnouncementsPage cohortId={cohortId} />; }
