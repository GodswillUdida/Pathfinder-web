import type { Metadata } from "next";
import { ApplyForm } from "@/features/intake/components/ApplyForm";

export const metadata: Metadata = {
  title: "Apply to Pathfinder",
  description: "Choose your programme, courses and preferred learning path with Accountant Pathfinder.",
};

export default function ApplyPage() {
  return <ApplyForm />;
}
