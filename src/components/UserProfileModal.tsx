import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Loader2,
  LogOut,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { STUDIO_ASSETS } from '../data/presets';
import {
  classifyGoogleAuthError,
  GoogleAuthError,
  type GoogleAuthErrorInfo,
} from '../lib/firebase';

export interface CustomUserProfile {
  displayName: string;
  photoURL: string;
}

const PROFILE_STORAGE_KEY = 'jarvis_custom_profile_v1';

export function loadStoredUserProfile(): CustomUserProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.displayName || parsed.photoURL)) {
        return {
          displayName: String(parsed.displayName || ''),
          photoURL: String(parsed.photoURL || ''),
        };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveStoredUserProfile(profile: CustomUserProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

interface UserProfileModalProps {
  open: boolean;
  onClose: () => void;
  email?: string | null;
  isSignedIn: boolean;
  displayName: string;
  photoURL: string;
  onSaveProfile: (next: CustomUserProfile) => Promise<void> | void;
  onSignInGoogle: () => Promise<void>;
  onSignInGoogleRedirect?: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

const AVATAR_PRESETS = [
  STUDIO_ASSETS.avatar,
  STUDIO_ASSETS.heroGlass,
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#6D4AFF"/><stop offset="1" stop-color="#22D3EE"/></linearGradient></defs><rect width="128" height="128" rx="64" fill="url(#g)"/><circle cx="64" cy="48" r="22" fill="#fff" opacity="0.92"/><path d="M24 114c6-24 24-34 40-34s34 10 40 34" fill="#fff" opacity="0.9"/></svg>`
  )}`,
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs><linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#EC4899"/><stop offset="1" stop-color="#8B5CF6"/></linearGradient></defs><rect width="128" height="128" rx="64" fill="url(#g2)"/><polygon points="64,24 104,96 24,96" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round"/></svg>`
  )}`,
];

const GoogleColorLogo: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.88-3c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.3v3.09A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.3 14.31A7.2 7.2 0 0 1 4.92 12c0-.8.14-1.58.38-2.31V6.6H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.4l4-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.6l4 3.09C6.24 6.87 8.88 4.77 12 4.77z"
    />
  </svg>
);

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  open,
  onClose,
  email,
  isSignedIn,
  displayName,
  photoURL,
  onSaveProfile,
  onSignInGoogle,
  onSignInGoogleRedirect,
  onSignOut,
}) => {
  const [nameInput, setNameInput] = useState(displayName);
  const [photoInput, setPhotoInput] = useState(photoURL);
  const [saving, setSaving] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<GoogleAuthErrorInfo | null>(null);
  const [showDomainHelp, setShowDomainHelp] = useState(false);
  const [copiedHost, setCopiedHost] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const productionUrl = (import.meta.env.VITE_PRODUCTION_URL as string | undefined)?.trim();

  React.useEffect(() => {
    if (open) {
      setNameInput(displayName);
      setPhotoInput(photoURL);
      setAuthError(null);
      setShowDomainHelp(false);
      setCopiedHost(false);
    }
  }, [open, displayName, photoURL]);

  if (!open) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          setPhotoInput(canvas.toDataURL('image/jpeg', 0.86));
        } else {
          setPhotoInput(String(reader.result || ''));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveProfile({
        displayName: nameInput.trim() || 'Studio Designer',
        photoURL: photoInput || STUDIO_ASSETS.avatar,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleGoogleSignInClick = async () => {
    if (signingIn) return;
    setSigningIn(true);
    setAuthError(null);
    setShowDomainHelp(false);
    try {
      await onSignInGoogle();
    } catch (err) {
      if (err instanceof GoogleAuthError) {
        setAuthError(err.info);
      } else {
        setAuthError(classifyGoogleAuthError(err));
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleRedirectFallbackClick = async () => {
    if (!onSignInGoogleRedirect || signingIn) return;
    setSigningIn(true);
    setAuthError(null);
    try {
      await onSignInGoogleRedirect();
    } catch (err) {
      if (err instanceof GoogleAuthError) {
        setAuthError(err.info);
      } else {
        setAuthError(classifyGoogleAuthError(err));
      }
      setSigningIn(false);
    }
  };

  const handleCopyHostname = async (host: string) => {
    try {
      await navigator.clipboard.writeText(host);
      setCopiedHost(true);
      setTimeout(() => setCopiedHost(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#0B1022] border border-white/12 shadow-[0_32px_90px_rgba(0,0,0,0.85)] overflow-hidden text-slate-100"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-[#080C1A]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500/25 to-cyan-500/25 border border-cyan-400/30 flex items-center justify-center">
              <UserIcon className="w-3.5 h-3.5 text-cyan-300" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white leading-tight">Design X Account</h2>
              <p className="text-[11px] text-slate-400 leading-tight">
                Sign in with Google or customize your creator profile
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Professional Google Account Section */}
          {isSignedIn ? (
            <div className="rounded-xl bg-emerald-500/[0.08] border border-emerald-400/25 px-3.5 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    Connected with Google
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {email || 'Google Cloud Sync Active'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await onSignOut();
                  onClose();
                }}
                className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/40 text-slate-200 hover:text-rose-200 text-[11px] font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignInClick}
                className="w-full h-11 px-4 rounded-xl bg-white hover:bg-slate-100 active:scale-[0.99] text-[#1F2937] text-[13px] font-semibold shadow-[0_4px_18px_rgba(0,0,0,0.28)] flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-65"
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
                ) : (
                  <GoogleColorLogo className="w-[18px] h-[18px]" />
                )}
                <span>{signingIn ? 'Connecting to Google...' : 'Continue with Google'}</span>
              </button>

              {authError && (
                <div className="rounded-xl bg-[#11182F] border border-white/10 px-3.5 py-2.5 space-y-2 text-[11px]">
                  <p className="text-slate-300 leading-relaxed">{authError.message}</p>

                  <div className="flex flex-wrap items-center gap-2">
                    {authError.kind === 'unauthorized-domain' && productionUrl && (
                      <a
                        href={productionUrl}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 font-semibold flex items-center gap-1"
                      >
                        <span>Open Production App</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    {authError.kind === 'unauthorized-domain' && authError.hostname && (
                      <button
                        type="button"
                        onClick={() => setShowDomainHelp((v) => !v)}
                        className="text-slate-400 hover:text-cyan-300 font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>{showDomainHelp ? 'Hide domain setup' : 'Admin domain setup'}</span>
                        {showDomainHelp ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>
                    )}

                    {authError.kind !== 'unauthorized-domain' &&
                      authError.canUseRedirectFallback &&
                      onSignInGoogleRedirect && (
                        <button
                          type="button"
                          disabled={signingIn}
                          onClick={handleRedirectFallbackClick}
                          className="text-cyan-300 hover:text-cyan-200 font-semibold underline underline-offset-2 cursor-pointer disabled:opacity-50"
                        >
                          Try Redirect Sign-In instead
                        </button>
                      )}
                  </div>

                  {showDomainHelp && authError.hostname && (
                    <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyHostname(authError.hostname!)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#080C1A] hover:bg-[#131C36] border border-white/15 text-slate-200 font-mono text-[10px] flex items-center gap-1.5 cursor-pointer max-w-full"
                      >
                        {copiedHost ? (
                          <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                        ) : (
                          <Copy className="w-3 h-3 shrink-0" />
                        )}
                        <span className="truncate">
                          {copiedHost ? 'Copied domain!' : authError.hostname}
                        </span>
                      </button>
                      <a
                        href={authError.authorizedDomainsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-cyan-200 font-medium text-[10px] flex items-center gap-1"
                      >
                        <span>Firebase Settings</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3 pt-0.5">
                <div className="flex-1 h-px bg-white/10" />
                <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  Studio Profile
                </span>
                <div className="flex-1 h-px bg-white/10" />
              </div>
            </div>
          )}

          {/* Avatar Upload & Preview */}
          <div className="flex items-center gap-4">
            <div className="relative group shrink-0">
              <img
                src={photoInput || STUDIO_ASSETS.avatar}
                alt="Profile"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover border-2 border-cyan-400/50 shadow-[0_0_24px_rgba(34,211,238,0.2)]"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                title="Upload profile photo"
                className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-violet-600 hover:bg-violet-500 text-white border-2 border-[#0B1022] flex items-center justify-center shadow cursor-pointer"
              >
                <Camera className="w-3 h-3" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-sm font-bold text-white truncate">
                {nameInput || 'Studio Designer'}
              </div>
              <div className="text-xs text-slate-400 truncate">
                {email || (isSignedIn ? 'Google Account Connected' : 'Local Studio Workspace')}
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 underline underline-offset-2 cursor-pointer"
              >
                Change Photo
              </button>
            </div>
          </div>

          {/* Quick Avatar Presets */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-slate-400">Quick Studio Avatars</div>
            <div className="flex items-center gap-2">
              {AVATAR_PRESETS.map((src, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setPhotoInput(src)}
                  className={`w-9 h-9 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    photoInput === src
                      ? 'border-cyan-400 scale-105'
                      : 'border-white/10 hover:border-white/40'
                  }`}
                >
                  <img
                    src={src}
                    alt={`Preset ${i + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Editable Display Name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">Display Name</label>
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Enter your name"
              className="w-full px-3 py-2.5 rounded-xl bg-[#070B18] border border-white/12 text-xs text-white outline-none focus:border-cyan-400 transition-colors"
            />
          </div>

          {/* Save Button */}
          <div className="pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0" />
            <span>Your studio profile saves locally and syncs when signed in.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
