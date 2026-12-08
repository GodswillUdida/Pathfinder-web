

// legal/[doc]/page.tsx

import { notFound } from "next/navigation";
import { getLegalDoc } from "@/lib/legal";

export default async function LegalDocPage({ params }: { params: { doc: string } }) {
    const doc = await getLegalDoc(params.doc);

    if (!doc) {
        notFound();
    }

    return (
        <div className="flex flex-col items-center justify-center min-h-screen py-2">
            <h1 className="text-4xl font-bold">{doc.title}</h1>
            <div className="mt-4 text-lg text-gray-600" dangerouslySetInnerHTML={{ __html: doc.content }} />
        </div>
    );
}