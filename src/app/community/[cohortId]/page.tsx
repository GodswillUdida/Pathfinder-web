import { CohortCommunityPage } from "@/features/learner/components/CohortCommunityPage";
type Props = { params: Promise<{ cohortId: string }> };
export default async function Page({ params }: Props) { const { cohortId } = await params; return <CohortCommunityPage cohortId={cohortId} />; }
