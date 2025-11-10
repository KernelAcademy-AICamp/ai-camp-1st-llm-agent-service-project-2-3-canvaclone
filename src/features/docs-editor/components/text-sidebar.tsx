"use client";

import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import type { DocsActiveTool } from "@/features/docs-editor/types";
import { Button } from "@/components/ui/button";

interface TextSidebarProps {
  activeTool: DocsActiveTool;
  onChangeActiveTool: (tool: DocsActiveTool) => void;
}

export const TextSidebar = ({
  activeTool,
  onChangeActiveTool,
}: TextSidebarProps) => {
  const onClose = () => {
    onChangeActiveTool("select");
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "text" ? "visible" : "hidden"
      )}
    >
      <ToolSidebarHeader
        title="Text Formatting"
        description="Customize text appearance"
      />
      <ScrollArea>
        <div className="p-4 space-y-4">
          <div>
            <p className="text-sm font-medium mb-2">Font Styles</p>
            <div className="space-y-2">
              <Button variant="outline" className="w-full justify-start">
                Heading 1
              </Button>
              <Button variant="outline" className="w-full justify-start">
                Heading 2
              </Button>
              <Button variant="outline" className="w-full justify-start">
                Normal Text
              </Button>
            </div>
          </div>
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
