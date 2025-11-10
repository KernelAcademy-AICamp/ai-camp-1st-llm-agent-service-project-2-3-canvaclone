"use client";

import { use } from "react";
import dynamic from "next/dynamic";
import { Loader } from "lucide-react";

// Dynamically import WordEditor to avoid SSR issues with Fabric.js
const WordEditor = dynamic(
  () => import("@/features/editor/word/components").then(mod => ({ default: mod.WordEditor })),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <Loader className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-gray-600">Loading Word Editor...</p>
        </div>
      </div>
    )
  }
);

interface WordEditorPageProps {
  params: Promise<{
    projectId: string;
  }>;
}

const WordEditorPage = ({ params }: WordEditorPageProps) => {
  const { projectId } = use(params);

  return (
    <div className="h-screen w-screen">
      <WordEditor projectId={projectId} />
    </div>
  );
};

export default WordEditorPage;
