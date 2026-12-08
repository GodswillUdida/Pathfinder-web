

// courses/page.tsx

import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Professional Courses & Programs | Pathfinder",
  description: "Explore flexible online courses and diploma programs.",
};

export default function CoursesPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen py-2">
      <h1 className="text-4xl font-bold">Courses Page</h1>
      <p className="mt-4 text-lg ">
        This is the courses page. You can put information about your courses here.
      </p>
    </div>
  );
}