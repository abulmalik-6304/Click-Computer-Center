// src/app/client/dashboard/error.tsx
"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard error:", error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-rose-200 shadow-xl p-8 max-w-md w-full text-center space-y-4">
        <div className="w-20 h-20 rounded-full bg-rose-50 flex items-center justify-center mx-auto">
          <span className="text-4xl">⚠️</span>
        </div>
        <h1 className="text-xl font-extrabold text-slate-900">
          ስህተት ተፈጥሯል
        </h1>
        <p className="text-sm text-slate-600">
          ዳሽቦርዱን ማሳየት አልተቻለም። እባክዎ እንደገና ይሞክሩ።
        </p>
        {error.message && (
          <p className="text-[11px] text-rose-600 bg-rose-50 rounded-lg p-2 break-all">
            {error.message}
          </p>
        )}
        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <button
            type="button"
            onClick={reset}
            className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
          >
            🔄 እንደገና ሞክር
          </button>
          <Link
            href="/"
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-bold hover:bg-slate-50 text-center"
          >
            🏠 ወደ ሆም
          </Link>
        </div>
      </div>
    </div>
  );
}
