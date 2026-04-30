"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { useWebcam } from "@/hooks/useWebcam";
import { useYolo } from "@/hooks/useYolo";
import { drawDetections, drawScanOverlay } from "@/lib/draw";
import { COCO_CLASSES } from "@/lib/coco-classes";
import type { Detection } from "@/lib/yolo";

interface Props {
  confidence: number;
  onDetections: (dets: Detection[]) => void;
  onFps: (fps: number) => void;
}

export function Scanner({ confidence, onDetections, onFps }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { videoRef, start: startWebcam } = useWebcam();
  const { load: loadYolo, detect, loading: modelLoading, ready: modelReady } = useYolo();
  const [status, setStatus] = useState<"idle" | "loading" | "running">("idle");
  const rafRef = useRef<number>(0);
  const fpsFrames = useRef<number[]>([]);
  const lastDetections = useRef<Detection[]>([]);
  const lastInferenceTime = useRef(0);

  const startScanning = useCallback(async () => {
    setStatus("loading");
    await startWebcam();
    await loadYolo();
    setStatus("running");
  }, [startWebcam, loadYolo]);

  // Main detection loop
  useEffect(() => {
    if (status !== "running") return;

    let running = true;

    const loop = async () => {
      if (!running || !videoRef.current || !canvasRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d")!;

      // Match canvas to video size
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      const now = performance.now();

      // Draw mirrored video every frame
      ctx.save();
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0);
      ctx.restore();

      // Run YOLO inference every 250ms (not every frame — too heavy)
      if (now - lastInferenceTime.current > 250) {
        lastInferenceTime.current = now;
        const t0 = now;

        const detections = await detect(video, confidence);
        const mirrored = detections.map(d => ({
          ...d,
          x: canvas.width - d.x - d.w,
        }));

        lastDetections.current = mirrored;
        onDetections(mirrored);

        const dt = performance.now() - t0;
        fpsFrames.current.push(dt);
        if (fpsFrames.current.length > 10) fpsFrames.current.shift();
        const avgMs = fpsFrames.current.reduce((a, b) => a + b, 0) / fpsFrames.current.length;
        onFps(Math.round(1000 / avgMs));
      }

      // Always draw overlay + last detections (smooth visuals)
      drawScanOverlay(ctx, canvas.width, canvas.height, now);
      drawDetections(ctx, lastDetections.current, now);

      if (running) rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(rafRef.current);
    };
  }, [status, confidence, detect, onDetections, onFps, videoRef]);

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {status === "idle" && (
        <button
          onClick={startScanning}
          className="px-8 py-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-lg font-light tracking-wider hover:bg-cyan-500/20 transition-all"
        >
          SCAN START
        </button>
      )}

      {status === "loading" && (
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
          <p className="text-cyan-400/60 text-sm tracking-wider">
            {modelLoading ? "YOLO 모델 로딩 중..." : "웹캠 연결 중..."}
          </p>
        </div>
      )}

      <canvas
        ref={canvasRef}
        className={`max-w-full max-h-full object-contain ${status !== "running" ? "hidden" : ""}`}
      />
    </div>
  );
}
