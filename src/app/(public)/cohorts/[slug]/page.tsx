
// cohorts/[slug]/page.tsx
"use client";

import { useParams } from "next/navigation";

export default function CohortDetailPage() {
    const params = useParams();
    const { slug } = params;
    return (
        <div className="flex flex-col items-center justify-center min-h-screen py-2">
            <h1 className="text-4xl font-bold">Cohort Detail Page</h1>
            <p className="mt-4 text-lg text-gray-600">
                This is the detail page for the cohort with slug: {slug}
            </p>
        </div>
    );
}