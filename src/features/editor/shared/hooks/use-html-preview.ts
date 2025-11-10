import { useCallback, useState, useRef } from "react";

export type PreviewType = "image" | "shape" | "text" | "video" | "chart" | "table";

export interface PreviewConfig {
  type: PreviewType;
  data?: any;
  size?: { width: number; height: number };
  opacity?: number;
}

export interface PreviewPosition {
  x: number;
  y: number;
}

export interface UseHtmlPreviewProps {
  onComplete: (position: PreviewPosition, config: PreviewConfig, isInUniverArea: boolean) => void;
}

export const useHtmlPreview = ({ onComplete }: UseHtmlPreviewProps) => {
  const [isPreviewActive, setIsPreviewActive] = useState(false);
  const [previewPosition, setPreviewPosition] = useState<PreviewPosition>({ x: 0, y: 0 });
  const [currentConfig, setCurrentConfig] = useState<PreviewConfig | null>(null);

  // Store event handler references for proper cleanup
  const handlersRef = useRef<{
    mousedown: ((e: MouseEvent) => void) | null;
    mousemove: ((e: MouseEvent) => void) | null;
    mouseup: ((e: MouseEvent) => void) | null;
  }>({
    mousedown: null,
    mousemove: null,
    mouseup: null,
  });

  const startPreview = useCallback((config: PreviewConfig) => {
    console.log(`🎨 startPreview called with config:`, config);
    setCurrentConfig(config);

    // Clean up any existing handlers first
    if (handlersRef.current.mousedown) {
      window.removeEventListener('mousedown', handlersRef.current.mousedown);
    }
    if (handlersRef.current.mousemove) {
      window.removeEventListener('mousemove', handlersRef.current.mousemove);
    }
    if (handlersRef.current.mouseup) {
      window.removeEventListener('mouseup', handlersRef.current.mouseup);
    }

    // Wait for NEXT mousedown to start preview
    const handleMouseDown = (e: MouseEvent) => {
      console.log(`🖱️ Mouse down detected at (${e.clientX}, ${e.clientY})`);

      // Remove mousedown listener (only need it once)
      if (handlersRef.current.mousedown) {
        window.removeEventListener('mousedown', handlersRef.current.mousedown);
        handlersRef.current.mousedown = null;
      }

      // Activate preview at mousedown position
      console.log(`✅ Activating preview`);
      setIsPreviewActive(true);
      setPreviewPosition({ x: e.clientX, y: e.clientY });

      // Global mouse move handler
      const handleMouseMove = (e: MouseEvent) => {
        setPreviewPosition({ x: e.clientX, y: e.clientY });
      };

      // Global mouse up handler
      const handleMouseUp = (e: MouseEvent) => {
        const finalX = e.clientX;
        const finalY = e.clientY;

        console.log(`🖱️ Mouse up at (${finalX}, ${finalY})`);

        // Check if click is in Univer (Excel) area
        const univerElement = document.querySelector('.univer-container');
        let isInUniverArea = false;

        if (univerElement) {
          const rect = univerElement.getBoundingClientRect();
          console.log(`📐 Univer bounds:`, rect);

          isInUniverArea = (
            finalX >= rect.left &&
            finalX <= rect.right &&
            finalY >= rect.top &&
            finalY <= rect.bottom
          );
          console.log(`✅ Is in Univer area: ${isInUniverArea}`);
        } else {
          // If no Univer element, allow creation anywhere
          console.log(`⚠️ Univer element not found, defaulting to true`);
          isInUniverArea = true;
        }

        // Clean up event listeners
        if (handlersRef.current.mousemove) {
          window.removeEventListener('mousemove', handlersRef.current.mousemove);
          handlersRef.current.mousemove = null;
        }
        if (handlersRef.current.mouseup) {
          window.removeEventListener('mouseup', handlersRef.current.mouseup);
          handlersRef.current.mouseup = null;
        }

        console.log(`🔄 Deactivating preview`);
        setIsPreviewActive(false);
        setCurrentConfig(null);

        // Call completion callback with current config
        if (config) {
          console.log(`📞 Calling onComplete with config:`, config);
          onComplete({ x: finalX, y: finalY }, config, isInUniverArea);
        } else {
          console.log(`❌ No config to complete`);
        }
      };

      // Store handlers in ref and attach listeners
      handlersRef.current.mousemove = handleMouseMove;
      handlersRef.current.mouseup = handleMouseUp;
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    };

    // NEW FLOW: Immediately attach event listener
    // No setTimeout needed - hover-based activation prevents sidebar click conflicts
    handlersRef.current.mousedown = handleMouseDown;
    window.addEventListener('mousedown', handleMouseDown);
  }, [onComplete]);

  const cancelPreview = useCallback(() => {
    console.log(`❌ cancelPreview called`);

    // Remove all event listeners using stored references
    if (handlersRef.current.mousedown) {
      window.removeEventListener('mousedown', handlersRef.current.mousedown);
      handlersRef.current.mousedown = null;
    }
    if (handlersRef.current.mousemove) {
      window.removeEventListener('mousemove', handlersRef.current.mousemove);
      handlersRef.current.mousemove = null;
    }
    if (handlersRef.current.mouseup) {
      window.removeEventListener('mouseup', handlersRef.current.mouseup);
      handlersRef.current.mouseup = null;
    }

    setIsPreviewActive(false);
    setCurrentConfig(null);
    console.log(`✅ Preview cancelled and cleaned up`);
  }, []);

  return {
    startPreview,
    cancelPreview,
    isPreviewActive,
    previewPosition,
    currentConfig,
  };
};
