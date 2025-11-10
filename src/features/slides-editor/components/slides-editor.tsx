"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { fabric } from "fabric";
import {
  Presentation, Home, Save, Share2, Plus, ChevronLeft, ChevronRight,
  Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight,
  Square, Circle, Image as ImageIcon, Type, Shapes, Layout, Palette,
  Undo, Redo
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Project } from "@/lib/local-storage";
import { updateProject } from "@/lib/local-storage";
import type { ActiveTool } from "@/features/editor/types";
import { SlidesSidebar } from "@/features/slides-editor/components/slides-sidebar";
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

interface Slide {
  id: number;
  title: string;
  canvasData: string; // Fabric.js JSON for this slide
}

interface SlidesEditorProps {
  initialData: Project;
}

export function SlidesEditor({ initialData }: SlidesEditorProps) {
  const router = useRouter();
  const [projectName, setProjectName] = useState(initialData.name);
  const [slides, setSlides] = useState<Slide[]>([
    { id: 1, title: "Slide 1", canvasData: JSON.stringify({ version: '5.3.0', objects: [] }) }
  ]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [activeTool, setActiveTool] = useState<ActiveTool>('select');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const prevSlideIndexRef = useRef(0); // Track previous slide index

  const currentSlide = slides[currentSlideIndex];

  // Debounced save function
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSave = useCallback(
    debounce((values: { json: string; width: number; height: number }) => {
      // Update current slide's canvas data
      setSlides(prevSlides => {
        const updated = [...prevSlides];
        updated[currentSlideIndex] = {
          ...updated[currentSlideIndex],
          canvasData: values.json
        };
        return updated;
      });
    }, 500),
    [currentSlideIndex]
  );

  // Initialize editor with Fabric.js canvas
  const { init, editor } = useEditor({
    defaultState: currentSlide?.canvasData || JSON.stringify({ version: '5.3.0', objects: [] }),
    defaultWidth: 1920, // 16:9 aspect ratio
    defaultHeight: 1080,
    clearSelectionCallback: () => setActiveTool("select"),
    saveCallback: debouncedSave,
  });

  const handleSave = () => {
    if (editor) {
      editor.saveJson();
    }

    // Save all slides
    updateProject(initialData.id, {
      name: projectName,
      json: JSON.stringify({ slides }),
    });
    alert("Presentation saved!");
  };

  const addSlide = () => {
    const newSlide: Slide = {
      id: slides.length + 1,
      title: `Slide ${slides.length + 1}`,
      canvasData: JSON.stringify({ version: '5.3.0', objects: [] })
    };
    setSlides([...slides, newSlide]);
    setCurrentSlideIndex(slides.length);
  };

  const updateSlideTitle = (title: string) => {
    const updatedSlides = slides.map((slide, index) =>
      index === currentSlideIndex ? { ...slide, title } : slide
    );
    setSlides(updatedSlides);
  };

  const goToPrevSlide = () => {
    if (currentSlideIndex > 0) {
      // Save current slide before switching
      if (editor) {
        const canvasData = JSON.stringify(editor.canvas.toJSON());
        setSlides(prev => {
          const updated = [...prev];
          updated[currentSlideIndex] = {
            ...updated[currentSlideIndex],
            canvasData
          };
          return updated;
        });
      }
      setCurrentSlideIndex(currentSlideIndex - 1);
    }
  };

  const goToNextSlide = () => {
    if (currentSlideIndex < slides.length - 1) {
      // Save current slide before switching
      if (editor) {
        const canvasData = JSON.stringify(editor.canvas.toJSON());
        setSlides(prev => {
          const updated = [...prev];
          updated[currentSlideIndex] = {
            ...updated[currentSlideIndex],
            canvasData
          };
          return updated;
        });
      }
      setCurrentSlideIndex(currentSlideIndex + 1);
    }
  };

  const onChangeActiveTool = useCallback((tool: ActiveTool) => {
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

    return () => {
      canvas.dispose();
    };
  }, [init]);

  // Load canvas data when slide changes
  useEffect(() => {
    // Only load if slide index actually changed
    if (editor && currentSlide && prevSlideIndexRef.current !== currentSlideIndex) {
      try {
        const data = JSON.parse(currentSlide.canvasData);
        editor.canvas.loadFromJSON(data, () => {
          editor.canvas.renderAll();
        });
        prevSlideIndexRef.current = currentSlideIndex;
      } catch (error) {
        console.error("Failed to load slide canvas:", error);
      }
    }
  }, [currentSlideIndex, editor, currentSlide]);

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
            <Presentation className="h-6 w-6 text-orange-600" />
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

        <Button variant="ghost" size="icon" className="h-8 w-8" title="Add Text" onClick={() => setActiveTool("text")}>
          <Type className="h-4 w-4" />
        </Button>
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

        <Button variant="ghost" size="icon" className="h-8 w-8" title="Rectangle" onClick={() => { editor?.addRectangle(); }}>
          <Square className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Circle" onClick={() => { editor?.addCircle(); }}>
          <Circle className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Shapes" onClick={() => setActiveTool("shapes")}>
          <Shapes className="h-4 w-4" />
        </Button>

        <div className="h-6 w-px bg-gray-300 mx-1" />

        <Button variant="ghost" size="icon" className="h-8 w-8" title="Image" onClick={() => setActiveTool("images")}>
          <ImageIcon className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Layout" onClick={() => setActiveTool("templates")}>
          <Layout className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" title="Fill Color" onClick={() => setActiveTool("fill")}>
          <Palette className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Icon Sidebar */}
        <SlidesSidebar
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />

        {/* Detail Panels - Absolute positioned to overlay thumbnails */}
        <div className="absolute left-[100px] top-0 bottom-0 z-20">
          <ShapeSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
            onShapeSelect={(config) => {
              // TODO: Implement fabric preview for slides editor
              console.log("Shape selected in slides editor:", config);
            }}
            isPreviewActive={false}
            cancelPreview={() => {
              // TODO: Implement preview cancellation for slides editor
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
          <ImageSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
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
        </div>

        {/* Center - Slide Thumbnails (now always at fixed position) */}
        <div className="w-56 bg-gray-50 border-r overflow-y-auto p-4 ml-[100px]">
          <Button
            onClick={addSlide}
            className="w-full mb-4"
            variant="outline"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Slide
          </Button>

          <div className="space-y-2">
            {slides.map((slide, index) => (
              <div
                key={slide.id}
                onClick={() => {
                  // Save current slide before switching
                  if (editor && index !== currentSlideIndex) {
                    const canvasData = JSON.stringify(editor.canvas.toJSON());
                    setSlides(prev => {
                      const updated = [...prev];
                      updated[currentSlideIndex] = {
                        ...updated[currentSlideIndex],
                        canvasData
                      };
                      return updated;
                    });
                  }
                  setCurrentSlideIndex(index);
                }}
                className={`p-3 border-2 rounded-lg cursor-pointer transition-all ${
                  index === currentSlideIndex
                    ? 'border-orange-500 bg-white'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="aspect-video bg-gray-100 border rounded mb-2 flex items-center justify-center">
                  <span className="text-3xl font-bold text-gray-300">{index + 1}</span>
                </div>
                <p className="text-xs text-gray-600 font-medium truncate">{slide.title}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right - Canvas Editor */}
        <div className="flex-1 overflow-auto p-8 bg-gray-100">
          <div className="max-w-6xl mx-auto">
            {/* Slide Title Input */}
            <input
              type="text"
              value={currentSlide?.title || ""}
              onChange={(e) => updateSlideTitle(e.target.value)}
              className="text-2xl font-bold border-none outline-none bg-transparent mb-4 w-full"
              placeholder="Slide Title"
            />

            {/* Fabric Canvas */}
            <div
              ref={containerRef}
              className="bg-white shadow-2xl rounded-lg overflow-hidden relative"
              style={{
                width: 960,
                height: 540,
                margin: '0 auto'
              }}
            >
              <canvas ref={canvasRef} />
            </div>

            {/* Navigation Controls */}
            <div className="flex items-center justify-between mt-6">
              <Button
                variant="outline"
                onClick={goToPrevSlide}
                disabled={currentSlideIndex === 0}
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>

              <span className="text-gray-600 font-medium">
                Slide {currentSlideIndex + 1} of {slides.length}
              </span>

              <Button
                variant="outline"
                onClick={goToNextSlide}
                disabled={currentSlideIndex === slides.length - 1}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
