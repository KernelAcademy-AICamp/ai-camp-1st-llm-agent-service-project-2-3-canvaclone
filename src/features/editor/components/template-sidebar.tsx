import { useState, useEffect } from "react";
import Image from "next/image";
import { Loader, Save, Trash2, FileText, AlertCircle, GripVertical } from "lucide-react";

import {
  ActiveTool,
  Editor,
} from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import {
  getTemplates,
  getTemplate,
  createTemplate,
  deleteTemplate as deleteS3Template,
  generateThumbnail,
  TemplateMetadata,
} from "@/lib/template-service";

import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useConfirm } from "@/hooks/use-confirm";
import { useToast } from "@/hooks/use-toast";
import { useDragDrop } from "@/hooks/use-drag-drop";

interface TemplateSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const TemplateSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: TemplateSidebarProps) => {
  const [templates, setTemplates] = useState<TemplateMetadata[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [s3Configured, setS3Configured] = useState(true);
  const { toast } = useToast();
  const { getDraggableProps, isDragging } = useDragDrop();

  const [ConfirmDialog, confirm] = useConfirm(
    "Are you sure?",
    "You are about to replace the current project with this template."
  );

  const [DeleteDialog, confirmDelete] = useConfirm(
    "Delete Template?",
    "This action cannot be undone."
  );

  useEffect(() => {
    if (activeTool === "templates") {
      loadTemplates();
    }
  }, [activeTool]);

  useEffect(() => {
    // S3 설정 확인
    const checkS3 = () => {
      const hasConfig =
        process.env.NEXT_PUBLIC_AWS_S3_BUCKET_NAME &&
        process.env.NEXT_PUBLIC_AWS_REGION;
      setS3Configured(!!hasConfig);
    };
    checkS3();
  }, []);

  const loadTemplates = async () => {
    setIsLoading(true);
    try {
      const data = await getTemplates();
      setTemplates(data);
    } catch (error) {
      console.error("Failed to load templates:", error);
      toast({
        title: "Error",
        description: "Failed to load templates from S3",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const saveAsTemplate = async () => {
    if (!editor || !templateName.trim()) return;
    if (!s3Configured) {
      toast({
        title: "S3 Not Configured",
        description: "Please configure AWS S3 credentials to save templates",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const canvas = editor.canvas;

      // 썸네일 생성
      const thumbnailDataUrl = generateThumbnail(canvas, 300, 200);

      // 템플릿 생성
      const result = await createTemplate(
        {
          name: templateName,
          width: canvas.width || 900,
          height: canvas.height || 600,
          json: canvas.toJSON(),
        },
        thumbnailDataUrl
      );

      if (result.success) {
        toast({
          title: "Success",
          description: "Template saved successfully",
        });
        setTemplateName("");
        await loadTemplates();
      } else {
        throw new Error(result.error);
      }
    } catch (error: any) {
      console.error("Failed to save template:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save template",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (templateId: string) => {
    const template = templates.find((t) => t.id === templateId);
    if (template?.metadata?.isDefault === "true") {
      toast({
        title: "Cannot delete",
        description: "Default templates cannot be deleted",
        variant: "destructive",
      });
      return;
    }

    const ok = await confirmDelete();
    if (!ok) return;

    try {
      const result = await deleteS3Template(templateId);
      if (result.success) {
        setTemplates((prev) => prev.filter((t) => t.id !== templateId));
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
    }
  };

  const handleTemplateClick = async (templateId: string) => {
    if (!editor) return;

    const ok = await confirm();
    if (!ok) return;

    try {
      const template = await getTemplate(templateId);
      if (!template) {
        throw new Error("Template not found");
      }

      // Fabric JSON 로드
      await new Promise<void>((resolve) => {
        editor.canvas.loadFromJSON(template.json, () => {
          editor.canvas.renderAll();
          resolve();
        });
      });

      toast({
        title: "Success",
        description: "Template loaded successfully",
      });
    } catch (error: any) {
      console.error("Failed to load template:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to load template",
        variant: "destructive",
      });
    }
  };

  const onClose = () => {
    onChangeActiveTool("select");
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "templates" ? "visible" : "hidden"
      )}
    >
      <ConfirmDialog />
      <DeleteDialog />
      <ToolSidebarHeader
        title="Templates"
        description="Choose a template to start with"
      />

      {/* S3 설정 확인 */}
      {!s3Configured && (
        <div className="p-4 border-b bg-yellow-50">
          <div className="flex items-start gap-2">
            <AlertCircle className="size-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-yellow-800">
              <p className="font-medium mb-1">S3 not configured</p>
              <p>
                Configure AWS S3 credentials in .env.local to save and load templates
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Save as Template Section */}
      <div className="p-4 border-b">
        <p className="text-sm font-medium mb-2">Save Current as Template</p>
        <div className="flex gap-2">
          <Input
            placeholder="Template name..."
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            disabled={isSaving || !s3Configured}
          />
          <Button
            onClick={saveAsTemplate}
            disabled={!templateName.trim() || isSaving || !s3Configured}
            size="sm"
          >
            {isSaving ? (
              <Loader className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
          </Button>
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center flex-1">
          <Loader className="size-4 text-muted-foreground animate-spin" />
        </div>
      )}

      {!isLoading && (
        <ScrollArea className="flex-1">
          <div className="p-4">
            {templates.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <FileText className="size-12 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">No templates yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {s3Configured
                    ? "Save your current design as a template to get started"
                    : "Configure S3 to start using templates"}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {templates.map((template) => {
                  const isDefault = template.metadata?.isDefault === "true";
                  const dragProps = getDraggableProps({
                    type: "template",
                    payload: { id: template.id, metadata: template.metadata },
                  });

                  return (
                    <div
                      key={template.id}
                      className="relative group"
                      {...dragProps}
                    >
                      <button
                        onClick={() => handleTemplateClick(template.id)}
                        className={cn(
                          "relative w-full aspect-[4/3] hover:opacity-90 transition bg-muted rounded-sm overflow-hidden border",
                          isDragging && "opacity-50"
                        )}
                      >
                        {template.thumbnailUrl ? (
                          <Image
                            fill
                            src={template.thumbnailUrl}
                            alt={template.metadata?.name || "Template"}
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <p className="text-muted-foreground text-xs">
                              {template.metadata?.name || "Untitled"}
                            </p>
                          </div>
                        )}
                        <div className="opacity-0 group-hover:opacity-100 absolute inset-0 bg-black/50 flex flex-col items-center justify-center p-2">
                          <GripVertical className="size-5 text-white/70 mb-1" />
                          <p className="text-white text-xs font-medium text-center">
                            {template.metadata?.name || "Untitled"}
                          </p>
                          <p className="text-white/70 text-[10px] mt-1">
                            {template.metadata?.width || "?"} × {template.metadata?.height || "?"}
                          </p>
                          <p className="text-white/50 text-[9px] mt-2">
                            Drag to canvas
                          </p>
                        </div>
                      </button>
                      {!isDefault && (
                        <button
                          onClick={() => handleDelete(template.id)}
                          className="absolute top-1 right-1 p-1.5 bg-red-500 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      )}
                      {isDefault && (
                        <span className="absolute top-1 left-1 text-[10px] bg-primary/90 text-white px-2 py-0.5 rounded">
                          Default
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </ScrollArea>
      )}
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
