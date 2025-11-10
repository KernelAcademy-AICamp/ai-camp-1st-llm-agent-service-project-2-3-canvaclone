"use client";

import { use } from "react";
import dynamic from "next/dynamic";

const PPTEditor = dynamic(
  () => import("@/features/editor/ppt/components").then((mod) => ({ default: mod.PPTEditor })),
  { ssr: false }
);

interface PPTEditorPageProps {
  params: Promise<{
    projectId: string;
  }>;
}

const PPTEditorPage = ({ params }: PPTEditorPageProps) => {
  const { projectId } = use(params);

  return (
    <div className="h-screen w-screen">
      <PPTEditor projectId={projectId} />
    </div>
  );
};

export default PPTEditorPage;
