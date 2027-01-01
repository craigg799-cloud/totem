// Google's ready-made Pose Landmarker, running on this phone from the files in scan/. A live frame goes in, 33 points come out, and the frame is gone. Nothing is kept or sent.
// It runs on the phone's processor, not its graphics chip: some iPhones give wrong answers on theirs, and a wrong number is worse than a slow one.
import { PACK } from "./pack.js";
import { fileAt } from "./files.js";

// Phones from about 2021 on can run it. This asks the browser with a few bytes of test code.
export const canRun = () => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } };
export async function startEngine() {
  const { PoseLandmarker } = await import(fileAt("vision_bundle.js"));
  const model = await PoseLandmarker.createFromOptions({ wasmLoaderPath: fileAt("vision_wasm_internal.js"), wasmBinaryPath: fileAt("vision_wasm_internal.wasm") }, { baseOptions: { modelAssetPath: fileAt(PACK.model), delegate: "CPU" }, runningMode: "VIDEO", numPoses: 1 });
  let last = 0;
  return {
    // The points in the picture's own pixels, as engine/scan.js wants them, or null when nobody's there.
    read(video) { const t = Math.max(last + 1, performance.now()); last = t; const l = model.detectForVideo(video, t).landmarks[0]; return l ? l.map((p) => ({ x: p.x * video.videoWidth, y: p.y * video.videoHeight, seen: p.visibility ?? 0 })) : null; },
    stop() { try { model.close(); } catch (e) { /* already closed */ } },
  };
}
