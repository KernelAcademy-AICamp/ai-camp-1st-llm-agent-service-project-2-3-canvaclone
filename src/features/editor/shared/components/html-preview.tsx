import React from "react";
import { PreviewConfig, PreviewPosition } from "../hooks/use-html-preview";

interface HtmlPreviewProps {
  isActive: boolean;
  position: PreviewPosition;
  config: PreviewConfig | null;
}

export const HtmlPreview: React.FC<HtmlPreviewProps> = ({ isActive, position, config }) => {
  if (!isActive || !config) return null;

  const { type, data, size = { width: 100, height: 100 }, opacity = 0.5 } = config;

  // Render different preview based on type
  const renderPreview = () => {
    switch (type) {
      case "shape":
        const shapeType = data?.shapeType || "rectangle";

        if (shapeType === "circle") {
          return (
            <div
              style={{
                width: size.width,
                height: size.height,
                borderRadius: "50%",
                backgroundColor: `rgba(100, 255, 100, ${opacity})`,
                border: "2px solid #00ff00",
              }}
            />
          );
        } else if (shapeType === "rectangle" || shapeType === "softRectangle") {
          const borderRadius = shapeType === "softRectangle" ? "8px" : "0px";
          return (
            <div
              style={{
                width: size.width,
                height: size.height,
                borderRadius,
                backgroundColor: `rgba(255, 100, 100, ${opacity})`,
                border: "2px solid #ff0000",
              }}
            />
          );
        } else if (shapeType === "triangle" || shapeType === "inverseTriangle") {
          const rotation = shapeType === "inverseTriangle" ? "rotate(180deg)" : "rotate(0deg)";
          return (
            <div
              style={{
                width: 0,
                height: 0,
                borderLeft: `${size.width / 2}px solid transparent`,
                borderRight: `${size.width / 2}px solid transparent`,
                borderBottom: `${size.height}px solid rgba(100, 100, 255, ${opacity})`,
                transform: rotation,
              }}
            />
          );
        } else if (shapeType === "diamond") {
          return (
            <div
              style={{
                width: size.width,
                height: size.height,
                backgroundColor: `rgba(255, 200, 100, ${opacity})`,
                transform: "rotate(45deg)",
                border: "2px solid #ffa500",
              }}
            />
          );
        }
        break;

      case "image":
        return (
          <div
            style={{
              width: size.width,
              height: size.height,
              backgroundColor: `rgba(100, 150, 200, ${opacity})`,
              border: "2px dashed #4A90E2",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "12px",
              color: "#4A90E2",
            }}
          >
            IMAGE
          </div>
        );

      case "text":
        return (
          <div
            style={{
              width: size.width,
              padding: "8px",
              backgroundColor: `rgba(255, 255, 255, ${opacity})`,
              border: "2px dashed #333",
              fontSize: data?.fontSize || 16,
              color: data?.color || "#000",
            }}
          >
            {data?.text || "Text"}
          </div>
        );

      default:
        return (
          <div
            style={{
              width: size.width,
              height: size.height,
              backgroundColor: `rgba(150, 100, 200, ${opacity})`,
              border: "2px dashed #9966cc",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "12px",
              color: "#9966cc",
            }}
          >
            {type.toUpperCase()}
          </div>
        );
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        left: position.x,
        top: position.y,
        pointerEvents: "none",
        zIndex: 10000,
        transform: "translate(-50%, -50%)", // Center on cursor
      }}
    >
      {renderPreview()}
    </div>
  );
};
