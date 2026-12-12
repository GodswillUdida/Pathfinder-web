import { CohortSessionsPage } from "@/features/learner/components/CohortSessionsPage";
type Props = { params: Promise<{ cohortId: string }> };
export default async function Page({ params }: Props) { const { cohortId } = await params; return <CohortSessionsPage cohortId={cohortId} />; }
