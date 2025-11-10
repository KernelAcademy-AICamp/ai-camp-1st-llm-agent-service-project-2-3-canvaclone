"use client";

import { useState, useRef, useEffect } from "react";
import { Upload, X, Loader2, CheckCircle, AlertCircle, FileVideo } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { getVideoProcessor } from "@/lib/client-video-processor";

interface VideoUploaderProps {
  onUploadComplete?: (url: string) => void;
  onError?: (error: Error) => void;
  maxSize?: number; // MB
}

export function VideoUploader({
  onUploadComplete,
  onError,
  maxSize = 1024, // 1GB default
}: VideoUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "loading-ffmpeg" | "processing" | "uploading" | "complete" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [uploadedUrl, setUploadedUrl] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [videoDuration, setVideoDuration] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const processorRef = useRef(getVideoProcessor());
  const isMountedRef = useRef(true);

  useEffect(() => {
    // 컴포넌트 마운트 상태 추적
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      // 컴포넌트 언마운트시 처리 취소
      handleCancel();
    };
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // 파일 타입 체크
    if (!selectedFile.type.startsWith("video/")) {
      setErrorMessage("Please select a video file");
      return;
    }

    // 파일 크기 체크
    const maxBytes = maxSize * 1024 * 1024;
    if (selectedFile.size > maxBytes) {
      setErrorMessage(`File size must be less than ${maxSize}MB`);
      return;
    }

    setFile(selectedFile);
    setStatus("idle");
    setProgress(0);
    setErrorMessage("");

    // 비디오 메타데이터 추출
    extractVideoMetadata(selectedFile);
  };

  const extractVideoMetadata = (file: File) => {
    const video = document.createElement("video");
    video.preload = "metadata";

    video.onloadedmetadata = () => {
      setVideoDuration(video.duration);
      URL.revokeObjectURL(video.src);
    };

    video.src = URL.createObjectURL(file);
  };

  const handleUpload = async () => {
    if (!file) return;

    try {
      setStatus("loading-ffmpeg");
      setProgress(0);

      const processor = processorRef.current;

      const url = await processor.processAndUpload(file, {
        onFFmpegLoad: () => {
          if (!isMountedRef.current) return;
          setStatus("loading-ffmpeg");
          setProgress(10);
        },
        onProcessingStart: () => {
          if (!isMountedRef.current) return;
          setStatus("processing");
          setProgress(20);
        },
        onUploadStart: () => {
          if (!isMountedRef.current) return;
          setStatus("uploading");
          setProgress(60);
        },
        onProgress: (prog) => {
          if (!isMountedRef.current) return;
          // Map progress to 0-100
          const mappedProgress = Math.min(100, Math.max(0, prog));
          setProgress(mappedProgress);
        },
        onComplete: (url) => {
          if (!isMountedRef.current) return;
          setStatus("complete");
          setProgress(100);
          setUploadedUrl(url);
          if (onUploadComplete) onUploadComplete(url);
        },
        onError: (error) => {
          if (!isMountedRef.current) return;
          setStatus("error");
          setErrorMessage(error.message);
          if (onError) onError(error);
        },
      });

      if (!url && isMountedRef.current) {
        // 취소되었거나 실패
        if (!errorMessage) {
          setStatus("idle");
          setProgress(0);
        }
      }

    } catch (error) {
      if (!isMountedRef.current) return;

      const err = error instanceof Error ? error : new Error("Upload failed");
      setStatus("error");
      setErrorMessage(err.message);
      if (onError) onError(err);
    }
  };

  const handleCancel = () => {
    const processor = processorRef.current;
    processor.cancel();
    setStatus("idle");
    setProgress(0);
  };

  const handleReset = () => {
    setFile(null);
    setStatus("idle");
    setProgress(0);
    setUploadedUrl("");
    setErrorMessage("");
    setVideoDuration(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    if (bytes < 1024 * 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + " MB";
    return (bytes / 1024 / 1024 / 1024).toFixed(1) + " GB";
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getStatusMessage = () => {
    switch (status) {
      case "loading-ffmpeg":
        return "Loading video processor...";
      case "processing":
        return "Optimizing video for streaming...";
      case "uploading":
        return "Uploading to S3...";
      case "complete":
        return "Upload complete!";
      case "error":
        return errorMessage || "Upload failed";
      default:
        return "";
    }
  };

  return (
    <Card className="p-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* File Selection */}
      {!file && (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-gray-400 transition-colors"
        >
          <FileVideo className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <p className="text-sm text-gray-600 mb-2">
            Click to select a video file
          </p>
          <p className="text-xs text-gray-500">
            Max size: {maxSize}MB • Fast Start optimization will be applied
          </p>
        </div>
      )}

      {/* File Selected */}
      {file && (
        <div className="space-y-4">
          {/* File Info */}
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="font-medium text-sm truncate">{file.name}</p>
              <p className="text-xs text-gray-500 mt-1">
                {formatFileSize(file.size)}
                {videoDuration > 0 && ` • ${formatDuration(videoDuration)}`}
              </p>
            </div>
            {status === "idle" && (
              <Button
                size="sm"
                variant="ghost"
                onClick={handleReset}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Status Message */}
          {status !== "idle" && (
            <div className="flex items-center gap-2">
              {status === "loading-ffmpeg" && <Loader2 className="h-4 w-4 animate-spin" />}
              {status === "processing" && <Loader2 className="h-4 w-4 animate-spin" />}
              {status === "uploading" && <Upload className="h-4 w-4 animate-pulse" />}
              {status === "complete" && <CheckCircle className="h-4 w-4 text-green-500" />}
              {status === "error" && <AlertCircle className="h-4 w-4 text-red-500" />}
              <span className="text-sm">{getStatusMessage()}</span>
            </div>
          )}

          {/* Progress Bar */}
          {(status === "loading-ffmpeg" || status === "processing" || status === "uploading") && (
            <Progress value={progress} className="h-2" />
          )}

          {/* Error Alert */}
          {status === "error" && errorMessage && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          {/* Success Alert */}
          {status === "complete" && uploadedUrl && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Video uploaded successfully!
                <br />
                <a
                  href={uploadedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-500 hover:underline break-all"
                >
                  {uploadedUrl}
                </a>
              </AlertDescription>
            </Alert>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            {status === "idle" && (
              <Button onClick={handleUpload} className="flex-1">
                <Upload className="h-4 w-4 mr-2" />
                Process & Upload
              </Button>
            )}

            {(status === "loading-ffmpeg" || status === "processing" || status === "uploading") && (
              <Button onClick={handleCancel} variant="destructive" className="flex-1">
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
            )}

            {status === "complete" && (
              <Button onClick={handleReset} variant="outline" className="flex-1">
                Upload Another
              </Button>
            )}

            {status === "error" && (
              <>
                <Button onClick={handleUpload} className="flex-1">
                  Retry
                </Button>
                <Button onClick={handleReset} variant="outline" className="flex-1">
                  Reset
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}