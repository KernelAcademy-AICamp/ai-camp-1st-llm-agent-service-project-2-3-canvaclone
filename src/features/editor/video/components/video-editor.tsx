"use client";

import { fabric } from "fabric";
import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Pause, SkipBack, SkipForward } from "lucide-react";

import { Navbar } from "@/features/editor/shared/components/navbar";
import { Footer } from "@/features/editor/shared/components/footer";
import { useFabricPreview, type PreviewConfig, type PreviewPosition } from "@/features/editor/shared/hooks/use-fabric-preview";
import { VideoPlayerWrapper } from "@/features/video-editor/components/video-player-wrapper";
import { VideoToolbar } from "./video-toolbar";
import { Button } from "@/components/ui/button";

interface VideoEditorProps {
  projectId: string;
}

export const VideoEditor = ({ projectId }: VideoEditorProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const videoPlayerRef = useRef<any>(null);

  const [activeTool, setActiveTool] = useState<"select" | "images" | "text" | "shapes">("select");
  const [showVideo, setShowVideo] = useState(true);
  const [showCanvas, setShowCanvas] = useState(true);
  const [videoZoom, setVideoZoom] = useState(1.0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Handle preview completion - add overlay to video
  const handlePreviewComplete = useCallback(
    (position: PreviewPosition, config: PreviewConfig) => {
      console.log("Preview completed at:", position, "Config:", config);

      // TODO: Create overlay object at the specified position
      // This will be mapped to video timeline

      switch (config.type) {
        case "image":
          console.log("Adding image overlay to video at", position);
          break;
        case "text":
          console.log("Adding text overlay to video at", position);
          break;
        case "shape":
          console.log("Adding shape overlay to video at", position);
          break;
        default:
          console.log("Adding", config.type, "overlay to video at", position);
      }

      setActiveTool("select");
    },
    []
  );

  const { startPreview, cancelPreview, isPreviewActive } = useFabricPreview({
    canvas: fabricCanvasRef.current,
    onComplete: handlePreviewComplete,
  });

  // Initialize Fabric canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      controlsAboveOverlay: true,
      preserveObjectStacking: true,
      backgroundColor: "transparent",
      selection: activeTool === "select",
      perPixelTargetFind: true,
      targetFindTolerance: 5,
    });

    fabricCanvasRef.current = canvas;

    return () => {
      canvas.dispose();
      fabricCanvasRef.current = null;
    };
  }, []);

  // Handle tool changes
  const handleToolChange = useCallback(
    (tool: "select" | "images" | "text" | "shapes") => {
      if (tool === activeTool) {
        setActiveTool("select");
        cancelPreview();
        return;
      }

      setActiveTool(tool);

      if (isPreviewActive) {
        cancelPreview();
      }

      // Start preview for overlay tools
      if (tool === "images") {
        startPreview({
          type: "image",
          size: { width: 200, height: 150 },
          opacity: 0.5,
        });
      } else if (tool === "text") {
        startPreview({
          type: "text",
          data: { text: "Text Overlay" },
          size: { width: 200, height: 50 },
          opacity: 0.5,
        });
      } else if (tool === "shapes") {
        startPreview({
          type: "shape",
          data: { shapeType: "rectangle" },
          size: { width: 100, height: 100 },
          opacity: 0.5,
        });
      }
    },
    [activeTool, isPreviewActive, cancelPreview, startPreview]
  );

  // Handle video player mount
  const handleVideoPlayerMount = useCallback((playerInstance: any) => {
    videoPlayerRef.current = playerInstance;

    playerInstance.on("play", () => setIsPlaying(true));
    playerInstance.on("pause", () => setIsPlaying(false));
    playerInstance.on("timeupdate", () => {
      setCurrentTime(playerInstance.currentTime());
    });
    playerInstance.on("loadedmetadata", () => {
      setDuration(playerInstance.duration());
    });
  }, []);

  // Video controls
  const handlePlayPause = () => {
    if (!videoPlayerRef.current) return;
    if (isPlaying) {
      videoPlayerRef.current.pause();
    } else {
      videoPlayerRef.current.play();
    }
  };

  const handleSkipBack = () => {
    if (!videoPlayerRef.current) return;
    videoPlayerRef.current.currentTime(Math.max(0, currentTime - 5));
  };

  const handleSkipForward = () => {
    if (!videoPlayerRef.current) return;
    videoPlayerRef.current.currentTime(Math.min(duration, currentTime + 5));
  };

  // Simple editor object for navbar/footer compatibility
  const editorObject = fabricCanvasRef.current
    ? {
        canvas: fabricCanvasRef.current,
        canUndo: () => false,
        canRedo: () => false,
        onUndo: () => {},
        onRedo: () => {},
        saveJson: () => {
          console.log("Save video project");
        },
        savePng: () => {
          console.log("Export video frame");
        },
        saveJpg: () => {
          console.log("Export video frame");
        },
        saveSvg: () => {
          console.log("Export video");
        },
        loadJson: () => {},
      }
    : undefined;

  return (
    <div className="h-full flex flex-col">
      <Navbar
        id={projectId}
        editor={editorObject as any}
        activeTool={activeTool as any}
        onChangeActiveTool={handleToolChange as any}
        showUniver={showVideo}
        showCanvas={showCanvas}
        onToggleUniver={setShowVideo}
        onToggleCanvas={setShowCanvas}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Left Toolbar */}
        <VideoToolbar activeTool={activeTool} onToolChange={handleToolChange} />

        {/* Main Editor Area */}
        <main className="flex-1 flex flex-col bg-gray-900">
          {/* Video Preview Area */}
          <div className="flex-1 flex items-center justify-center p-8">
            <div
              className="relative bg-black"
              style={{
                width: "960px",
                height: "540px",
                transform: `scale(${videoZoom})`,
                transformOrigin: "center",
                transition: "transform 0.2s ease",
              }}
            >
              {/* Video player layer */}
              {showVideo && (
                <div className="absolute inset-0" style={{ zIndex: 1 }}>
                  <VideoPlayerWrapper onMount={handleVideoPlayerMount} />
                </div>
              )}

              {/* Canvas layer for overlays */}
              {showCanvas && (
                <div
                  ref={containerRef}
                  className="absolute inset-0"
                  style={{
                    zIndex: 2,
                    pointerEvents: isPreviewActive ? "auto" : "none",
                  }}
                >
                  <canvas ref={canvasRef} />
                </div>
              )}
            </div>
          </div>

          {/* Timeline & Controls */}
          <div className="h-48 bg-gray-800 border-t border-gray-700">
            {/* Video Controls */}
            <div className="h-16 flex items-center justify-center gap-4 border-b border-gray-700">
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-gray-700"
                onClick={handleSkipBack}
              >
                <SkipBack className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-gray-700 w-12 h-12"
                onClick={handlePlayPause}
              >
                {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-gray-700"
                onClick={handleSkipForward}
              >
                <SkipForward className="w-5 h-5" />
              </Button>
              <div className="text-white text-sm ml-4">
                {Math.floor(currentTime)}s / {Math.floor(duration)}s
              </div>
            </div>

            {/* Timeline */}
            <div className="flex-1 p-4">
              <div className="h-full bg-gray-700 rounded">
                <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                  Timeline (Placeholder for video timeline UI)
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      <Footer
        editor={editorObject as any}
        univerZoom={videoZoom}
        onUniverZoomChange={setVideoZoom}
      />
    </div>
  );
};
