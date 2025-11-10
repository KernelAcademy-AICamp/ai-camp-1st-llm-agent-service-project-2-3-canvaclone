"use client";

import dynamic from 'next/dynamic';
import { Loader } from "lucide-react";
import type { Project } from "@/lib/local-storage";

// Dynamic import with loading state
const Editor = dynamic(
  () => import('./editor').then((mod) => ({ default: mod.Editor })),
  {
    loading: () => (
      <div className="h-screen w-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <Loader className="h-8 w-8 animate-spin text-blue-600" />
          <div className="text-center">
            <p className="text-gray-600 font-medium">Loading Canvas Editor</p>
            <p className="text-gray-400 text-sm mt-1">First load may take a moment...</p>
          </div>
        </div>
      </div>
    ),
    ssr: false // Disable SSR for Fabric.js
  }
);

interface EditorWrapperProps {
  initialData: Project;
}

export function EditorWrapper({ initialData }: EditorWrapperProps) {
  return <Editor initialData={initialData} />;
}