import { Minimize, ZoomIn, ZoomOut, RotateCcw, RotateCw, RefreshCw } from "lucide-react";
import { useEffect, useRef } from "react";

import { Editor } from "@/features/editor/types";

import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";

interface FooterProps {
  editor: Editor | undefined;
  univerZoom: number;
  onUniverZoomChange: (zoom: number) => void;
};

export const Footer = ({ editor, univerZoom, onUniverZoomChange }: FooterProps) => {
  const lastSelectedObjectRef = useRef<fabric.Object | null>(null);

  // Track last selected object
  useEffect(() => {
    if (!editor?.canvas) return;

    // Check if canvas is a real Fabric Canvas instance (not just an empty object)
    if (typeof editor.canvas.on !== 'function') return;

    const handleSelection = (e: any) => {
      if (e.selected && e.selected.length > 0) {
        lastSelectedObjectRef.current = e.selected[0];
      } else if (e.target) {
        lastSelectedObjectRef.current = e.target;
      }
    };

    editor.canvas.on('selection:created', handleSelection);
    editor.canvas.on('selection:updated', handleSelection);

    return () => {
      editor.canvas.off('selection:created', handleSelection);
      editor.canvas.off('selection:updated', handleSelection);
    };
  }, [editor]);

  // Get the target object to rotate
  const getTargetObject = () => {
    // Check if canvas is a real Fabric Canvas instance
    if (!editor?.canvas || typeof editor.canvas.getActiveObject !== 'function') {
      return null;
    }

    const activeObject = editor.canvas.getActiveObject();
    if (activeObject) {
      lastSelectedObjectRef.current = activeObject;
      return activeObject;
    }

    // Use last selected object
    if (lastSelectedObjectRef.current) {
      return lastSelectedObjectRef.current;
    }

    return null;
  };

  const handleRotateLeft = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const targetObject = getTargetObject();
    if (!targetObject || !editor?.canvas) return;

    // Check if canvas has required methods
    if (typeof editor.canvas.setActiveObject !== 'function') return;

    const currentAngle = targetObject.angle || 0;
    targetObject.rotate(currentAngle - 1); // 1도씩 회전
    targetObject.setCoords();
    editor.canvas.setActiveObject(targetObject);
    editor.canvas.fire('object:modified', { target: targetObject });
    editor.canvas.requestRenderAll();
  };

  const handleRotateRight = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const targetObject = getTargetObject();
    if (!targetObject) return;

    const currentAngle = targetObject.angle || 0;
    targetObject.rotate(currentAngle + 1); // 1도씩 회전
    targetObject.setCoords();
    editor?.canvas.setActiveObject(targetObject);
    editor?.canvas.fire('object:modified', { target: targetObject });
    editor?.canvas.requestRenderAll();
  };

  const handleReset = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const targetObject = getTargetObject();
    if (!targetObject) return;

    // Reset rotation to 0
    targetObject.rotate(0);

    // Reset scale to original (1:1)
    targetObject.scaleX = 1;
    targetObject.scaleY = 1;

    targetObject.setCoords();
    editor?.canvas.setActiveObject(targetObject);
    editor?.canvas.fire('object:modified', { target: targetObject });
    editor?.canvas.requestRenderAll();
  };

  return (
    <footer className="h-[52px] border-t bg-white w-full flex items-center overflow-x-auto z-[49] p-2 gap-x-1 shrink-0 px-4 flex-row-reverse">
      <Hint label="Reset Excel zoom" side="top" sideOffset={10}>
        <Button
          onClick={() => onUniverZoomChange(1.0)}
          size="icon"
          variant="ghost"
          className="h-full"
        >
          <Minimize className="size-4" />
        </Button>
      </Hint>
      <Hint label="Zoom in Excel" side="top" sideOffset={10}>
        <Button
          onClick={() => onUniverZoomChange(Math.min(univerZoom + 0.1, 3.0))}
          size="icon"
          variant="ghost"
          className="h-full"
        >
          <ZoomIn className="size-4" />
        </Button>
      </Hint>
      <Hint label="Zoom out Excel" side="top" sideOffset={10}>
        <Button
          onClick={() => onUniverZoomChange(Math.max(univerZoom - 0.1, 0.1))}
          size="icon"
          variant="ghost"
          className="h-full"
        >
          <ZoomOut className="size-4" />
        </Button>
      </Hint>

      {/* Canvas rotation controls - only show when Canvas is available */}
      {editor?.canvas && typeof editor.canvas.on === 'function' && (
        <>
          {/* Separator */}
          <div className="w-px h-6 bg-gray-200 mx-2" />

          <Hint label="Reset size & rotation" side="top" sideOffset={10}>
            <Button
              onClick={handleReset}
              onMouseDown={(e) => e.preventDefault()}
              size="icon"
              variant="ghost"
              className="h-full"
            >
              <RefreshCw className="size-4" />
            </Button>
          </Hint>
          <Hint label="Rotate right 1°" side="top" sideOffset={10}>
            <Button
              onClick={handleRotateRight}
              onMouseDown={(e) => e.preventDefault()}
              size="icon"
              variant="ghost"
              className="h-full"
            >
              <RotateCw className="size-4" />
            </Button>
          </Hint>
          <Hint label="Rotate left 1°" side="top" sideOffset={10}>
            <Button
              onClick={handleRotateLeft}
              onMouseDown={(e) => e.preventDefault()}
              size="icon"
              variant="ghost"
              className="h-full"
            >
              <RotateCcw className="size-4" />
            </Button>
          </Hint>
        </>
      )}
    </footer>
  );
};
