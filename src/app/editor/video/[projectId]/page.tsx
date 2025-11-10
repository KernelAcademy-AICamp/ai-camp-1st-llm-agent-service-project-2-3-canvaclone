"use client";

import { use } from "react";
import Editor from "@/features/video-editor-remotion";

interface VideoEditorPageProps {
  params: Promise<{
    projectId: string;
  }>;
}

const VideoEditorPage = ({ params }: VideoEditorPageProps) => {
  const { projectId } = use(params);

  return <Editor id={projectId} />;
};

export default VideoEditorPage;
