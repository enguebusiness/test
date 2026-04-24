"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X, Camera } from "lucide-react";

interface QRScannerProps {
  onClose?: () => void;
  /** Si fourni, appelé avec l'UUID scanné au lieu de naviguer vers la page client */
  onScan?: (customerId: string) => void;
}

export function QRScanner({ onClose, onScan }: QRScannerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<any>(null);
  const onScanRef = useRef(onScan);
  const onCloseRef = useRef(onClose);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const router = useRouter();

  // Garder les refs à jour sans relancer l'effet
  onScanRef.current = onScan;
  onCloseRef.current = onClose;

  useEffect(() => {
    let mounted = true;

    const initScanner = async () => {
      const { Html5Qrcode } = await import("html5-qrcode");

      if (!containerRef.current || !mounted) return;

      const scannerId = "qr-scanner-container";
      const scanner = new Html5Qrcode(scannerId, {
        verbose: false,
        experimentalFeatures: { useBarCodeDetectorIfSupported: false },
      });
      scannerRef.current = scanner;

      try {
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText: string) => {
            const uuidRegex =
              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

            if (uuidRegex.test(decodedText)) {
              try { scanner.stop().catch(() => {}); } catch {}
              if (onScanRef.current) {
                onScanRef.current(decodedText);
                onCloseRef.current?.();
              } else {
                router.push(`/admin/customers/${decodedText}`);
                onCloseRef.current?.();
              }
            }
          },
          () => {}
        );
        if (mounted) setScanning(true);
      } catch {
        if (mounted) {
          setError("Accès caméra refusé. Vérifiez les permissions.");
        }
      }
    };

    initScanner();

    return () => {
      mounted = false;
      if (scannerRef.current) {
        try { scannerRef.current.stop().catch(() => {}); } catch {}
        scannerRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
      <div className="relative w-full max-w-sm overflow-hidden rounded-xl bg-gray-900 border border-white/10">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-white/60" />
            <span className="text-sm font-medium text-white/80">Scanner un QR code</span>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-white/40 hover:bg-white/10 hover:text-white/70 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4">
          {error ? (
            <div className="rounded border border-red-800 bg-red-950 p-4 text-center">
              <p className="text-sm text-red-300">{error}</p>
            </div>
          ) : (
            <div
              id="qr-scanner-container"
              ref={containerRef}
              className="overflow-hidden rounded-lg"
            />
          )}

          {!scanning && !error && (
            <p className="mt-3 text-center text-xs text-white/30">
              Initialisation de la caméra...
            </p>
          )}
          {scanning && (
            <p className="mt-3 text-center text-xs text-white/50">
              Pointez vers la carte de fidélité
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
