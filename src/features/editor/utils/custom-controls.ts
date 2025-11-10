/**
 * Fabric.js 커스텀 컨트롤 설정
 * 회전 핸들 크기 확대 및 사용성 개선
 */

declare const fabric: any;

/**
 * 커스텀 회전 아이콘 렌더링 함수
 */
function renderRotateIcon(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  styleOverride: any,
  fabricObject: any
) {
  const size = 24;
  ctx.save();
  ctx.translate(left, top);
  ctx.rotate((fabricObject.angle || 0) * (Math.PI / 180));

  // 원형 배경
  ctx.beginPath();
  ctx.arc(0, 0, size / 2, 0, 2 * Math.PI);
  ctx.fillStyle = styleOverride.fill || "#3b82f6"; // Tailwind blue-500
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();

  // 회전 화살표 아이콘
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 화살표 경로
  ctx.beginPath();
  ctx.arc(0, 0, 6, -Math.PI / 2, Math.PI, false);
  ctx.stroke();

  // 화살표 머리
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(-8, -2);
  ctx.moveTo(-6, 0);
  ctx.lineTo(-4, -2);
  ctx.stroke();

  ctx.restore();
}

/**
 * 각도 표시 툴팁 렌더링
 */
function renderAngleTooltip(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  angle: number
) {
  ctx.save();
  ctx.translate(left, top - 40);

  // 툴팁 배경
  const text = `${Math.round(angle)}°`;
  ctx.font = "12px sans-serif";
  const textWidth = ctx.measureText(text).width;
  const padding = 6;

  ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
  ctx.beginPath();
  ctx.roundRect(
    -textWidth / 2 - padding,
    -12,
    textWidth + padding * 2,
    24,
    4
  );
  ctx.fill();

  // 툴팁 텍스트
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, 0);

  ctx.restore();
}

/**
 * 회전 핸들 액션 핸들러 (스냅 기능 포함)
 */
function rotationWithSnapping(
  eventData: any,
  transform: any,
  x: number,
  y: number
) {
  const target = transform.target;
  const centerPoint = target.getCenterPoint();

  // 마우스와 객체 중심 간의 각도 계산
  const angle = Math.atan2(y - centerPoint.y, x - centerPoint.x);
  let degrees = (angle * 180) / Math.PI - 90;

  // Shift 키를 누르면 15도 단위로 스냅
  if (eventData.shiftKey) {
    degrees = Math.round(degrees / 15) * 15;
  }

  target.angle = degrees;
  return true;
}

/**
 * 커스텀 컨트롤 초기화
 */
export function initializeCustomControls() {
  if (typeof fabric === "undefined") {
    console.warn("Fabric.js not loaded, skipping custom controls initialization");
    return;
  }

  try {
    // 모든 Fabric 객체에 커스텀 회전 컨트롤 적용
    if (fabric.Object && fabric.Object.prototype && fabric.Object.prototype.controls) {
      // 회전 핸들 (mtr - Middle Top Rotate)
      fabric.Object.prototype.controls.mtr = new fabric.Control({
        x: 0,
        y: -0.5,
        offsetY: -45, // 핸들을 객체 위로 더 멀리 배치
        cursorStyle: "crosshair",
        actionHandler: rotationWithSnapping,
        actionName: "rotate",
        render: renderRotateIcon,
        cornerSize: 28, // 클릭 영역 확대 (기본: 12)
        touchCornerSize: 40, // 터치 디바이스에서 더 큰 영역
        withConnection: true, // 객체와 핸들 연결선 표시
      });

      // 다른 컨트롤들도 크기 확대
      const controlNames = ["tl", "tr", "bl", "br", "ml", "mt", "mr", "mb"];
      controlNames.forEach((name) => {
        if (fabric.Object.prototype.controls[name]) {
          fabric.Object.prototype.controls[name].cornerSize = 16; // 기본: 12
          fabric.Object.prototype.controls[name].touchCornerSize = 24;
        }
      });

      // 회전 중 각도 표시 활성화
      fabric.Object.prototype.on = function (eventName: string, handler: any) {
        if (eventName === "rotating") {
          const originalHandler = handler;
          handler = function (e: any) {
            // 각도 표시 (커스텀 렌더링)
            const canvas = e.target.canvas;
            if (canvas) {
              canvas.requestRenderAll();
            }
            return originalHandler(e);
          };
        }
        return this._on?.(eventName, handler);
      };

      console.log("Custom Fabric.js controls initialized successfully");
    }
  } catch (error) {
    console.error("Failed to initialize custom controls:", error);
  }
}

/**
 * 특정 객체에만 커스텀 컨트롤 적용
 */
export function applyCustomControlsToObject(obj: any) {
  if (!obj || !obj.controls) return;

  try {
    obj.controls.mtr = new fabric.Control({
      x: 0,
      y: -0.5,
      offsetY: -45,
      cursorStyle: "crosshair",
      actionHandler: rotationWithSnapping,
      actionName: "rotate",
      render: renderRotateIcon,
      cornerSize: 28,
      touchCornerSize: 40,
      withConnection: true,
    });

    // 코너 핸들 크기 조정
    const controlNames = ["tl", "tr", "bl", "br", "ml", "mt", "mr", "mb"];
    controlNames.forEach((name) => {
      if (obj.controls[name]) {
        obj.controls[name].cornerSize = 16;
        obj.controls[name].touchCornerSize = 24;
      }
    });
  } catch (error) {
    console.error("Failed to apply custom controls to object:", error);
  }
}

/**
 * 캔버스에 각도 표시 오버레이 추가
 */
export function enableAngleDisplay(canvas: any) {
  if (!canvas) return;

  let rotatingObject: any = null;

  canvas.on("object:rotating", (e: any) => {
    rotatingObject = e.target;
    canvas.requestRenderAll();
  });

  canvas.on("after:render", () => {
    if (rotatingObject && rotatingObject.angle !== undefined) {
      const ctx = canvas.getContext();
      const center = rotatingObject.getCenterPoint();
      const zoom = canvas.getZoom();
      const vpt = canvas.viewportTransform;

      // 뷰포트 좌표로 변환
      const x = center.x * zoom + vpt[4];
      const y = center.y * zoom + vpt[5];

      renderAngleTooltip(ctx, x, y, rotatingObject.angle);
    }
  });

  canvas.on("mouse:up", () => {
    rotatingObject = null;
    canvas.requestRenderAll();
  });
}

/**
 * 모든 커스텀 기능 한 번에 적용
 */
export function setupEnhancedControls(canvas: any) {
  initializeCustomControls();
  enableAngleDisplay(canvas);

  console.log("Enhanced Fabric.js controls enabled");
}
