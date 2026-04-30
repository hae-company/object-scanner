"use client";

import { useRef, useState, useCallback } from "react";
import type { InferenceSession } from "onnxruntime-web";
import { createSession, preprocess, runInference, postprocess, type Detection } from "@/lib/yolo";

export function useYolo() {
  const sessionRef = useRef<InferenceSession | null>(null);
  const preprocessCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const session = await createSession();
      sessionRef.current = session;

      // Create offscreen canvas for preprocessing
      const canvas = document.createElement("canvas");
      preprocessCanvasRef.current = canvas;

      setReady(true);
    } catch (err) {
      console.error("YOLO model load error:", err);
    }
    setLoading(false);
  }, []);

  const detect = useCallback(
    async (video: HTMLVideoElement, confidenceThreshold: number): Promise<Detection[]> => {
      if (!sessionRef.current || !preprocessCanvasRef.current) return [];

      const tensor = preprocess(video, preprocessCanvasRef.current);
      const output = await runInference(sessionRef.current, tensor);
      return postprocess(output, confidenceThreshold, video.videoWidth, video.videoHeight);
    },
    []
  );

  return { load, detect, loading, ready };
}
