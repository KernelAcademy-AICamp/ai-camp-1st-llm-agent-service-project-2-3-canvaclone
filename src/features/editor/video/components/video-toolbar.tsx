"use client";

import { MousePointer2, Image, Type, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/hint";

interface VideoToolbarProps {
  activeTool: "select" | "images" | "text" | "shapes";
  onToolChange: (tool: "select" | "images" | "text" | "shapes") => void;
}

export const VideoToolbar = ({ activeTool, onToolChange }: VideoToolbarProps) => {
  const tools = [
    {
      id: "select" as const,
      icon: MousePointer2,
      label: "Select",
      description: "Select and move overlays",
    },
    {
      id: "images" as const,
      icon: Image,
      label: "Image",
      description: "Add image overlay",
    },
    {
      id: "text" as const,
      icon: Type,
      label: "Text",
      description: "Add text overlay",
    },
    {
      id: "shapes" as const,
      icon: Square,
      label: "Shape",
      description: "Add shape overlay",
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
          Video Editor
        </p>
      </div>
    </aside>
  );
};
