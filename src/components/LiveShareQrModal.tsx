import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  ExternalLink,
  Laptop,
  Loader2,
  QrCode,
  Radio,
  RefreshCw,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';

interface LiveShareQrModalProps {
  open: boolean;
  onClose: () => void;
  shareId: string | null;
  projectName: string;
  pageName: string;
  activeFrameName?: string;
  singleFrameOnly?: boolean;
  onToggleSingleFrameOnly?: (next: boolean) => void;
  activeViewers: number;
  publishing: boolean;
  autoLiveSync: boolean;
  onToggleAutoLiveSync: (next: boolean) => void;
  onRepublishNow: () => void;
}

export const LiveShareQrModal: React.FC<LiveShareQrModalProps> = ({
  open,
  onClose,
  shareId,
  projectName,
  pageName,
  activeFrameName,
  singleFrameOnly = true,
  onToggleSingleFrameOnly,
  activeViewers,
  publishing,
  autoLiveSync,
  onToggleAutoLiveSync,
  onRepublishNow,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const shareUrl = shareId ? `${origin}/?live=${encodeURIComponent(shareId)}` : '';

  useEffect(() => {
    if (!open || !shareUrl) {
      setQrDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(shareUrl, {
      width: 264,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#070A12',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [open, shareUrl]);

  if (!open) return null;

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      onMouseDown={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] rounded-2xl bg-[#0C1224] border border-cyan-500/35 shadow-[0_32px_90px_rgba(0,0,0,0.85)] overflow-hidden text-slate-200"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-white/10 bg-[#101831] flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-400 flex items-center justify-center text-white shadow-lg shrink-0">
              <QrCode className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate">Live QR & Link Share</h2>
              <p className="text-[11px] text-slate-400 truncate">
                {projectName} · {pageName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* QR Code Showcase */}
          <div className="flex flex-col items-center">
            <div className="relative p-3.5 rounded-2xl bg-white shadow-[0_12px_40px_rgba(34,211,238,0.22)] border-4 border-cyan-400/40">
              {publishing && !qrDataUrl ? (
                <div className="w-[228px] h-[228px] flex flex-col items-center justify-center gap-2 text-slate-700">
                  <Loader2 className="w-7 h-7 animate-spin text-violet-600" />
                  <span className="text-xs font-semibold">Generating Live QR...</span>
                </div>
              ) : qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Scan QR code to preview live UI on mobile"
                  className="w-[228px] h-[228px] block rounded-lg"
                />
              ) : (
                <div className="w-[228px] h-[228px] flex items-center justify-center text-xs text-slate-500">
                  Preparing QR...
                </div>
              )}
            </div>

            {/* Deployed Output Mode Banner */}
            <div className="mt-3 w-full px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-400/30 flex items-center justify-between gap-2 text-[11px]">
              <div className="min-w-0">
                <div className="font-semibold text-emerald-300 truncate">
                  Deployed View · {activeFrameName || pageName}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {singleFrameOnly
                    ? 'Opens ONLY this screen edge-to-edge like a live deployed site'
                    : 'Allows navigating linked screens in live view'}
                </div>
              </div>
              {onToggleSingleFrameOnly && (
                <button
                  type="button"
                  onClick={() => onToggleSingleFrameOnly(!singleFrameOnly)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold shrink-0 border transition-colors ${
                    singleFrameOnly
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'bg-white/5 border-white/15 text-slate-300'
                  }`}
                >
                  {singleFrameOnly ? 'Active Screen' : 'All Screens'}
                </button>
              )}
            </div>

            {/* Live Device Compatibility Row */}
            <div className="mt-2.5 flex items-center gap-3 text-[11px] text-slate-300">
              <span className="flex items-center gap-1 text-cyan-300 font-medium">
                <Smartphone className="w-3.5 h-3.5" />
                Scan on Phone
              </span>
              <span className="text-slate-600">•</span>
              <span className="flex items-center gap-1 text-violet-300 font-medium">
                <Tablet className="w-3.5 h-3.5" />
                Tablet
              </span>
              <span className="text-slate-600">•</span>
              <span className="flex items-center gap-1 text-emerald-300 font-medium">
                <Laptop className="w-3.5 h-3.5" />
                Laptop Web
              </span>
            </div>
          </div>

          {/* Shareable Live Link Underneath */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-300">Live Deployed Website Link</span>
              <span className="flex items-center gap-1 text-emerald-400 font-medium">
                <Radio className="w-3 h-3 animate-pulse" />
                Live Sync {activeViewers > 0 ? `· ${activeViewers} viewing` : 'Ready'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-[#070B16] border border-[#233056]">
              <input
                readOnly
                value={shareUrl || 'Generating live link...'}
                onFocus={(e) => e.target.select()}
                className="flex-1 min-w-0 bg-transparent px-2 text-[11px] font-mono text-cyan-200 outline-none truncate"
              />
              <button
                type="button"
                disabled={!shareUrl}
                onClick={handleCopy}
                className="px-2.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-semibold flex items-center gap-1 shrink-0 disabled:opacity-50"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Real-Time Sync Toggle & Open Live Experience */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoLiveSync}
                onChange={(e) => onToggleAutoLiveSync(e.target.checked)}
                className="accent-cyan-400 w-3.5 h-3.5 rounded"
              />
              <span>Auto-push edits live to phones</span>
            </label>
            <button
              type="button"
              onClick={onRepublishNow}
              disabled={publishing}
              className="px-2.5 py-1.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-[11px] font-medium text-slate-200 flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 text-cyan-300 ${publishing ? 'animate-spin' : ''}`} />
              <span>Sync Now</span>
            </button>
          </div>

          {shareUrl && (
            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg transition-all"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Open Live Experience in Browser</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
