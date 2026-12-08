"use client";
// programs/[slug]/page.tsx
import { useParams } from "next/navigation";

export default function ProgramDetailPage() {
  const params = useParams();
  const { slug } = params;
  return (
    <div className="flex flex-col items-center justify-center min-h-screen py-2">
      <h1 className="text-4xl font-bold">Program Detail Page</h1>
      <p className="mt-4 text-lg text-gray-600">
        This is the detail page for the program with slug: {slug}
      </p>
    </div>
  );
}