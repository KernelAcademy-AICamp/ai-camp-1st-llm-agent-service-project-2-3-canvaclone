"use client";

import { fabric } from "fabric";
import { useCallback, useEffect, useRef, useState } from "react";

import { Navbar } from "@/features/editor/shared/components/navbar";
import { Footer } from "@/features/editor/shared/components/footer";
import { useFabricPreview, type PreviewConfig, type PreviewPosition } from "@/features/editor/shared/hooks/use-fabric-preview";
import { TuiImageEditorWrapper } from "@/features/image-editor/components/tui-image-editor-wrapper";
import { ImageToolbar } from "./image-toolbar";

interface ImageEditorProps {
  projectId: string;
}

export const ImageEditor = ({ projectId }: ImageEditorProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const tuiEditorRef = useRef<any>(null);

  const [activeTool, setActiveTool] = useState<"select" | "images" | "shapes" | "text" | "filter" | "crop" | "draw">("select");
  const [showTuiEditor, setShowTuiEditor] = useState(true);
  const [showCanvas, setShowCanvas] = useState(true);
  const [editorZoom, setEditorZoom] = useState(1.0);

  // Handle preview completion - create object in tui-image-editor
  const handlePreviewComplete = useCallback(
    (position: PreviewPosition, config: PreviewConfig) => {
      console.log("Preview completed at:", position, "Config:", config);

      if (!tuiEditorRef.current) return;

      // Map position from fabric canvas to tui-image-editor coordinates
      switch (config.type) {
        case "image":
          if (config.data?.url) {
            tuiEditorRef.current.addImageObject(config.data.url);
          }
          console.log("Adding image to tui-image-editor at", position);
          break;
        case "shape":
          // tui has shape tools
          console.log("Adding shape to tui-image-editor at", position);
          break;
        case "text":
          console.log("Adding text to tui-image-editor at", position);
          break;
        default:
          console.log("Adding", config.type, "to tui-image-editor at", position);
      }

      setActiveTool("select");
    },
    []
  );

  const { startPreview, cancelPreview, isPreviewActive } = useFabricPreview({
    canvas: fabricCanvasRef.current,
    onComplete: handlePreviewComplete,
  });

  // Initialize Fabric canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      controlsAboveOverlay: true,
      preserveObjectStacking: true,
      backgroundColor: "transparent",
      selection: activeTool === "select",
      perPixelTargetFind: true,
      targetFindTolerance: 5,
    });

    fabricCanvasRef.current = canvas;

    return () => {
      canvas.dispose();
      fabricCanvasRef.current = null;
    };
  }, []);

  // Handle tool changes
  const handleToolChange = useCallback(
    (tool: "select" | "images" | "shapes" | "text" | "filter" | "crop" | "draw") => {
      if (tool === activeTool) {
        setActiveTool("select");
        cancelPreview();
        return;
      }

      setActiveTool(tool);

      if (isPreviewActive) {
        cancelPreview();
      }

      // Handle tools that work directly with tui-image-editor
      if (tool === "filter" || tool === "crop" || tool === "draw") {
        // These tools work directly in tui-image-editor, no fabric preview needed
        if (tuiEditorRef.current) {
          // tui-image-editor has built-in UI for these
          console.log("Activating tui tool:", tool);
        }
        return;
      }

      // Start preview for tools that add objects
      if (tool === "images") {
        startPreview({
          type: "image",
          size: { width: 200, height: 150 },
          opacity: 0.5,
        });
      } else if (tool === "shapes") {
        startPreview({
          type: "shape",
          data: { shapeType: "rectangle" },
          size: { width: 100, height: 100 },
          opacity: 0.5,
        });
      } else if (tool === "text") {
        startPreview({
          type: "text",
          data: { text: "Text" },
          size: { width: 150, height: 50 },
          opacity: 0.5,
        });
      }
    },
    [activeTool, isPreviewActive, cancelPreview, startPreview]
  );

  // Handle tui-image-editor mount
  const handleTuiEditorMount = useCallback((editorInstance: any) => {
    tuiEditorRef.current = editorInstance;
    console.log("tui-image-editor mounted:", editorInstance);
  }, []);

  // Simple editor object for navbar/footer compatibility
  const editorObject = fabricCanvasRef.current
    ? {
        canvas: fabricCanvasRef.current,
        canUndo: () => false,
        canRedo: () => false,
        onUndo: () => {
          if (tuiEditorRef.current) {
            tuiEditorRef.current.undo();
          }
        },
        onRedo: () => {
          if (tuiEditorRef.current) {
            tuiEditorRef.current.redo();
          }
        },
        saveJson: () => {
          if (tuiEditorRef.current) {
            const dataURL = tuiEditorRef.current.toDataURL();
            const a = document.createElement("a");
            a.href = dataURL;
            a.download = `image-editor-${projectId}.png`;
            a.click();
          }
        },
        savePng: () => {
          if (tuiEditorRef.current) {
            const dataURL = tuiEditorRef.current.toDataURL();
            const a = document.createElement("a");
            a.href = dataURL;
            a.download = `image-editor-${projectId}.png`;
            a.click();
          }
        },
        saveJpg: () => {
          if (tuiEditorRef.current) {
            const dataURL = tuiEditorRef.current.toDataURL();
            const a = document.createElement("a");
            a.href = dataURL;
            a.download = `image-editor-${projectId}.jpg`;
            a.click();
          }
        },
        saveSvg: () => {
          if (fabricCanvasRef.current) {
            const svg = fabricCanvasRef.current.toSVG();
            const blob = new Blob([svg], { type: "image/svg+xml" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `image-editor-${projectId}.svg`;
            a.click();
            URL.revokeObjectURL(url);
          }
        },
        loadJson: () => {},
      }
    : undefined;

  return (
    <div className="h-full flex flex-col">
      <Navbar
        id={projectId}
        editor={editorObject as any}
        activeTool={activeTool as any}
        onChangeActiveTool={handleToolChange as any}
        showUniver={showTuiEditor}
        showCanvas={showCanvas}
        onToggleUniver={setShowTuiEditor}
        onToggleCanvas={setShowCanvas}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Left Toolbar */}
        <ImageToolbar activeTool={activeTool} onToolChange={handleToolChange} />

        {/* Main Editor Area */}
        <main className="flex-1 relative bg-gray-100">
          {/* Layer rendering based on visibility */}
          {(() => {
            // Case 1: Only Canvas visible
            if (showCanvas && !showTuiEditor) {
              return (
                <div
                  ref={containerRef}
                  className="absolute inset-0 w-full h-full"
                  style={{ zIndex: 1, pointerEvents: "auto" }}
                >
                  <canvas ref={canvasRef} />
                </div>
              );
            }

            // Case 2: Only tui-image-editor visible
            if (showTuiEditor && !showCanvas) {
              return (
                <div className="absolute inset-0 w-full h-full" style={{ zIndex: 1 }}>
                  <TuiImageEditorWrapper onMount={handleTuiEditorMount} />
                </div>
              );
            }

            // Case 3: Both visible - Canvas on top with smart routing
            if (showTuiEditor && showCanvas) {
              return (
                <>
                  {/* tui-image-editor layer - bottom */}
                  <div className="absolute inset-0 w-full h-full" style={{ zIndex: 1 }}>
                    <TuiImageEditorWrapper onMount={handleTuiEditorMount} />
                  </div>

                  {/* Canvas layer - top with preview */}
                  <div
                    ref={containerRef}
                    className="absolute inset-0 w-full h-full"
                    style={{
                      zIndex: 2,
                      pointerEvents: isPreviewActive ? "auto" : "none",
                    }}
                  >
                    <canvas ref={canvasRef} />
                  </div>
                </>
              );
            }

            // Case 4: Neither visible
            return (
              <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <p className="text-lg font-medium">No layers visible</p>
                  <p className="text-sm mt-2">Use the layer toggle to show Image Editor or Canvas</p>
                </div>
              </div>
            );
          })()}
        </main>
      </div>

      <Footer
        editor={editorObject as any}
        univerZoom={editorZoom}
        onUniverZoomChange={setEditorZoom}
      />
    </div>
  );
};
