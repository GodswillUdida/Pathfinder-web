import { CoursePlayer } from "@/features/learner/components/CoursePlayer";
type Props = { params: Promise<{ courseSlug: string }> };
export default async function Page({ params }: Props) { const { courseSlug } = await params; return <CoursePlayer courseSlug={courseSlug} />; }
