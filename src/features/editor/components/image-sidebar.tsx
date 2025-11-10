import { Upload, Loader2, Image as ImageIcon, AlertCircle, FileVideo, FileText, GripVertical } from "lucide-react";
import { useFilePicker } from "use-file-picker";
import { useState, useEffect } from "react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { useDragDrop } from "@/hooks/use-drag-drop";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface UploadedFile {
  url: string;
  key: string;
  fileName: string;
  originalName: string;
  timestamp: number;
  size: number;
  type: string;
}

interface ImageSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const ImageSidebar = ({ editor, activeTool, onChangeActiveTool }: ImageSidebarProps) => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [s3Files, setS3Files] = useState<UploadedFile[]>([]);
  const [s3Configured, setS3Configured] = useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const { getDraggableProps } = useDragDrop();

  // Check S3 configuration on mount
  useEffect(() => {
    checkS3Configuration();
  }, []);

  // Load S3 files when sidebar opens
  useEffect(() => {
    if (activeTool === 'images' && s3Configured) {
      loadS3Files();
    }
  }, [activeTool, s3Configured]);

  const checkS3Configuration = async () => {
    try {
      const response = await fetch('/api/s3/upload', { method: 'GET' });
      const data = await response.json();
      setS3Configured(data.configured);

      if (!data.configured) {
        setErrorMessage(data.message || "S3 is not configured");
      }
    } catch (error) {
      setS3Configured(false);
      setErrorMessage("Failed to check S3 configuration");
    }
  };

  const loadS3Files = async () => {
    try {
      const response = await fetch('/api/s3/list?prefix=images/&maxKeys=50');
      if (response.ok) {
        const data = await response.json();
        if (data.files && data.files.length > 0) {
          const files = data.files.map((file: any) => ({
            url: file.url,
            key: file.key,
            fileName: file.fileName || file.key.split('/').pop(),
            originalName: file.fileName || file.key.split('/').pop(),
            timestamp: new Date(file.lastModified).getTime(),
            size: file.size,
            type: file.key.includes('.mp4') || file.key.includes('.webm') ? 'video' : 'image'
          }));
          setS3Files(files);
        }
      }
    } catch (error) {
      console.error('Failed to load S3 files:', error);
    }
  };

  const uploadToS3 = async (file: File) => {
    if (!s3Configured) {
      setErrorMessage("S3 is not configured. Please configure AWS S3 to upload files.");
      return;
    }

    try {
      setUploading(true);
      setUploadProgress(0);
      setErrorMessage("");

      // 파일 크기 체크 (10GB)
      const maxSize = 10 * 1024 * 1024 * 1024;
      if (file.size > maxSize) {
        setErrorMessage('File size must be less than 10GB');
        return;
      }

      const formData = new FormData();
      formData.append('file', file);

      // 대용량 파일 업로드시 진행률 표시
      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = Math.round((e.loaded / e.total) * 100);
          setUploadProgress(progress);
        }
      });

      await new Promise((resolve, reject) => {
        xhr.addEventListener('load', () => {
          if (xhr.status === 200) {
            const data = JSON.parse(xhr.responseText);

            // 이미지인 경우 캔버스에 추가
            if (file.type.startsWith('image/')) {
              editor?.addImage(data.url);
            }

            // 파일 목록 새로고침
            loadS3Files();
            resolve(data);
          } else {
            reject(new Error('Upload failed'));
          }
        });

        xhr.addEventListener('error', () => reject(new Error('Network error')));

        xhr.open('POST', '/api/s3/upload');
        xhr.send(formData);
      });

    } catch (error) {
      console.error('S3 upload error:', error);
      setErrorMessage('Failed to upload file to S3');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const { openFilePicker } = useFilePicker({
    accept: 'image/*,video/*',
    onFilesSuccessfullySelected: ({ plainFiles }: { plainFiles: File[] }) => {
      if (plainFiles && plainFiles.length > 0) {
        uploadToS3(plainFiles[0]);
      }
    },
  });

  const onClose = () => {
    onChangeActiveTool("select");
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
    return (bytes / 1024 / 1024 / 1024).toFixed(1) + ' GB';
  };

  const getFileIcon = (type: string) => {
    if (type === 'video') return <FileVideo className="size-4" />;
    if (type === 'template') return <FileText className="size-4" />;
    return <ImageIcon className="size-4" />;
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "images" ? "visible" : "hidden"
      )}
    >
      <ToolSidebarHeader title="Media Library" description="Upload images and videos to S3" />

      {/* S3 Configuration Check */}
      {s3Configured === false && (
        <div className="p-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {errorMessage}
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Upload Button */}
      <div className="p-4 border-b">
        <Button
          onClick={openFilePicker}
          className="w-full"
          disabled={uploading || !s3Configured}
        >
          {uploading ? (
            <>
              <Loader2 className="size-4 mr-2 animate-spin" />
              Uploading... {uploadProgress}%
            </>
          ) : (
            <>
              <Upload className="size-4 mr-2" />
              Upload Media
            </>
          )}
        </Button>

        {/* Upload Progress Bar */}
        {uploading && uploadProgress > 0 && (
          <Progress value={uploadProgress} className="mt-2" />
        )}

        {/* Error Message */}
        {errorMessage && !s3Configured && (
          <p className="text-sm text-destructive mt-2">{errorMessage}</p>
        )}
      </div>

      {/* File List */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          {s3Files.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-medium mb-3">S3 Media Files</p>
              <div className="grid grid-cols-2 gap-2">
                {s3Files.map((file) => {
                  const dragProps = file.type === 'image' ? getDraggableProps({
                    type: "image",
                    payload: { url: file.url, name: file.originalName }
                  }) : {};

                  return (
                    <div key={file.key} className="relative group">
                      {file.type === 'image' ? (
                        <button
                          onClick={() => editor?.addImage(file.url)}
                          className="w-full aspect-square rounded-lg overflow-hidden border hover:border-primary transition-colors relative"
                          {...dragProps}
                        >
                          <img
                            src={file.url}
                            alt={file.originalName}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                            <GripVertical className="text-white size-4" />
                            <p className="text-white text-[10px]">Drag to canvas</p>
                            <ImageIcon className="text-white size-6" />
                          </div>
                        </button>
                      ) : (
                        <div className="w-full aspect-square rounded-lg border bg-muted flex flex-col items-center justify-center p-2 hover:border-primary transition-colors">
                          {getFileIcon(file.type)}
                          <p className="text-xs mt-2 text-center truncate w-full">
                            {file.originalName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatFileSize(file.size)}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8">
              {s3Configured ? (
                <>
                  <ImageIcon className="size-12 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground text-center">
                    No files uploaded yet.
                    <br />
                    Click &quot;Upload Media&quot; to add files to S3.
                  </p>
                </>
              ) : (
                <>
                  <AlertCircle className="size-12 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground text-center">
                    S3 is not configured.
                    <br />
                    Please set up AWS S3 credentials.
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      </ScrollArea>

      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};