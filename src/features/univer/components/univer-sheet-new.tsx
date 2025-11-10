"use client";

import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import {
  LocaleType,
  LogLevel,
  Univer,
  UniverInstanceType,
  ICommandService,
} from "@univerjs/core";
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

// Import locales
import enUS from "@univerjs/sheets-ui/locale/en-US";

// Import CSS files
import "@univerjs/design/lib/index.css";
import "@univerjs/ui/lib/index.css";
import "@univerjs/docs-ui/lib/index.css";
import "@univerjs/sheets-ui/lib/index.css";
import "@univerjs/sheets-zen-editor/lib/index.css";
import "../styles/univer-override.css";

// Locales
const locales = {
  [LocaleType.EN_US]: enUS,
};

// Default workbook data
const DEFAULT_WORKBOOK_DATA = {
  id: "workbook-01",
  name: "New Spreadsheet",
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

interface UniverSheetProps {
  onCellClick?: (row: number, col: number) => void;
  className?: string;
}

export interface UniverSheetHandle {
  getUniver: () => Univer | null;
}

const UniverSheetComponent = forwardRef<UniverSheetHandle, UniverSheetProps>(
  (props, ref) => {
    const { onCellClick, className = "" } = props;
    const containerRef = useRef<HTMLDivElement>(null);
    const univerRef = useRef<Univer | null>(null);

    useImperativeHandle(ref, () => ({
      getUniver: () => univerRef.current,
    }));

    useEffect(() => {
      if (!containerRef.current || univerRef.current) {
        return;
      }

      const container = containerRef.current;
      console.log("🚀 Starting Univer initialization (SIMPLE PATTERN from univer-sample)...");

      // Create Univer instance - EXACT PATTERN FROM univer-sample-원본
      const univer = new Univer({
        theme: defaultTheme,
        locale: LocaleType.EN_US,
        locales,
        logLevel: LogLevel.VERBOSE,
      });

      // Core plugins - EXACT ORDER FROM univer-sample-원본
      univer.registerPlugin(UniverRenderEnginePlugin);
      univer.registerPlugin(UniverUIPlugin, {
        container: container,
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
      univer.registerPlugin(UniverSheetsZenEditorPlugin); // CRITICAL FOR CELL EDITING

      console.log("✅ All plugins registered");

      // Create workbook
      univer.createUnit(UniverInstanceType.UNIVER_SHEET, DEFAULT_WORKBOOK_DATA);

      univerRef.current = univer;

      console.log("🎉 Univer initialization complete!");

      // Add cell click listener if needed
      if (onCellClick) {
        const injector = (univer as any).__getInjector();
        const commandService = injector.get(ICommandService);

        const selectionDisposable = commandService.onCommandExecuted(
          (commandInfo: any) => {
            if (commandInfo.id === "sheet.operation.set-selections") {
              const selections = commandInfo.params?.selections;
              if (selections && selections.length > 0) {
                const selection = selections[0];
                const row =
                  selection.primary?.actualRow ?? selection.range?.startRow ?? 0;
                const col =
                  selection.primary?.actualColumn ??
                  selection.range?.startColumn ??
                  0;
                console.log(`✅ Cell clicked: Row ${row}, Col ${col}`);
                onCellClick(row, col);
              }
            }
          }
        );

        // Store for cleanup
        (univer as any).__selectionDisposable = selectionDisposable;
      }

      return () => {
        if (univerRef.current) {
          const univer = univerRef.current as any;

          // Clean up selection listener
          if (univer.__selectionDisposable) {
            univer.__selectionDisposable.dispose();
          }

          // Dispose Univer
          try {
            univerRef.current.dispose();
          } catch (error) {
            console.error("Error disposing Univer:", error);
          }

          univerRef.current = null;
        }
      };
    }, [onCellClick]);

    return (
      <div
        ref={containerRef}
        className={`univer-container ${className}`}
        style={{
          width: "100%",
          height: "100%",
          overflow: "hidden",
        }}
      />
    );
  }
);

UniverSheetComponent.displayName = "UniverSheetNew";

export const UniverSheetNew = UniverSheetComponent;
