"use client";

import { MousePointer2, Image, Square, Type, Filter, Crop, Pen } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/hint";

interface ImageToolbarProps {
  activeTool: "select" | "images" | "shapes" | "text" | "filter" | "crop" | "draw";
  onToolChange: (tool: "select" | "images" | "shapes" | "text" | "filter" | "crop" | "draw") => void;
}

export const ImageToolbar = ({ activeTool, onToolChange }: ImageToolbarProps) => {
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
      description: "Add image",
    },
    {
      id: "shapes" as const,
      icon: Square,
      label: "Shape",
      description: "Add shape",
    },
    {
      id: "text" as const,
      icon: Type,
      label: "Text",
      description: "Add text",
    },
    {
      id: "filter" as const,
      icon: Filter,
      label: "Filter",
      description: "Apply filters",
    },
    {
      id: "crop" as const,
      icon: Crop,
      label: "Crop",
      description: "Crop image",
    },
    {
      id: "draw" as const,
      icon: Pen,
      label: "Draw",
      description: "Draw on image",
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
          Image Editor
        </p>
      </div>
    </aside>
  );
};
