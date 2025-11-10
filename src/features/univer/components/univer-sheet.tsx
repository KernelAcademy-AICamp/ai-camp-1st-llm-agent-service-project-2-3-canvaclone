"use client";

import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import {
  LocaleType,
  LogLevel,
  Univer,
  UniverInstanceType,
  ICommandService,
  Tools,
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
import zhCN from "@univerjs/sheets/locale/zh-CN";
import enUS from "@univerjs/sheets/locale/en-US";
import zhCNUI from "@univerjs/sheets-ui/locale/zh-CN";
import enUSUI from "@univerjs/sheets-ui/locale/en-US";
import zhCNFormula from "@univerjs/sheets-formula/locale/zh-CN";
import enUSFormula from "@univerjs/sheets-formula/locale/en-US";
import zhCNDocsUI from "@univerjs/docs-ui/locale/zh-CN";
import enUSDocsUI from "@univerjs/docs-ui/locale/en-US";
import zhCNUI2 from "@univerjs/ui/locale/zh-CN";
import enUSUI2 from "@univerjs/ui/locale/en-US";
import zhCNSheetsZenEditor from "@univerjs/sheets-zen-editor/locale/zh-CN";
import enUSSheetsZenEditor from "@univerjs/sheets-zen-editor/locale/en-US";

// Import CSS files
import "@univerjs/design/lib/index.css";
import "@univerjs/ui/lib/index.css";
import "@univerjs/docs-ui/lib/index.css";
import "@univerjs/sheets-ui/lib/index.css";
import "@univerjs/sheets-zen-editor/lib/index.css";
import "../styles/univer-override.css";

// Merge locales
const locales = {
  [LocaleType.ZH_CN]: Tools.deepMerge(
    zhCNUI2,
    zhCN,
    zhCNUI,
    zhCNFormula,
    zhCNDocsUI,
    zhCNSheetsZenEditor
  ),
  [LocaleType.EN_US]: Tools.deepMerge(
    enUSUI2,
    enUS,
    enUSUI,
    enUSFormula,
    enUSDocsUI,
    enUSSheetsZenEditor
  ),
};

// Default workbook data
const DEFAULT_WORKBOOK_DATA = {
  id: "workbook-01",
  name: "Canvas Spreadsheet",
  sheetOrder: ["sheet-01"],
  sheets: {
    "sheet-01": {
      id: "sheet-01",
      name: "Sheet1",
      cellData: {},
      rowCount: 1000,
      columnCount: 20,
    },
  },
};

interface UniverSheetProps {
  onCellClick?: (row: number, col: number) => void;
  className?: string;
  zoom?: number;
}

export interface UniverSheetHandle {
  getUniver: () => Univer | null;
  focusContainer: () => void;
  getUniverAPI: () => any;
}

const UniverSheetComponent = forwardRef<UniverSheetHandle, UniverSheetProps>((props, ref) => {
  const { onCellClick, className = "", zoom = 1 } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const univerRef = useRef<Univer | null>(null);
  const workbookRef = useRef<any>(null);

  useImperativeHandle(ref, () => ({
    getUniver: () => univerRef.current,
    focusContainer: () => {
      if (containerRef.current) {
        containerRef.current.focus();
        console.log(`🎯 Univer container focused`);
      }
    },
    getUniverAPI: () => {
      if (!univerRef.current) return null;
      try {
        const injector = (univerRef.current as any).__getInjector();
        const { FUniver } = require('@univerjs/sheets-ui');
        return new FUniver(univerRef.current, injector);
      } catch (e) {
        console.error("Failed to get Univer API:", e);
        return null;
      }
    },
  }));

  useEffect(() => {
    if (!containerRef.current) {
      console.error("❌ Container ref is null");
      return;
    }

    const container = containerRef.current;

    // Set the ID on the container element - EXACTLY like the reference example
    container.id = "univer-app";

    // Small delay to ensure DOM is ready and container has dimensions
    const timer = setTimeout(() => {
      console.log("🚀 Initializing Univer...");

      // Check container dimensions before initialization
      console.log("Container element:", container);
      console.log("Container dimensions:", container.offsetWidth, "x", container.offsetHeight);
      console.log("Container parent:", container.parentElement);

      if (!container.offsetWidth || !container.offsetHeight) {
        console.error("❌ Container has no dimensions!");
        return;
      }

      try {
      // Create Univer instance
      const univer = new Univer({
        theme: defaultTheme,
        locale: LocaleType.EN_US,
        locales,
        logLevel: LogLevel.VERBOSE,
      });

      // core plugins - EXACTLY like original sheets example
      univer.registerPlugin(UniverRenderEnginePlugin);
      univer.registerPlugin(UniverUIPlugin, {
        container: "univer-app",  // Pass the ID as a string, not DOM element
        header: true,
        footer: true,
      });
      univer.registerPlugin(UniverDocsPlugin);
      univer.registerPlugin(UniverDocsUIPlugin);
      univer.registerPlugin(UniverSheetsPlugin);
      univer.registerPlugin(UniverSheetsUIPlugin);

      // sheet feature plugins - EXACT ORDER FROM WORKING SAMPLE
      univer.registerPlugin(UniverSheetsNumfmtPlugin);
      univer.registerPlugin(UniverFormulaEnginePlugin);
      univer.registerPlugin(UniverSheetsFormulaPlugin);

      // ZEN EDITOR PLUGIN - CRITICAL FOR CELL EDITING
      univer.registerPlugin(UniverSheetsZenEditorPlugin);

      console.log("✅ All plugins registered successfully!");

      // Create workbook
      const workbook = univer.createUnit(UniverInstanceType.UNIVER_SHEET, DEFAULT_WORKBOOK_DATA);

      univerRef.current = univer;
      workbookRef.current = workbook;

      console.log("🎉 Univer initialization complete!");

      // Add keyboard event handlers for hiding cursor
      let typingTimer: NodeJS.Timeout | null = null;

      const handleKeyDown = () => {
        container.classList.add('typing');

        // Clear existing timer
        if (typingTimer) {
          clearTimeout(typingTimer);
        }

        // Remove typing class after 1 second of no typing
        typingTimer = setTimeout(() => {
          container.classList.remove('typing');
        }, 1000);
      };

      const handleMouseMove = () => {
        container.classList.remove('typing');
        if (typingTimer) {
          clearTimeout(typingTimer);
        }
      };

      container.addEventListener('keydown', handleKeyDown);
      container.addEventListener('mousemove', handleMouseMove);

      // Add cell click listener
      const injector = (univer as any).__getInjector();
      const commandService = injector.get(ICommandService);

      const selectionDisposable = commandService.onCommandExecuted((commandInfo: any) => {
        if (commandInfo.id === 'sheet.operation.set-selections') {
          const selections = commandInfo.params?.selections;
          if (selections && selections.length > 0) {
            const selection = selections[0];
            const row = selection.primary?.actualRow ?? selection.range?.startRow ?? 0;
            const col = selection.primary?.actualColumn ?? selection.range?.startColumn ?? 0;
            console.log(`✅ Cell clicked: Row ${row}, Col ${col}`);
            props.onCellClick?.(row, col);
          }
        }

        // Handle cell edit mode - just log it, don't interfere
        if (commandInfo.id === 'sheet.operation.set-cell-edit-visible') {
          const params = commandInfo.params;
          if (params?.visible) {
            console.log('🔧 Cell edit mode activated');
            // Let Univer handle everything naturally
          }
        }
      });

        // Store disposable for cleanup
        (univer as any).__selectionDisposable = selectionDisposable;

        // Store event handlers for cleanup
        (container as any).__handleKeyDown = handleKeyDown;
        (container as any).__handleMouseMove = handleMouseMove;

      } catch (error) {
        console.error("❌ Error initializing Univer:", error);
      }
    }, 50); // 50ms delay

    return () => {
      clearTimeout(timer);

      // Clean up event listeners
      if (containerRef.current) {
        const container = containerRef.current;
        const handlers = container as any;
        if (handlers.__handleKeyDown) {
          container.removeEventListener('keydown', handlers.__handleKeyDown);
        }
        if (handlers.__handleMouseMove) {
          container.removeEventListener('mousemove', handlers.__handleMouseMove);
        }
      }

      if (univerRef.current) {
        const univer = univerRef.current as any;

        // Clean up event listener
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
        workbookRef.current = null;
      }
    };
  }, []); // Empty dependency array

  return (
    <div
      ref={containerRef}
      className={`univer-container ${className}`}
      style={{
        height: "100%",
        overflow: "hidden",
      }}
    />
  );
});

UniverSheetComponent.displayName = "UniverSheet";

export const UniverSheet = UniverSheetComponent;