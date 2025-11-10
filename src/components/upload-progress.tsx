"use client";

import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export type ProgressStatus = "idle" | "loading" | "processing" | "uploading" | "success" | "error";

interface UploadProgressProps {
  progress: number;
  status: ProgressStatus;
  message?: string;
  show: boolean;
  onCancel?: () => void;
}

const statusConfig: Record<ProgressStatus, { icon: React.ReactNode; color: string; label: string }> = {
  idle: {
    icon: null,
    color: "text-muted-foreground",
    label: "Ready",
  },
  loading: {
    icon: <Loader2 className="size-5 animate-spin" />,
    color: "text-blue-600",
    label: "Loading...",
  },
  processing: {
    icon: <Loader2 className="size-5 animate-spin" />,
    color: "text-blue-600",
    label: "Processing...",
  },
  uploading: {
    icon: <Loader2 className="size-5 animate-spin" />,
    color: "text-blue-600",
    label: "Uploading...",
  },
  success: {
    icon: <CheckCircle2 className="size-5" />,
    color: "text-green-600",
    label: "Complete!",
  },
  error: {
    icon: <XCircle className="size-5" />,
    color: "text-red-600",
    label: "Failed",
  },
};

export function UploadProgress({
  progress,
  status,
  message,
  show,
  onCancel,
}: UploadProgressProps) {
  if (!show) return null;

  const config = statusConfig[status];
  const isProcessing = status === "loading" || status === "processing" || status === "uploading";

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className={cn(config.color)}>
            {config.icon}
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-semibold">{config.label}</h3>
            {message && (
              <p className="text-xs text-muted-foreground mt-0.5">{message}</p>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        {isProcessing && (
          <div className="space-y-2 mb-4">
            <Progress value={progress} className="h-2" />
            <div className="flex justify-between items-center">
              <p className="text-xs text-muted-foreground">
                {Math.round(progress)}%
              </p>
              {progress < 100 && (
                <p className="text-xs text-muted-foreground">
                  {progress < 25 && "Starting..."}
                  {progress >= 25 && progress < 50 && "Converting..."}
                  {progress >= 50 && progress < 75 && "Processing..."}
                  {progress >= 75 && "Almost done..."}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Success/Error Message */}
        {(status === "success" || status === "error") && (
          <div
            className={cn(
              "p-3 rounded-lg text-sm mb-4",
              status === "success" && "bg-green-50 text-green-800",
              status === "error" && "bg-red-50 text-red-800"
            )}
          >
            {message || (status === "success" ? "Operation completed successfully" : "Operation failed")}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 justify-end">
          {isProcessing && onCancel && (
            <button
              onClick={onCancel}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
          )}
          {!isProcessing && (
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
            >
              {status === "error" ? "Retry" : "Close"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
