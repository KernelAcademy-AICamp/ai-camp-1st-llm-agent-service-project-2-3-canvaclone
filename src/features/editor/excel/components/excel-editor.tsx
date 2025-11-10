"use client";

/**
 * Univer Excel Editor with Full Editor Layout
 * Includes: Navbar, Sidebar, Toolbar, Footer, HTML Preview System
 */

import { useEffect, useRef, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { LocaleType, LogLevel, Univer, UniverInstanceType, UserManagerService, ICommandService } from "@univerjs/core";
import { FUniver } from "@univerjs/core/facade";
import { UniverDocsPlugin } from "@univerjs/docs";
import { UniverDocsUIPlugin } from "@univerjs/docs-ui";
import { UniverFormulaEnginePlugin } from "@univerjs/engine-formula";
import { UniverRenderEnginePlugin } from "@univerjs/engine-render";
import { UniverRPCMainThreadPlugin } from "@univerjs/rpc";
import { UniverSheetsPlugin } from "@univerjs/sheets";
import { UniverSheetsConditionalFormattingPlugin } from "@univerjs/sheets-conditional-formatting";
import { UniverSheetsDataValidationPlugin } from "@univerjs/sheets-data-validation";
import { UniverSheetsFilterPlugin } from "@univerjs/sheets-filter";
import { UniverSheetsFormulaPlugin } from "@univerjs/sheets-formula";
import { UniverSheetsHyperLinkPlugin } from "@univerjs/sheets-hyper-link";
import { UniverSheetsNotePlugin } from "@univerjs/sheets-note";
import { UniverSheetsNumfmtPlugin } from "@univerjs/sheets-numfmt";
import { UniverSheetsSortPlugin } from "@univerjs/sheets-sort";
import { UniverSheetsTablePlugin} from "@univerjs/sheets-table";
import { UniverSheetsThreadCommentPlugin } from "@univerjs/sheets-thread-comment";
import { UniverSheetsUIPlugin } from "@univerjs/sheets-ui";
import { UniverSheetsZenEditorPlugin } from "@univerjs/sheets-zen-editor";
import { UniverUIPlugin } from "@univerjs/ui";
import { UniverNetworkPlugin } from "@univerjs/network";
import { UniverDrawingPlugin, IDrawingManagerService } from "@univerjs/drawing";
import { UniverDrawingUIPlugin } from "@univerjs/drawing-ui";
import { UniverDocsDrawingUIPlugin } from "@univerjs/docs-drawing-ui";
import { UniverSheetsDrawingPlugin } from "@univerjs/sheets-drawing";
import { UniverSheetsDrawingUIPlugin } from "@univerjs/sheets-drawing-ui";
import ImportCSVButtonPlugin from "@/app/editor/excel/[projectId]/custom/import-csv-button";
import ExportCSVButtonPlugin from "@/app/editor/excel/[projectId]/custom/export-csv-button";
import { DEFAULT_WORKBOOK_DATA_DEMO } from "@/app/editor/excel/[projectId]/mockdata/default-workbook-data-demo";
import DesignEnUS from "@univerjs/design/locale/en-US";
import DocsUIEnUS from "@univerjs/docs-ui/locale/en-US";
import SheetsEnUS from "@univerjs/sheets/locale/en-US";
import SheetsUIEnUS from "@univerjs/sheets-ui/locale/en-US";
import UIEnUS from "@univerjs/ui/locale/en-US";
import "@univerjs/sheets/facade";
import "@univerjs/ui/facade";
import "@univerjs/docs-ui/facade";
import "@univerjs/sheets-ui/facade";
import "@univerjs/sheets-formula/facade";
import "@univerjs/sheets-numfmt/facade";
import "@univerjs/sheets-zen-editor/facade";
import "@univerjs/sheets-drawing-ui/facade";
import "@univerjs/design/lib/index.css";
import "@univerjs/ui/lib/index.css";
import "@univerjs/docs-ui/lib/index.css";
import "@univerjs/sheets-ui/lib/index.css";
import "@univerjs/sheets-formula-ui/lib/index.css";
import "@univerjs/sheets-numfmt-ui/lib/index.css";
import "@univerjs/sheets-drawing-ui/lib/index.css";
import { useHtmlPreview, type PreviewConfig, type PreviewPosition } from "@/features/editor/shared/hooks/use-html-preview";
import { HtmlPreview } from "@/features/editor/shared/components/html-preview";
import { ActiveTool } from "@/features/editor/types";
import { exportToExcel } from "@/features/editor/excel/utils/export-xlsx";

const Navbar = dynamic(() => import("@/features/editor/components/navbar").then(m => ({ default: m.Navbar })), { ssr: false, loading: () => <div className="h-[68px] bg-gray-100" /> });
const Footer = dynamic(() => import("@/features/editor/components/footer").then(m => ({ default: m.Footer })), { ssr: false, loading: () => <div className="h-[56px] bg-gray-100" /> });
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

interface ExcelEditorProps {
  projectId: string;
}

export const ExcelEditor = ({ projectId }: ExcelEditorProps) => {
  const univerInstanceRef = useRef<any>(null);
  const workerRef = useRef<Worker | null>(null);
  const lazyLoadTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [activeTool, setActiveTool] = useState<ActiveTool>("select");
  const [univerZoom, setUniverZoom] = useState(1.0);
  const [showAddImageButton, setShowAddImageButton] = useState(false);

  const onChangeActiveTool = useCallback((tool: ActiveTool) => {
    setActiveTool(tool);
  }, []);

  const handlePreviewComplete = useCallback(
    async (position: PreviewPosition, config: PreviewConfig, isInUniverArea: boolean) => {
      console.log("✅ HTML Preview Complete!", position, config);
      console.log("📊 In Univer Area:", isInUniverArea);

      // Only create object if clicked in Univer (Excel) area
      if (!isInUniverArea) {
        console.log("❌ Clicked outside Univer area - preview cancelled");
        return;
      }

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
          const activeWorkbook = univerAPI.getActiveWorkbook();
          if (!activeWorkbook) return;
          const activeSheet = activeWorkbook.getActiveSheet();
          if (!activeSheet) return;
          const workbookId = activeWorkbook.getId();
          const sheetId = activeSheet.getSheetId();
          const drawingId = `image-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

          // Use mouse position from preview
          const imageLeft = position.x;
          const imageTop = position.y;
          const imageWidth = config.size?.width || 200;
          const imageHeight = config.size?.height || 200;

          const drawingParam = {
            unitId: workbookId, subUnitId: sheetId, drawingId: drawingId, drawingType: 0,
            imageSourceType: 'BASE64', source: base64,
            transform: { left: imageLeft, top: imageTop, width: imageWidth, height: imageHeight },
            docTransform: {
              size: { width: imageWidth, height: imageHeight },
              positionH: { relativeFrom: 0, posOffset: imageLeft },
              positionV: { relativeFrom: 1, posOffset: imageTop },
              angle: 0,
            },
            behindDoc: 0, title: '', description: '', layoutType: 0, wrapText: 0,
            distB: 0, distL: 0, distR: 0, distT: 0,
          };

          const drawingManagerService = injector.get(IDrawingManagerService);
          if (!drawingManagerService) return;
          const { undo, redo, objects } = drawingManagerService.getBatchAddOp([drawingParam]);

          await commandService.executeCommand("sheet.mutation.set-drawing-apply", {
            op: redo, unitId: workbookId, subUnitId: sheetId, objects: objects, type: 0,
          });

          console.log("✅ Image created at position:", position);
        } catch (error) {
          console.error("Failed to create image:", error);
        }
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

  const handleAddImage = async () => {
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
      const activeWorkbook = univerAPI.getActiveWorkbook();
      if (!activeWorkbook) return;
      const activeSheet = activeWorkbook.getActiveSheet();
      if (!activeSheet) return;
      const workbookId = activeWorkbook.getId();
      const sheetId = activeSheet.getSheetId();
      const drawingId = `image-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const randomLeft = Math.floor(Math.random() * 1000);
      const randomTop = Math.floor(Math.random() * 800);

      const drawingParam = {
        unitId: workbookId, subUnitId: sheetId, drawingId: drawingId, drawingType: 0,
        imageSourceType: 'BASE64', source: base64,
        transform: { left: randomLeft, top: randomTop, width: 200, height: 200 },
        docTransform: {
          size: { width: 200, height: 200 },
          positionH: { relativeFrom: 0, posOffset: randomLeft },
          positionV: { relativeFrom: 1, posOffset: randomTop },
          angle: 0,
        },
        behindDoc: 0, title: '', description: '', layoutType: 0, wrapText: 0,
        distB: 0, distL: 0, distR: 0, distT: 0,
      };

      const drawingManagerService = injector.get(IDrawingManagerService);
      if (!drawingManagerService) return;
      const { undo, redo, objects } = drawingManagerService.getBatchAddOp([drawingParam]);

      await commandService.executeCommand("sheet.mutation.set-drawing-apply", {
        op: redo, unitId: workbookId, subUnitId: sheetId, objects: objects, type: 0,
      });
    } catch (error) {}
  };

  const handleImportExcel = async () => {
    try {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.xlsx,.xls';
      input.onchange = async (e: any) => {
        const file = e.target?.files?.[0];
        if (!file) return;

        const univerAPI = (window as any).univerAPI;
        if (!univerAPI) return;

        const arrayBuffer = await file.arrayBuffer();
        const data = new Uint8Array(arrayBuffer);

        // Save workbook using Univer API
        const activeWorkbook = univerAPI.getActiveWorkbook();
        if (activeWorkbook) {
          await activeWorkbook.save(data);
        }
      };
      input.click();
    } catch (error) {
      console.error('Excel import failed:', error);
    }
  };

  const handleExportExcel = async () => {
    const univerAPI = (window as any).univerAPI;
    if (univerAPI) {
      await exportToExcel(univerAPI);
    }
  };

  useEffect(() => {
    const container = document.getElementById('univer-container');
    if (!container || univerInstanceRef.current) return;

    const initialize = () => {
      const univer = new Univer({
        locale: LocaleType.EN_US,
        locales: {
          [LocaleType.EN_US]: { ...DesignEnUS, ...UIEnUS, ...DocsUIEnUS, ...SheetsEnUS, ...SheetsUIEnUS },
        },
        logLevel: LogLevel.VERBOSE,
      });

      const worker = new Worker(new URL('@/app/editor/excel/[projectId]/worker.ts', import.meta.url), { type: 'module' });
      workerRef.current = worker;

      univer.registerPlugins([
        [UniverRPCMainThreadPlugin, { workerURL: worker }], [UniverDocsPlugin], [UniverRenderEnginePlugin],
        [UniverUIPlugin, { container: 'univer-container' }], [UniverDocsUIPlugin],
        [UniverSheetsPlugin, { notExecuteFormula: true, autoHeightForMergedCells: true }],
        [UniverSheetsUIPlugin], [UniverSheetsNumfmtPlugin], [UniverSheetsZenEditorPlugin],
        [UniverFormulaEnginePlugin, { notExecuteFormula: true }], [UniverSheetsFormulaPlugin, { notExecuteFormula: true }],
        [UniverSheetsDataValidationPlugin], [UniverSheetsConditionalFormattingPlugin], [UniverSheetsFilterPlugin],
        [UniverSheetsSortPlugin], [UniverSheetsHyperLinkPlugin], [UniverSheetsThreadCommentPlugin],
        [UniverSheetsTablePlugin], [UniverNetworkPlugin], [UniverSheetsNotePlugin],
        [UniverDrawingPlugin], [UniverSheetsDrawingPlugin], [ImportCSVButtonPlugin], [ExportCSVButtonPlugin],
      ]);

      const injector = univer.__getInjector();
      const userManagerService = injector.get(UserManagerService);
      userManagerService.setCurrentUser({ userID: 'Owner_qxVnhPbQ', name: 'Owner', avatar: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAACXBIWXMAAAsTAAALEwEAmpwYAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAInSURBVHgBtZU9TxtBEIbfWRzFSIdkikhBSqRQkJqkCKTCFkqVInSUSaT0wC8w/gXxD4gU2nRJkXQWhAZowDUUWKIwEgWWbEEB3mVmx3dn4DA2nB/ppNuPeWd29mMIPXDr+RxwtgRHeW6+guNPRxogqnL7Dwz9psJ27S4NShaeZTH3kwXy6I81dlRKcmRui88swdq9AcSFL7Buz1Vmlns64MiLsCjzwnIYHLH57tbfFbs7KRaXyEU8FVZofqccOfA5l7Q8LPIkGrwnb2RPNEXWFVMUF3L+kDCk0btDDAMzOm5YfAHDwp4tG74wnzAsiOYMnJ3GoDybA7IT98/jm5+JNnfiIzAS6LlqHQBN/i6b2t/cV1Hh6BfwYlHnHP4AXi5q/8kmMMpOs8+BixZw/Fd6xUEHEbnkgclvQP2fGp7uShRKnQ3G32rkjV1th8JhIGG7tR/JyjGteSOZELwGMmNqIIigRCLRh2OZIE6BjItdd7pCW6Uhm1zzkUtungSxwEUzNpQ+GQumtH1ej1MqgmNT6vwmhCq5yuwq56EYTbgeQUz3yvrpV1b4ok3nYJ+eYhgYmjRUqErx2EDq0Fr8FhG++iqVGqxlUJI/70Ar0UgJaWHj6hYVHJrfKssAHot1JfqwE9WVWzXZVd5z2Ws/4PnmtEjkXeKJDvxUecLbWOXH/DP6QQ4J72NS0adedp1aseBfXP8odlZFfPvBF7SN/8hky1TYuPOAXAEipMx15u5ToAAAAABJRU5ErkJggg==', anonymous: false, canBindAnonymous: false });
      univer.createUnit(UniverInstanceType.UNIVER_SHEET, DEFAULT_WORKBOOK_DATA_DEMO);

      lazyLoadTimeoutRef.current = setTimeout(async () => {
        const { UniverSheetsFormulaUIPlugin } = await import("@univerjs/sheets-formula-ui");
        const { UniverSheetsNumfmtUIPlugin } = await import("@univerjs/sheets-numfmt-ui");
        const { UniverSheetsDataValidationUIPlugin } = await import("@univerjs/sheets-data-validation-ui");
        const { UniverSheetsConditionalFormattingUIPlugin } = await import("@univerjs/sheets-conditional-formatting-ui");
        const { UniverSheetsFilterUIPlugin } = await import("@univerjs/sheets-filter-ui");
        const { UniverSheetsNoteUIPlugin } = await import("@univerjs/sheets-note-ui");
        const { UniverSheetsTableUIPlugin } = await import("@univerjs/sheets-table-ui");
        const { UniverSheetsThreadCommentUIPlugin } = await import("@univerjs/sheets-thread-comment-ui");
        const { UniverThreadCommentUIPlugin } = await import("@univerjs/thread-comment-ui");
        univer.registerPlugins([[UniverDrawingUIPlugin], [UniverDocsDrawingUIPlugin], [UniverSheetsNumfmtUIPlugin], [UniverThreadCommentUIPlugin], [UniverSheetsThreadCommentUIPlugin], [UniverSheetsNoteUIPlugin], [UniverSheetsTableUIPlugin], [UniverSheetsFormulaUIPlugin], [UniverSheetsDataValidationUIPlugin], [UniverSheetsConditionalFormattingUIPlugin], [UniverSheetsFilterUIPlugin, { useRemoteFilterValuesGenerator: false }], [UniverSheetsDrawingUIPlugin]]);
        lazyLoadTimeoutRef.current = null;
      }, 50);

      univer.onDispose(() => { worker.terminate(); (window as any).univer = undefined; (window as any).univerAPI = undefined; });
      (window as any).univer = univer;
      (window as any).univerAPI = FUniver.newAPI(univer);
      univerInstanceRef.current = univer;
      workerRef.current = worker;
      setShowAddImageButton(true);
    };

    initialize();

    return () => {
      if (lazyLoadTimeoutRef.current) { clearTimeout(lazyLoadTimeoutRef.current); lazyLoadTimeoutRef.current = null; }
      if (univerInstanceRef.current) { univerInstanceRef.current.dispose(); univerInstanceRef.current = null; workerRef.current = null; }
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const dummyEditor = undefined;

  return (
    <div className="h-full flex flex-col">
      <Navbar id={projectId} editor={dummyEditor} activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} showUniver={true} showCanvas={false} onToggleUniver={() => {}} onToggleCanvas={() => {}} />
      <div className="absolute h-[calc(100%-68px)] w-full top-[68px] flex">
        <Sidebar activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} />
        <ShapeSidebar editor={dummyEditor} activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} onShapeSelect={onShapeSelect} isPreviewActive={isPreviewActive} cancelPreview={cancelPreview} />
        <FillColorSidebar editor={dummyEditor} activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} />
        <StrokeColorSidebar editor={dummyEditor} activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} />
        <StrokeWidthSidebar editor={dummyEditor} activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} />
        <OpacitySidebar editor={dummyEditor} activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} />
        <TextSidebar editor={dummyEditor} activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} />
        <FontSidebar editor={dummyEditor} activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} />
        <TemplateSidebar editor={dummyEditor} activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} />
        <FilterSidebar editor={dummyEditor} activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} />
        <DrawSidebar editor={dummyEditor} activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} />
        <SettingsSidebar editor={dummyEditor} activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} />
        <main className="bg-muted flex-1 overflow-auto relative flex flex-col">
          <Toolbar editor={dummyEditor} activeTool={activeTool} onChangeActiveTool={onChangeActiveTool} key="excel-toolbar" />
          <div className="flex-1 h-[calc(100%-124px)] relative bg-white">
            {/* Univer Excel Container - CRITICAL: must have 'univer-container' class for HTML preview detection */}
            <div id="univer-container" className="univer-container absolute inset-0 w-full h-full" style={{ zIndex: 1, pointerEvents: 'auto', backgroundColor: 'rgba(255, 255, 255, 0.95)' }} />
            {showAddImageButton && (
              <>
                <button onClick={handleAddImage} style={{ position: "absolute", top: "20px", right: "20px", zIndex: 1000, padding: "12px 24px", backgroundColor: "#4CAF50", color: "white", border: "none", borderRadius: "6px", fontSize: "16px", fontWeight: "bold", cursor: "pointer", boxShadow: "0 2px 8px rgba(0,0,0,0.2)" }} onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#45a049")} onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#4CAF50")}>
                  📷 Add Image
                </button>

                {/* Excel Import/Export Buttons */}
                <div style={{ position: "absolute", top: "80px", right: "20px", zIndex: 1000, display: "flex", flexDirection: "column", gap: "12px" }}>
                  <button
                    onClick={handleImportExcel}
                    style={{
                      padding: "16px 32px",
                      backgroundColor: "#2196F3",
                      color: "white",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "18px",
                      fontWeight: "bold",
                      cursor: "pointer",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      minWidth: "240px",
                      justifyContent: "center"
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#1976D2")}
                    onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#2196F3")}
                  >
                    📥 엑셀로 임포트하기
                  </button>

                  <button
                    onClick={handleExportExcel}
                    style={{
                      padding: "16px 32px",
                      backgroundColor: "#FF9800",
                      color: "white",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "18px",
                      fontWeight: "bold",
                      cursor: "pointer",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      minWidth: "240px",
                      justifyContent: "center"
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#F57C00")}
                    onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#FF9800")}
                  >
                    📤 엑셀로 내보내기
                  </button>
                </div>
              </>
            )}
          </div>
          <Footer editor={dummyEditor} univerZoom={univerZoom} onUniverZoomChange={setUniverZoom} />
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
