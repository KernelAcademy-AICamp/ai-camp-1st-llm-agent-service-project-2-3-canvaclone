"use client";

import { use } from "react";
import dynamic from "next/dynamic";
import { Loader } from "lucide-react";

// Dynamically import ExcelEditor to avoid SSR issues with Fabric.js
const ExcelEditor = dynamic(
  () => import("@/features/editor/excel/components").then(mod => ({ default: mod.ExcelEditor })),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <Loader className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-gray-600">Loading Excel Editor...</p>
        </div>
      </div>
    )
  }
);

interface ExcelEditorPageProps {
  params: Promise<{
    projectId: string;
  }>;
}

const ExcelEditorPage = ({ params }: ExcelEditorPageProps) => {
  const { projectId } = use(params);

  return (
    <div className="h-screen w-screen">
      <ExcelEditor projectId={projectId} />
    </div>
  );
};

export default ExcelEditorPage;
