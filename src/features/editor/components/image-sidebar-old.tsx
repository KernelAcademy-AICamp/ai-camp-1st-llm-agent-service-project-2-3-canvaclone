import { Upload, Loader2, Image as ImageIcon, Trash2 } from "lucide-react";
import { useFilePicker } from "use-file-picker";
import { useState, useEffect } from "react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface UploadedImage {
  url: string;
  fileName: string;
  originalName: string;
  timestamp: number;
}

interface ImageSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const ImageSidebar = ({ editor, activeTool, onChangeActiveTool }: ImageSidebarProps) => {
  const [uploading, setUploading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [localImages, setLocalImages] = useState<UploadedImage[]>([]);

  // Load saved images from localStorage on mount
  useEffect(() => {
    const savedImages = localStorage.getItem('uploaded-images');
    if (savedImages) {
      try {
        const images = JSON.parse(savedImages);
        setLocalImages(images);
      } catch (error) {
        console.error('Failed to load saved images:', error);
      }
    }
  }, []);

  // Save images to localStorage whenever they change
  useEffect(() => {
    if (uploadedImages.length > 0) {
      const allImages = [...localImages, ...uploadedImages];
      const uniqueImages = allImages.filter((img, index, self) =>
        index === self.findIndex((t) => t.fileName === img.fileName)
      );
      localStorage.setItem('uploaded-images', JSON.stringify(uniqueImages));
      setLocalImages(uniqueImages);
    }
  }, [uploadedImages]);

  const uploadToS3 = async (file: File) => {
    try {
      setUploading(true);

      // Check file size (limit to 50MB for S3)
      const maxSize = 50 * 1024 * 1024; // 50MB
      if (file.size > maxSize) {
        alert('File size must be less than 50MB');
        return;
      }

      // First check if S3 is configured
      const checkResponse = await fetch('/api/s3/upload', {
        method: 'GET',
      });

      const checkData = await checkResponse.json();

      if (!checkData.configured) {
        console.warn('S3 not configured, falling back to local storage');
        // Fallback to local storage
        return uploadToLocalStorage(file);
      }

      // Upload to S3
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'images');

      const response = await fetch('/api/s3/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('S3 upload failed');
      }

      const data = await response.json();

      const uploadedImage: UploadedImage = {
        url: data.url,
        fileName: data.fileName,
        originalName: data.originalName,
        timestamp: Date.now()
      };

      setUploadedImages(prev => [...prev, uploadedImage]);

      // Add image to canvas
      editor?.addImage(data.url);

    } catch (error) {
      console.error('S3 upload error:', error);
      // Fallback to local storage
      uploadToLocalStorage(file);
    } finally {
      setUploading(false);
    }
  };

  const uploadToLocalStorage = (file: File) => {
    // Fallback: Convert to data URL locally
    const reader = new FileReader();
    reader.onload = (e) => {
      const imageUrl = e.target?.result as string;

      const uploadedImage: UploadedImage = {
        url: imageUrl,
        fileName: `local-${Date.now()}-${file.name}`,
        originalName: file.name,
        timestamp: Date.now()
      };

      setUploadedImages(prev => [...prev, uploadedImage]);

      // Add image to canvas
      editor?.addImage(imageUrl);
    };
    reader.readAsDataURL(file);
  };

  const { openFilePicker } = useFilePicker({
    accept: 'image/*',
    onFilesSuccessfullySelected: ({ plainFiles }: { plainFiles: File[] }) => {
      if (plainFiles && plainFiles.length > 0) {
        uploadToS3(plainFiles[0]);
      }
    },
  });

  // Load images from S3 on component mount
  useEffect(() => {
    const loadS3Images = async () => {
      try {
        const response = await fetch('/api/s3/list?prefix=images/&maxKeys=20');
        if (response.ok) {
          const data = await response.json();
          if (data.files && data.files.length > 0) {
            const s3Images = data.files.map((file: any) => ({
              url: file.url,
              fileName: file.fileName || file.key,
              originalName: file.fileName || file.key,
              timestamp: new Date(file.lastModified).getTime()
            }));
            // Merge with local images
            setLocalImages(prev => {
              const merged = [...s3Images, ...prev];
              // Remove duplicates based on fileName
              return merged.filter((img, index, self) =>
                index === self.findIndex(t => t.fileName === img.fileName)
              );
            });
          }
        }
      } catch (error) {
        console.error('Failed to load S3 images:', error);
      }
    };

    if (activeTool === 'images') {
      loadS3Images();
    }
  }, [activeTool]);

  const onClose = () => {
    onChangeActiveTool("select");
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "images" ? "visible" : "hidden"
      )}
    >
      <ToolSidebarHeader title="Images" description="Add images to your canvas" />
      <div className="p-4 border-b">
        <Button
          onClick={openFilePicker}
          className="w-full"
          disabled={uploading}
        >
          {uploading ? (
            <>
              <Loader2 className="size-4 mr-2 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="size-4 mr-2" />
              Upload Image
            </>
          )}
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4">
          {localImages.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-medium mb-3">Recent Uploads</p>
              <div className="grid grid-cols-2 gap-2">
                {localImages.map((image) => (
                  <button
                    key={image.fileName}
                    onClick={() => editor?.addImage(image.url)}
                    className="group relative aspect-square rounded-lg overflow-hidden border hover:border-primary transition-colors"
                  >
                    <img
                      src={image.url}
                      alt={image.originalName}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <ImageIcon className="text-white size-6" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground text-sm text-center">
              Click the button above to upload an image from your device.
              Images will be saved locally for reuse.
            </p>
          )}
        </div>
      </ScrollArea>

      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
