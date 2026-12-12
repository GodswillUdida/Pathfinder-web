import { CohortChatPage } from "@/features/learner/components/CohortChatPage";
type Props = { params: Promise<{ cohortId: string }> };
export default async function Page({ params }: Props) { const { cohortId } = await params; return <CohortChatPage cohortId={cohortId} />; }
