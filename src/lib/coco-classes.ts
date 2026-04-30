export const COCO_CLASSES = [
  "person", "bicycle", "car", "motorcycle", "airplane", "bus", "train", "truck", "boat",
  "traffic light", "fire hydrant", "stop sign", "parking meter", "bench", "bird", "cat",
  "dog", "horse", "sheep", "cow", "elephant", "bear", "zebra", "giraffe", "backpack",
  "umbrella", "handbag", "tie", "suitcase", "frisbee", "skis", "snowboard", "sports ball",
  "kite", "baseball bat", "baseball glove", "skateboard", "surfboard", "tennis racket",
  "bottle", "wine glass", "cup", "fork", "knife", "spoon", "bowl", "banana", "apple",
  "sandwich", "orange", "broccoli", "carrot", "hot dog", "pizza", "donut", "cake", "chair",
  "couch", "potted plant", "bed", "dining table", "toilet", "tv", "laptop", "mouse",
  "remote", "keyboard", "cell phone", "microwave", "oven", "toaster", "sink",
  "refrigerator", "book", "clock", "vase", "scissors", "teddy bear", "hair drier", "toothbrush",
] as const;

// Neon colors for each class (cycling through a palette)
const NEON_PALETTE = [
  "#00ffff", "#ff00ff", "#ffff00", "#00ff88", "#ff4488",
  "#44aaff", "#ff8844", "#88ff44", "#ff44ff", "#44ffaa",
  "#ffaa44", "#aa44ff", "#44ffff", "#ff4444", "#44ff44",
];

export function getClassColor(classIdx: number): string {
  return NEON_PALETTE[classIdx % NEON_PALETTE.length];
}
