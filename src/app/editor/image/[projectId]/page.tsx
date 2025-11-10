"use client";

import { use } from "react";
import dynamic from "next/dynamic";

const ImageEditor = dynamic(
  () => import("@/features/editor/image/components").then((mod) => ({ default: mod.ImageEditor })),
  { ssr: false }
);

interface ImageEditorPageProps {
  params: Promise<{
    projectId: string;
  }>;
}

const ImageEditorPage = ({ params }: ImageEditorPageProps) => {
  const { projectId } = use(params);

  return (
    <div className="h-screen w-screen">
      <ImageEditor projectId={projectId} />
    </div>
  );
};

export default ImageEditorPage;
