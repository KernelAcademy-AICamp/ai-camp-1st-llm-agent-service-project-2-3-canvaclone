import { fabric } from "fabric";
import { useEffect } from "react";

interface UseFabricUniverInteractionProps {
  canvas: fabric.Canvas | undefined;
  showBothLayers: boolean;
  isDrawingMode: boolean;
  onDebugUpdate?: (info: any) => void;
}

/**
 * Click-Only Event Delegation System
 *
 * Architecture:
 * 1. Canvas container starts with pointer-events: auto
 * 2. On click, check if Fabric object exists at that position
 * 3. If object exists: Let Fabric handle it naturally
 * 4. If no object: Temporarily disable pointer-events to pass click to Excel below
 * 5. Re-enable pointer-events immediately after for next interaction
 *
 * Benefits:
 * - No continuous mousemove tracking (no performance impact)
 * - No synthetic events (no event propagation issues)
 * - Fabric handles its own objects naturally
 * - Excel receives clicks only in empty areas
 */
export const useFabricUniverInteraction = ({
  canvas,
  showBothLayers,
  isDrawingMode,
  onDebugUpdate,
}: UseFabricUniverInteractionProps) => {
  useEffect(() => {
    if (!canvas) return;

    // 그리기 모드일 때는 Canvas만 작동 (Excel 비활성화)
    if (isDrawingMode) {
      const canvasElement = canvas.getElement();
      const container = canvasElement.parentElement;
      if (container) {
        container.style.pointerEvents = 'auto';
      }
      return; // 그리기 모드에서는 Excel 상호작용 비활성화
    }

    // 두 레이어가 모두 보이지 않으면 리턴
    if (!showBothLayers) return;

    const canvasElement = canvas.getElement();
    const container = canvasElement.parentElement;
    if (!container) return;

    // Ensure container starts with pointer-events enabled
    container.style.pointerEvents = 'auto';

    const handleMouseDown = (e: MouseEvent) => {
      // Get click position relative to canvas
      const pointer = canvas.getPointer(e);

      // Use Fabric's built-in findTarget for accurate detection
      const target = canvas.findTarget(e as any, false);

      if (target && target.name !== 'clip') {
        // Fabric object found - let Fabric handle it naturally
        console.log('✅ Fabric object clicked:', target.type);

        if (onDebugUpdate) {
          onDebugUpdate({
            lastClick: `Fabric: ${target.type}`,
            fabricObject: target.type,
            mousePos: { x: Math.round(pointer.x), y: Math.round(pointer.y) },
            pointerEvents: 'auto (Fabric handling)',
          });
        }

        // Fabric will handle selection automatically, no intervention needed
      } else {
        // No Fabric object - pass click to Excel
        console.log('➡️ Empty area clicked, passing to Excel');

        if (onDebugUpdate) {
          onDebugUpdate({
            lastClick: 'Excel area',
            fabricObject: null,
            mousePos: { x: Math.round(pointer.x), y: Math.round(pointer.y) },
            pointerEvents: 'none (passing to Excel)',
          });
        }

        // Clear any Fabric selection
        canvas.discardActiveObject();
        canvas.renderAll();

        // Stop event from reaching Fabric
        e.stopPropagation();

        // Temporarily disable container to let click pass through to Excel
        container.style.pointerEvents = 'none';

        // Dispatch a new click event directly to the document
        // This allows Excel layer below to receive the click
        const clickEvent = new MouseEvent('mousedown', {
          bubbles: true,
          cancelable: true,
          clientX: e.clientX,
          clientY: e.clientY,
          view: window,
        });

        // Find the element at this position (should be Excel)
        const elementBelow = document.elementFromPoint(e.clientX, e.clientY);

        // Re-enable after Excel has chance to process
        setTimeout(() => {
          container.style.pointerEvents = 'auto';

          // Dispatch to Excel layer
          if (elementBelow && elementBelow !== container && elementBelow !== canvasElement) {
            elementBelow.dispatchEvent(clickEvent);
            console.log('📤 Click dispatched to Excel');
          }
        }, 10);
      }
    };

    // Use capture phase to intercept before Fabric processes
    container.addEventListener('mousedown', handleMouseDown, true);

    return () => {
      container.removeEventListener('mousedown', handleMouseDown, true);
    };
  }, [canvas, showBothLayers, isDrawingMode, onDebugUpdate]);
};