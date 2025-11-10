"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Loader2, Trash2, Download, Eye } from "lucide-react";
import {
  TemplateMetadata,
  getTemplates,
  deleteTemplate,
} from "@/lib/template-service";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface TemplateGalleryProps {
  onSelect?: (templateId: string) => void;
  selectable?: boolean;
  deletable?: boolean;
  columns?: 2 | 3 | 4;
  className?: string;
}

export function TemplateGallery({
  onSelect,
  selectable = true,
  deletable = true,
  columns = 3,
  className,
}: TemplateGalleryProps) {
  const [templates, setTemplates] = useState<TemplateMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<TemplateMetadata | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { toast } = useToast();

  // 템플릿 로드
  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const data = await getTemplates();
      setTemplates(data);
    } catch (error) {
      console.error("Failed to load templates:", error);
      toast({
        title: "Error",
        description: "Failed to load templates",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();

    const isDefault = templates.find((t) => t.id === id)?.metadata?.isDefault === "true";
    if (isDefault) {
      toast({
        title: "Cannot delete",
        description: "Default templates cannot be deleted",
        variant: "destructive",
      });
      return;
    }

    setDeletingId(id);
    try {
      const result = await deleteTemplate(id);
      if (result.success) {
        setTemplates((prev) => prev.filter((t) => t.id !== id));
        toast({
          title: "Success",
          description: "Template deleted successfully",
        });
      } else {
        throw new Error(result.error);
      }
    } catch (error: any) {
      console.error("Failed to delete template:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete template",
        variant: "destructive",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleSelect = (id: string) => {
    if (selectable && onSelect) {
      onSelect(id);
    }
  };

  const handlePreview = (template: TemplateMetadata, e: React.MouseEvent) => {
    e.stopPropagation();
    setPreviewTemplate(template);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (templates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-sm text-muted-foreground">No templates found</p>
        <p className="text-xs text-muted-foreground mt-1">
          Create your first template to see it here
        </p>
      </div>
    );
  }

  return (
    <>
      <div
        className={cn(
          "grid gap-4",
          {
            "grid-cols-2": columns === 2,
            "grid-cols-3": columns === 3,
            "grid-cols-4": columns === 4,
          },
          className
        )}
      >
        {templates.map((template) => {
          const isDefault = template.metadata?.isDefault === "true";
          const isDeleting = deletingId === template.id;

          return (
            <div
              key={template.id}
              className={cn(
                "group relative rounded-lg border bg-card overflow-hidden transition-all",
                "hover:shadow-lg hover:border-primary cursor-pointer",
                selectable && "hover:scale-105"
              )}
              onMouseEnter={() => setHoveredId(template.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => handleSelect(template.id)}
            >
              {/* 썸네일 */}
              <div className="relative aspect-[4/3] bg-muted">
                {template.thumbnailUrl ? (
                  <Image
                    src={template.thumbnailUrl}
                    alt={template.metadata?.name || "Template"}
                    fill
                    className="object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    <span className="text-sm">No preview</span>
                  </div>
                )}

                {/* 호버 오버레이 */}
                {hoveredId === template.id && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center gap-2 transition-opacity">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={(e) => handlePreview(template, e)}
                      className="gap-1"
                    >
                      <Eye className="size-4" />
                      Preview
                    </Button>
                    {deletable && !isDefault && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={(e) => handleDelete(template.id, e)}
                        disabled={isDeleting}
                        className="gap-1"
                      >
                        {isDeleting ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Trash2 className="size-4" />
                        )}
                        Delete
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {/* 메타데이터 */}
              <div className="p-3">
                <p className="text-sm font-medium truncate">
                  {template.metadata?.name || "Untitled"}
                </p>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-muted-foreground">
                    {template.metadata?.width || "?"} × {template.metadata?.height || "?"}
                  </p>
                  {isDefault && (
                    <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">
                      Default
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 미리보기 모달 */}
      <Dialog
        open={!!previewTemplate}
        onOpenChange={(open) => !open && setPreviewTemplate(null)}
      >
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {previewTemplate?.metadata?.name || "Template Preview"}
            </DialogTitle>
            <DialogDescription>
              Size: {previewTemplate?.metadata?.width || "?"} × {previewTemplate?.metadata?.height || "?"}
            </DialogDescription>
          </DialogHeader>
          <div className="relative w-full aspect-[4/3] bg-muted rounded-lg overflow-hidden">
            {previewTemplate?.thumbnailUrl && (
              <Image
                src={previewTemplate.thumbnailUrl}
                alt="Preview"
                fill
                className="object-contain"
              />
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPreviewTemplate(null)}>
              Close
            </Button>
            {selectable && onSelect && (
              <Button
                onClick={() => {
                  if (previewTemplate) {
                    handleSelect(previewTemplate.id);
                    setPreviewTemplate(null);
                  }
                }}
              >
                <Download className="size-4 mr-2" />
                Use Template
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
