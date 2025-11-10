"use client";

import { useEffect, useRef } from "react";
import { LocaleType, LogLevel, Univer, UniverInstanceType } from "@univerjs/core";
import { defaultTheme } from "@univerjs/design";
import { UniverDocsPlugin } from "@univerjs/docs";
import { UniverDocsUIPlugin } from "@univerjs/docs-ui";
import { UniverFormulaEnginePlugin } from "@univerjs/engine-formula";
import { UniverRenderEnginePlugin } from "@univerjs/engine-render";
import { UniverSheetsPlugin } from "@univerjs/sheets";
import { UniverSheetsFormulaPlugin } from "@univerjs/sheets-formula";
import { UniverSheetsNumfmtPlugin } from "@univerjs/sheets-numfmt";
import { UniverSheetsUIPlugin } from "@univerjs/sheets-ui";
import { UniverSheetsZenEditorPlugin } from "@univerjs/sheets-zen-editor";
import { UniverUIPlugin } from "@univerjs/ui";

import enUS from "@univerjs/sheets-ui/locale/en-US";

import "@univerjs/design/lib/index.css";
import "@univerjs/ui/lib/index.css";
import "@univerjs/docs-ui/lib/index.css";
import "@univerjs/sheets-ui/lib/index.css";
import "@univerjs/sheets-zen-editor/lib/index.css";

const locales = {
  [LocaleType.EN_US]: enUS,
};

const DEFAULT_WORKBOOK_DATA = {
  id: "test-workbook-old",
  name: "Test Spreadsheet OLD",
  sheetOrder: ["sheet-01"],
  sheets: {
    "sheet-01": {
      id: "sheet-01",
      name: "Sheet1",
      cellData: {},
      rowCount: 100,
      columnCount: 20,
    },
  },
};

export default function TestUniverOldPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const univerRef = useRef<Univer | null>(null);

  useEffect(() => {
    if (!containerRef.current || univerRef.current) {
      return;
    }

    const container = containerRef.current;
    container.id = "test-univer-app-old";

    const timer = setTimeout(() => {
      console.log("🚀 TEST-OLD: Starting Univer initialization (registerPlugin singular)...");

      const univer = new Univer({
        theme: defaultTheme,
        locale: LocaleType.EN_US,
        locales,
        logLevel: LogLevel.VERBOSE,
      });

      console.log("✅ TEST-OLD: Univer instance created");

      // USE registerPlugin (SINGULAR) like univer-sheet.tsx
      univer.registerPlugin(UniverRenderEnginePlugin);
      univer.registerPlugin(UniverUIPlugin, {
        container: "test-univer-app-old",
        header: true,
        footer: true,
      });
      univer.registerPlugin(UniverDocsPlugin);
      univer.registerPlugin(UniverDocsUIPlugin);
      univer.registerPlugin(UniverSheetsPlugin);
      univer.registerPlugin(UniverSheetsUIPlugin);
      univer.registerPlugin(UniverSheetsNumfmtPlugin);
      univer.registerPlugin(UniverFormulaEnginePlugin);
      univer.registerPlugin(UniverSheetsFormulaPlugin);
      univer.registerPlugin(UniverSheetsZenEditorPlugin);

      console.log("✅ TEST-OLD: All plugins registered");

      univer.createUnit(UniverInstanceType.UNIVER_SHEET, DEFAULT_WORKBOOK_DATA);

      console.log("✅ TEST-OLD: Workbook created");

      univerRef.current = univer;
    }, 50);

    return () => {
      clearTimeout(timer);

      if (univerRef.current) {
        try {
          univerRef.current.dispose();
          console.log("✅ TEST-OLD: Univer disposed");
        } catch (error) {
          console.error("❌ TEST-OLD: Error disposing Univer:", error);
        }
        univerRef.current = null;
      }
    };
  }, []);

  return (
    <div style={{ width: "100vw", height: "100vh", overflow: "hidden" }}>
      <h1 style={{ padding: "10px", margin: 0, background: "#ffeb3b" }}>
        Univer 테스트 (OLD - registerPlugin 단수형)
      </h1>
      <div
        ref={containerRef}
        style={{
          width: "100%",
          height: "calc(100vh - 50px)",
          overflow: "hidden",
        }}
      />
    </div>
  );
}
