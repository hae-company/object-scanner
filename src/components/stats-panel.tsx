"use client";

import { useMemo } from "react";
import type { Detection } from "@/lib/yolo";
import { COCO_CLASSES, getClassColor } from "@/lib/coco-classes";

interface Props {
  detections: Detection[];
  fps: number;
  sessionHistory: Record<string, number>;
}

export function StatsPanel({ detections, fps, sessionHistory }: Props) {
  const currentObjects = useMemo(() => {
    const counts: Record<string, { count: number; maxConf: number; classIdx: number }> = {};
    for (const d of detections) {
      const name = COCO_CLASSES[d.classIdx];
      if (!counts[name]) counts[name] = { count: 0, maxConf: 0, classIdx: d.classIdx };
      counts[name].count++;
      counts[name].maxConf = Math.max(counts[name].maxConf, d.confidence);
    }
    return Object.entries(counts).sort((a, b) => b[1].count - a[1].count);
  }, [detections]);

  const topHistory = useMemo(() => {
    return Object.entries(sessionHistory)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [sessionHistory]);

  return (
    <div className="w-64 flex-shrink-0 border-l border-cyan-900/30 bg-black/40 backdrop-blur-sm overflow-y-auto p-4 flex flex-col gap-4">
      {/* FPS */}
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-cyan-600 uppercase tracking-widest">FPS</span>
        <span className={`text-lg font-mono font-bold ${fps > 15 ? "text-cyan-400" : fps > 5 ? "text-yellow-400" : "text-red-400"}`}>
          {fps}
        </span>
      </div>

      {/* Current frame */}
      <div>
        <div className="text-[10px] text-cyan-600 uppercase tracking-widest mb-2">
          DETECTED ({detections.length})
        </div>
        {currentObjects.length === 0 ? (
          <p className="text-xs text-zinc-600 italic">스캔 중...</p>
        ) : (
          <div className="flex flex-col gap-1">
            {currentObjects.map(([name, info]) => (
              <div key={name} className="flex items-center gap-2">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: getClassColor(info.classIdx), boxShadow: `0 0 6px ${getClassColor(info.classIdx)}` }}
                />
                <span className="text-xs text-zinc-300 flex-1 truncate">{name}</span>
                <span className="text-[10px] text-zinc-500">{info.count}x</span>
                <span className="text-[10px] text-cyan-600">{Math.round(info.maxConf * 100)}%</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Session history */}
      {topHistory.length > 0 && (
        <div>
          <div className="text-[10px] text-cyan-600 uppercase tracking-widest mb-2">
            SESSION TOP 5
          </div>
          <div className="flex flex-col gap-1">
            {topHistory.map(([name, count], i) => (
              <div key={name} className="flex items-center gap-2">
                <span className="text-[10px] text-cyan-800 w-4">{i + 1}.</span>
                <span className="text-xs text-zinc-400 flex-1 truncate">{name}</span>
                <span className="text-[10px] text-zinc-600">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Total unique */}
      <div className="flex items-center justify-between pt-2 border-t border-cyan-900/20">
        <span className="text-[10px] text-cyan-600 uppercase tracking-widest">UNIQUE</span>
        <span className="text-sm font-mono text-cyan-400">{Object.keys(sessionHistory).length}</span>
      </div>
    </div>
  );
}
