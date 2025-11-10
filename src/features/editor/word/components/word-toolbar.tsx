"use client";

import { MousePointer2, Image, Square, Type, Table } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/hint";

interface WordToolbarProps {
  activeTool: "select" | "images" | "shapes" | "text" | "table";
  onToolChange: (tool: "select" | "images" | "shapes" | "text" | "table") => void;
}

export const WordToolbar = ({ activeTool, onToolChange }: WordToolbarProps) => {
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
      description: "Add image to document",
    },
    {
      id: "shapes" as const,
      icon: Square,
      label: "Shape",
      description: "Add shape to document",
    },
    {
      id: "text" as const,
      icon: Type,
      label: "Text",
      description: "Add text to document",
    },
    {
      id: "table" as const,
      icon: Table,
      label: "Table",
      description: "Add table to document",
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
          Word Editor
        </p>
      </div>
    </aside>
  );
};
