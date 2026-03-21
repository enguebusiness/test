"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X, Camera } from "lucide-react";

interface QRScannerProps {
  onClose?: () => void;
}

export function QRScanner({ onClose }: QRScannerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let mounted = true;

    const initScanner = async () => {
      const { Html5Qrcode } = await import("html5-qrcode");

      if (!containerRef.current || !mounted) return;

      const scannerId = "qr-scanner-container";
      const scanner = new Html5Qrcode(scannerId);
      scannerRef.current = scanner;

      try {
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            // Le QR code contient l'UUID du client
            const uuidRegex =
              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

            if (uuidRegex.test(decodedText)) {
              scanner.stop().catch(() => {});
              router.push(`/admin/customers/${decodedText}`);
              onClose?.();
            }
          },
          () => {} // Erreur de décodage ignorée (normal)
        );
        if (mounted) setScanning(true);
      } catch (err) {
        if (mounted) {
          setError("Accès caméra refusé. Vérifiez les permissions.");
        }
      }
    };

    initScanner();

    return () => {
      mounted = false;
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [router, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
      <div className="relative w-full max-w-sm rounded-lg bg-white overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-gray-500" />
            <span className="text-sm font-medium">Scanner un QR code</span>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Conteneur scanner */}
        <div className="p-4">
          {error ? (
            <div className="rounded border border-red-100 bg-red-50 p-4 text-center">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          ) : (
            <div
              id="qr-scanner-container"
              ref={containerRef}
              className="overflow-hidden rounded"
            />
          )}

          {!scanning && !error && (
            <p className="mt-3 text-center text-xs text-gray-400">
              Initialisation de la caméra...
            </p>
          )}

          {scanning && (
            <p className="mt-3 text-center text-xs text-gray-500">
              Pointez la caméra vers le QR code de la carte de fidélité
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
