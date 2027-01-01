// The only place the app touches the camera. It shows what the camera sees, live, in a <video> on the page, and that's all.
// Nothing here can take a picture, keep one or send one, and tests/privacy.test.js holds the whole app to that.
let stream = null;
export const hasCamera = () => !!(globalThis.isSecureContext && navigator.mediaDevices?.getUserMedia);
export const cameraOn = () => !!stream?.getTracks().some((t) => t.readyState === "live");
export function closeCamera() { for (const t of stream?.getTracks() || []) t.stop(); stream = null; }
// Turns the front camera on. No sound. A small picture is all the body tracking needs, 4:3 is the widest view a phone has, and "none" stops the browser cropping it.
export async function openCamera(video) {
  closeCamera(); const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, resizeMode: "none" } });
  if (!video.isConnected || document.hidden) { for (const t of s.getTracks()) t.stop(); throw Object.assign(new Error("closed"), { name: "Closed" }); }      // they left while the phone was asking
  stream = s; video.muted = true; video.playsInline = true; video.srcObject = s; await video.play();
}
// Why it wouldn't start, in words that say what to do. Safari's word for "no camera" can be Overconstrained, because nothing we ask for is a must.
const NONE = "We couldn't find a camera on this device.";
export const whyNot = (e) => ({ NotAllowedError: "The camera's switched off for this app. Allow it in your browser's settings for this page, then try again.", NotFoundError: NONE, OverconstrainedError: NONE, NotReadableError: "Another app is using the camera. Close it, then try again.", Closed: "" })[e?.name] ?? "The camera wouldn't start. Close other apps that use it, then try again.";
