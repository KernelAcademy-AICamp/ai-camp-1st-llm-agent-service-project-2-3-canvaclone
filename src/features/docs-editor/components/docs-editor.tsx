"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { fabric } from "fabric";
import {
  FileText, Home, Save, Share2,
  Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight,
  List, ListOrdered, Link, Image as ImageIcon, MoreHorizontal, ChevronDown,
  Undo, Redo
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Project } from "@/lib/local-storage";
import { updateProject } from "@/lib/local-storage";
import type { DocsActiveTool } from "@/features/docs-editor/types";
import { DocsSidebar } from "@/features/docs-editor/components/docs-sidebar";
// Import Canvas editor sidebars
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
import { useEditor } from "@/features/editor/hooks/use-editor";
import { debounce } from "lodash";

interface DocsEditorProps {
  initialData: Project;
}

export function DocsEditor({ initialData }: DocsEditorProps) {
  const router = useRouter();
  const [projectName, setProjectName] = useState(initialData.name);
  const [activeTool, setActiveTool] = useState<DocsActiveTool>('select');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Debounced save function
  const debouncedSave = useCallback(
    debounce((values: { json: string; width: number; height: number }) => {
      updateProject(initialData.id, {
        json: values.json,
        width: values.width,
        height: values.height,
      });
    }, 500),
    [initialData.id]
  );

  // Initialize editor with Fabric.js canvas
  const { init, editor } = useEditor({
    defaultState: initialData.json,
    defaultWidth: initialData.width,
    defaultHeight: initialData.height,
    clearSelectionCallback: () => setActiveTool("select"),
    saveCallback: debouncedSave,
  });

  const handleSave = () => {
    if (editor) {
      editor.saveJson();
    }
    updateProject(initialData.id, {
      name: projectName,
    });
    alert("Document saved!");
  };

  const onChangeActiveTool = useCallback((tool: DocsActiveTool) => {
    // Enable/disable drawing mode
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
  }, [activeTool, editor]);

  // Initialize Fabric.js canvas
  useEffect(() => {
    const canvas = new fabric.Canvas(canvasRef.current, {
      controlsAboveOverlay: true,
      preserveObjectStacking: true,
      backgroundColor: '#ffffff',
      selection: true,
    });

    init({
      initialCanvas: canvas,
      initialContainer: containerRef.current!,
    });

    // Add initial help text if the canvas is empty
    setTimeout(() => {
      if (canvas.getObjects().length === 0) {
        const helpText = new fabric.Textbox('Double-click anywhere to start typing...', {
          left: 50,
          top: 50,
          width: 400,
          fontSize: 16,
          fontFamily: 'Arial',
          fill: '#888888',
          editable: true,
          fontStyle: 'italic',
        });

        canvas.add(helpText);
        canvas.renderAll();
      }
    }, 100);

    return () => {
      canvas.dispose();
    };
  }, [init]);

  // Docs editor: Always allow pointer events (no background layer like Excel)
  // Users interact directly with Fabric canvas

  // Add double-click handler to create text at click position
  useEffect(() => {
    if (!editor?.canvas) return;

    const handleDoubleClick = (e: fabric.IEvent) => {
      // Only create text if we didn't click on an existing object
      const mouseEvent = e.e as MouseEvent;
      const target = editor.canvas.findTarget(mouseEvent, false);
      if (!target) {
        const pointer = editor.canvas.getPointer(mouseEvent);

        // Create a new textbox at the click position
        const textbox = new fabric.Textbox('Click here to type...', {
          left: pointer.x,
          top: pointer.y,
          width: 300,
          fontSize: 14,
          fontFamily: 'Arial',
          fill: '#000000',
          editable: true,
        });

        editor.canvas.add(textbox);
        editor.canvas.setActiveObject(textbox);

        // Enter edit mode immediately
        textbox.enterEditing();
        textbox.selectAll();

        editor.canvas.renderAll();
      }
    };

    editor.canvas.on('mouse:dblclick', handleDoubleClick as any);

    return () => {
      editor.canvas.off('mouse:dblclick', handleDoubleClick as any);
    };
  }, [editor]);

  // Toolbar button handlers
  const handleUndo = () => {
    editor?.onUndo();
  };

  const handleRedo = () => {
    editor?.onRedo();
  };

  const handleBold = () => {
    const activeObject = editor?.canvas.getActiveObject();
    if (activeObject && activeObject.type === 'textbox') {
      const textbox = activeObject as fabric.Textbox;
      textbox.set('fontWeight', textbox.fontWeight === 'bold' ? 'normal' : 'bold');
      editor?.canvas.renderAll();
    }
  };

  const handleItalic = () => {
    const activeObject = editor?.canvas.getActiveObject();
    if (activeObject && activeObject.type === 'textbox') {
      const textbox = activeObject as fabric.Textbox;
      textbox.set('fontStyle', textbox.fontStyle === 'italic' ? 'normal' : 'italic');
      editor?.canvas.renderAll();
    }
  };

  const handleUnderline = () => {
    const activeObject = editor?.canvas.getActiveObject();
    if (activeObject && activeObject.type === 'textbox') {
      const textbox = activeObject as fabric.Textbox;
      textbox.set('underline', !textbox.underline);
      editor?.canvas.renderAll();
    }
  };

  const handleAlignLeft = () => {
    const activeObject = editor?.canvas.getActiveObject();
    if (activeObject && activeObject.type === 'textbox') {
      const textbox = activeObject as fabric.Textbox;
      textbox.set('textAlign', 'left');
      editor?.canvas.renderAll();
    }
  };

  const handleAlignCenter = () => {
    const activeObject = editor?.canvas.getActiveObject();
    if (activeObject && activeObject.type === 'textbox') {
      const textbox = activeObject as fabric.Textbox;
      textbox.set('textAlign', 'center');
      editor?.canvas.renderAll();
    }
  };

  const handleAlignRight = () => {
    const activeObject = editor?.canvas.getActiveObject();
    if (activeObject && activeObject.type === 'textbox') {
      const textbox = activeObject as fabric.Textbox;
      textbox.set('textAlign', 'right');
      editor?.canvas.renderAll();
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-50">
      {/* Top Navbar */}
      <div className="h-14 bg-white border-b flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/")}
            title="Home"
          >
            <Home className="h-5 w-5" />
          </Button>

          <div className="flex items-center gap-2">
            <FileText className="h-6 w-6 text-blue-600" />
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="text-base font-semibold border-none outline-none bg-transparent w-48"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm">
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
          <Button variant="default" size="sm" onClick={handleSave}>
            <Save className="h-4 w-4 mr-2" />
            Save
          </Button>
        </div>
      </div>

      {/* Formatting Toolbar */}
      <div className="h-12 bg-white border-b flex items-center px-4 gap-1">
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Undo" onClick={handleUndo}>
          <Undo className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Redo" onClick={handleRedo}>
          <Redo className="h-4 w-4" />
        </Button>

        <div className="h-6 w-px bg-gray-300 mx-1" />

        <Button variant="ghost" size="sm" className="h-8 px-3">
          Normal text
          <ChevronDown className="h-3 w-3 ml-1" />
        </Button>

        <Button variant="ghost" size="sm" className="h-8 px-3">
          Arial
          <ChevronDown className="h-3 w-3 ml-1" />
        </Button>

        <Button variant="ghost" size="sm" className="h-8 px-2">
          11
          <ChevronDown className="h-3 w-3 ml-1" />
        </Button>

        <div className="h-6 w-px bg-gray-300 mx-1" />

        <Button variant="ghost" size="icon" className="h-8 w-8" title="Bold" onClick={handleBold}>
          <Bold className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Italic" onClick={handleItalic}>
          <Italic className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Underline" onClick={handleUnderline}>
          <Underline className="h-4 w-4" />
        </Button>

        <div className="h-6 w-px bg-gray-300 mx-1" />

        <Button variant="ghost" size="icon" className="h-8 w-8" title="Align Left" onClick={handleAlignLeft}>
          <AlignLeft className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Align Center" onClick={handleAlignCenter}>
          <AlignCenter className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Align Right" onClick={handleAlignRight}>
          <AlignRight className="h-4 w-4" />
        </Button>

        <div className="h-6 w-px bg-gray-300 mx-1" />

        <Button variant="ghost" size="icon" className="h-8 w-8" title="Bullet List">
          <List className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Numbered List">
          <ListOrdered className="h-4 w-4" />
        </Button>

        <div className="h-6 w-px bg-gray-300 mx-1" />

        <Button variant="ghost" size="icon" className="h-8 w-8" title="Insert Link">
          <Link className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Insert Image" onClick={() => setActiveTool("images")}>
          <ImageIcon className="h-4 w-4" />
        </Button>

        <Button variant="ghost" size="icon" className="h-8 w-8 ml-auto">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Icon Sidebar */}
        <DocsSidebar
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />

        {/* Detail Panels - Now with real editor */}
        <ShapeSidebar
          editor={editor}
          activeTool={activeTool as any}
          onChangeActiveTool={onChangeActiveTool as any}
          onShapeSelect={(config) => {
            // TODO: Implement fabric preview for docs editor
            console.log("Shape selected in docs editor:", config);
          }}
          isPreviewActive={false}
          cancelPreview={() => {
            // TODO: Implement preview cancellation for docs editor
          }}
        />
        <FillColorSidebar
          editor={editor}
          activeTool={activeTool as any}
          onChangeActiveTool={onChangeActiveTool as any}
        />
        <StrokeColorSidebar
          editor={editor}
          activeTool={activeTool as any}
          onChangeActiveTool={onChangeActiveTool as any}
        />
        <StrokeWidthSidebar
          editor={editor}
          activeTool={activeTool as any}
          onChangeActiveTool={onChangeActiveTool as any}
        />
        <OpacitySidebar
          editor={editor}
          activeTool={activeTool as any}
          onChangeActiveTool={onChangeActiveTool as any}
        />
        <TextSidebar
          editor={editor}
          activeTool={activeTool as any}
          onChangeActiveTool={onChangeActiveTool as any}
        />
        <FontSidebar
          editor={editor}
          activeTool={activeTool as any}
          onChangeActiveTool={onChangeActiveTool as any}
        />
        <ImageSidebar
          editor={editor}
          activeTool={activeTool as any}
          onChangeActiveTool={onChangeActiveTool as any}
        />
        <TemplateSidebar
          editor={editor}
          activeTool={activeTool as any}
          onChangeActiveTool={onChangeActiveTool as any}
        />
        <FilterSidebar
          editor={editor}
          activeTool={activeTool as any}
          onChangeActiveTool={onChangeActiveTool as any}
        />
        <DrawSidebar
          editor={editor}
          activeTool={activeTool as any}
          onChangeActiveTool={onChangeActiveTool as any}
        />
        <SettingsSidebar
          editor={editor}
          activeTool={activeTool as any}
          onChangeActiveTool={onChangeActiveTool as any}
        />

        {/* Canvas Editor Area */}
        <div className="flex-1 overflow-auto bg-muted p-8">
          <div
            ref={containerRef}
            className="max-w-4xl mx-auto bg-white shadow-lg relative"
            style={{
              width: initialData.width,
              height: initialData.height,
            }}
          >
            <canvas ref={canvasRef} />
          </div>
        </div>
      </div>
    </div>
  );
}
