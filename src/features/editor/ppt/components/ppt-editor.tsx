"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

import { useHtmlPreview, type PreviewConfig, type PreviewPosition } from "@/features/editor/shared/hooks/use-html-preview";
import { HtmlPreview } from "@/features/editor/shared/components/html-preview";
import { ActiveTool } from "@/features/editor/types";

// Dynamic imports for all sidebar/toolbar components
const Navbar = dynamic(() => import("@/features/editor/components/navbar").then(m => ({ default: m.Navbar })), { ssr: false });
const Footer = dynamic(() => import("@/features/editor/components/footer").then(m => ({ default: m.Footer })), { ssr: false });
const Sidebar = dynamic(() => import("@/features/editor/components/sidebar").then(m => ({ default: m.Sidebar })), { ssr: false });
const Toolbar = dynamic(() => import("@/features/editor/components/toolbar").then(m => ({ default: m.Toolbar })), { ssr: false });
const ShapeSidebar = dynamic(() => import("@/features/editor/components/shape-sidebar").then(m => ({ default: m.ShapeSidebar })), { ssr: false });
const FillColorSidebar = dynamic(() => import("@/features/editor/components/fill-color-sidebar").then(m => ({ default: m.FillColorSidebar })), { ssr: false });
const StrokeColorSidebar = dynamic(() => import("@/features/editor/components/stroke-color-sidebar").then(m => ({ default: m.StrokeColorSidebar })), { ssr: false });
const StrokeWidthSidebar = dynamic(() => import("@/features/editor/components/stroke-width-sidebar").then(m => ({ default: m.StrokeWidthSidebar })), { ssr: false });
const OpacitySidebar = dynamic(() => import("@/features/editor/components/opacity-sidebar").then(m => ({ default: m.OpacitySidebar })), { ssr: false });
const TextSidebar = dynamic(() => import("@/features/editor/components/text-sidebar").then(m => ({ default: m.TextSidebar })), { ssr: false });
const FontSidebar = dynamic(() => import("@/features/editor/components/font-sidebar").then(m => ({ default: m.FontSidebar })), { ssr: false });
const FilterSidebar = dynamic(() => import("@/features/editor/components/filter-sidebar").then(m => ({ default: m.FilterSidebar })), { ssr: false });
const DrawSidebar = dynamic(() => import("@/features/editor/components/draw-sidebar").then(m => ({ default: m.DrawSidebar })), { ssr: false });
const TemplateSidebar = dynamic(() => import("@/features/editor/components/template-sidebar").then(m => ({ default: m.TemplateSidebar })), { ssr: false });
const SettingsSidebar = dynamic(() => import("@/features/editor/components/settings-sidebar").then(m => ({ default: m.SettingsSidebar })), { ssr: false });

interface PPTEditorProps {
  projectId: string;
}

export const PPTEditor = ({ projectId }: PPTEditorProps) => {
  const slideContainerRef = useRef<HTMLDivElement>(null);

  const [activeTool, setActiveTool] = useState<ActiveTool>("select");
  const [slideZoom, setSlideZoom] = useState(1.0);

  const onChangeActiveTool = useCallback((tool: ActiveTool) => {
    setActiveTool(tool);
  }, []);

  const handlePreviewComplete = useCallback(
    (position: PreviewPosition, config: PreviewConfig, isInUniverArea: boolean) => {
      console.log("✅ HTML Preview Complete!", position, config);
      console.log("📊 In Univer Area:", isInUniverArea);

      if (!isInUniverArea) {
        console.log("❌ Clicked outside Univer area - preview cancelled");
        return;
      }

      if (config.type === "shape") {
        console.log("🎨 Creating shape in PPT - not yet implemented");
      } else if (config.type === "image") {
        console.log("📷 Creating image in PPT - not yet implemented");
      }

      onChangeActiveTool("select");
    },
    [onChangeActiveTool]
  );

  const { startPreview, cancelPreview, isPreviewActive, previewPosition, currentConfig } = useHtmlPreview({
    onComplete: handlePreviewComplete,
  });

  const onShapeSelect = useCallback((config: PreviewConfig) => {
    console.log("🎯 onShapeSelect called:", config);
    startPreview(config);
  }, [startPreview]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const dummyEditor = undefined;

  return (
    <div className="h-full flex flex-col">
      <Navbar
        id={projectId}
        editor={dummyEditor}
        activeTool={activeTool}
        onChangeActiveTool={onChangeActiveTool}
        showUniver={true}
        showCanvas={false}
        onToggleUniver={() => {}}
        onToggleCanvas={() => {}}
      />

      <div className="absolute h-[calc(100%-68px)] w-full top-[68px] flex">
        <Sidebar
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <ShapeSidebar
          editor={dummyEditor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
          onShapeSelect={onShapeSelect}
          isPreviewActive={isPreviewActive}
          cancelPreview={cancelPreview}
        />
        <FillColorSidebar
          editor={dummyEditor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <StrokeColorSidebar
          editor={dummyEditor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <StrokeWidthSidebar
          editor={dummyEditor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <OpacitySidebar
          editor={dummyEditor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <TextSidebar
          editor={dummyEditor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <FontSidebar
          editor={dummyEditor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <TemplateSidebar
          editor={dummyEditor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <FilterSidebar
          editor={dummyEditor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <DrawSidebar
          editor={dummyEditor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <SettingsSidebar
          editor={dummyEditor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />

        <main className="bg-muted flex-1 overflow-auto relative flex flex-col">
          <Toolbar
            editor={dummyEditor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
            key="ppt-toolbar"
          />

          <div className="flex-1 h-[calc(100%-124px)] relative bg-gray-900 flex items-center justify-center">
            {/* Univer Slides Container - CRITICAL: must have 'univer-container' class for HTML preview detection */}
            <div
              ref={slideContainerRef}
              className="univer-container relative bg-white shadow-2xl"
              style={{
                width: "960px",
                height: "540px",
                transform: `scale(${slideZoom})`,
                transformOrigin: "center",
                transition: "transform 0.2s ease",
                zIndex: 1,
              }}
            >
              <div className="absolute inset-0 flex items-center justify-center text-gray-300">
                <div className="text-center">
                  <h2 className="text-3xl font-bold mb-2">Slide 1</h2>
                  <p className="text-lg">Click to add content</p>
                  <p className="text-sm mt-4 text-gray-400">Univer Slides placeholder</p>
                </div>
              </div>
            </div>
          </div>

          <Footer
            editor={dummyEditor}
            univerZoom={slideZoom}
            onUniverZoomChange={setSlideZoom}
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
