"use client";

import { useEffect, useRef } from "react";
import { LocaleType, LogLevel, Univer, UniverInstanceType, Tools } from "@univerjs/core";
import { defaultTheme } from "@univerjs/design";
import { UniverDocsPlugin } from "@univerjs/docs";
import { UniverDocsUIPlugin } from '@univerjs/docs-ui';
import { UniverFormulaEnginePlugin } from "@univerjs/engine-formula";
import { UniverRenderEnginePlugin } from "@univerjs/engine-render";
import { UniverSheetsPlugin } from "@univerjs/sheets";
import { UniverSheetsFormulaPlugin } from "@univerjs/sheets-formula";
import { UniverSheetsNumfmtPlugin } from "@univerjs/sheets-numfmt";
import { UniverSheetsUIPlugin } from "@univerjs/sheets-ui";
import { UniverUIPlugin } from "@univerjs/ui";
import { UniverSheetsZenEditorPlugin } from '@univerjs/sheets-zen-editor';

// Import locales
import enUS from "@univerjs/sheets-ui/locale/en-US";
import enUSFormula from "@univerjs/sheets-formula/locale/en-US";
import enUSUI from "@univerjs/ui/locale/en-US";

// Import CSS
import "@univerjs/design/lib/index.css";
import "@univerjs/ui/lib/index.css";
import "@univerjs/docs-ui/lib/index.css";
import "@univerjs/sheets-ui/lib/index.css";
import "@univerjs/sheets-zen-editor/lib/index.css";

const locales = {
  [LocaleType.EN_US]: Tools.deepMerge(
    {},
    enUS,
    enUSUI,
    enUSFormula
  ),
};

export default function UniverSheetSimple() {
  const containerRef = useRef<HTMLDivElement>(null);
  const univerRef = useRef<Univer | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Create a unique ID for this instance
    const containerId = `univer-${Date.now()}`;
    containerRef.current.id = containerId;

    // Initialize Univer EXACTLY like the working example
    const univer = new Univer({
      theme: defaultTheme,
      locale: LocaleType.EN_US,
      locales,
      logLevel: LogLevel.VERBOSE,
    });

    // Register plugins in EXACT order from working example
    univer.registerPlugin(UniverRenderEnginePlugin);
    univer.registerPlugin(UniverUIPlugin, {
      container: containerId,
      header: true,
      footer: true,
    });
    univer.registerPlugin(UniverDocsPlugin);
    univer.registerPlugin(UniverDocsUIPlugin);
    univer.registerPlugin(UniverSheetsPlugin);
    univer.registerPlugin(UniverSheetsUIPlugin);

    // Sheet feature plugins
    univer.registerPlugin(UniverSheetsNumfmtPlugin);
    univer.registerPlugin(UniverFormulaEnginePlugin);
    univer.registerPlugin(UniverSheetsFormulaPlugin);
    univer.registerPlugin(UniverSheetsZenEditorPlugin);

    // Create workbook
    univer.createUnit(UniverInstanceType.UNIVER_SHEET, {
      id: 'workbook-simple',
      name: 'Test Spreadsheet',
      sheetOrder: ['sheet-01'],
      sheets: {
        'sheet-01': {
          id: 'sheet-01',
          name: 'Sheet1',
          cellData: {
            0: {
              0: { v: 'Hello' },
              1: { v: 'World' },
            }
          },
          rowCount: 100,
          columnCount: 20,
        }
      }
    });

    univerRef.current = univer;

    console.log('✅ Univer Simple initialized');

    return () => {
      univer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        position: 'absolute',
        top: 0,
        left: 0,
      }}
    />
  );
}