import { useState, useEffect, useRef } from "react";
import { IoTriangle } from "react-icons/io5";
import { FaDiamond } from "react-icons/fa6";
import { FaCircle, FaSquare, FaSquareFull } from "react-icons/fa";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ShapeTool } from "@/features/editor/components/shape-tool";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { PreviewConfig } from "@/features/editor/shared/hooks/use-fabric-preview";

import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ShapeConfig {
  shapeType: string;
  size: { width: number; height: number };
}

interface ShapeSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
  onShapeSelect: (config: PreviewConfig) => void;
  isPreviewActive: boolean;
  cancelPreview: () => void;
};

export const ShapeSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
  onShapeSelect,
  isPreviewActive,
  cancelPreview,
}: ShapeSidebarProps) => {
  // Track currently hovered shape - use ref to avoid re-renders
  const hoveredShapeRef = useRef<ShapeConfig | null>(null);
  const previousPreviewActive = useRef(isPreviewActive);

  const onClose = () => {
    onChangeActiveTool("select");
  };

  // Auto-restart preview when it becomes inactive while hovering
  useEffect(() => {
    // Detect when preview goes from active → inactive
    if (previousPreviewActive.current === true && isPreviewActive === false) {
      console.log("🔄 Preview became inactive");

      // If mouse is still hovering over a shape, restart preview
      if (hoveredShapeRef.current) {
        console.log("🔄 Auto-restarting preview for:", hoveredShapeRef.current.shapeType);

        // Small delay to ensure cleanup is complete
        setTimeout(() => {
          if (hoveredShapeRef.current) {
            const config: PreviewConfig = {
              type: "shape",
              data: { shapeType: hoveredShapeRef.current.shapeType },
              size: hoveredShapeRef.current.size,
              opacity: 0.5,
            };
            onShapeSelect(config);
          }
        }, 50);
      }
    }

    previousPreviewActive.current = isPreviewActive;
  }, [isPreviewActive, onShapeSelect]);

  // NEW FLOW: Handle mouse enter on shape button
  const handleShapeMouseEnter = (shapeType: string, size?: { width: number; height: number }) => {
    const shapeConfig: ShapeConfig = {
      shapeType,
      size: size || { width: 100, height: 100 },
    };

    // Update hovered shape (use ref to avoid re-renders)
    hoveredShapeRef.current = shapeConfig;

    // Don't start preview if already active
    if (isPreviewActive) {
      console.log("⏭️ Preview already active - saving hover state");
      return;
    }

    console.log("🎯 Mouse entered shape:", shapeType);

    const config: PreviewConfig = {
      type: "shape",
      data: { shapeType },
      size: shapeConfig.size,
      opacity: 0.5,
    };

    console.log("🚀 Starting preview on hover:", config);
    onShapeSelect(config);  // This will call startPreview
  };

  // NEW FLOW: Handle mouse leave from shape button
  const handleShapeMouseLeave = () => {
    // Clear hovered shape (use ref to avoid re-renders)
    hoveredShapeRef.current = null;

    // Don't cancel if preview is active
    if (isPreviewActive) {
      console.log("⏭️ Preview already active - ignoring leave");
      return;
    }

    console.log("👋 Mouse left shape - canceling setup");
    cancelPreview();  // Remove event listeners
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "shapes" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title="Shapes"
        description="Add shapes to your canvas"
      />
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-3 gap-4 p-4">
          <ShapeTool
            onMouseEnter={() => handleShapeMouseEnter("circle", { width: 100, height: 100 })}
            onMouseLeave={handleShapeMouseLeave}
            icon={FaCircle}
          />
          <ShapeTool
            onMouseEnter={() => handleShapeMouseEnter("softRectangle", { width: 100, height: 100 })}
            onMouseLeave={handleShapeMouseLeave}
            icon={FaSquare}
          />
          <ShapeTool
            onMouseEnter={() => handleShapeMouseEnter("rectangle", { width: 100, height: 100 })}
            onMouseLeave={handleShapeMouseLeave}
            icon={FaSquareFull}
          />
          <ShapeTool
            onMouseEnter={() => handleShapeMouseEnter("triangle", { width: 100, height: 100 })}
            onMouseLeave={handleShapeMouseLeave}
            icon={IoTriangle}
          />
          <ShapeTool
            onMouseEnter={() => handleShapeMouseEnter("inverseTriangle", { width: 100, height: 100 })}
            onMouseLeave={handleShapeMouseLeave}
            icon={IoTriangle}
            iconClassName="rotate-180"
          />
          <ShapeTool
            onMouseEnter={() => handleShapeMouseEnter("diamond", { width: 100, height: 100 })}
            onMouseLeave={handleShapeMouseLeave}
            icon={FaDiamond}
          />
        </div>
      </div>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
