import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  LogIn,
  LogOut,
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
  const [copiedHost, setCopiedHost] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) {
      setNameInput(displayName);
      setPhotoInput(photoURL);
      setAuthError(null);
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
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#0C1226] border border-[#24325B] shadow-[0_28px_80px_rgba(0,0,0,0.85)] overflow-hidden text-slate-100"
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-[#090D1C]">
          <div className="flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-cyan-300" />
            <h2 className="text-sm font-bold text-white">Creator Profile &amp; Account</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Avatar Upload & Preview */}
          <div className="flex items-center gap-4">
            <div className="relative group shrink-0">
              <img
                src={photoInput || STUDIO_ASSETS.avatar}
                alt="Profile"
                referrerPolicy="no-referrer"
                className="w-18 h-18 rounded-2xl object-cover border-2 border-cyan-400/60 shadow-[0_0_24px_rgba(34,211,238,0.25)]"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                title="Upload profile photo"
                className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-violet-600 hover:bg-violet-500 text-white border-2 border-[#0C1226] flex items-center justify-center shadow"
              >
                <Camera className="w-3.5 h-3.5" />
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
                {email || (isSignedIn ? 'Google Account Connected' : 'Local Offline Profile')}
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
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
                  className={`w-10 h-10 rounded-xl overflow-hidden border-2 transition-all ${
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
              className="w-full px-3 py-2.5 rounded-xl bg-[#080C1A] border border-[#232F54] text-xs text-white outline-none focus:border-cyan-400"
            />
          </div>

          {/* Actionable Google Sign-In Error Diagnostics (Vercel Authorized Domain / Popup Fallback) */}
          {authError && (
            <div className="rounded-xl bg-amber-950/50 border border-amber-400/40 p-3 space-y-2 text-[11px] text-amber-100">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <div className="font-bold text-amber-200">
                    {authError.kind === 'unauthorized-domain'
                      ? 'Vercel Domain Not Authorized in Firebase'
                      : `Google Sign-In Issue (${authError.code})`}
                  </div>
                  <p className="text-amber-100/90 leading-relaxed">{authError.message}</p>
                </div>
              </div>

              {authError.kind === 'unauthorized-domain' && authError.hostname && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopyHostname(authError.hostname!)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#090D1C] hover:bg-[#131C36] border border-amber-400/40 text-amber-200 font-mono text-[10px] flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedHost ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedHost ? 'Copied!' : `Copy ${authError.hostname}`}</span>
                  </button>
                  <a
                    href={authError.authorizedDomainsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-100 font-semibold text-[10px] flex items-center gap-1"
                  >
                    <span>Open Firebase Authorized Domains</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}

              {authError.kind !== 'unauthorized-domain' &&
                authError.canUseRedirectFallback &&
                onSignInGoogleRedirect && (
                  <div className="pt-1">
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={handleRedirectFallbackClick}
                      className="w-full py-2 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-100 font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Continue with Redirect Sign-In (No Popup)</span>
                    </button>
                  </div>
                )}
            </div>
          )}

          {/* Save & Google Auth Controls */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>

            {isSignedIn ? (
              <button
                type="button"
                onClick={async () => {
                  await onSignOut();
                  onClose();
                }}
                className="py-2.5 px-3.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignInClick}
                className="py-2.5 px-3.5 rounded-xl bg-[#131C36] hover:bg-[#192547] border border-cyan-400/40 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {signingIn ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LogIn className="w-3.5 h-3.5" />
                )}
                <span>{signingIn ? 'Signing in...' : 'Google Sign-In'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1">
            <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0" />
            <span>Your custom name and photo work both online and offline.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
