"use client";

/**
 * 순수 Univer 테스트 페이지
 * @univer-원본/examples/src/sheets/main.ts 기반
 */

import { useEffect, useRef } from "react";
import { LocaleType, LogLevel, Univer, UniverInstanceType } from "@univerjs/core";
import { FUniver } from "@univerjs/core/facade";
import { UniverDocsPlugin } from "@univerjs/docs";
import { UniverDocsUIPlugin } from "@univerjs/docs-ui";
import { UniverFormulaEnginePlugin } from "@univerjs/engine-formula";
import { UniverRenderEnginePlugin } from "@univerjs/engine-render";
import { UniverSheetsPlugin } from "@univerjs/sheets";
import { UniverSheetsNumfmtPlugin } from "@univerjs/sheets-numfmt";
import { UniverSheetsZenEditorPlugin } from "@univerjs/sheets-zen-editor";
import { UniverSheetsUIPlugin } from "@univerjs/sheets-ui";
import { UniverSheetsFormulaPlugin } from "@univerjs/sheets-formula";
import { UniverUIPlugin } from "@univerjs/ui";

// Drawing 플러그인 (이미지용)
import { UniverDrawingPlugin } from "@univerjs/drawing";
import { UniverDrawingUIPlugin } from "@univerjs/drawing-ui";
import { UniverSheetsDrawingPlugin } from "@univerjs/sheets-drawing";
import { UniverSheetsDrawingUIPlugin } from "@univerjs/sheets-drawing-ui";

// Facade imports
import "@univerjs/sheets/facade";
import "@univerjs/ui/facade";
import "@univerjs/docs-ui/facade";
import "@univerjs/sheets-ui/facade";
import "@univerjs/sheets-formula/facade";
import "@univerjs/sheets-numfmt/facade";
import "@univerjs/sheets-zen-editor/facade";
import "@univerjs/sheets-drawing-ui/facade";

// CSS
import "@univerjs/design/lib/index.css";
import "@univerjs/ui/lib/index.css";
import "@univerjs/docs-ui/lib/index.css";
import "@univerjs/sheets-ui/lib/index.css";
import "@univerjs/sheets-formula-ui/lib/index.css";
import "@univerjs/sheets-numfmt-ui/lib/index.css";
import "@univerjs/sheets-drawing-ui/lib/index.css";

export default function TestUniverPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const univerRef = useRef<Univer | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    console.log("🚀 Initializing Univer...");

    // Create Univer instance
    const univer = new Univer({
      locale: LocaleType.EN_US,
      logLevel: LogLevel.VERBOSE,
    });

    // Register plugins in exact order from main.ts
    univer.registerPlugins([
      [UniverDocsPlugin],
      [UniverRenderEnginePlugin],
      [UniverUIPlugin, {
        container: containerRef.current,
      }],
      [UniverDocsUIPlugin],
      [UniverSheetsPlugin, {
        notExecuteFormula: true,
      }],
      [UniverSheetsUIPlugin],
      [UniverSheetsNumfmtPlugin],
      [UniverSheetsZenEditorPlugin], // ⭐ CRITICAL for cell editing
      [UniverFormulaEnginePlugin, { notExecuteFormula: true }],
      [UniverSheetsFormulaPlugin, { notExecuteFormula: true }],

      // Drawing plugins for images
      [UniverDrawingPlugin],
      [UniverDrawingUIPlugin],
      [UniverSheetsDrawingPlugin],
      [UniverSheetsDrawingUIPlugin],
    ]);

    // Create workbook with sample data
    univer.createUnit(UniverInstanceType.UNIVER_SHEET, {
      id: "test-workbook",
      name: "Test Workbook",
      sheetOrder: ["sheet-01"],
      sheets: {
        "sheet-01": {
          id: "sheet-01",
          name: "Sheet1",
          cellData: {
            0: {
              0: { v: "Hello Univer!" },
              1: { v: "셀 입력 테스트" },
            },
            1: {
              0: { v: "Double click to edit" },
            },
          },
          rowCount: 1000,
          columnCount: 20,
        },
      },
    });

    // Create Facade API
    const univerAPI = FUniver.newAPI(univer);

    univerRef.current = univer;
    (window as any).univer = univer;
    (window as any).univerAPI = univerAPI;

    console.log("✅ Univer initialized successfully!");
    console.log("📋 You can now edit cells by double-clicking");

    return () => {
      console.log("🧹 Cleaning up Univer...");
      univer.dispose();
      univerRef.current = null;
      (window as any).univer = undefined;
      (window as any).univerAPI = undefined;
    };
  }, []);

  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      {/* Univer container - full screen */}
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
    </div>
  );
}
