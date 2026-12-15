import type { Metadata } from "next";
import { PagePreview } from "@/components/preview/page-preview";

export const metadata: Metadata = {
  title: "Preview · Website Builder",
};

export default function PreviewPage() {
  return <PagePreview />;
}