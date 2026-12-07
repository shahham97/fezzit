"use client";

type FaceApiModule = typeof import("@vladmandic/face-api");
type WeightSpecs = Parameters<FaceApiModule["tf"]["io"]["decodeWeights"]>[1];
type ManifestGroup = { weights: WeightSpecs; paths?: string[] };

const MODEL_CACHE_NAME = "fezzit-face-models-v1";
const MODELS_URI = "/models";

const MODEL_SPECS = [
  {
    key: "tinyFaceDetector",
    manifest: `${MODELS_URI}/tiny_face_detector_model-weights_manifest.json`,
    weights: `${MODELS_URI}/tiny_face_detector_model.bin`,
  },
  {
    key: "faceLandmark68TinyNet",
    manifest: `${MODELS_URI}/face_landmark_68_tiny_model-weights_manifest.json`,
    weights: `${MODELS_URI}/face_landmark_68_tiny_model.bin`,
  },
  {
    key: "faceRecognitionNet",
    manifest: `${MODELS_URI}/face_recognition_model-weights_manifest.json`,
    weights: `${MODELS_URI}/face_recognition_model.bin`,
  },
] as const;

let loadPromise: Promise<FaceApiModule> | null = null;
let warmupPromise: Promise<void> | null = null;
let warmedUp = false;
let inferenceChain: Promise<unknown> = Promise.resolve();

function runInferenceSerialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = inferenceChain.then(fn, fn);
  inferenceChain = next.catch(() => undefined);
  return next;
}

async function fetchCached(url: string): Promise<Response> {
  if (typeof caches !== "undefined") {
    try {
      const cache = await caches.open(MODEL_CACHE_NAME);
      const cached = await cache.match(url);
      if (cached && cached.ok) return cached;
      const res = await fetch(url, { credentials: "same-origin" });
      if (res.ok) {
        void cache.put(url, res.clone()).catch(() => undefined);
      }
      return res;
    } catch {
      // Cache API unavailable (e.g. restricted/private context); fall back to regular fetch
    }
  }
  return fetch(url, { credentials: "same-origin" });
}

async function fetchManifestAndWeights(manifestUrl: string, weightsUrl: string) {
  const [manifestRes, weightsRes] = await Promise.all([
    fetchCached(manifestUrl),
    fetchCached(weightsUrl),
  ]);
  if (!manifestRes.ok || !weightsRes.ok) {
    throw new Error(`Failed to fetch model artifacts (${manifestRes.status}/${weightsRes.status})`);
  }
  const [manifest, weightsBuf] = await Promise.all([
    manifestRes.json() as Promise<ManifestGroup[]>,
    weightsRes.arrayBuffer(),
  ]);
  const specs = manifest[0]?.weights;
  if (!specs) throw new Error(`Invalid weights manifest: ${manifestUrl}`);
  return { specs, weightsBuf };
}

type TfRuntime = {
  getBackend?: () => string;
  setBackend?: (name: string) => Promise<boolean>;
  ready?: () => Promise<void>;
};

async function initTfBackend(faceapi: FaceApiModule): Promise<void> {
  const tf = faceapi.tf as unknown as TfRuntime;
  if (tf.getBackend && tf.setBackend && tf.getBackend() !== "webgl") {
    const ok = await tf.setBackend("webgl").catch(() => false);
    if (!ok) {
      await tf.setBackend("cpu").catch(() => undefined);
    }
  }
  if (tf.ready) {
    await tf.ready();
  }
}

export async function loadFaceApi(): Promise<FaceApiModule> {
  if (!loadPromise) {
    loadPromise = (async () => {
      const prefetchedPromise = Promise.all(
        MODEL_SPECS.map((spec) =>
          fetchManifestAndWeights(spec.manifest, spec.weights).catch(() => null),
        ),
      );

      const [faceapi, prefetched] = await Promise.all([
        import("@vladmandic/face-api"),
        prefetchedPromise,
      ]);

      await initTfBackend(faceapi);

      const nets = [
        faceapi.nets.tinyFaceDetector,
        faceapi.nets.faceLandmark68TinyNet,
        faceapi.nets.faceRecognitionNet,
      ] as const;

      await Promise.all(
        nets.map(async (net, idx) => {
          if (net.isLoaded) return;
          const data = prefetched[idx];
          if (data) {
            try {
              const weightMap = faceapi.tf.io.decodeWeights(data.weightsBuf, data.specs);
              net.loadFromWeightMap(weightMap);
              return;
            } catch {
              // Fall back to standard face-api loader below
            }
          }
          await net.loadFromUri(MODELS_URI);
        }),
      );

      return faceapi;
    })().catch((err) => {
      loadPromise = null;
      throw err;
    });
  }
  return loadPromise;
}

/**
 * Pre-compiles WebGL shaders across all 3 face models on an offscreen canvas
 * so the first real face verification is immediate. Safe & idempotent.
 */
export async function warmupFaceApi(): Promise<void> {
  if (warmedUp) return;
  if (warmupPromise) return warmupPromise;

  warmupPromise = (async () => {
    try {
      const faceapi = await loadFaceApi();
      await runInferenceSerialized(async () => {
        if (warmedUp || typeof document === "undefined") return;
        const canvas = document.createElement("canvas");
        canvas.width = 160;
        canvas.height = 160;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#111";
          ctx.fillRect(0, 0, 160, 160);
        }

        await faceapi.nets.tinyFaceDetector.locateFaces(
          canvas,
          new faceapi.TinyFaceDetectorOptions({ inputSize: 192, scoreThreshold: 0.45 }),
        );
        await new Promise((r) => setTimeout(r, 0));
        await faceapi.nets.faceLandmark68TinyNet.detectLandmarks(canvas);
        await new Promise((r) => setTimeout(r, 0));
        await faceapi.nets.faceRecognitionNet.computeFaceDescriptor(canvas);
        warmedUp = true;
      });
    } catch {
      warmupPromise = null;
    }
  })();

  return warmupPromise;
}

/**
 * Extracts a single 128-dim face descriptor from a video frame, canvas, or image element.
 * Uses fast inputSize=192 first and falls back to 320 unless `opts.fast` is true.
 * Returns null if no face is clearly visible.
 */
export async function extractFaceDescriptor(
  input: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  opts?: { fast?: boolean },
): Promise<number[] | null> {
  const faceapi = await loadFaceApi();
  return runInferenceSerialized(async () => {
    const fastOptions = new faceapi.TinyFaceDetectorOptions({ inputSize: 192, scoreThreshold: 0.45 });
    let detection = await faceapi
      .detectSingleFace(input, fastOptions)
      .withFaceLandmarks(true)
      .withFaceDescriptor();

    if (!detection && !opts?.fast) {
      const fullOptions = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.45 });
      detection = await faceapi
        .detectSingleFace(input, fullOptions)
        .withFaceLandmarks(true)
        .withFaceDescriptor();
    }

    if (!detection) return null;
    warmedUp = true;
    return Array.from(detection.descriptor);
  });
}

/**
 * Synchronously draws the current video frame onto a canvas (no JPEG encoding).
 */
export function captureVideoCanvas(
  video: HTMLVideoElement,
  maxWidth = 360,
  targetCanvas?: HTMLCanvasElement,
): HTMLCanvasElement | null {
  if (video.readyState < 2) return null;
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  const scale = vw > maxWidth ? maxWidth / vw : 1;
  const w = Math.max(1, Math.round(vw * scale));
  const h = Math.max(1, Math.round(vh * scale));

  const canvas = targetCanvas ?? document.createElement("canvas");
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, w, h);
  return canvas;
}

/**
 * Encodes an HTMLCanvasElement as a JPEG Blob.
 */
export function canvasToJpegBlob(canvas: HTMLCanvasElement, quality = 0.75): Promise<Blob | null> {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/**
 * Captures a JPEG blob + canvas from an active HTMLVideoElement.
 */
export async function captureVideoFrame(
  video: HTMLVideoElement,
  maxWidth = 640,
): Promise<{ canvas: HTMLCanvasElement; blob: Blob } | null> {
  const canvas = captureVideoCanvas(video, maxWidth);
  if (!canvas) return null;
  const blob = await canvasToJpegBlob(canvas, 0.8);
  if (!blob) return null;
  return { canvas, blob };
}
