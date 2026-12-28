import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatOneDReader } from "@zxing/browser";
import { BarcodeFormat, ChecksumException, DecodeHintType, FormatException, NotFoundException } from "@zxing/library";
import { buzz } from "../../native";

// No TRY_HARDER: in this ZXing version it throws on every frame without a barcode, which shuts the camera down
// about a second after it opens. It is also several times slower.
const HINTS = new Map([
  [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]],
]);

/** No barcode in this frame, or a blurred one. ZXing keeps going after these and stops the camera after any other error. */
const keepsScanning = (err) => [NotFoundException, ChecksumException, FormatException].some((E) => err instanceof E);
const CANT_OPEN = "The camera couldn't be opened. Type the number instead.";

/** Reads a product barcode with the camera. Frames are decoded on the device and never stored or sent. */
export default function Scanner({ onCode, onFail }) {
  const video = useRef();
  const [live, setLive] = useState(false);
  const handler = useRef(onCode);
  handler.current = onCode;

  useEffect(() => {
    let controls;
    let stopped = false;
    const reader = new BrowserMultiFormatOneDReader(HINTS, { delayBetweenScanAttempts: 120 });
    reader
      .decodeFromConstraints({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } } }, video.current, (result, err, c) => {
        if (stopped) return;
        if (!result) {
          if (keepsScanning(err)) return;
          console.warn("Scanning stopped:", err);
          stopped = true;
          return onFail("Scanning stopped working. Type the number instead.");
        }
        stopped = true;
        c.stop();
        buzz();
        handler.current(result.getText());
      })
      .then((c) => {
        controls = c;
        if (stopped) c.stop();
        else setLive(true);
      })
      .catch((err) => {
        if (stopped) return;
        console.warn("Camera unavailable:", err);
        onFail(err.name === "NotAllowedError" ? "Camera access is off for this app. Allow it in your settings, or type the number." : CANT_OPEN);
      });
    return () => {
      stopped = true;
      controls?.stop();
    };
  }, [onFail]);

  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-bg">
      <video ref={video} muted playsInline className="h-full w-full object-cover" aria-label="Camera view" />
      <span className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-xl border-2 border-accent" aria-hidden />
      <p className="absolute inset-x-0 bottom-0 bg-bg/80 py-2 text-center text-sm font-semibold" role="status">{live ? "Point the camera at the barcode" : "Opening the camera…"}</p>
    </div>
  );
}
