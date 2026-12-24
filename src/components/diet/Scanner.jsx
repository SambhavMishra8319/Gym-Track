import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatOneDReader } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";
import { buzz } from "../../native";

const HINTS = new Map([
  [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]],
  [DecodeHintType.TRY_HARDER, true],
]);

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
      .decodeFromConstraints({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } } }, video.current, (result, _err, c) => {
        if (!result || stopped) return; // no barcode in most frames, which is reported as an error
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
        onFail(err.name === "NotAllowedError" ? "Camera access is off for this app. Allow it in your settings, or type the number." : "The camera couldn't be opened. Type the number instead.");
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
