"use client";

import { fabric } from "fabric";
import debounce from "lodash.debounce";
import { useCallback, useEffect, useRef, useState } from "react";

import { updateProject, type Project } from "@/lib/local-storage";

import {
  ActiveTool,
  selectionDependentTools
} from "@/features/editor/types";
import { Navbar } from "@/features/editor/components/navbar";
import { Footer } from "@/features/editor/components/footer";
import { useEditor } from "@/features/editor/hooks/use-editor";
import { Sidebar } from "@/features/editor/components/sidebar";
import { Toolbar } from "@/features/editor/components/toolbar";
import { ShapeSidebar } from "@/features/editor/components/shape-sidebar";
import { FillColorSidebar } from "@/features/editor/components/fill-color-sidebar";
import { StrokeColorSidebar } from "@/features/editor/components/stroke-color-sidebar";
import { StrokeWidthSidebar } from "@/features/editor/components/stroke-width-sidebar";
import { OpacitySidebar } from "@/features/editor/components/opacity-sidebar";
import { TextSidebar } from "@/features/editor/components/text-sidebar";
import { FontSidebar } from "@/features/editor/components/font-sidebar";
import { ImageSidebar } from "@/features/editor/components/image-sidebar";
import { FilterSidebar } from "@/features/editor/components/filter-sidebar";
import { DrawSidebar } from "@/features/editor/components/draw-sidebar";
import { TemplateSidebar } from "@/features/editor/components/template-sidebar";
import { SettingsSidebar } from "@/features/editor/components/settings-sidebar";
import { UniverSheet, type UniverSheetHandle } from "@/features/univer/components/univer-sheet";
import { useDragDrop, type DragData } from "@/hooks/use-drag-drop";
import { getTemplate } from "@/lib/template-service";
import { useHtmlPreview } from "@/features/editor/shared/hooks/use-html-preview";
import { HtmlPreview } from "@/features/editor/shared/components/html-preview";

interface EditorProps {
  initialData: Project;
};

export const Editor = ({ initialData }: EditorProps) => {
  // Univer ref for API access
  const univerSheetRef = useRef<UniverSheetHandle>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSave = useCallback(
    debounce(
      (values: {
        json: string,
        height: number,
        width: number,
      }) => {
        updateProject(initialData.id, values);
    },
    500
  ), [initialData.id]);

  const [activeTool, setActiveTool] = useState<ActiveTool>("select");
  const [showUniver, setShowUniver] = useState(true);
  const [showCanvas, setShowCanvas] = useState(true);
  const [isDropZoneActive, setIsDropZoneActive] = useState(false);
  const [univerZoom, setUniverZoom] = useState(1.0); // Excel zoom level

  // Debug state
  const [debugInfo, setDebugInfo] = useState<{
    lastClick: string;
    mousePos: { x: number; y: number } | null;
    fabricObject: string | null;
    isDragging: boolean;
    pointerEvents: string;
    drawingMode: boolean;
    timestamp: number;
    activeTool: string;
    isPreviewActive: boolean;
    fabricUniverInteractionActive: boolean;
    containerPointerEvents: string;
    editorInitialized: boolean;
    canvasAvailable: boolean;
    buttonClickCount: number;
    lastButtonClicked: string;
    startPreviewCallCount: number;
    // NEW: Preview 시작 과정 추적
    previewFlow: {
      shapeButtonClicked: boolean;
      onShapeSelectCalled: boolean;
      startPreviewWrapperCalled: boolean;
      originalStartPreviewCalled: boolean;
      canvasEventListenersAttached: boolean;
      previewObjectCreated: boolean;
      lastShapeType: string;
      lastError: string;
    };
    // NEW: Canvas 이벤트 상태
    canvasEvents: {
      mouseMoveAttached: boolean;
      mouseDownAttached: boolean;
      mouseUpAttached: boolean;
      lastMouseMoveTime: number;
    };
    // NEW: Console logs for debugging
    logs: Array<{ time: string; message: string; emoji: string }>;
  }>({
    lastClick: 'No clicks yet',
    mousePos: null,
    fabricObject: null,
    isDragging: false,
    pointerEvents: 'auto',
    drawingMode: false,
    timestamp: 0,
    activeTool: 'select',
    isPreviewActive: false,
    fabricUniverInteractionActive: true,
    containerPointerEvents: 'unknown',
    editorInitialized: false,
    canvasAvailable: false,
    buttonClickCount: 0,
    lastButtonClicked: 'none',
    startPreviewCallCount: 0,
    previewFlow: {
      shapeButtonClicked: false,
      onShapeSelectCalled: false,
      startPreviewWrapperCalled: false,
      originalStartPreviewCalled: false,
      canvasEventListenersAttached: false,
      previewObjectCreated: false,
      lastShapeType: 'none',
      lastError: 'none',
    },
    canvasEvents: {
      mouseMoveAttached: false,
      mouseDownAttached: false,
      mouseUpAttached: false,
      lastMouseMoveTime: 0,
    },
    logs: [],
  });

  // Helper function to add log to debug overlay
  const addDebugLog = useCallback((emoji: string, message: string) => {
    const time = new Date().toLocaleTimeString();
    setDebugInfo(prev => ({
      ...prev,
      logs: [...prev.logs.slice(-9), { time, message, emoji }], // Keep last 10 logs
    }));
  }, []);

  const { getDropZoneProps } = useDragDrop();

  const onClearSelection = useCallback(() => {
    if (selectionDependentTools.includes(activeTool)) {
      setActiveTool("select");
    }
  }, [activeTool]);

  const { init, editor } = useEditor({
    defaultState: initialData.json,
    defaultWidth: initialData.width,
    defaultHeight: initialData.height,
    clearSelectionCallback: onClearSelection,
    saveCallback: debouncedSave,
  });

  // HTML preview hook (replaces Fabric preview)
  const {
    startPreview: originalStartPreview,
    isPreviewActive,
    cancelPreview,
    previewPosition,
    currentConfig,
  } = useHtmlPreview({
    onComplete: (position, config, isInUniverArea) => {
      addDebugLog("✅", `Mouse up at (${position.x}, ${position.y})`);
      addDebugLog("📊", `In Univer: ${isInUniverArea}`);

      console.log("✅ HTML Preview Complete!");
      console.log("📍 Position:", position);
      console.log("⚙️ Config:", config);
      console.log("📊 In Univer Area:", isInUniverArea);

      // Only create object if clicked in Univer (Excel) area
      if (!isInUniverArea) {
        addDebugLog("❌", "Outside Excel - cancelled");
        console.log("❌ Clicked outside Univer area - preview cancelled");
        // DON'T close sidebar - let user click more shapes
        return;
      }

      // Use Univer API to create shapes in Excel
      if (config.type === "shape" && isInUniverArea) {
        const shapeType = config.data?.shapeType || "rectangle";
        const size = config.size || { width: 100, height: 100 };

        addDebugLog("🎨", `Creating shape in Univer: ${shapeType}`);
        console.log("🎨 Creating shape in Univer using API:", { shapeType, position, size });

        // TODO: Shape creation temporarily disabled - focusing on cell editing first
        // univerSheetRef.current?.addShape(shapeType, position, size);
        console.log("⚠️ Shape creation in Univer not yet implemented");

        // Switch to select mode
        onChangeActiveTool("select");
        addDebugLog("✅", `Univer shape creation skipped (not implemented)`);

        return; // Don't create Fabric object
      }

      // Fallback: Create shape in Fabric.js canvas (for Canvas-only mode)
      if (config.type === "shape" && editor) {
        const shapeType = config.data?.shapeType || "rectangle";
        const size = config.size || { width: 100, height: 100 };

        // CRITICAL: Convert screen coordinates to canvas-relative coordinates
        const canvasElement = editor.canvas.getElement();
        const canvasRect = canvasElement.getBoundingClientRect();

        const canvasX = position.x - canvasRect.left;
        const canvasY = position.y - canvasRect.top;

        // Canvas 정보 로그
        const canvasWidth = editor.canvas.getWidth();
        const canvasHeight = editor.canvas.getHeight();
        const canvasZoom = editor.canvas.getZoom();

        addDebugLog("🔷", `Creating ${shapeType} at screen(${position.x}, ${position.y})`);
        addDebugLog("📐", `Canvas relative: (${canvasX}, ${canvasY})`);
        addDebugLog("📏", `Canvas size: ${canvasWidth}x${canvasHeight}, zoom: ${canvasZoom}`);

        // Get current fill/stroke settings
        const fillColor = editor.getActiveFillColor();
        const strokeColor = editor.getActiveStrokeColor();
        const strokeWidth = editor.getActiveStrokeWidth();

        console.log(`🔷 Creating shape: ${shapeType}, size: ${size.width}x${size.height}`);
        console.log(`📍 Screen coords: (${position.x}, ${position.y})`);
        console.log(`📐 Canvas coords: (${canvasX}, ${canvasY})`);
        console.log(`📏 Canvas size: ${canvasWidth}x${canvasHeight}, zoom: ${canvasZoom}`);
        console.log(`🎨 Colors: fill=${fillColor}, stroke=${strokeColor}, strokeWidth=${strokeWidth}`);
        console.log(`📦 Canvas rect:`, canvasRect);
        console.log(`📦 Full config:`, config);

        addDebugLog("🎨", `Colors: fill=${fillColor}, stroke=${strokeColor}`);
        addDebugLog("👁️", `Canvas visible: ${showCanvas}, Univer visible: ${showUniver}`);

        // IMPORTANT: Create Fabric objects directly with correct size
        // DON'T use editor.addCircle() etc - they use fixed sizes that conflict with our preview
        let fabricObject: fabric.Object | null = null;

        switch (shapeType) {
          case "circle":
            fabricObject = new fabric.Circle({
              radius: size.width / 2,
              left: canvasX,
              top: canvasY,
              fill: fillColor,
              stroke: strokeColor,
              strokeWidth: strokeWidth,
            });
            console.log(`🔵 Circle created: radius = ${size.width / 2}`);
            break;

          case "softRectangle":
            fabricObject = new fabric.Rect({
              width: size.width,
              height: size.height,
              left: canvasX,
              top: canvasY,
              fill: fillColor,
              stroke: strokeColor,
              strokeWidth: strokeWidth,
              rx: 10,
              ry: 10,
            });
            console.log(`🔷 Soft rectangle created: ${size.width}x${size.height}`);
            break;

          case "rectangle":
            fabricObject = new fabric.Rect({
              width: size.width,
              height: size.height,
              left: canvasX,
              top: canvasY,
              fill: fillColor,
              stroke: strokeColor,
              strokeWidth: strokeWidth,
            });
            console.log(`🔷 Rectangle created: ${size.width}x${size.height}`);
            break;

          case "triangle":
            fabricObject = new fabric.Triangle({
              width: size.width,
              height: size.height,
              left: canvasX,
              top: canvasY,
              fill: fillColor,
              stroke: strokeColor,
              strokeWidth: strokeWidth,
            });
            console.log(`🔺 Triangle created: ${size.width}x${size.height}`);
            break;

          case "inverseTriangle":
            fabricObject = new fabric.Triangle({
              width: size.width,
              height: size.height,
              left: canvasX,
              top: canvasY,
              fill: fillColor,
              stroke: strokeColor,
              strokeWidth: strokeWidth,
              angle: 180,
            });
            console.log(`🔻 Inverse triangle created: ${size.width}x${size.height}`);
            break;

          case "diamond":
            // Diamond is a rotated square
            const diamondSize = Math.max(size.width, size.height);
            fabricObject = new fabric.Rect({
              width: diamondSize,
              height: diamondSize,
              left: canvasX,
              top: canvasY,
              fill: fillColor,
              stroke: strokeColor,
              strokeWidth: strokeWidth,
              angle: 45,
            });
            console.log(`💎 Diamond created: ${diamondSize}x${diamondSize}`);
            break;

          default:
            addDebugLog("⚠️", `Unknown shape: ${shapeType}`);
            console.warn(`⚠️ Unknown shape type: ${shapeType}`);
        }

        if (fabricObject) {
          // Canvas 객체 수 확인 (추가 전)
          const objectsBeforeAdd = editor.canvas.getObjects().length;
          console.log(`📊 Canvas objects BEFORE add: ${objectsBeforeAdd}`);

          // Add to canvas and select
          editor.canvas.add(fabricObject);
          editor.canvas.setActiveObject(fabricObject);
          editor.canvas.renderAll();

          // Get actual object properties after adding to canvas
          const objLeft = fabricObject.left || 0;
          const objTop = fabricObject.top || 0;
          const objWidth = fabricObject.getScaledWidth();
          const objHeight = fabricObject.getScaledHeight();
          const objVisible = fabricObject.visible;
          const objOpacity = fabricObject.opacity;

          console.log(`📍 Object actual properties:`, {
            left: objLeft,
            top: objTop,
            width: objWidth,
            height: objHeight,
            visible: objVisible,
            opacity: objOpacity,
            fill: fabricObject.fill,
            stroke: fabricObject.stroke,
          });

          addDebugLog("📍", `Object at (${objLeft.toFixed(0)}, ${objTop.toFixed(0)}), size ${objWidth.toFixed(0)}x${objHeight.toFixed(0)}`);
          addDebugLog("👁️", `visible=${objVisible}, opacity=${objOpacity}`);

          // Canvas 객체 수 확인 (추가 후)
          const objectsAfterAdd = editor.canvas.getObjects().length;
          console.log(`📊 Canvas objects AFTER add: ${objectsAfterAdd}`);
          console.log(`📦 All canvas objects:`, editor.canvas.getObjects());

          addDebugLog("✅", `Shape added at canvas(${canvasX}, ${canvasY})!`);
          addDebugLog("📊", `Canvas now has ${objectsAfterAdd} objects`);
          console.log(`📍 Shape created at canvas coords (${canvasX}, ${canvasY})`);

          // CRITICAL: Switch to select mode after shape creation
          // This allows Excel clicks when shape is deselected
          onChangeActiveTool("select");
          addDebugLog("🔄", `Switched to SELECT mode`);
          console.log('🔄 SHAPE CREATED: Switched to select mode');
        } else {
          addDebugLog("❌", `Failed to create shape object`);
        }
      } else if (!editor) {
        addDebugLog("❌", "Editor not available!");
      }

      // DON'T close sidebar - keep it open for more shape additions
    },
  });

  // Wrapped startPreview with debug tracking
  const startPreview = useCallback((config: any) => {
    addDebugLog("🎯", `startPreview: ${config.data?.shapeType || config.type}`);
    console.log("🎯 startPreview WRAPPER called!", config);

    // CRITICAL: Set pointer-events to 'auto' IMMEDIATELY before state updates
    // This ensures Canvas can receive mouse events right away
    if (containerRef.current) {
      containerRef.current.style.pointerEvents = 'auto';
      console.log('🔧 IMMEDIATE: Container pointer-events = auto (for preview)');
    }

    setDebugInfo(prev => ({
      ...prev,
      startPreviewCallCount: prev.startPreviewCallCount + 1,
      lastButtonClicked: `startPreview (${config.type})`,
      timestamp: Date.now(),
      previewFlow: {
        ...prev.previewFlow,
        startPreviewWrapperCalled: true,
        lastShapeType: config.data?.shapeType || config.type,
      },
    }));

    try {
      originalStartPreview(config);
      addDebugLog("✅", "Waiting for mousedown...");

      // Update after successful call
      setDebugInfo(prev => ({
        ...prev,
        previewFlow: {
          ...prev.previewFlow,
          originalStartPreviewCalled: true,
          lastError: 'none',
        },
      }));
    } catch (error) {
      addDebugLog("❌", `startPreview error: ${error}`);
      console.error("❌ startPreview failed:", error);
      setDebugInfo(prev => ({
        ...prev,
        previewFlow: {
          ...prev.previewFlow,
          lastError: error instanceof Error ? error.message : 'Unknown error',
        },
      }));
    }
  }, [originalStartPreview, addDebugLog]);

  const onChangeActiveTool = useCallback((tool: ActiveTool) => {
    // Cancel any active preview first
    if (isPreviewActive) {
      cancelPreview();

      // NOTE: Do NOT reset pointer-events here!
      // Let useEffect handle it based on the new activeTool
    }

    if (tool === "draw") {
      editor?.enableDrawingMode();
    }

    if (activeTool === "draw") {
      editor?.disableDrawingMode();
    }

    if (tool === activeTool) {
      return setActiveTool("select");
    }

    setActiveTool(tool);

    // NOTE: Preview는 sidebar에서 도형/이미지 선택시 시작됨
    // Tool icon 클릭은 sidebar만 열고, 실제 preview는 sidebar 선택시 시작
  }, [activeTool, editor, isPreviewActive, cancelPreview]);

  // CRITICAL: Track global mouse position for preview creation
  // This allows preview to appear at cursor position when button is clicked
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      (window as any).lastMouseX = e.clientX;
      (window as any).lastMouseY = e.clientY;
    };

    window.addEventListener('mousemove', handleGlobalMouseMove);

    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
    };
  }, []);

  // 드롭 핸들러
  const handleDrop = useCallback(async (data: DragData, position: { x: number; y: number }) => {
    if (!editor) return;

    try {
      setIsDropZoneActive(false);

      if (data.type === "template") {
        // 템플릿 로드
        const template = await getTemplate(data.payload.id);
        if (template) {
          await new Promise<void>((resolve) => {
            editor.canvas.loadFromJSON(template.json, () => {
              editor.canvas.renderAll();
              resolve();
            });
          });
        }
      } else if (data.type === "image") {
        // 이미지를 드롭된 위치에 추가
        if (data.payload.url) {
          fabric.Image.fromURL(data.payload.url, (img) => {
            // 이미지 크기를 적절하게 조정
            const maxWidth = 400;
            const maxHeight = 400;
            const scale = Math.min(maxWidth / img.width!, maxHeight / img.height!, 1);

            img.set({
              left: position.x - (img.width! * scale) / 2,
              top: position.y - (img.height! * scale) / 2,
              scaleX: scale,
              scaleY: scale,
            });

            editor.canvas.add(img);
            editor.canvas.setActiveObject(img);
            editor.canvas.renderAll();
          });
        }
      }
    } catch (error) {
      console.error("Drop failed:", error);
    }
  }, [editor]);

  const canvasRef = useRef(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Update debug info periodically
  useEffect(() => {
    const updateDebug = () => {
      const container = containerRef.current;

      // Get ACTUAL computed style from DOM (not just inline style)
      let containerPointerEvents = 'unknown';
      if (container) {
        const computedStyle = window.getComputedStyle(container);
        const inlineStyle = container.style.pointerEvents;
        containerPointerEvents = `${inlineStyle || '(none)'} / computed: ${computedStyle.pointerEvents}`;
      }

      setDebugInfo(prev => ({
        ...prev,
        drawingMode: activeTool === 'draw',
        activeTool: activeTool,
        isPreviewActive: isPreviewActive,
        fabricUniverInteractionActive: activeTool !== 'draw' && !isPreviewActive,
        containerPointerEvents: containerPointerEvents,
        editorInitialized: !!editor,
        canvasAvailable: !!(editor?.canvas),
        timestamp: Date.now(),
      }));
    };

    // Update immediately
    updateDebug();

    // Update every 500ms to catch changes
    const interval = setInterval(updateDebug, 500);

    return () => clearInterval(interval);
  }, [activeTool, isPreviewActive, editor]);

  // CRITICAL: Fabric/Univer interaction hook removed
  // We now handle pointer-events manually through useEffect
  // This gives us full control over when Canvas captures events vs passes through to Excel

  useEffect(() => {
    const canvas = new fabric.Canvas(canvasRef.current, {
      controlsAboveOverlay: true,
      preserveObjectStacking: true,
      backgroundColor: 'transparent',
      selection: true,
      perPixelTargetFind: true, // More precise object detection
      targetFindTolerance: 5, // Allow small tolerance for clicking
    });

    // Hide rotation control to prevent click issues with Excel layer
    fabric.Object.prototype.setControlVisible('mtr', false);

    init({
      initialCanvas: canvas,
      initialContainer: containerRef.current!,
    });

    // CRITICAL: Set initial pointer-events to none for Excel clickability
    if (containerRef.current) {
      containerRef.current.style.pointerEvents = 'none';
      console.log('🔧 INITIAL: Container pointer-events set to none (Excel clickable on load)');
    }

    return () => {
      canvas.dispose();
    };
  }, [init]);

  // CRITICAL: Manage container pointer-events based on active tool and preview state
  useEffect(() => {
    if (!containerRef.current || !editor?.canvas) return;

    const updatePointerEvents = () => {
      if (!containerRef.current) return;

      // Preview mode: MUST have pointer-events auto for mouse move to work
      if (isPreviewActive) {
        containerRef.current.style.pointerEvents = 'auto';
        console.log('🔧 PREVIEW MODE: Container pointer-events = auto (Canvas capturing mouse)');
        return;
      }

      // IMPORTANT: For sidebar tools (shapes, images, etc.), keep pointer-events = none
      // until preview actually starts. This allows sidebar buttons to be clickable.
      const sidebarTools: ActiveTool[] = ['shapes', 'images', 'text', 'templates'];

      if (sidebarTools.includes(activeTool)) {
        // Check if there are any objects on canvas
        const hasObjects = editor.canvas.getObjects().length > 0;

        if (hasObjects) {
          // Objects exist: enable pointer-events to allow clicking them
          containerRef.current.style.pointerEvents = 'auto';
          console.log(`🔧 ${activeTool.toUpperCase()} MODE: Container pointer-events = auto (Objects exist)`);
        } else {
          // No objects: transparent to allow sidebar buttons to be clickable
          containerRef.current.style.pointerEvents = 'none';
          console.log(`🔧 ${activeTool.toUpperCase()} MODE: Container pointer-events = none (Sidebar clickable)`);
        }
        return;
      }

      // Select mode: Need to detect if there's a selected Fabric object
      if (activeTool === 'select') {
        const activeObject = editor.canvas.getActiveObject();

        if (activeObject) {
          // Object is selected: enable pointer-events for dragging/resizing
          containerRef.current.style.pointerEvents = 'auto';
          console.log('🔧 SELECT MODE: Container pointer-events = auto (Object selected)');
        } else {
          // No selection: transparent to allow Excel clicks
          containerRef.current.style.pointerEvents = 'none';
          console.log('🔧 SELECT MODE: Container pointer-events = none (Excel clickable)');
        }
        return;
      }

      // Other tools (draw, etc.): always enable pointer-events
      containerRef.current.style.pointerEvents = 'auto';
      console.log('🔧 TOOL MODE: Container pointer-events = auto (Canvas active)');
    };

    // Update immediately
    updatePointerEvents();

    // Listen to selection changes to update pointer-events dynamically
    const handleSelectionCreated = () => {
      console.log('🎯 Selection created');
      updatePointerEvents();
    };

    const handleSelectionCleared = () => {
      console.log('🎯 Selection cleared');
      updatePointerEvents();
    };

    // Handle Canvas click on empty area to deselect
    const handleMouseDown = (e: fabric.IEvent) => {
      if (activeTool !== 'select') return;

      // If no target (clicked on empty area), deselect
      if (!e.target) {
        console.log('🔘 Clicked empty area - deselecting');
        editor.canvas.discardActiveObject();
        editor.canvas.renderAll();
      }
    };

    editor.canvas.on('selection:created', handleSelectionCreated);
    editor.canvas.on('selection:cleared', handleSelectionCleared);
    editor.canvas.on('selection:updated', handleSelectionCreated);
    editor.canvas.on('mouse:down', handleMouseDown);

    return () => {
      editor.canvas.off('selection:created', handleSelectionCreated);
      editor.canvas.off('selection:cleared', handleSelectionCleared);
      editor.canvas.off('selection:updated', handleSelectionCreated);
      editor.canvas.off('mouse:down', handleMouseDown);
    };
  }, [activeTool, isPreviewActive, editor]);

  // Update debug info for single layer mode
  useEffect(() => {
    if (!editor?.canvas) return;
    if (showUniver && showCanvas) return; // Skip for dual layer mode

    const canvasEl = editor.canvas.getElement();
    const container = canvasEl.parentElement;
    if (!container) return;

    // NOTE: pointer-events는 lines 310-335의 useEffect에서 관리됨
    // 여기서 설정하면 충돌 발생

    const handleMouseDown = (e: MouseEvent) => {
      const point = editor.canvas.getPointer(e);
      const object = editor.canvas.findTarget(e, false);

      setDebugInfo(prev => ({
        ...prev,
        lastClick: `[${Math.round(point.x)}, ${Math.round(point.y)}] ${object ? `Clicked: ${object.type}` : 'Empty click'}`,
        fabricObject: object ? object.type || 'unknown' : null,
        mousePos: { x: Math.round(point.x), y: Math.round(point.y) },
        pointerEvents: 'auto (single layer)',
        drawingMode: activeTool === 'draw',
        timestamp: Date.now(),
      }));
    };

    container.addEventListener('mousedown', handleMouseDown);

    return () => {
      container.removeEventListener('mousedown', handleMouseDown);
    };
  }, [editor, showUniver, showCanvas, activeTool]);

  return (
    <div className="h-full flex flex-col">
      {/* Debug Overlay */}
      <div className="fixed top-4 right-4 z-[9999] bg-black/90 text-white p-4 rounded-lg font-mono text-xs max-w-md shadow-2xl border border-green-500">
        <div className="font-bold mb-2 text-green-400 flex items-center gap-2">
          <span className="animate-pulse">●</span> Debug Info [ENHANCED]
        </div>
        <div className="space-y-1.5">
          <div className="border-b border-gray-700 pb-1">
            <span className="text-gray-400">Last Click:</span>
            <div className="text-yellow-300 ml-2 text-[11px] break-all">{debugInfo.lastClick}</div>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Mouse Pos:</span>
            <span className="text-blue-300 font-bold">
              {debugInfo.mousePos ? `(${debugInfo.mousePos.x}, ${debugInfo.mousePos.y})` : 'N/A'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Hover Object:</span>
            <span className={`font-bold ${debugInfo.fabricObject ? 'text-red-300' : 'text-green-300'}`}>
              {debugInfo.fabricObject || 'None (Excel)'}
            </span>
          </div>

          {/* NEW: Active Tool */}
          <div className="flex justify-between border-t border-gray-700 pt-1">
            <span className="text-gray-400">Active Tool:</span>
            <span className="text-purple-300 font-bold">{debugInfo.activeTool}</span>
          </div>

          {/* NEW: Preview Active */}
          <div className="flex justify-between">
            <span className="text-gray-400">Preview Active:</span>
            <span className={`font-bold ${debugInfo.isPreviewActive ? 'text-red-400 animate-pulse' : 'text-gray-500'}`}>
              {debugInfo.isPreviewActive ? '✅ YES' : '⭕ NO'}
            </span>
          </div>

          {/* NEW: Fabric/Univer Interaction */}
          <div className="flex justify-between">
            <span className="text-gray-400">Excel Click Handler:</span>
            <span className={`font-bold ${debugInfo.fabricUniverInteractionActive ? 'text-green-400' : 'text-red-400'}`}>
              {debugInfo.fabricUniverInteractionActive ? '✅ ACTIVE' : '🚫 DISABLED'}
            </span>
          </div>

          {/* NEW: Container Pointer Events */}
          <div className="flex justify-between">
            <span className="text-gray-400">Container pointer:</span>
            <span className="text-orange-300 font-bold">{debugInfo.containerPointerEvents}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-400">Pointer Events:</span>
            <span className={`font-bold ${debugInfo.pointerEvents === 'auto' ? 'text-green-300' : 'text-orange-300'}`}>
              {debugInfo.pointerEvents}
            </span>
          </div>

          <div className="border-t border-gray-700 pt-1">
            <span className="text-gray-400">Layers:</span>
            <div className="text-cyan-300 ml-2 flex gap-3">
              <span className={showCanvas ? 'text-green-400' : 'text-gray-500'}>
                Canvas: {showCanvas ? '✓' : '✗'}
              </span>
              <span className={showUniver ? 'text-green-400' : 'text-gray-500'}>
                Excel: {showUniver ? '✓' : '✗'}
              </span>
            </div>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-gray-400">Drawing Mode:</span>
            <span className={`font-bold text-lg ${debugInfo.drawingMode ? 'text-yellow-400 animate-pulse' : 'text-gray-500'}`}>
              {debugInfo.drawingMode ? '🎨 ON' : 'OFF'}
            </span>
          </div>

          {/* NEW: Editor & Canvas Status */}
          <div className="border-t border-gray-700 pt-1 mt-2">
            <div className="text-yellow-300 font-bold">System Status:</div>
            <div className="ml-2 mt-1 space-y-0.5">
              <div className="flex justify-between">
                <span className="text-gray-400">Editor Init:</span>
                <span className={debugInfo.editorInitialized ? 'text-green-400' : 'text-red-400'}>
                  {debugInfo.editorInitialized ? '✅' : '❌'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Canvas Available:</span>
                <span className={debugInfo.canvasAvailable ? 'text-green-400' : 'text-red-400'}>
                  {debugInfo.canvasAvailable ? '✅' : '❌'}
                </span>
              </div>
            </div>
          </div>

          {/* NEW: Button Click Tracking */}
          <div className="border-t border-gray-700 pt-1 mt-2">
            <div className="text-cyan-300 font-bold">Click Tracking:</div>
            <div className="ml-2 mt-1 space-y-0.5">
              <div className="flex justify-between">
                <span className="text-gray-400">Button Clicks:</span>
                <span className="text-cyan-400 font-bold">{debugInfo.buttonClickCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Last Button:</span>
                <span className="text-cyan-400 text-[10px]">{debugInfo.lastButtonClicked}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">startPreview Calls:</span>
                <span className="text-cyan-400 font-bold">{debugInfo.startPreviewCallCount}</span>
              </div>
            </div>
          </div>

          {/* NEW: Expected Excel Behavior */}
          <div className="border-t border-gray-700 pt-1 mt-2">
            <div className="text-yellow-300 font-bold">Expected Behavior:</div>
            <div className="text-xs text-gray-300 ml-2 mt-1">
              {debugInfo.activeTool === 'select' && !debugInfo.isPreviewActive
                ? '✅ Excel SHOULD be clickable'
                : '🚫 Excel BLOCKED (tool/preview active)'}
            </div>
          </div>

          {/* NEW: Preview Flow Tracking */}
          <div className="border-t border-gray-700 pt-1 mt-2">
            <div className="text-pink-300 font-bold">Preview Flow:</div>
            <div className="ml-2 mt-1 space-y-0.5 text-[10px]">
              <div className="flex justify-between">
                <span className="text-gray-400">1. Shape Button:</span>
                <span className={debugInfo.previewFlow.shapeButtonClicked ? 'text-green-400' : 'text-gray-600'}>
                  {debugInfo.previewFlow.shapeButtonClicked ? '✅' : '⭕'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">2. onShapeSelect:</span>
                <span className={debugInfo.previewFlow.onShapeSelectCalled ? 'text-green-400' : 'text-gray-600'}>
                  {debugInfo.previewFlow.onShapeSelectCalled ? '✅' : '⭕'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">3. Wrapper:</span>
                <span className={debugInfo.previewFlow.startPreviewWrapperCalled ? 'text-green-400' : 'text-gray-600'}>
                  {debugInfo.previewFlow.startPreviewWrapperCalled ? '✅' : '⭕'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">4. Original:</span>
                <span className={debugInfo.previewFlow.originalStartPreviewCalled ? 'text-green-400' : 'text-gray-600'}>
                  {debugInfo.previewFlow.originalStartPreviewCalled ? '✅' : '⭕'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Last Shape:</span>
                <span className="text-cyan-400">{debugInfo.previewFlow.lastShapeType}</span>
              </div>
              {debugInfo.previewFlow.lastError !== 'none' && (
                <div className="border-t border-red-700 pt-1 mt-1">
                  <div className="text-red-400 font-bold">Error:</div>
                  <div className="text-red-300 text-[9px] break-all">{debugInfo.previewFlow.lastError}</div>
                </div>
              )}
            </div>
          </div>

          {/* HTML Preview System - Window Events */}
          <div className="border-t border-gray-700 pt-1 mt-2">
            <div className="text-indigo-300 font-bold">HTML Preview System:</div>
            <div className="ml-2 mt-1 space-y-0.5 text-[10px]">
              <div className="flex justify-between">
                <span className="text-gray-400">Status:</span>
                <span className={debugInfo.isPreviewActive ? 'text-green-400 animate-pulse' : 'text-gray-600'}>
                  {debugInfo.isPreviewActive ? '🟢 Active' : '⚫ Inactive'}
                </span>
              </div>
              <div className="text-gray-400 mt-1">
                Uses window-level events (mousemove, mouseup)
              </div>
            </div>
          </div>

          {/* Console Logs */}
          <div className="border-t border-gray-700 pt-1 mt-2">
            <div className="text-yellow-300 font-bold">Recent Logs:</div>
            <div className="ml-2 mt-1 space-y-0.5 text-[10px] max-h-[500px] overflow-y-auto">
              {debugInfo.logs.length === 0 ? (
                <div className="text-gray-500">No logs yet</div>
              ) : (
                debugInfo.logs.map((log, i) => (
                  <div key={i} className="flex gap-1">
                    <span>{log.emoji}</span>
                    <span className="text-gray-400">{log.time}</span>
                    <span className="text-white">{log.message}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="text-gray-500 text-[10px] mt-2 text-right">
            {debugInfo.timestamp ? new Date(debugInfo.timestamp).toLocaleTimeString() : '-'}
          </div>
        </div>
      </div>

      <Navbar
        id={initialData.id}
        editor={editor}
        activeTool={activeTool}
        onChangeActiveTool={onChangeActiveTool}
        showUniver={showUniver}
        showCanvas={showCanvas}
        onToggleUniver={setShowUniver}
        onToggleCanvas={setShowCanvas}
      />
      <div className="absolute h-[calc(100%-68px)] w-full top-[68px] flex">
        <Sidebar
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <ShapeSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
          isPreviewActive={isPreviewActive}
          cancelPreview={cancelPreview}
          onShapeSelect={(config) => {
            console.log("🔔 onShapeSelect called from ShapeSidebar", config);

            setDebugInfo(prev => ({
              ...prev,
              previewFlow: {
                ...prev.previewFlow,
                shapeButtonClicked: true,
                onShapeSelectCalled: true,
                lastShapeType: config.data?.shapeType || config.type,
              },
            }));
            startPreview(config);
          }}
        />
        <FillColorSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <StrokeColorSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <StrokeWidthSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <OpacitySidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <TextSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <FontSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        {/* ImageSidebar disabled - using Fabric preview instead */}
        {/* <ImageSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        /> */}
        <TemplateSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <FilterSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <DrawSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <SettingsSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <main className="bg-muted flex-1 overflow-auto relative flex flex-col">
          <Toolbar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
            key={JSON.stringify(editor?.canvas.getActiveObject())}
          />
          {/* Overlay Container: Layered Architecture for Event Delegation */}
          <div className="flex-1 h-[calc(100%-124px)] relative bg-white">
            {/* Layer configuration based on visibility state */}
            {(() => {
              // Case 1: Only Canvas visible
              if (showCanvas && !showUniver) {
                return (
                  <div
                    ref={containerRef}
                    className="absolute inset-0 w-full h-full fabric-canvas-container"
                    style={{
                      zIndex: 1,
                      pointerEvents: 'auto', // Full interaction when Canvas only
                    }}
                    {...getDropZoneProps(handleDrop)}
                    onDragEnter={() => setIsDropZoneActive(true)}
                    onDragLeave={() => setIsDropZoneActive(false)}
                  >
                    <canvas
                      ref={canvasRef}
                      style={{
                        backgroundColor: 'transparent',
                        pointerEvents: 'auto', // Full interaction when Canvas only
                      }}
                    />
                    {isDropZoneActive && (
                      <div className="absolute inset-0 bg-blue-500/10 border-2 border-dashed border-blue-500 flex items-center justify-center pointer-events-none">
                        <div className="bg-white px-4 py-2 rounded-lg shadow-lg">
                          <p className="text-sm font-medium text-blue-600">Drop to add</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              // Case 2: Only Univer visible
              if (showUniver && !showCanvas) {
                return (
                  <div
                    className="absolute inset-0 w-full h-full"
                    style={{
                      zIndex: 1,
                      pointerEvents: 'auto',
                      backgroundColor: 'rgba(255, 255, 255, 0.95)'
                    }}>
                    <UniverSheet
                      ref={univerSheetRef}
                      zoom={univerZoom}
                      onCellClick={(row, col) => {
                        console.log(`Cell clicked: Row ${row}, Col ${col}`);
                      }}
                    />
                  </div>
                );
              }

              // Case 3: Both visible - Canvas on top with click-based routing
              if (showUniver && showCanvas) {
                return (
                  <>
                    {/* Univer layer - bottom */}
                    <div
                      className="absolute inset-0 w-full h-full"
                      style={{
                        zIndex: 1,
                        pointerEvents: 'auto',
                        backgroundColor: 'rgba(255, 255, 255, 0.95)'
                      }}>
                      <UniverSheet
                        ref={univerSheetRef}
                        zoom={univerZoom}
                        onCellClick={(row, col) => {
                          console.log(`Cell clicked: Row ${row}, Col ${col}`);
                        }}
                      />
                    </div>

                    {/* Canvas layer - on top with smart click routing */}
                    <div
                      ref={containerRef}
                      className="absolute inset-0 w-full h-full fabric-canvas-container"
                      style={{
                        zIndex: 2,
                        // pointerEvents managed by useEffect (lines 360-384)
                      }}
                      {...getDropZoneProps(handleDrop)}
                      onDragEnter={() => setIsDropZoneActive(true)}
                      onDragLeave={() => setIsDropZoneActive(false)}
                    >
                      <canvas
                        ref={canvasRef}
                        style={{
                          backgroundColor: 'transparent',
                          pointerEvents: 'auto',
                        }}
                      />
                      {isDropZoneActive && (
                        <div className="absolute inset-0 bg-blue-500/10 border-2 border-dashed border-blue-500 flex items-center justify-center pointer-events-none">
                          <div className="bg-white px-4 py-2 rounded-lg shadow-lg">
                            <p className="text-sm font-medium text-blue-600">Drop to add</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                );
              }

              // Case 4: Neither visible
              return (
                <div className="absolute inset-0 w-full h-full flex items-center justify-center text-gray-400">
                  <div className="text-center">
                    <p className="text-lg font-medium">No layers visible</p>
                    <p className="text-sm mt-2">Use the layer toggle to show Excel or Canvas</p>
                  </div>
                </div>
              );
            })()}

            {/* Fabric.js Canvas for when it needs to be rendered but hidden */}
            {!showCanvas && (
              <div
                ref={containerRef}
                className="absolute inset-0 w-full h-full fabric-canvas-container"
                style={{
                  zIndex: -1,
                  visibility: 'hidden',
                  pointerEvents: 'none',
                }}
              >
                <canvas
                  ref={canvasRef}
                  style={{
                    backgroundColor: 'transparent',
                    pointerEvents: 'none',
                  }}
                />
              </div>
            )}
          </div>
          <Footer
            editor={editor}
            univerZoom={univerZoom}
            onUniverZoomChange={setUniverZoom}
          />
        </main>
      </div>

      {/* HTML Preview Layer - Floats above everything */}
      <HtmlPreview
        isActive={isPreviewActive}
        position={previewPosition}
        config={currentConfig}
      />
    </div>
  );
};
