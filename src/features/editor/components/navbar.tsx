"use client";

import { useState } from "react";
import { CiFileOn } from "react-icons/ci";
import { BsCloudCheck } from "react-icons/bs";
import { useFilePicker } from "use-file-picker";
import {
  ChevronDown,
  Download,
  MousePointerClick,
  Redo2,
  Undo2,
  FileSpreadsheet
} from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { Logo } from "@/features/editor/components/logo";
import { LayerToggle } from "@/features/editor/components/layer-toggle";

import { cn } from "@/lib/utils";
import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UploadProgress, type ProgressStatus } from "@/components/upload-progress";

interface NavbarProps {
  id: string;
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
  showUniver?: boolean;
  showCanvas?: boolean;
  onToggleUniver?: (show: boolean) => void;
  onToggleCanvas?: (show: boolean) => void;
};

export const Navbar = ({
  id,
  editor,
  activeTool,
  onChangeActiveTool,
  showUniver = true,
  showCanvas = true,
  onToggleUniver,
  onToggleCanvas,
}: NavbarProps) => {
  // Auto-save to LocalStorage - always saved
  const currentStatus = "success"; // LocalStorage always saved

  // 프로그레스 state
  const [showProgress, setShowProgress] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressStatus, setProgressStatus] = useState<ProgressStatus>("idle");
  const [progressMessage, setProgressMessage] = useState("");

  const { openFilePicker } = useFilePicker({
    accept: ".json",
    onFilesSuccessfullySelected: ({ plainFiles }: any) => {
      if (plainFiles && plainFiles.length > 0) {
        const file = plainFiles[0];
        const reader = new FileReader();
        reader.readAsText(file, "UTF-8");
        reader.onload = () => {
          editor?.loadJson(reader.result as string);
        };
      }
    },
  });

  const { openFilePicker: openExcelPicker } = useFilePicker({
    accept: ".xlsx,.xls,.json",
    onFilesSuccessfullySelected: async ({ plainFiles }: any) => {
      if (plainFiles && plainFiles.length > 0) {
        const file = plainFiles[0];

        setShowProgress(true);
        setProgress(0);
        setProgressStatus("loading");
        setProgressMessage("Reading file...");

        try {
          if (file.name.endsWith('.json')) {
            // Handle JSON template import
            const reader = new FileReader();
            reader.readAsText(file, "UTF-8");
            reader.onload = async () => {
              try {
                setProgress(30);
                setProgressStatus("processing");
                setProgressMessage("Converting template...");

                const data = JSON.parse(reader.result as string);

                setProgress(60);

                // Check if it's Univer format
                if (data.sheets || data.type === "univer-excel") {
                  const { default: FabricUniverConverter } = await import('@/features/univer/utils/fabric-univer-converter');

                  setProgress(80);
                  setProgressMessage("Loading to canvas...");

                  const workbook = data.type === "univer-excel" ? data.workbook : data;
                  await FabricUniverConverter.univerToFabric(workbook, {
                    canvas: editor?.canvas
                  });
                } else {
                  // Regular Fabric JSON
                  editor?.loadJson(reader.result as string);
                }

                setProgress(100);
                setProgressStatus("success");
                setProgressMessage("Template loaded successfully!");

                setTimeout(() => {
                  setShowProgress(false);
                }, 1500);
              } catch (error) {
                console.error('Failed to import file:', error);
                setProgressStatus("error");
                setProgressMessage(error instanceof Error ? error.message : "Failed to import file");
              }
            };
          } else {
            // Handle Excel file import
            setProgress(20);
            setProgressStatus("processing");
            setProgressMessage("Importing Excel file...");

            const { default: FabricUniverConverter } = await import('@/features/univer/utils/fabric-univer-converter');

            const workbook = await FabricUniverConverter.importFromExcel(file, (prog) => {
              setProgress(20 + prog * 0.6); // 20-80%
            });

            setProgress(80);
            setProgressMessage("Loading to canvas...");

            await FabricUniverConverter.univerToFabric(workbook, {
              canvas: editor?.canvas
            });

            setProgress(100);
            setProgressStatus("success");
            setProgressMessage("Excel file imported successfully!");

            setTimeout(() => {
              setShowProgress(false);
            }, 1500);
          }
        } catch (error) {
          console.error('Failed to import file:', error);
          setProgressStatus("error");
          setProgressMessage(error instanceof Error ? error.message : "Failed to import file");
        }
      }
    },
  });

  return (
    <nav className="w-full flex items-center p-4 h-[68px] gap-x-8 border-b lg:pl-[34px]">
      <Logo />
      <div className="w-full flex items-center gap-x-1 h-full">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="ghost">
              File
              <ChevronDown className="size-4 ml-2" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-60">
            <DropdownMenuItem
              onClick={() => openFilePicker()}
              className="flex items-center gap-x-2"
            >
              <CiFileOn className="size-8" />
              <div>
                <p>Open JSON</p>
                <p className="text-xs text-muted-foreground">
                  Open a JSON file
                </p>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => openExcelPicker()}
              className="flex items-center gap-x-2"
            >
              <FileSpreadsheet className="size-8" />
              <div>
                <p>Import Template</p>
                <p className="text-xs text-muted-foreground">
                  Open Excel or Template file
                </p>
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Separator orientation="vertical" className="mx-2" />
        <Hint label="Select" side="bottom" sideOffset={10}>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onChangeActiveTool("select")}
            className={cn(activeTool === "select" && "bg-gray-100")}
          >
            <MousePointerClick className="size-4" />
          </Button>
        </Hint>
        <Hint label="Undo" side="bottom" sideOffset={10}>
          <Button
            disabled={!editor?.canUndo()}
            variant="ghost"
            size="icon"
            onClick={() => editor?.onUndo()}
          >
            <Undo2 className="size-4" />
          </Button>
        </Hint>
        <Hint label="Redo" side="bottom" sideOffset={10}>
          <Button
            disabled={!editor?.canRedo()}
            variant="ghost"
            size="icon"
            onClick={() => editor?.onRedo()}
          >
            <Redo2 className="size-4" />
          </Button>
        </Hint>
        <Separator orientation="vertical" className="mx-2" />
        <div className="flex items-center gap-x-2">
          <BsCloudCheck className="size-[20px] text-muted-foreground" />
          <div className="text-xs text-muted-foreground">
            Saved
          </div>
        </div>
        <div className="ml-auto flex items-center gap-x-4">
          {onToggleUniver && onToggleCanvas && (
            <LayerToggle
              showUniver={showUniver}
              showCanvas={showCanvas}
              onToggleUniver={onToggleUniver}
              onToggleCanvas={onToggleCanvas}
            />
          )}
          <Separator orientation="vertical" className="h-6" />
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost">
                Export
                <Download className="size-4 ml-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-60">
              <DropdownMenuItem
                className="flex items-center gap-x-2"
                onClick={() => editor?.saveJson()}
              >
                <CiFileOn className="size-8" />
                <div>
                  <p>JSON</p>
                  <p className="text-xs text-muted-foreground">
                    Save for later editing
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center gap-x-2"
                onClick={async () => {
                  if (editor?.canvas) {
                    setShowProgress(true);
                    setProgress(0);
                    setProgressStatus("processing");
                    setProgressMessage("Converting canvas to template...");

                    try {
                      const { default: FabricUniverConverter } = await import('@/features/univer/utils/fabric-univer-converter');

                      setProgress(30);
                      setProgressMessage("Generating template data...");

                      const workbook = FabricUniverConverter.fabricToUniver(editor.canvas);

                      setProgress(70);
                      setProgressMessage("Creating download file...");

                      const blob = new Blob([JSON.stringify(workbook, null, 2)], { type: "application/json" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `template-${Date.now()}.json`;
                      a.click();
                      URL.revokeObjectURL(url);

                      setProgress(100);
                      setProgressStatus("success");
                      setProgressMessage("Template saved successfully!");

                      setTimeout(() => {
                        setShowProgress(false);
                      }, 1500);
                    } catch (error) {
                      console.error('Failed to export template:', error);
                      setProgressStatus("error");
                      setProgressMessage(error instanceof Error ? error.message : "Failed to export template");
                    }
                  }
                }}
              >
                <FileSpreadsheet className="size-8" />
                <div>
                  <p>Template</p>
                  <p className="text-xs text-muted-foreground">
                    Save as reusable template
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center gap-x-2"
                onClick={async () => {
                  if (editor?.canvas) {
                    setShowProgress(true);
                    setProgress(0);
                    setProgressStatus("processing");
                    setProgressMessage("Converting canvas to workbook...");

                    try {
                      const { default: FabricUniverConverter } = await import('@/features/univer/utils/fabric-univer-converter');

                      setProgress(20);
                      setProgressMessage("Preparing canvas data...");

                      const workbook = FabricUniverConverter.fabricToUniver(editor.canvas);

                      setProgress(40);
                      setProgressMessage("Generating Excel file...");

                      const blob = await FabricUniverConverter.exportToExcel(workbook, (prog) => {
                        setProgress(40 + prog * 0.5); // 40-90%
                      });

                      setProgress(90);
                      setProgressMessage("Preparing download...");

                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `canvas-${Date.now()}.xlsx`;
                      a.click();
                      URL.revokeObjectURL(url);

                      setProgress(100);
                      setProgressStatus("success");
                      setProgressMessage("Excel file exported successfully!");

                      setTimeout(() => {
                        setShowProgress(false);
                      }, 1500);
                    } catch (error) {
                      console.error('Failed to export Excel:', error);
                      setProgressStatus("error");
                      setProgressMessage(error instanceof Error ? error.message : "Failed to export Excel file");
                    }
                  }
                }}
              >
                <FileSpreadsheet className="size-8 text-green-600" />
                <div>
                  <p>Excel</p>
                  <p className="text-xs text-muted-foreground">
                    Export to Excel with objects
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center gap-x-2"
                onClick={() => editor?.savePng()}
              >
                <CiFileOn className="size-8" />
                <div>
                  <p>PNG</p>
                  <p className="text-xs text-muted-foreground">
                    Best for sharing on the web
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center gap-x-2"
                onClick={() => editor?.saveJpg()}
              >
                <CiFileOn className="size-8" />
                <div>
                  <p>JPG</p>
                  <p className="text-xs text-muted-foreground">
                    Best for printing
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center gap-x-2"
                onClick={() => editor?.saveSvg()}
              >
                <CiFileOn className="size-8" />
                <div>
                  <p>SVG</p>
                  <p className="text-xs text-muted-foreground">
                    Best for editing in vector software
                  </p>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <UploadProgress
        progress={progress}
        status={progressStatus}
        message={progressMessage}
        show={showProgress}
        onCancel={() => {
          setShowProgress(false);
          setProgressStatus("idle");
        }}
      />
    </nav>
  );
};
