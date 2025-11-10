"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  LocaleType,
  LogLevel,
  Univer,
  UniverInstanceType,
  UserManagerService,
  BooleanNumber,
  DocumentFlavor,
  ICommandService,
  DrawingTypeEnum,
  ObjectRelativeFromH,
  ObjectRelativeFromV,
  PositionedObjectLayoutType,
  WrapTextType
} from "@univerjs/core";
import { FUniver } from "@univerjs/core/facade";
import { UniverDocsPlugin } from "@univerjs/docs";
import { UniverDocsDrawingUIPlugin } from "@univerjs/docs-drawing-ui";
import { UniverDocsHyperLinkUIPlugin } from "@univerjs/docs-hyper-link-ui";
import { UniverDocsQuickInsertUIPlugin } from "@univerjs/docs-quick-insert-ui";
import { UniverDocsThreadCommentUIPlugin } from "@univerjs/docs-thread-comment-ui";
import { UniverDocsUIPlugin } from "@univerjs/docs-ui";
import { UniverFormulaEnginePlugin } from "@univerjs/engine-formula";
import { UniverRenderEnginePlugin, ptToPixel } from "@univerjs/engine-render";
import { UniverUIPlugin } from "@univerjs/ui";

import DesignEnUS from "@univerjs/design/locale/en-US";
import UIEnUS from "@univerjs/ui/locale/en-US";
import DocsUIEnUS from "@univerjs/docs-ui/locale/en-US";

import { useHtmlPreview, type PreviewConfig, type PreviewPosition } from "@/features/editor/shared/hooks/use-html-preview";
import { HtmlPreview } from "@/features/editor/shared/components/html-preview";
import { ActiveTool } from "@/features/editor/types";

import "@univerjs/design/lib/index.css";
import "@univerjs/ui/lib/index.css";
import "@univerjs/docs-ui/lib/index.css";

// Facade imports for API access
import "@univerjs/docs-ui/facade";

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

interface WordEditorProps {
  projectId: string;
}

const DEFAULT_DOCUMENT_DATA = {
  id: 'word-doc',
  body: {
    dataStream: 'Double-click anywhere to start typing...\r\n\r\nThis is your Univer Docs document.\r\n',
    textRuns: [],
    paragraphs: [
      { startIndex: 0 },
      { startIndex: 43 },
      { startIndex: 83 },
    ],
  },
  documentStyle: {
    pageSize: {
      width: ptToPixel(595),   // A4 width (595pt)
      height: ptToPixel(842),  // A4 height (842pt)
    },
    documentFlavor: DocumentFlavor.TRADITIONAL,
    marginTop: ptToPixel(50),
    marginBottom: ptToPixel(50),
    marginRight: ptToPixel(50),
    marginLeft: ptToPixel(50),
  },
};

export const WordEditor = ({ projectId }: WordEditorProps) => {
  const univerInstanceRef = useRef<any>(null);

  const [activeTool, setActiveTool] = useState<ActiveTool>("select");
  const [documentZoom, setDocumentZoom] = useState(1.0);

  const onChangeActiveTool = useCallback((tool: ActiveTool) => {
    setActiveTool(tool);
  }, []);

  const handlePreviewComplete = useCallback(
    async (position: PreviewPosition, config: PreviewConfig, isInUniverArea: boolean) => {
      if (!isInUniverArea) return;

      if (config.type === "shape" || config.type === "image") {
        try {
          const response = await fetch('/coming_soon.png');
          const blob = await response.blob();
          const base64 = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(blob);
          });

          const univer = univerInstanceRef.current;
          if (!univer) return;
          const injector = univer.__getInjector();
          const commandService = injector.get(ICommandService);
          if (!commandService) return;
          const univerAPI = (window as any).univerAPI;
          if (!univerAPI) return;
          const activeDoc = univerAPI.getActiveDocument();
          if (!activeDoc) return;
          const docId = activeDoc.getId();
          const drawingId = `image-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

          const imageWidth = config.size?.width || 200;
          const imageHeight = config.size?.height || 200;

          // Get Word document container to calculate proper coordinates
          const univerContainer = document.getElementById('univer-docs-container');
          if (!univerContainer) return;

          const containerRect = univerContainer.getBoundingClientRect();

          // Find the actual doc canvas element
          const docCanvas = univerContainer.querySelector('canvas');
          if (!docCanvas) return;

          const canvasRect = docCanvas.getBoundingClientRect();

          // Convert screen coordinates to document coordinates
          // Account for container position and scroll
          const docX = position.x - canvasRect.left;
          const docY = position.y - canvasRect.top;

          // Create transform using document coordinates
          const transform = {
            left: docX,
            top: docY,
            width: imageWidth,
            height: imageHeight,
            angle: 0,
          };

          // Create docTransform for Word-specific positioning
          // Use PARAGRAPH for vertical positioning (like original Univer)
          const docTransform = {
            size: {
              width: imageWidth,
              height: imageHeight,
            },
            positionH: {
              relativeFrom: ObjectRelativeFromH.PAGE,
              posOffset: docX,
            },
            positionV: {
              relativeFrom: ObjectRelativeFromV.PARAGRAPH,
              posOffset: docY,
            },
            angle: 0,
          };

          const docDrawing = {
            unitId: docId,
            subUnitId: docId,
            drawingId: drawingId,
            drawingType: DrawingTypeEnum.DRAWING_IMAGE,
            imageSourceType: 'BASE64',
            source: base64,
            transform: transform,
            docTransform: docTransform,
            behindDoc: BooleanNumber.FALSE,
            title: '',
            description: '',
            layoutType: PositionedObjectLayoutType.WRAP_SQUARE, // Makes image draggable!
            wrapText: WrapTextType.BOTH_SIDES,
            isMultiTransform: BooleanNumber.FALSE, // Enable page boundary limits
            distB: 0,
            distL: 0,
            distR: 0,
            distT: 0,
          };

          // Use correct command ID and parameter structure
          await commandService.executeCommand('doc.command.insert-doc-image', {
            unitId: docId,
            drawings: [docDrawing],
          });
        } catch (error) {
          // Silent fail
        }
      }

      onChangeActiveTool("select");
    },
    [onChangeActiveTool, documentZoom]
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

  // Initialize Univer Docs
  useEffect(() => {
    const container = document.getElementById('univer-docs-container');
    if (!container || univerInstanceRef.current) return;

    console.log("🚀 Initializing Univer Docs...");

    const univer = new Univer({
      locale: LocaleType.EN_US,
      locales: {
        [LocaleType.EN_US]: {
          ...DesignEnUS,
          ...UIEnUS,
          ...DocsUIEnUS,
        },
      },
      logLevel: LogLevel.VERBOSE,
    });

    // Core plugins
    univer.registerPlugin(UniverRenderEnginePlugin);
    univer.registerPlugin(UniverFormulaEnginePlugin);
    univer.registerPlugin(UniverUIPlugin, {
      container: 'univer-docs-container',
    });

    // Docs plugins
    univer.registerPlugin(UniverDocsPlugin);
    univer.registerPlugin(UniverDocsUIPlugin, {
      container: 'univerdoc',
      layout: {
        docContainerConfig: {
          innerLeft: false,
        },
      },
    });

    // Drawing plugin (dependencies are auto-registered)
    univer.registerPlugin(UniverDocsDrawingUIPlugin);
    univer.registerPlugin(UniverDocsThreadCommentUIPlugin);
    univer.registerPlugin(UniverDocsHyperLinkUIPlugin);
    univer.registerPlugin(UniverDocsQuickInsertUIPlugin);

    const injector = univer.__getInjector();
    const userManagerService = injector.get(UserManagerService);
    userManagerService.setCurrentUser({
      userID: 'Owner_qxVnhPbQ',
      name: 'Owner',
      avatar: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAACXBIWXMAAAsTAAALEwEAmpwYAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAInSURBVHgBtZU9TxtBEIbfWRzFSIdkikhBSqRQkJqkCKTCFkqVInSUSaT0wC8w/gXxD4gU2nRJkXQWhAZowDUUWKIwEgWWbEEB3mVmx3dn4DA2nB/ppNuPeWd29mMIPXDr+RxwtgRHeW6+guNPRxogqnL7Dwz9psJ27S4NShaeZTH3kwXy6I81dlRKcmRui88swdq9AcSFL7Buz1Vmlns64MiLsCjzwnIYHLH57tbfFbs7KRaXyEU8FVZofqccOfA5l7Q8LPIkGrwnb2RPNEXWFVMUF3L+kDCk0btDDAMzOm5YfAHDwp4tG74wnzAsiOYMnJ3GoDybA7IT98/jm5+JNnfiIzAS6LlqHQBN/i6b2t/cV1Hh6BfwYlHnHP4AXi5q/8kmMMpOs8+BixZw/Fd6xUEHEbnkgclvQP2fGp7uShRKnQ3G32rkjV1th8JhIGG7tR/JyjGteSOZELwGMmNqIIigRCLRh2OZIE6BjItdd7pCW6Uhm1zzkUtungSxwEUzNpQ+GQumtH1ej1MqgmNT6vwmhCq5yuwq56EYTbgeQUz3yvrpV1b4ok3nYJ+eYhgYmjRUqErx2EDq0Fr8FhG++iqVGqxlUJI/70Ar0UgJaWHj6hYVHJrfKssAHot1JfqwE9WVWzXZVd5z2Ws/4PnmtEjkXeKJDvxUecLbWOXH/DP6QQ4J72NS0adedp1aseBfXP8odlZFfPvBF7SN/8hky1TYuPOAXAEipMx15u5ToAAAAABJRU5ErkJggg==',
      anonymous: false,
      canBindAnonymous: false,
    });

    univer.createUnit(UniverInstanceType.UNIVER_DOC, DEFAULT_DOCUMENT_DATA);

    univer.onDispose(() => {
      (window as any).univer = undefined;
      (window as any).univerAPI = undefined;
    });

    (window as any).univer = univer;
    (window as any).univerAPI = FUniver.newAPI(univer);
    univerInstanceRef.current = univer;

    console.log("✅ Univer Docs initialized with all plugins");

    return () => {
      if (univerInstanceRef.current) {
        univerInstanceRef.current.dispose();
        univerInstanceRef.current = null;
      }
    };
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
            key="word-toolbar"
          />

          <div className="flex-1 h-[calc(100%-124px)] relative bg-white">
            {/* Univer Docs Container - CRITICAL: must have 'univer-container' class for HTML preview detection */}
            <div
              id="univer-docs-container"
              className="univer-container absolute inset-0 w-full h-full"
              style={{ zIndex: 1, pointerEvents: 'auto' }}
            />
          </div>

          <Footer
            editor={dummyEditor}
            univerZoom={documentZoom}
            onUniverZoomChange={setDocumentZoom}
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
