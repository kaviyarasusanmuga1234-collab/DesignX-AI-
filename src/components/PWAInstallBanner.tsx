import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';

export function PWAInstallButton() {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (canInstall) {
    return (
      <button
        type="button"
        onClick={promptInstall}
        title="Install Design X as an offline app"
        aria-label="Install Design X"
        className="w-7 h-7 xl:w-8 xl:h-8 2xl:w-auto 2xl:px-2.5 rounded-lg bg-gradient-to-r from-violet-600/80 to-cyan-500/80 hover:brightness-110 border border-cyan-300/40 text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 shadow-[0_0_14px_rgba(34,211,238,0.28)] transition-all shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden 2xl:inline whitespace-nowrap">Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="Install Design X on iPhone or iPad"
          aria-label="Install Design X on iOS"
          className="w-7 h-7 xl:w-8 xl:h-8 2xl:w-auto 2xl:px-2.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-cyan-400/30 text-cyan-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all shrink-0 cursor-pointer"
        >
          <Share className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden 2xl:inline whitespace-nowrap">Install</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#0D1326] border border-white/15 p-5 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-white">Install on iPhone / iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                1. Tap the <strong className="text-white">Share</strong> icon in the Safari toolbar.
                <br />
                2. Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-xl bg-violet-600 hover:bg-violet-500 py-2 text-xs font-semibold text-white transition"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-950/90 border border-amber-400/50 px-3 py-1.5 text-xs font-semibold text-amber-200 shadow-xl backdrop-blur-md">
      <WifiOff className="w-3.5 h-3.5 text-amber-300" />
      <span>Offline Mode — Cached data &amp; local AI active</span>
    </div>
  );
}
