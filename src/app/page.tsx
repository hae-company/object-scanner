"use client";

import { useState, useCallback, useRef } from "react";
import { Scanner } from "@/components/scanner";
import { StatsPanel } from "@/components/stats-panel";
import { Footer } from "@/components/footer";
import { COCO_CLASSES } from "@/lib/coco-classes";
import type { Detection } from "@/lib/yolo";
import Image from "next/image";

export default function Home() {
  const [detections, setDetections] = useState<Detection[]>([]);
  const [fps, setFps] = useState(0);
  const [confidence, setConfidence] = useState(0.5);
  const [showStats, setShowStats] = useState(true);
  const sessionHistory = useRef<Record<string, number>>({});

  const handleDetections = useCallback((dets: Detection[]) => {
    setDetections(dets);
    // Update session history
    for (const d of dets) {
      const name = COCO_CLASSES[d.classIdx];
      sessionHistory.current[name] = (sessionHistory.current[name] || 0) + 1;
    }
  }, []);

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-cyan-900/20 flex-shrink-0 bg-black/40">
        <div className="flex items-center gap-3">
          <Image src="/logo-dark.svg" alt="hae02y" width={24} height={16} className="opacity-40" />
          <h1 className="text-sm font-bold tracking-[0.15em] text-cyan-400">
            OBJECT SCANNER
          </h1>
        </div>

        <div className="flex items-center gap-4">
          {/* Confidence slider */}
          <div className="flex items-center gap-2">
            <span className="text-[9px] text-cyan-700 uppercase">Confidence</span>
            <input
              type="range"
              min={0.1}
              max={0.9}
              step={0.05}
              value={confidence}
              onChange={(e) => setConfidence(Number(e.target.value))}
              className="w-20 h-1 accent-cyan-500"
            />
            <span className="text-[10px] text-cyan-500 font-mono w-8">{Math.round(confidence * 100)}%</span>
          </div>

          <button
            onClick={() => setShowStats(!showStats)}
            className={`text-[10px] px-2 py-1 rounded border transition-colors ${
              showStats
                ? "border-cyan-700 text-cyan-500"
                : "border-zinc-800 text-zinc-600"
            }`}
          >
            STATS
          </button>
        </div>
      </header>

      {/* Main */}
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 relative">
          <Scanner
            confidence={confidence}
            onDetections={handleDetections}
            onFps={setFps}
          />
        </div>

        {showStats && (
          <StatsPanel
            detections={detections}
            fps={fps}
            sessionHistory={sessionHistory.current}
          />
        )}
      </div>

      <Footer />
    </div>
  );
}
