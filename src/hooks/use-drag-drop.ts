import { useState, useCallback, DragEvent } from "react";

/**
 * Drag & Drop 데이터 타입
 */
export interface DragData {
  type: "template" | "image" | "shape" | "text";
  payload: any;
}

/**
 * 재사용 가능한 Drag & Drop hook
 */
export function useDragDrop() {
  const [isDragging, setIsDragging] = useState(false);
  const [draggedItem, setDraggedItem] = useState<DragData | null>(null);

  /**
   * 드래그 시작 핸들러
   */
  const handleDragStart = useCallback(
    (e: DragEvent, data: DragData) => {
      setIsDragging(true);
      setDraggedItem(data);

      // 드래그 데이터 설정
      e.dataTransfer.setData("application/json", JSON.stringify(data));
      e.dataTransfer.effectAllowed = "copy";

      // 드래그 이미지 커스터마이징 (옵션)
      if (e.currentTarget instanceof HTMLElement) {
        const ghost = e.currentTarget.cloneNode(true) as HTMLElement;
        ghost.style.opacity = "0.5";
        ghost.style.position = "absolute";
        ghost.style.top = "-1000px";
        document.body.appendChild(ghost);
        e.dataTransfer.setDragImage(ghost, 0, 0);
        setTimeout(() => document.body.removeChild(ghost), 0);
      }
    },
    []
  );

  /**
   * 드래그 종료 핸들러
   */
  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
    setDraggedItem(null);
  }, []);

  /**
   * 드롭 영역 진입 핸들러
   */
  const handleDragEnter = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  /**
   * 드롭 영역 위 핸들러
   */
  const handleDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
  }, []);

  /**
   * 드롭 영역 이탈 핸들러
   */
  const handleDragLeave = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  /**
   * 드롭 핸들러
   */
  const handleDrop = useCallback(
    (e: DragEvent, onDropCallback?: (data: DragData, position: { x: number; y: number }) => void) => {
      e.preventDefault();
      e.stopPropagation();

      try {
        const jsonData = e.dataTransfer.getData("application/json");
        if (!jsonData) return;

        const data: DragData = JSON.parse(jsonData);

        // 드롭 위치 계산
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (onDropCallback) {
          onDropCallback(data, { x, y });
        }
      } catch (error) {
        console.error("Failed to parse drag data:", error);
      } finally {
        setIsDragging(false);
        setDraggedItem(null);
      }
    },
    []
  );

  /**
   * 드래그 가능 요소에 적용할 props
   */
  const getDraggableProps = useCallback(
    (data: DragData) => ({
      draggable: true,
      onDragStart: (e: DragEvent) => handleDragStart(e, data),
      onDragEnd: handleDragEnd,
      style: {
        cursor: isDragging ? "grabbing" : "grab",
      },
    }),
    [handleDragStart, handleDragEnd, isDragging]
  );

  /**
   * 드롭 영역에 적용할 props
   */
  const getDropZoneProps = useCallback(
    (onDropCallback?: (data: DragData, position: { x: number; y: number }) => void) => ({
      onDragEnter: handleDragEnter,
      onDragOver: handleDragOver,
      onDragLeave: handleDragLeave,
      onDrop: (e: DragEvent) => handleDrop(e, onDropCallback),
    }),
    [handleDragEnter, handleDragOver, handleDragLeave, handleDrop]
  );

  return {
    isDragging,
    draggedItem,
    getDraggableProps,
    getDropZoneProps,
    handleDragStart,
    handleDragEnd,
    handleDrop,
  };
}

/**
 * 드래그 프리뷰 컴포넌트를 위한 유틸리티
 */
export function createDragPreview(element: HTMLElement, opacity = 0.7): HTMLElement {
  const preview = element.cloneNode(true) as HTMLElement;
  preview.style.opacity = opacity.toString();
  preview.style.transform = "scale(0.8)";
  preview.style.pointerEvents = "none";
  preview.style.position = "absolute";
  preview.style.zIndex = "9999";
  return preview;
}
