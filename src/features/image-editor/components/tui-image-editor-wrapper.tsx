"use client";

import { useEffect, useRef } from "react";
import ImageEditor from "tui-image-editor";
import "tui-image-editor/dist/tui-image-editor.css";

interface TuiImageEditorWrapperProps {
  onMount?: (editorInstance: any) => void;
  initialImage?: string;
}

export const TuiImageEditorWrapper = ({
  onMount,
  initialImage,
}: TuiImageEditorWrapperProps) => {
  const editorContainerRef = useRef<HTMLDivElement>(null);
  const editorInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!editorContainerRef.current) return;

    // Initialize tui-image-editor
    const editorInstance = new ImageEditor(editorContainerRef.current, {
      includeUI: {
        loadImage: {
          path: initialImage || "",
          name: "Image",
        },
        theme: {
          "common.bi.image": "",
          "common.bisize.width": "0px",
          "common.bisize.height": "0px",
          "common.backgroundImage": "none",
          "common.backgroundColor": "#fff",
          "common.border": "0px",
        },
        menu: ["crop", "flip", "rotate", "draw", "shape", "icon", "text", "mask", "filter"],
        initMenu: "filter",
        uiSize: {
          width: "100%",
          height: "100%",
        },
        menuBarPosition: "bottom",
      },
      cssMaxWidth: 1000,
      cssMaxHeight: 800,
      selectionStyle: {
        cornerSize: 20,
        rotatingPointOffset: 70,
      },
    });

    editorInstanceRef.current = editorInstance;

    if (onMount) {
      onMount(editorInstance);
    }

    return () => {
      editorInstance.destroy();
    };
  }, []);

  return (
    <div
      ref={editorContainerRef}
      style={{
        width: "100%",
        height: "100%",
      }}
    />
  );
};
