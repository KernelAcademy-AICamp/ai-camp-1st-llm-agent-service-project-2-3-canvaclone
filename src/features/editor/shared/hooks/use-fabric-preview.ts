import React, { useCallback, useRef, useState } from "react";

// Dynamically import fabric to avoid SSR issues
let fabric: any = null;
if (typeof window !== "undefined") {
  fabric = require("fabric").fabric;
}

export type PreviewType = "image" | "shape" | "text" | "video" | "chart" | "table";

export interface PreviewConfig {
  type: PreviewType;
  data?: any; // Additional data for preview (e.g., image URL, shape type)
  size?: { width: number; height: number };
  opacity?: number;
}

export interface PreviewPosition {
  x: number;
  y: number;
}

export interface UseFabricPreviewProps {
  canvas: fabric.Canvas | null; // fabric.Canvas instance (or null if not initialized)
  onComplete: (position: PreviewPosition, config: PreviewConfig) => void;
}

export const useFabricPreview = ({
  canvas: canvasInstance,
  onComplete,
}: UseFabricPreviewProps) => {
  const [isPreviewActive, setIsPreviewActive] = useState(false);
  const [canvasEventsAttached, setCanvasEventsAttached] = useState({
    mouseMove: false,
    mouseDown: false,
    mouseUp: false,
  });
  const previewObjectRef = useRef<any | null>(null); // fabric.Object
  const currentConfigRef = useRef<PreviewConfig | null>(null);
  const lastMouseMoveTimeRef = useRef<number>(0);
  const isPreviewActiveRef = useRef(false); // Synchronous tracking

  const createPreviewObject = useCallback(
    (position: PreviewPosition, config: PreviewConfig): any | null => { // fabric.Object
      const canvas = canvasInstance;
      if (!canvas || !fabric) return null;

      const { type, data, size = { width: 200, height: 150 }, opacity = 0.5 } = config;

      let previewObj: any | null = null; // fabric.Object

      switch (type) {
        case "image":
          if (data?.url) {
            fabric.Image.fromURL(data.url, (img: any) => {
              img.set({
                left: position.x,
                top: position.y,
                scaleX: size.width / (img.width || 1),
                scaleY: size.height / (img.height || 1),
                opacity,
                selectable: false,
                evented: false,
              });
              canvas.add(img);
              canvas.renderAll();
              previewObjectRef.current = img;
            });
          } else {
            // Placeholder rectangle for image
            previewObj = new fabric.Rect({
              left: position.x,
              top: position.y,
              width: size.width,
              height: size.height,
              fill: "rgba(100, 150, 200, 0.3)",
              stroke: "#4A90E2",
              strokeWidth: 2,
              opacity,
              selectable: false,
              evented: false,
            });
          }
          break;

        case "shape":
          const shapeType = data?.shapeType || "rectangle";
          if (shapeType === "rectangle") {
            previewObj = new fabric.Rect({
              left: position.x,
              top: position.y,
              width: size.width || 100,
              height: size.height || 100,
              fill: "rgba(255, 100, 100, 0.3)",
              stroke: "#ff0000",
              strokeWidth: 2,
              opacity,
              selectable: false,
              evented: false,
            });
          } else if (shapeType === "circle") {
            previewObj = new fabric.Circle({
              left: position.x,
              top: position.y,
              radius: (size.width || 100) / 2,
              fill: "rgba(100, 255, 100, 0.3)",
              stroke: "#00ff00",
              strokeWidth: 2,
              opacity,
              selectable: false,
              evented: false,
            });
          }
          break;

        case "text":
          previewObj = new fabric.Textbox(data?.text || "Text", {
            left: position.x,
            top: position.y,
            width: size.width || 200,
            fontSize: data?.fontSize || 24,
            fill: data?.color || "#000000",
            opacity,
            selectable: false,
            evented: false,
          });
          break;

        case "video":
        case "chart":
        case "table":
          // Generic placeholder for complex types
          previewObj = new fabric.Rect({
            left: position.x,
            top: position.y,
            width: size.width || 300,
            height: size.height || 200,
            fill: "rgba(150, 100, 200, 0.3)",
            stroke: "#9966cc",
            strokeWidth: 2,
            strokeDashArray: [5, 5],
            opacity,
            selectable: false,
            evented: false,
          });

          // Add type label
          const label = new fabric.Text(type.toUpperCase(), {
            left: position.x + (size.width || 300) / 2 - 30,
            top: position.y + (size.height || 200) / 2 - 10,
            fontSize: 20,
            fill: "#9966cc",
            opacity: opacity + 0.2,
            selectable: false,
            evented: false,
          });
          canvas.add(label);
          break;
      }

      return previewObj;
    },
    [canvasInstance]
  );

  const startPreview = useCallback(
    (config: PreviewConfig) => {
      const canvas = canvasInstance;

      console.log("🔔 startPreview called!", {
        hasCanvas: !!canvas,
        isPreviewActiveRef: isPreviewActiveRef.current,
        config
      });

      if (!canvas) {
        console.error("❌ Canvas is not available! Cannot start preview. Check if editor is initialized.");
        return;
      }

      // CRITICAL: If preview already active, clean it up first (synchronously using Ref!)
      // This handles the case where user clicks multiple shapes in quick succession
      if (isPreviewActiveRef.current) {
        console.warn("⚠️ Preview already active! Cleaning up before starting new one.");

        // Clean up existing preview object
        if (previewObjectRef.current) {
          canvas.remove(previewObjectRef.current);
          previewObjectRef.current = null;
          canvas.renderAll();
        }

        // Remove existing event listeners
        canvas.off("mouse:move");
        canvas.off("mouse:down");
        canvas.off("mouse:up");

        // Reset states
        isPreviewActiveRef.current = false;
        setIsPreviewActive(false);
        setCanvasEventsAttached({
          mouseMove: false,
          mouseDown: false,
          mouseUp: false,
        });
        currentConfigRef.current = null;

        console.log("✅ Previous preview cleaned up");
      }

      console.log("🎬 Starting preview mode...", config);

      currentConfigRef.current = config;
      isPreviewActiveRef.current = true; // Set Ref first (synchronous!)
      setIsPreviewActive(true);

      // CRITICAL: Create preview IMMEDIATELY at current mouse position
      // Get current global mouse position and convert to canvas coordinates
      const getCanvasMousePosition = () => {
        const canvasElement = canvas.getElement();
        const rect = canvasElement.getBoundingClientRect();

        // Use last known mouse position from window
        const globalX = (window as any).lastMouseX || window.innerWidth / 2;
        const globalY = (window as any).lastMouseY || window.innerHeight / 2;

        // Convert to canvas coordinates
        const x = globalX - rect.left;
        const y = globalY - rect.top;

        return { x, y };
      };

      const initialPosition = getCanvasMousePosition();
      console.log("🎨 Creating preview at current mouse position:", initialPosition);

      const initialPreviewObj = createPreviewObject(initialPosition, config);
      if (initialPreviewObj) {
        canvas.add(initialPreviewObj);
        previewObjectRef.current = initialPreviewObj;
        canvas.renderAll();
        console.log("✅ Preview object created immediately");
      }

      const handleMouseMove = (e: fabric.IEvent) => {
        const pointer = canvas.getPointer(e.e as MouseEvent);

        // Update preview position to follow mouse
        if (previewObjectRef.current) {
          lastMouseMoveTimeRef.current = Date.now();
          previewObjectRef.current.set({
            left: pointer.x,
            top: pointer.y,
          });
          canvas.renderAll();
        }
      };

      const handleMouseDown = (e: fabric.IEvent) => {
        // Mouse down during preview - just tracking
        console.log("🖱️ Mouse down during preview");
      };

      const handleMouseUp = (e: fabric.IEvent) => {
        console.log("🖱️ Mouse up detected - creating actual object");

        const pointer = canvas.getPointer(e.e as MouseEvent);
        const finalPosition = { x: pointer.x, y: pointer.y };

        // Clean up preview
        if (previewObjectRef.current) {
          canvas.remove(previewObjectRef.current);
          previewObjectRef.current = null;
          canvas.renderAll();
          console.log("🗑️ Preview object removed");
        }

        // Remove event listeners
        canvas.off("mouse:move", handleMouseMove);
        canvas.off("mouse:down", handleMouseDown);
        canvas.off("mouse:up", handleMouseUp);

        isPreviewActiveRef.current = false; // Update Ref first (synchronous!)
        setIsPreviewActive(false);
        setCanvasEventsAttached({
          mouseMove: false,
          mouseDown: false,
          mouseUp: false,
        });
        console.log("🏁 Preview mode ended");

        // Call completion callback
        if (currentConfigRef.current) {
          console.log("📞 Calling onComplete with position:", finalPosition);
          onComplete(finalPosition, currentConfigRef.current);
          currentConfigRef.current = null;
        }
      };

      // Attach event listeners
      canvas.on("mouse:move", handleMouseMove);
      canvas.on("mouse:down", handleMouseDown);
      canvas.on("mouse:up", handleMouseUp);

      // Update state to reflect event listeners are attached
      setCanvasEventsAttached({
        mouseMove: true,
        mouseDown: true,
        mouseUp: true,
      });

      console.log("✅ Event listeners attached - preview following mouse");
    },
    [canvasInstance, createPreviewObject, onComplete]
  );

  const cancelPreview = useCallback(() => {
    const canvas = canvasInstance;
    if (!canvas) return;

    // Remove preview object
    if (previewObjectRef.current) {
      canvas.remove(previewObjectRef.current);
      previewObjectRef.current = null;
      canvas.renderAll();
    }

    // Remove all event listeners
    canvas.off("mouse:down");
    canvas.off("mouse:move");
    canvas.off("mouse:up");

    isPreviewActiveRef.current = false; // Update Ref first (synchronous!)
    setIsPreviewActive(false);
    setCanvasEventsAttached({
      mouseMove: false,
      mouseDown: false,
      mouseUp: false,
    });
    currentConfigRef.current = null;
  }, [canvasInstance]);

  return {
    startPreview,
    cancelPreview,
    isPreviewActive,
    canvasEventsAttached,
    lastMouseMoveTime: lastMouseMoveTimeRef.current,
  };
};
