import { CoursePlayer } from "@/features/learner/components/CoursePlayer";
type Props = { params: Promise<{ courseSlug: string; topicId: string }> };
export default async function Page({ params }: Props) { const { courseSlug, topicId } = await params; return <CoursePlayer courseSlug={courseSlug} topicId={topicId} />; }
