"use client";

import { useEffect, useRef } from "react";
import { createUniver, LocaleType, mergeLocales } from "@univerjs/presets";
import { UniverSheetsCorePreset } from "@univerjs/preset-sheets-core";
import UniverPresetSheetsCoreEnUS from "@univerjs/preset-sheets-core/locales/en-US";

import "@univerjs/preset-sheets-core/lib/index.css";

export default function TestPresetPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const univerRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current || univerRef.current) {
      return;
    }

    const container = containerRef.current;
    container.id = "test-preset-app";

    console.log("🚀 TEST-PRESET: Starting Univer with Preset...");

    try {
      const { univer, univerAPI } = createUniver({
        locale: LocaleType.EN_US,
        locales: {
          [LocaleType.EN_US]: mergeLocales(UniverPresetSheetsCoreEnUS),
        },
        presets: [
          UniverSheetsCorePreset({
            container: "test-preset-app",
            header: true,
            footer: {},  // Empty object enables footer with default options
          }),
        ],
      });

      console.log("✅ TEST-PRESET: Univer created with preset");

      // Create workbook
      univerAPI.createWorkbook({});

      console.log("✅ TEST-PRESET: Workbook created");

      univerRef.current = { univer, univerAPI };
    } catch (error) {
      console.error("❌ TEST-PRESET: Error:", error);
    }

    return () => {
      if (univerRef.current) {
        try {
          univerRef.current.univer.dispose();
          console.log("✅ TEST-PRESET: Univer disposed");
        } catch (error) {
          console.error("❌ TEST-PRESET: Error disposing:", error);
        }
        univerRef.current = null;
      }
    };
  }, []);

  return (
    <div style={{ width: "100vw", height: "100vh", overflow: "hidden" }}>
      <h1 style={{ padding: "10px", margin: 0, background: "#4caf50", color: "white" }}>
        Univer 테스트 (PRESET 방식 - 공식 권장)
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
