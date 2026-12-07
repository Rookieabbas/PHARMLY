import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion as Motion, AnimatePresence } from "framer-motion";
import { Html5Qrcode } from "html5-qrcode";
import QRCode from "qrcode";
import {
  X,
  QrCode,
  Camera,
  Upload,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { usePharmacy } from "../utils/usePharmacy";
import { SAMPLE_RX_DATA, SAMPLE_RX_PAYLOAD } from "../utils/rxQrParser";
import { TactileButton } from "./ui/TactileUI";
import { cn } from "../utils/cn";
import toast from "react-hot-toast";

const QR_REGION_ID = "pharmly-rx-qr-reader";

export default function RxScannerModal() {
  const { rxScannerOpen, setRxScannerOpen, processRxQrText } = usePharmacy();

  const [mode, setMode] = useState("demo"); // "demo" | "camera" | "upload"
  const [sampleQrDataUrl, setSampleQrDataUrl] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [scanningFile, setScanningFile] = useState(false);

  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    if (!instance) {
      setCameraActive(false);
      return;
    }
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // Safe ignore cleanup errors
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  }, []);

  // Generate real scannable QR code image for the 1-Click Sample Rx Demo
  useEffect(() => {
    if (!rxScannerOpen) return;
    QRCode.toDataURL(SAMPLE_RX_PAYLOAD, {
      width: 200,
      margin: 2,
      color: {
        dark: "#153B2E",
        light: "#FFFDF9",
      },
    })
      .then((url) => setSampleQrDataUrl(url))
      .catch(() => {});
  }, [rxScannerOpen]);

  // Cleanup camera when modal closes or switches away from camera tab
  useEffect(() => {
    if (!rxScannerOpen || mode !== "camera") {
      stopCamera();
    }
  }, [rxScannerOpen, mode, stopCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const handleDecodedPayload = useCallback(
    async (decodedText) => {
      await stopCamera();
      const result = processRxQrText(decodedText);
      if (result.addedCount > 0 || result.unmatchedCount > 0) {
        setRxScannerOpen(false);
      }
    },
    [processRxQrText, setRxScannerOpen, stopCamera]
  );

  const startCameraScanner = async () => {
    setCameraError("");
    await stopCamera();

    try {
      const html5QrCode = new Html5Qrcode(QR_REGION_ID);
      scannerRef.current = html5QrCode;
      setCameraActive(true);

      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          handleDecodedPayload(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        }
      );
    } catch (err) {
      console.warn("QR camera start error:", err);
      setCameraActive(false);
      setCameraError(
        err?.message ||
          "Camera permission denied or no camera detected. Use Upload QR Image or Try Sample Rx QR."
      );
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanningFile(true);
    try {
      const html5QrCode = new Html5Qrcode("pharmly-rx-file-reader");
      const decodedText = await html5QrCode.scanFile(file, false);
      html5QrCode.clear();
      await handleDecodedPayload(decodedText);
    } catch (err) {
      console.warn("QR image decode failed:", err);
      toast.error("Could not detect a valid QR code in that image.");
    } finally {
      setScanningFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleTrySampleRx = () => {
    const result = processRxQrText(SAMPLE_RX_PAYLOAD);
    if (result.addedCount > 0 || result.unmatchedCount > 0) {
      setRxScannerOpen(false);
    }
  };

  const handleClose = async () => {
    await stopCamera();
    setRxScannerOpen(false);
  };

  return (
    <AnimatePresence>
      {rxScannerOpen && (
        <div className="no-print fixed inset-0 z-[70] flex items-center justify-center p-4 bg-stone-950/55 backdrop-blur-xs">
          <Motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="w-full max-w-lg rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-elevated)] overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center">
                  <QrCode size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    Scan Prescription QR
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Auto-populate POS cart from e-prescription QR
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                aria-label="Close Rx scanner"
              >
                <X size={18} />
              </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="px-6 pt-4">
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-default)]">
                {[
                  { id: "demo", label: "Sample Rx", icon: Sparkles },
                  { id: "camera", label: "Live Camera", icon: Camera },
                  { id: "upload", label: "Upload Image", icon: Upload },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMode(tab.id)}
                      className={cn(
                        "flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                        active
                          ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-2xs border border-[var(--border-default)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      )}
                    >
                      <Icon size={14} />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              {mode === "demo" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[var(--bg-subtle)]/75 border border-[var(--border-default)] flex flex-col sm:flex-row items-center gap-4">
                    {sampleQrDataUrl ? (
                      <div className="p-2 rounded-2xl bg-[#FFFDF9] border border-[#E5DFD3] shadow-xs shrink-0">
                        <img
                          src={sampleQrDataUrl}
                          alt="Sample Prescription QR Code"
                          className="w-32 h-32 block"
                        />
                      </div>
                    ) : (
                      <div className="w-36 h-36 rounded-2xl bg-[var(--bg-surface)] animate-pulse shrink-0" />
                    )}

                    <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] tabular-nums">
                          {SAMPLE_RX_DATA.rxId}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {SAMPLE_RX_DATA.prescribedBy}
                        </span>
                      </div>

                      <div className="space-y-1 text-xs">
                        {SAMPLE_RX_DATA.items.map((item) => (
                          <div
                            key={item.name}
                            className="flex items-center justify-between gap-2 text-[var(--text-primary)]"
                          >
                            <span className="font-semibold truncate flex items-center gap-1.5">
                              <CheckCircle2
                                size={12}
                                className="text-[var(--accent-sage)] shrink-0"
                              />
                              {item.name}
                            </span>
                            <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0">
                              ×{item.qty}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <TactileButton
                    variant="primary"
                    size="lg"
                    icon={Sparkles}
                    onClick={handleTrySampleRx}
                    className="w-full"
                  >
                    Try Sample Rx QR (Auto-Fill Cart)
                  </TactileButton>
                </div>
              )}

              {mode === "camera" && (
                <div className="space-y-3">
                  <div className="rounded-2xl overflow-hidden bg-stone-950 border border-[var(--border-default)] min-h-[240px] flex items-center justify-center relative">
                    <div id={QR_REGION_ID} className="w-full" />
                    {!cameraActive && !cameraError && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
                        <Camera size={32} className="text-stone-400" />
                        <p className="text-xs text-stone-300 max-w-xs">
                          Point your camera at a printed or phone e-prescription QR code.
                        </p>
                        <TactileButton
                          variant="dock"
                          size="md"
                          icon={Camera}
                          onClick={startCameraScanner}
                        >
                          Start Camera Scanner
                        </TactileButton>
                      </div>
                    )}
                  </div>

                  {cameraError && (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                      <AlertCircle size={15} className="shrink-0 mt-0.5" />
                      <span>{cameraError}</span>
                    </div>
                  )}

                  {cameraActive && (
                    <TactileButton
                      variant="secondary"
                      size="sm"
                      onClick={stopCamera}
                      className="w-full"
                    >
                      Stop Camera
                    </TactileButton>
                  )}
                </div>
              )}

              {mode === "upload" && (
                <div className="space-y-3">
                  <div id="pharmly-rx-file-reader" className="hidden" />
                  <label className="flex flex-col items-center justify-center gap-2.5 p-8 rounded-2xl border-2 border-dashed border-[var(--border-default)] bg-[var(--bg-subtle)]/55 hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer text-center">
                    <div className="w-12 h-12 rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center">
                      {scanningFile ? (
                        <Loader2 size={22} className="animate-spin" />
                      ) : (
                        <Upload size={22} />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        {scanningFile ? "Decoding QR image..." : "Upload Prescription QR Image"}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        PNG, JPG, or screenshot of an Rx QR code
                      </p>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={scanningFile}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>
          </Motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
