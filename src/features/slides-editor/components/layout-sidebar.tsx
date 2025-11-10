"use client";

import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import type { ActiveTool } from "@/features/editor/types";
import { Button } from "@/components/ui/button";

interface LayoutSidebarProps {
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const LayoutSidebar = ({
  activeTool,
  onChangeActiveTool,
}: LayoutSidebarProps) => {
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
      <ToolSidebarHeader
        title="Slide Layouts"
        description="Choose a layout for your slide"
      />
      <ScrollArea>
        <div className="p-4 space-y-4">
          <div>
            <p className="text-sm font-medium mb-2">Standard Layouts</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="h-20 flex flex-col">
                <div className="text-xs">Title Slide</div>
              </Button>
              <Button variant="outline" className="h-20 flex flex-col">
                <div className="text-xs">Title + Content</div>
              </Button>
              <Button variant="outline" className="h-20 flex flex-col">
                <div className="text-xs">Two Columns</div>
              </Button>
              <Button variant="outline" className="h-20 flex flex-col">
                <div className="text-xs">Blank</div>
              </Button>
            </div>
          </div>
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
