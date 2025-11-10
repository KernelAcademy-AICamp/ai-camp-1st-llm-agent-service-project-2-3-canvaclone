import { Loader } from "lucide-react";

export default function EditorLoading() {
  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gray-50">
      <div className="flex flex-col items-center gap-4">
        <Loader className="h-8 w-8 animate-spin text-blue-600" />
        <p className="text-gray-600">Loading editor...</p>
      </div>
    </div>
  );
}