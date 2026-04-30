import * as ort from "onnxruntime-web";

export interface Detection {
  x: number;
  y: number;
  w: number;
  h: number;
  classIdx: number;
  confidence: number;
}

const MODEL_INPUT_SIZE = 640;

export async function createSession(): Promise<ort.InferenceSession> {
  // Match wasm paths to installed version
  ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.25.1/dist/";
  ort.env.wasm.numThreads = 1; // avoid SharedArrayBuffer issues in some browsers

  console.log("[YOLO] Loading model...");

  const session = await ort.InferenceSession.create("/yolov8n.onnx", {
    executionProviders: ["wasm"], // wasm is most reliable in browsers
    graphOptimizationLevel: "all",
  });

  console.log("[YOLO] Model loaded. Inputs:", session.inputNames, "Outputs:", session.outputNames);
  return session;
}

export function preprocess(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement
): ort.Tensor {
  const ctx = canvas.getContext("2d")!;
  canvas.width = MODEL_INPUT_SIZE;
  canvas.height = MODEL_INPUT_SIZE;

  // Draw video scaled to 640x640
  ctx.drawImage(video, 0, 0, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE);
  const imageData = ctx.getImageData(0, 0, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE);
  const { data } = imageData;

  // Convert to CHW float32 normalized [0,1]
  const float32 = new Float32Array(3 * MODEL_INPUT_SIZE * MODEL_INPUT_SIZE);
  const area = MODEL_INPUT_SIZE * MODEL_INPUT_SIZE;

  for (let i = 0; i < area; i++) {
    float32[i] = data[i * 4] / 255; // R
    float32[area + i] = data[i * 4 + 1] / 255; // G
    float32[2 * area + i] = data[i * 4 + 2] / 255; // B
  }

  return new ort.Tensor("float32", float32, [1, 3, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE]);
}

export async function runInference(
  session: ort.InferenceSession,
  tensor: ort.Tensor
): Promise<Float32Array> {
  const feeds: Record<string, ort.Tensor> = {};
  const inputName = session.inputNames[0];
  feeds[inputName] = tensor;

  try {
    const results = await session.run(feeds);
    const outputName = session.outputNames[0];
    const data = results[outputName].data as Float32Array;
    return data;
  } catch (err) {
    console.error("[YOLO] Inference error:", err);
    return new Float32Array(0);
  }
}

export function postprocess(
  output: Float32Array,
  confidenceThreshold: number,
  videoWidth: number,
  videoHeight: number
): Detection[] {
  // YOLOv8 output shape: [1, 84, 8400] → transposed to [8400, 84]
  // Each detection: [x_center, y_center, width, height, class0_score, class1_score, ...]
  const numDetections = 8400;
  const numClasses = 80;

  const detections: Detection[] = [];

  for (let i = 0; i < numDetections; i++) {
    // Output is [1, 84, 8400] — column-major per detection
    const xc = output[0 * numDetections + i];
    const yc = output[1 * numDetections + i];
    const w = output[2 * numDetections + i];
    const h = output[3 * numDetections + i];

    // Find best class
    let maxScore = 0;
    let maxIdx = 0;
    for (let c = 0; c < numClasses; c++) {
      const score = output[(4 + c) * numDetections + i];
      if (score > maxScore) {
        maxScore = score;
        maxIdx = c;
      }
    }

    if (maxScore < confidenceThreshold) continue;

    // Scale from 640x640 to video dimensions
    const scaleX = videoWidth / MODEL_INPUT_SIZE;
    const scaleY = videoHeight / MODEL_INPUT_SIZE;

    detections.push({
      x: (xc - w / 2) * scaleX,
      y: (yc - h / 2) * scaleY,
      w: w * scaleX,
      h: h * scaleY,
      classIdx: maxIdx,
      confidence: maxScore,
    });
  }

  // NMS (Non-Maximum Suppression)
  return nms(detections, 0.45);
}

function nms(detections: Detection[], iouThreshold: number): Detection[] {
  // Sort by confidence descending
  detections.sort((a, b) => b.confidence - a.confidence);

  const keep: Detection[] = [];

  while (detections.length > 0) {
    const best = detections.shift()!;
    keep.push(best);

    detections = detections.filter((d) => {
      if (d.classIdx !== best.classIdx) return true;
      return iou(best, d) < iouThreshold;
    });
  }

  return keep;
}

function iou(a: Detection, b: Detection): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);

  const intersection = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const areaA = a.w * a.h;
  const areaB = b.w * b.h;
  const union = areaA + areaB - intersection;

  return union > 0 ? intersection / union : 0;
}
