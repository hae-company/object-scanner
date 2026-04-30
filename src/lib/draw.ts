import type { Detection } from "./yolo";
import { COCO_CLASSES, getClassColor } from "./coco-classes";

export function drawDetections(
  ctx: CanvasRenderingContext2D,
  detections: Detection[],
  timestamp: number
) {
  for (const det of detections) {
    const color = getClassColor(det.classIdx);
    const label = COCO_CLASSES[det.classIdx] || `class${det.classIdx}`;
    const conf = Math.round(det.confidence * 100);

    // Scan line animation
    const scanOffset = (timestamp * 0.002) % 1;

    // Outer glow
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(det.x, det.y, det.w, det.h);

    // Corner accents (thicker lines at corners)
    ctx.shadowBlur = 20;
    ctx.lineWidth = 3;
    const cornerLen = Math.min(det.w, det.h) * 0.15;

    // Top-left
    ctx.beginPath();
    ctx.moveTo(det.x, det.y + cornerLen);
    ctx.lineTo(det.x, det.y);
    ctx.lineTo(det.x + cornerLen, det.y);
    ctx.stroke();

    // Top-right
    ctx.beginPath();
    ctx.moveTo(det.x + det.w - cornerLen, det.y);
    ctx.lineTo(det.x + det.w, det.y);
    ctx.lineTo(det.x + det.w, det.y + cornerLen);
    ctx.stroke();

    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(det.x, det.y + det.h - cornerLen);
    ctx.lineTo(det.x, det.y + det.h);
    ctx.lineTo(det.x + cornerLen, det.y + det.h);
    ctx.stroke();

    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(det.x + det.w - cornerLen, det.y + det.h);
    ctx.lineTo(det.x + det.w, det.y + det.h);
    ctx.lineTo(det.x + det.w, det.y + det.h - cornerLen);
    ctx.stroke();

    ctx.shadowBlur = 0;

    // Scan line inside bounding box
    const scanY = det.y + det.h * scanOffset;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.moveTo(det.x, scanY);
    ctx.lineTo(det.x + det.w, scanY);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Label background (glassmorphism feel)
    const text = `${label} ${conf}%`;
    ctx.font = "bold 12px monospace";
    const textWidth = ctx.measureText(text).width;
    const labelX = det.x;
    const labelY = det.y - 4;

    ctx.fillStyle = `${color}33`; // 20% opacity
    ctx.fillRect(labelX - 2, labelY - 14, textWidth + 8, 18);

    // Label border
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.strokeRect(labelX - 2, labelY - 14, textWidth + 8, 18);

    // Label text
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 6;
    ctx.fillText(text, labelX + 2, labelY);
    ctx.shadowBlur = 0;
  }
}

export function drawScanOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timestamp: number
) {
  // Subtle scan lines across entire frame
  ctx.strokeStyle = "rgba(0, 255, 255, 0.03)";
  ctx.lineWidth = 1;
  for (let y = 0; y < height; y += 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Moving horizontal scan line
  const mainScanY = (timestamp * 0.1) % height;
  const gradient = ctx.createLinearGradient(0, mainScanY - 20, 0, mainScanY + 20);
  gradient.addColorStop(0, "rgba(0, 255, 255, 0)");
  gradient.addColorStop(0.5, "rgba(0, 255, 255, 0.08)");
  gradient.addColorStop(1, "rgba(0, 255, 255, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, mainScanY - 20, width, 40);
}
