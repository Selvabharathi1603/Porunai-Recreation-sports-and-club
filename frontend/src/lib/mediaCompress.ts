export interface CompressedMediaResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  savingsPercent: number;
  mimeType: string;
  kind: "image" | "video";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Compresses an uploaded image file via Canvas -> WebP (max 1600px, quality 0.78).
 */
export async function compressImageFile(
  file: File,
  maxDim = 1600,
  quality = 0.78
): Promise<CompressedMediaResult> {
  const originalBytes = file.size;
  const bitmapUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Compression failed"))),
        "image/webp",
        quality
      );
    });

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    const compressedBytes = blob.size;
    const savingsPercent = Math.max(
      0,
      Math.round(((originalBytes - compressedBytes) / Math.max(1, originalBytes)) * 100)
    );

    return {
      dataUrl,
      originalBytes,
      compressedBytes,
      savingsPercent,
      mimeType: "image/webp",
      kind: "image",
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("File read failed"));
    reader.readAsDataURL(blob);
  });
}

async function compressVideoBlob(file: File): Promise<{
  blob: Blob | null;
  originalBytes: number;
  compressedBytes: number;
  savingsPercent: number;
  mimeType: string;
}> {
  const originalBytes = file.size;
  const objectUrl = URL.createObjectURL(file);

  if (
    typeof window === "undefined" ||
    typeof MediaRecorder === "undefined" ||
    !HTMLCanvasElement.prototype.captureStream
  ) {
    URL.revokeObjectURL(objectUrl);
    return {
      blob: null,
      originalBytes,
      compressedBytes: originalBytes,
      savingsPercent: 0,
      mimeType: file.type || "video/mp4",
    };
  }

  try {
    const video = document.createElement("video");
    video.src = objectUrl;
    video.muted = true;
    video.playsInline = true;

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("Video load error"));
    });

    const scale = Math.min(1, 960 / Math.max(video.videoWidth || 960, video.videoHeight || 540));
    const width = Math.max(2, Math.round((video.videoWidth || 960) * scale));
    const height = Math.max(2, Math.round((video.videoHeight || 540) * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");

    const durationSec = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 10;
    const targetBitsPerSec = Math.min(
      900_000,
      Math.max(250_000, Math.floor((2_200_000 * 8) / durationSec))
    );

    const stream = canvas.captureStream(24);
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";

    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: targetBitsPerSec,
    });

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    const done = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
    });

    recorder.start();
    await video.play();

    const safetyMaxMs = Math.max(15000, durationSec * 1000 + 2000);
    const start = performance.now();
    const stopRecording = () => {
      if (recorder.state !== "inactive") {
        video.pause();
        recorder.stop();
      }
    };
    video.onended = stopRecording;

    const draw = () => {
      if (video.paused || video.ended || performance.now() - start >= safetyMaxMs) {
        stopRecording();
        return;
      }
      ctx.drawImage(video, 0, 0, width, height);
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);

    const compressedBlob = await done;
    const compressedBytes = compressedBlob.size;
    const savingsPercent = Math.max(
      0,
      Math.round(((originalBytes - compressedBytes) / Math.max(1, originalBytes)) * 100)
    );

    return {
      blob: compressedBlob,
      originalBytes,
      compressedBytes,
      savingsPercent,
      mimeType: "video/webm",
    };
  } catch {
    return {
      blob: null,
      originalBytes,
      compressedBytes: originalBytes,
      savingsPercent: 0,
      mimeType: file.type || "video/mp4",
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Compresses an uploaded video file using MediaRecorder (WebM @ ~900 kbps)
 * with graceful fallback to object URL if MediaRecorder is unavailable.
 */
export async function compressVideoFile(
  file: File
): Promise<CompressedMediaResult> {
  const res = await compressVideoBlob(file);
  if (res.blob) {
    return {
      dataUrl: URL.createObjectURL(res.blob),
      originalBytes: res.originalBytes,
      compressedBytes: res.compressedBytes,
      savingsPercent: res.savingsPercent,
      mimeType: res.mimeType,
      kind: "video",
    };
  }
  return {
    dataUrl: URL.createObjectURL(file),
    originalBytes: res.originalBytes,
    compressedBytes: res.originalBytes,
    savingsPercent: 0,
    mimeType: res.mimeType,
    kind: "video",
  };
}

export interface PreparedUploadPayload {
  filename: string;
  dataBase64: string;
  originalBytes: number;
  compressedBytes: number;
  savingsPercent: number;
  compressed: boolean;
}

/**
 * Prepares a File for `/api/admin/upload`, automatically compressing images to WebP
 * and transcoding large videos to WebM when supported.
 */
export async function prepareUploadPayload(
  file: File,
  compressImages = true,
  maxDim = 1600,
  quality = 0.78
): Promise<PreparedUploadPayload> {
  const isCompressibleImage =
    compressImages &&
    file.type.startsWith("image/") &&
    !/svg\+xml|gif/i.test(file.type);

  if (isCompressibleImage) {
    try {
      let res = await compressImageFile(file, maxDim, quality);
      if (res.compressedBytes > 2_500_000) {
        res = await compressImageFile(file, Math.min(maxDim, 1200), Math.min(quality, 0.65));
      }
      if (res.compressedBytes > 2_500_000) {
        res = await compressImageFile(file, Math.min(maxDim, 900), Math.min(quality, 0.55));
      }
      if (res.compressedBytes > 0 && res.compressedBytes < file.size) {
        const baseName = file.name.replace(/\.[^.]+$/, "");
        return {
          filename: `${baseName || "image"}.webp`,
          dataBase64: res.dataUrl,
          originalBytes: res.originalBytes,
          compressedBytes: res.compressedBytes,
          savingsPercent: res.savingsPercent,
          compressed: true,
        };
      }
    } catch {
      // Fallback cleanly to original file bytes if Canvas compression fails
    }
  }

  if (file.type.startsWith("video/") && file.size > 2_800_000) {
    try {
      const vid = await compressVideoBlob(file);
      if (vid.blob && vid.compressedBytes > 0 && vid.compressedBytes < file.size) {
        const dataBase64 = await blobToDataUrl(vid.blob);
        const baseName = file.name.replace(/\.[^.]+$/, "");
        return {
          filename: `${baseName || "video"}.webm`,
          dataBase64,
          originalBytes: vid.originalBytes,
          compressedBytes: vid.compressedBytes,
          savingsPercent: vid.savingsPercent,
          compressed: true,
        };
      }
    } catch {
      // Fallback cleanly to original video bytes
    }
  }

  const dataBase64 = await blobToDataUrl(file);

  return {
    filename: file.name,
    dataBase64,
    originalBytes: file.size,
    compressedBytes: file.size,
    savingsPercent: 0,
    compressed: false,
  };
}
