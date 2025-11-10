"use client";

import { MousePointer2, Image, Square, Video, Pen } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/hint";

interface PPTToolbarProps {
  activeTool: "select" | "images" | "shapes" | "video" | "draw";
  onToolChange: (tool: "select" | "images" | "shapes" | "video" | "draw") => void;
}

export const PPTToolbar = ({ activeTool, onToolChange }: PPTToolbarProps) => {
  const tools = [
    {
      id: "select" as const,
      icon: MousePointer2,
      label: "Select",
      description: "Select and move objects",
    },
    {
      id: "images" as const,
      icon: Image,
      label: "Image",
      description: "Add image to slide",
    },
    {
      id: "shapes" as const,
      icon: Square,
      label: "Shape",
      description: "Add shape to slide",
    },
    {
      id: "video" as const,
      icon: Video,
      label: "Video",
      description: "Add video to slide (PPT only)",
    },
    {
      id: "draw" as const,
      icon: Pen,
      label: "Draw",
      description: "Draw directly on slide",
    },
  ];

  return (
    <aside className="w-[80px] border-r bg-white flex flex-col items-center py-4 gap-y-2">
      {tools.map((tool) => {
        const Icon = tool.icon;
        const isActive = activeTool === tool.id;

        return (
          <Hint key={tool.id} label={tool.label} side="right" sideOffset={10}>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "w-12 h-12 rounded-md transition-colors",
                isActive && "bg-blue-100 text-blue-600 hover:bg-blue-200"
              )}
              onClick={() => onToolChange(tool.id)}
            >
              <Icon className="w-6 h-6" />
            </Button>
          </Hint>
        );
      })}

      <div className="mt-auto pt-4 border-t w-full" />

      {/* Info section */}
      <div className="text-center px-2">
        <p className="text-[10px] text-gray-400 leading-tight">
          PPT Editor
        </p>
      </div>
    </aside>
  );
};
