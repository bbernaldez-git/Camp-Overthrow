'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { CheckCircle2, XCircle, ShieldCheck, ExternalLink, RefreshCw } from 'lucide-react';

interface ScanResult {
  valid: boolean;
  message?: string;
  student?: {
    passId: string;
    fullName: string;
    discipline: string;
    date: string;
    timeSlot: string;
    packageType: string;
    amountPhp: string;
    gcashRef: string;
    receiptUrl: string;
    checkedInAt: string;
  };
}

export default function StaffQrScanner({ staffPin }: { staffPin: string }) {
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [manualPassId, setManualPassId] = useState('');
  const [loading, setLoading] = useState(false);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  const verifyPassId = async (decodedText: string) => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passId: decodedText, pin: staffPin }),
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        setScanResult({ valid: true, student: data.student });
      } else {
        setScanResult({ valid: false, message: data.message || data.error || 'Invalid QR Pass' });
      }
    } catch {
      setScanResult({ valid: false, message: 'Network error verifying pass' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      'mat-qr-reader',
      { fps: 10, qrbox: { width: 250, height: 250 }, rememberLastUsedCamera: true },
      false
    );
    scannerRef.current = scanner;

    scanner.render(
      (decodedText) => {
        verifyPassId(decodedText);
      },
      () => {}
    );

    return () => {
      scanner.clear().catch(() => {});
    };
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="font-bold text-white uppercase tracking-wide text-sm">
              Mat Entrance Live Camera Scanner
            </h3>
          </div>
          <span className="text-xs bg-zinc-800 text-zinc-300 px-2.5 py-1 rounded-full">
            html5-qrcode
          </span>
        </div>

        <div id="mat-qr-reader" className="overflow-hidden rounded-xl border border-zinc-700 bg-black" />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (manualPassId) verifyPassId(manualPassId);
          }}
          className="mt-4 flex gap-2"
        >
          <input
            type="text"
            placeholder="Or enter Pass ID (e.g. CO-2026-8841)"
            value={manualPassId}
            onChange={(e) => setManualPassId(e.target.value)}
            className="flex-1 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm px-4 py-2 rounded-lg transition"
          >
            Verify ID
          </button>
        </form>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between shadow-xl">
        {!scanResult ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 text-zinc-400">
            <ShieldCheck className="w-14 h-14 text-zinc-600 mb-3" />
            <p className="font-semibold text-white">Ready to Scan Student Mat Pass</p>
            <p className="text-xs max-w-xs mt-1">
              Point the tablet or phone camera at the member&apos;s QR code to verify GCash payment and log mat attendance.
            </p>
          </div>
        ) : scanResult.valid && scanResult.student ? (
          <div className="space-y-4">
            <div className="bg-emerald-600/20 border border-emerald-500 rounded-xl p-4 flex items-center gap-3">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 shrink-0" />
              <div>
                <p className="text-emerald-400 font-extrabold text-sm tracking-wide">
                  ACCESS GRANTED — MAT PASS VERIFIED
                </p>
                <p className="text-xs text-emerald-200">
                  Checked in at {scanResult.student.checkedInAt}
                </p>
              </div>
            </div>

            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-400">Student Name</span>
                <span className="font-bold text-white text-base">{scanResult.student.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Discipline</span>
                <span className="text-amber-400 font-semibold">{scanResult.student.discipline}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Session</span>
                <span className="text-white">{scanResult.student.date} • {scanResult.student.timeSlot}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Package</span>
                <span className="text-white">{scanResult.student.packageType} (₱{scanResult.student.amountPhp})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">GCash Ref #</span>
                <span className="font-mono text-sky-400">{scanResult.student.gcashRef}</span>
              </div>
              {scanResult.student.receiptUrl?.startsWith('http') && (
                <div className="pt-2 border-t border-zinc-800">
                  <a
                    href={scanResult.student.receiptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:underline"
                  >
                    View Uploaded GCash Receipt <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>

            <button
              onClick={() => setScanResult(null)}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-sm flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Scan Next Student
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-red-600/20 border border-red-500 rounded-xl p-4 flex items-center gap-3">
              <XCircle className="w-8 h-8 text-red-400 shrink-0" />
              <div>
                <p className="text-red-400 font-extrabold text-sm">ENTRY DENIED — INVALID PASS</p>
                <p className="text-xs text-red-200">{scanResult.message}</p>
              </div>
            </div>
            <button
              onClick={() => setScanResult(null)}
              className="w-full py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-sm"
            >
              Try Scanning Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
