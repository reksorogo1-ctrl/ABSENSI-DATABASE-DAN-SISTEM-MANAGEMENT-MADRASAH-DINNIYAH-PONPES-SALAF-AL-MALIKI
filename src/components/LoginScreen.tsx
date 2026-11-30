import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  User,
  Users,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  X,
  HelpCircle,
  MessageCircle,
  BookOpen,
  HeartHandshake,
  Star,
  ShieldCheck,
  Calendar,
  Instagram,
  Youtube,
  Music2,
  KeyRound,
  Grid3x3,
  Delete,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import { AppSettings } from '../types';
import { resolveLogos } from '../brand';
import { LogoFrame } from './BrandLogos';
import { PWAInstallButton } from './PWAInstallButton';

type LoginMode = 'wali' | 'pengurus' | 'admin';
type AuthMethod = 'password' | 'pin';

interface LoginScreenProps {
  settings: AppSettings;
  loginMode: LoginMode;
  setLoginMode: (m: LoginMode) => void;
  loginError: string;
  setLoginError: (s: string) => void;
  santriNamaInput: string;
  setSantriNamaInput: (s: string) => void;
  santriPasswordInput: string;
  setSantriPasswordInput: (s: string) => void;
  pengurusNamaInput: string;
  setPengurusNamaInput: (s: string) => void;
  pengurusPasswordInput: string;
  setPengurusPasswordInput: (s: string) => void;
  adminUsername: string;
  setAdminUsername: (s: string) => void;
  adminPassword: string;
  setAdminPassword: (s: string) => void;
  showPassword: boolean;
  setShowPassword: (b: boolean) => void;
  rememberMe: boolean;
  setRememberMe: (b: boolean) => void;
  showForgotPasswordModal: boolean;
  setShowForgotPasswordModal: (b: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
  onPinLogin: (pin: string, mode: LoginMode) => { ok: boolean; error?: string };
}

const inputCls =
  'w-full pl-11 pr-11 py-3.5 rounded-2xl bg-[#02140D]/85 border border-emerald-400/25 text-white text-sm placeholder:text-emerald-200/45 focus:outline-none focus:border-amber-300/80 focus:ring-1 focus:ring-amber-300/50 shadow-inner transition-[border-color,box-shadow] duration-150';

const ROLE_META: { id: LoginMode; label: string; Icon: React.ElementType; pinPrompt: string }[] = [
  { id: 'admin', label: 'Admin', Icon: Lock, pinPrompt: 'Masukkan 6 digit PIN Administrator' },
  { id: 'pengurus', label: 'Pengurus', Icon: Users, pinPrompt: 'Masukkan 6 digit PIN Pengurus' },
  { id: 'wali', label: 'Wali Santri', Icon: User, pinPrompt: 'Masukkan 6 digit PIN Wali Santri' },
];

const KEYPAD_KEYS: Array<{ value: string; type: 'digit' | 'reset' | 'backspace'; label: string }> = [
  { value: '1', type: 'digit', label: '1' },
  { value: '2', type: 'digit', label: '2' },
  { value: '3', type: 'digit', label: '3' },
  { value: '4', type: 'digit', label: '4' },
  { value: '5', type: 'digit', label: '5' },
  { value: '6', type: 'digit', label: '6' },
  { value: '7', type: 'digit', label: '7' },
  { value: '8', type: 'digit', label: '8' },
  { value: '9', type: 'digit', label: '9' },
  { value: 'reset', type: 'reset', label: 'Reset' },
  { value: '0', type: 'digit', label: '0' },
  { value: 'backspace', type: 'backspace', label: 'Hapus' },
];

export const LoginScreen: React.FC<LoginScreenProps> = (p) => {
  const {
    settings,
    loginMode,
    setLoginMode,
    loginError,
    setLoginError,
    santriNamaInput,
    setSantriNamaInput,
    santriPasswordInput,
    setSantriPasswordInput,
    pengurusNamaInput,
    setPengurusNamaInput,
    pengurusPasswordInput,
    setPengurusPasswordInput,
    adminUsername,
    setAdminUsername,
    adminPassword,
    setAdminPassword,
    showPassword,
    setShowPassword,
    rememberMe,
    setRememberMe,
    showForgotPasswordModal,
    setShowForgotPasswordModal,
    onSubmit,
    onPinLogin,
  } = p;

  const [authMethod, setAuthMethod] = useState<AuthMethod>('password');
  const [pinDigits, setPinDigits] = useState<string>('');
  const [pinErrorFlash, setPinErrorFlash] = useState<boolean>(false);
  const [pinProcessing, setPinProcessing] = useState<boolean>(false);

  const logos = resolveLogos(settings);

  const pickMode = (m: LoginMode) => {
    setLoginMode(m);
    setLoginError('');
    setPinDigits('');
    setPinErrorFlash(false);
    setPinProcessing(false);
    setSantriNamaInput('');
    setSantriPasswordInput('');
    setPengurusNamaInput('');
    setPengurusPasswordInput('');
    setAdminUsername('');
    setAdminPassword('');
  };

  const switchAuthMethod = (method: AuthMethod) => {
    if (method === authMethod) return;
    setAuthMethod(method);
    setLoginError('');
    setPinDigits('');
    setPinErrorFlash(false);
    setPinProcessing(false);
  };

  const handlePinDigit = useCallback(
    (digit: string) => {
      if (pinProcessing || pinErrorFlash) return;
      if (pinDigits.length >= 6) return;
      setLoginError('');
      const nextPin = pinDigits + digit;
      setPinDigits(nextPin);

      if (nextPin.length === 6) {
        setPinProcessing(true);
        const res = onPinLogin(nextPin, loginMode);
        if (!res.ok) {
          setLoginError(res.error || 'PIN 6 digit tidak valid.');
          setPinErrorFlash(true);
          window.setTimeout(() => {
            setPinDigits('');
            setPinErrorFlash(false);
            setPinProcessing(false);
          }, 420);
        } else {
          setPinProcessing(false);
        }
      }
    },
    [loginMode, onPinLogin, pinDigits, pinErrorFlash, pinProcessing, setLoginError]
  );

  const handlePinBackspace = useCallback(() => {
    if (pinProcessing || pinErrorFlash) return;
    setLoginError('');
    setPinDigits((prev) => prev.slice(0, -1));
  }, [pinErrorFlash, pinProcessing, setLoginError]);

  const handlePinReset = useCallback(() => {
    if (pinProcessing) return;
    setLoginError('');
    setPinErrorFlash(false);
    setPinDigits('');
  }, [pinProcessing, setLoginError]);

  useEffect(() => {
    if (authMethod !== 'pin' || showForgotPasswordModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handlePinDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handlePinBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handlePinReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authMethod, showForgotPasswordModal, handlePinDigit, handlePinBackspace, handlePinReset]);

  const resolveWaUrl = (wa?: string) => {
    if (!wa) return 'https://wa.me/6281234567890';
    if (wa.startsWith('http')) return wa;
    const digits = wa.replace(/[^0-9]/g, '');
    const formatted = digits.startsWith('0') ? '62' + digits.slice(1) : digits;
    return `https://wa.me/${formatted}`;
  };

  const socialLinks = [
    { href: settings.link_instagram || 'https://instagram.com/pesantrensalafalmaliki', Icon: Instagram, t: 'Instagram', id: 'social-instagram' },
    { href: settings.link_youtube || 'https://youtube.com/@salafalmaliki', Icon: Youtube, t: 'YouTube', id: 'social-youtube' },
    { href: settings.link_tiktok || 'https://tiktok.com/@pesantrensalafalmaliki', Icon: Music2, t: 'TikTok', id: 'social-tiktok' },
    { href: resolveWaUrl(settings.link_wa), Icon: MessageCircle, t: 'WhatsApp', id: 'social-whatsapp' },
  ];

  const activeRoleMeta = ROLE_META.find((r) => r.id === loginMode) || ROLE_META[2];

  const eyeBtn = (
    <button
      type="button"
      data-testid="toggle-password-btn"
      onClick={() => setShowPassword(!showPassword)}
      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
      tabIndex={authMethod === 'password' ? 0 : -1}
      style={{ touchAction: 'manipulation' }}
      className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl flex items-center justify-center text-emerald-300/80 hover:text-amber-200 transition-colors"
    >
      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
    </button>
  );

  return (
    <div
      className="login-screen min-h-[100dvh] w-full relative text-[#D1FAE5] font-sans overflow-x-hidden bg-[#03150F]"
      data-testid="login-screen"
      style={{
        backgroundImage: `linear-gradient(160deg, rgba(2,18,12,0.72) 0%, rgba(3,21,15,0.88) 65%, rgba(1,12,8,0.95) 100%), url('/assets/islamic_library_login_bg.jpg')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Subtle architectural grid overlay */}
      <div className="absolute inset-0 opacity-[0.06] pointer-events-none bg-cyber-emerald-grid" />
      <div className="absolute top-1/4 right-1/4 w-96 h-96 rounded-full bg-emerald-500/10 blur-[120px] pointer-events-none" />

      {/* Help / Forgot Password Modal */}
      {showForgotPasswordModal && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80"
          data-testid="forgot-password-modal"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md rounded-2xl p-6 bg-gradient-to-br from-[#093426] via-[#052017] to-[#03140E] border-t border-l border-amber-400/40 border-b-2 border-r border-black/65 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.82),0_10px_25px_-5px_rgba(16,185,129,0.14)] relative text-left"
          >
            <button
              type="button"
              data-testid="forgot-close-x"
              onClick={() => setShowForgotPasswordModal(false)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-black/40 text-emerald-300 hover:text-white transition-colors"
              aria-label="Tutup modal bantuan"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#0b3824] border border-[#d4af37] flex items-center justify-center text-[#d4af37] shadow">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white text-gold-3d">Bantuan Sandi & PIN Masuk</h4>
                <p className="text-[11px] text-emerald-300">Panduan pemulihan akses akun Madrasah & Pesantren</p>
              </div>
            </div>
            <div className="space-y-3 text-xs text-emerald-100/90 leading-relaxed">
              <div className="p-3 rounded-xl bg-[#032214] border border-[#d4af37]/30">
                <b className="text-[#faebaa] block mb-1">1. Wali Santri</b>
                <p>
                  Kata sandi bawaan adalah <b>Nomor Induk Santri (NIS)</b> (contoh: <code>S-1001</code>), atau gunakan <b>PIN 6 Digit</b> dari Admin.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#032214] border border-[#d4af37]/30">
                <b className="text-[#faebaa] block mb-1">2. Ustadz & Pengurus</b>
                <p>
                  Sandi bawaan <code>pengurus123</code> atau PIN 6 Digit sesuai pengaturan Administrator di Option Panel.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#032214] border border-[#d4af37]/30">
                <b className="text-[#faebaa] block mb-1">3. Administrator</b>
                <p>
                  Sandi bawaan <code>salaf123</code> dengan username <code>admin</code>, PIN bawaan <code>123456</code>, atau masuk via Google Admin.
                </p>
              </div>
            </div>
            <div className="mt-5 pt-4 border-t border-[#d4af37]/20 flex flex-col sm:flex-row items-center justify-between gap-3">
              <a
                href={`${resolveWaUrl(settings.link_wa)}?text=Assalamu%27alaikum%20Admin%20Pesantren%20Salaf,%20saya%20butuh%20bantuan%20sandi%20login%20SIM`}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Hubungi Admin via WA</span>
              </a>
              <button
                type="button"
                data-testid="forgot-close-btn"
                onClick={() => setShowForgotPasswordModal(false)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl btn-3d-dark text-[#faebaa] font-bold text-xs"
              >
                Tutup Panduan
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <div className="relative z-10 max-w-[1360px] mx-auto min-h-[100dvh] grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] items-center gap-8 lg:gap-12 px-4 sm:px-8 lg:px-12 py-6 sm:py-8 lg:py-10">
        {/* ================= LEFT: BRAND SHOWCASE (Second on mobile, Left on desktop) ================= */}
        <div className="order-2 lg:order-1 flex flex-col justify-between gap-6 lg:gap-8 lg:min-h-[600px] login-left">
          {/* Top bar metadata */}
          <div className="flex flex-wrap items-center gap-2.5 login-reveal" style={{ animationDelay: '0.05s' }}>
            <div className="flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-[#041D15]/75 backdrop-blur-sm border border-emerald-400/20 shadow-md">
              <Star className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span className="text-[11px] sm:text-xs font-bold tracking-[0.12em] uppercase text-[#D1FAE5]">
                Sistem Informasi Akademik
              </span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#041D15]/75 backdrop-blur-sm border border-emerald-400/20 shadow-md">
              <Calendar className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span className="text-[11px] sm:text-xs font-bold tracking-[0.1em] uppercase text-[#D1FAE5]">
                TA 1447-1448 H / 2026-2027 M
              </span>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <PWAInstallButton />
            </div>
          </div>

          {/* Center calligraphy & institution identity */}
          <div className="flex flex-col items-center lg:items-start text-center lg:text-left gap-4 lg:gap-6 py-2">
            <div className="login-reveal" style={{ animationDelay: '0.2s' }}>
              <div
                className="font-serif text-[#faebaa] text-3xl sm:text-5xl lg:text-[3.25rem] leading-[1.55] drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)] text-gold-3d"
                style={{ fontFamily: "'Amiri', serif" }}
                dir="rtl"
              >
                المدرسة الدينية الإسلامية المالكي
              </div>
              <h1 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-black tracking-[0.08em] uppercase text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                Madrasah Diniyah
              </h1>
              <p className="mt-1.5 text-sm sm:text-base lg:text-lg font-bold tracking-[0.08em] uppercase text-[#faebaa]">
                {settings.nama_pesantren || 'Pondok Pesantren Salaf Al-Maliki Pekalongan'}
              </p>
              <div className="mt-4 flex items-center justify-center lg:justify-start gap-3">
                <span className="h-px w-20 sm:w-32 bg-gradient-to-r from-transparent lg:from-[#d4af37] to-[#d4af37]" />
                <span className="w-2.5 h-2.5 rotate-45 bg-[#d4af37] shadow-[0_0_12px_rgba(212,175,55,0.9)]" />
                <span className="h-px w-20 sm:w-32 bg-gradient-to-l from-transparent to-[#d4af37]" />
              </div>
            </div>
          </div>

          {/* Bottom value pillars */}
          <div
            className="login-reveal rounded-2xl bg-[#041D15]/75 backdrop-blur-sm border border-emerald-400/20 px-5 sm:px-8 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x divide-emerald-500/20 shadow-md"
            style={{ animationDelay: '0.15s' }}
          >
            {[
              { Icon: BookOpen, t: 'Ilmu', s: 'Sebagai Landasan' },
              { Icon: HeartHandshake, t: 'Akhlak', s: 'Sebagai Tujuan' },
              { Icon: Star, t: 'Ukhuwah', s: 'Sebagai Kekuatan' },
            ].map(({ Icon, t, s }) => (
              <div key={t} className="flex items-center gap-3.5 sm:justify-center">
                <div className="w-10 h-10 rounded-full bg-gradient-to-b from-emerald-500/20 to-emerald-950/60 border border-emerald-300/30 shadow-inner flex items-center justify-center text-[#D4AF37] shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="text-left leading-tight">
                  <div className="text-sm font-black tracking-wider uppercase text-white">{t}</div>
                  <div className="text-[11px] text-[#faebaa]/85">{s}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ================= RIGHT: FUTURISTIC GLASSMORPHISM LOGIN GATEWAY ================= */}
        <div className="order-1 lg:order-2 flex flex-col items-center justify-center gap-5 w-full">
          <div
            className="max-w-[420px] w-full mx-auto rounded-[2rem] bg-[#041D15]/80 backdrop-blur-md border border-amber-300/30 shadow-[0_20px_50px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.15)] p-6 sm:p-8 relative overflow-hidden login-reveal"
            style={{ animationDelay: '0.1s' }}
            data-testid="login-card"
          >
            {/* Top Rim Light Accent */}
            <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/70 to-transparent pointer-events-none" />

            {/* Card Header: Logo with Soft Gold Glow + Official Title */}
            <div className="flex flex-col items-center text-center mb-5">
              <div className="relative flex items-center justify-center mb-3.5">
                <div
                  className="absolute w-24 h-24 rounded-full bg-amber-400/25 blur-xl pointer-events-none"
                  aria-hidden="true"
                />
                <LogoFrame
                  src={logos.pondok || logos.madrasah}
                  alt="Logo Pondok Pesantren Salaf Al-Maliki"
                  shape="round"
                  size="md"
                  testId="login-logo-round"
                  className="relative z-10 login-logo-slot"
                />
              </div>
              <h2
                className="text-center text-[11px] sm:text-xs font-extrabold tracking-[0.12em] text-[#faebaa] leading-relaxed uppercase max-w-[340px]"
                data-testid="login-heading"
              >
                SISTEM INFORMASI TERPADU — PONPES SALAF AL-MALIKI PEKALONGAN
              </h2>
            </div>

            {/* 1. Horizontal RBAC Role Segmented Control */}
            <div
              role="tablist"
              aria-label="Pilih Peran Akses"
              className="grid grid-cols-3 p-1 rounded-2xl bg-black/40 border border-emerald-400/20 gap-1 mb-3"
            >
              {ROLE_META.map(({ id, label, Icon }) => {
                const isActive = loginMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-testid={`login-role-${id}`}
                    onClick={() => pickMode(id)}
                    style={{ touchAction: 'manipulation' }}
                    className={`min-h-[42px] px-1.5 sm:px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-[11px] sm:text-xs whitespace-nowrap select-none active:scale-95 transition-[transform,background-color,color] duration-150 ${
                      isActive
                        ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-[#03150F] font-bold shadow-md'
                        : 'text-emerald-100/75 hover:text-white font-semibold'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* 2. Method Switcher: Username & Sandi vs PIN 6 Digit */}
            <div
              role="tablist"
              aria-label="Pilih Metode Masuk"
              className="grid grid-cols-2 p-1 rounded-xl bg-[#02120C]/75 border border-emerald-400/20 gap-1 mb-4"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authMethod === 'password'}
                data-testid="auth-method-password"
                onClick={() => switchAuthMethod('password')}
                style={{ touchAction: 'manipulation' }}
                className={`min-h-[38px] px-2.5 rounded-lg flex items-center justify-center gap-1.5 text-[11px] sm:text-xs whitespace-nowrap select-none active:scale-95 transition-[transform,background-color,border-color,color] duration-150 border ${
                  authMethod === 'password'
                    ? 'bg-emerald-500/20 border-amber-300/40 text-amber-200 font-bold shadow-sm'
                    : 'bg-transparent border-transparent text-emerald-200/70 hover:text-white font-medium'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                <span>Username & Sandi</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMethod === 'pin'}
                data-testid="auth-method-pin"
                onClick={() => switchAuthMethod('pin')}
                style={{ touchAction: 'manipulation' }}
                className={`min-h-[38px] px-2.5 rounded-lg flex items-center justify-center gap-1.5 text-[11px] sm:text-xs whitespace-nowrap select-none active:scale-95 transition-[transform,background-color,border-color,color] duration-150 border ${
                  authMethod === 'pin'
                    ? 'bg-emerald-500/20 border-amber-300/40 text-amber-200 font-bold shadow-sm'
                    : 'bg-transparent border-transparent text-emerald-200/70 hover:text-white font-medium'
                }`}
              >
                <Grid3x3 className="w-3.5 h-3.5 shrink-0" />
                <span>PIN 6 Digit</span>
              </button>
            </div>

            {/* Inline Auth Error Alert */}
            {loginError && (
              <div
                data-testid="login-error"
                role="alert"
                className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-950/85 border border-red-400/50 text-red-100 text-xs flex items-start gap-2 shadow-lg animate-shake"
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span className="leading-snug">{loginError}</span>
              </div>
            )}

            {/* 3. Smooth GPU-Composited Dual Panel Container */}
            <div className="grid grid-cols-1 relative overflow-hidden">
              {/* PANEL A: USERNAME & SANDI */}
              <form
                onSubmit={onSubmit}
                data-testid="login-form"
                aria-hidden={authMethod !== 'password'}
                style={{ transitionProperty: 'transform, translate, scale, opacity' }}
                className={`col-start-1 row-start-1 space-y-3.5 duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
                  authMethod === 'password'
                    ? 'translate-x-0 scale-100 opacity-100 pointer-events-auto relative z-10'
                    : '-translate-x-6 scale-[0.97] opacity-0 pointer-events-none select-none'
                }`}
              >
                {loginMode === 'wali' && (
                  <>
                    <div className="relative">
                      <User className="w-4 h-4 text-amber-300/85 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        data-testid="login-username-input"
                        type="text"
                        value={santriNamaInput}
                        required={authMethod === 'password'}
                        tabIndex={authMethod === 'password' ? 0 : -1}
                        autoComplete="off"
                        placeholder="Nama / NIS Santri"
                        className={inputCls}
                        onChange={(e) => setSantriNamaInput(e.target.value)}
                      />
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-amber-300/85 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        data-testid="login-password-input"
                        type={showPassword ? 'text' : 'password'}
                        value={santriPasswordInput}
                        onChange={(e) => setSantriPasswordInput(e.target.value)}
                        placeholder="Kata Sandi (NIS)"
                        required={authMethod === 'password'}
                        tabIndex={authMethod === 'password' ? 0 : -1}
                        autoComplete="new-password"
                        className={`${inputCls} font-mono`}
                      />
                      {eyeBtn}
                    </div>
                  </>
                )}

                {loginMode === 'pengurus' && (
                  <>
                    <div className="relative">
                      <Users className="w-4 h-4 text-amber-300/85 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        data-testid="login-username-input"
                        type="text"
                        value={pengurusNamaInput}
                        required={authMethod === 'password'}
                        tabIndex={authMethod === 'password' ? 0 : -1}
                        autoComplete="off"
                        placeholder="Nama Pengurus"
                        className={inputCls}
                        onChange={(e) => setPengurusNamaInput(e.target.value)}
                      />
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-amber-300/85 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        data-testid="login-password-input"
                        type={showPassword ? 'text' : 'password'}
                        value={pengurusPasswordInput}
                        onChange={(e) => setPengurusPasswordInput(e.target.value)}
                        placeholder="Kata Sandi"
                        required={authMethod === 'password'}
                        tabIndex={authMethod === 'password' ? 0 : -1}
                        autoComplete="new-password"
                        className={`${inputCls} font-mono`}
                      />
                      {eyeBtn}
                    </div>
                  </>
                )}

                {loginMode === 'admin' && (
                  <>
                    <div className="relative">
                      <ShieldCheck className="w-4 h-4 text-amber-300/85 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        data-testid="login-username-input"
                        type="text"
                        value={adminUsername}
                        onChange={(e) => setAdminUsername(e.target.value)}
                        placeholder="Username Admin"
                        required={authMethod === 'password'}
                        tabIndex={authMethod === 'password' ? 0 : -1}
                        autoComplete="off"
                        className={inputCls}
                      />
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-amber-300/85 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        data-testid="login-password-input"
                        type={showPassword ? 'text' : 'password'}
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="Kata Sandi"
                        required={authMethod === 'password'}
                        tabIndex={authMethod === 'password' ? 0 : -1}
                        autoComplete="new-password"
                        className={`${inputCls} font-mono`}
                      />
                      {eyeBtn}
                    </div>
                  </>
                )}

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none text-emerald-100/90 font-medium">
                    <input
                      data-testid="remember-me-checkbox"
                      type="checkbox"
                      checked={rememberMe}
                      tabIndex={authMethod === 'password' ? 0 : -1}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 accent-amber-400 rounded"
                    />
                    <span>Ingat Saya</span>
                  </label>
                  <button
                    type="button"
                    data-testid="forgot-password-btn"
                    tabIndex={authMethod === 'password' ? 0 : -1}
                    onClick={() => setShowForgotPasswordModal(true)}
                    style={{ touchAction: 'manipulation' }}
                    className="text-amber-300 hover:text-amber-200 underline underline-offset-2 font-semibold"
                  >
                    Lupa Kata Sandi?
                  </button>
                </div>

                <button
                  type="submit"
                  data-testid="login-submit-btn"
                  tabIndex={authMethod === 'password' ? 0 : -1}
                  style={{ touchAction: 'manipulation' }}
                  className="w-full min-h-[48px] py-3.5 px-5 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 text-[#03150F] font-extrabold text-sm sm:text-base tracking-wide border border-amber-200/80 shadow-[0_10px_24px_-6px_rgba(245,158,11,0.45),0_3px_0_#92400e,inset_0_1px_1px_rgba(255,255,255,0.7)] hover:brightness-105 active:scale-95 transition-[transform,background-color,border-color,color] duration-150 flex items-center justify-center gap-2.5 mt-1"
                >
                  <span>Masuk ke Sistem</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.75]" />
                </button>
              </form>

              {/* PANEL B: PIN 6 DIGIT GLASSMORPHISM KEYPAD */}
              <div
                data-testid="pin-keypad-panel"
                aria-hidden={authMethod !== 'pin'}
                style={{ transitionProperty: 'transform, translate, scale, opacity' }}
                className={`col-start-1 row-start-1 flex flex-col justify-between duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
                  authMethod === 'pin'
                    ? 'translate-x-0 scale-100 opacity-100 pointer-events-auto relative z-10'
                    : 'translate-x-6 scale-[0.97] opacity-0 pointer-events-none select-none'
                }`}
              >
                {/* 6 Glowing Circular PIN Indicators */}
                <div className="flex flex-col items-center py-2 mb-3 rounded-2xl bg-black/30 border border-emerald-400/15">
                  <span className="text-[11px] font-medium text-emerald-200/80 mb-3">
                    {activeRoleMeta.pinPrompt}
                  </span>
                  <div
                    className={`flex items-center justify-center gap-3.5 ${pinErrorFlash ? 'animate-shake' : ''}`}
                    aria-label={`PIN terisi ${pinDigits.length} dari 6 digit`}
                    data-testid="pin-dots-indicator"
                  >
                    {[0, 1, 2, 3, 4, 5].map((idx) => {
                      const isFilled = idx < pinDigits.length;
                      return (
                        <span
                          key={idx}
                          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border transition-[transform,background-color,border-color,box-shadow] duration-200 ${
                            pinErrorFlash
                              ? 'bg-red-400 border-red-200 shadow-[0_0_12px_rgba(248,113,113,0.9)] scale-110'
                              : isFilled
                              ? 'bg-amber-400 border-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.9)] scale-110'
                              : 'bg-white/10 border-emerald-300/35 scale-100'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Glassmorphism Number Pad (1-9, Reset, 0, Backspace) */}
                <div className="grid grid-cols-3 gap-2.5">
                  {KEYPAD_KEYS.map((keyItem) => {
                    if (keyItem.type === 'digit') {
                      return (
                        <button
                          key={keyItem.value}
                          type="button"
                          data-testid={`pin-key-${keyItem.value}`}
                          tabIndex={authMethod === 'pin' ? 0 : -1}
                          onClick={() => handlePinDigit(keyItem.value)}
                          style={{ touchAction: 'manipulation' }}
                          className="min-h-[48px] sm:min-h-[52px] rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-emerald-300/20 hover:border-amber-300/45 text-white text-lg font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-95 transition-[transform,background-color,border-color] duration-150 flex items-center justify-center select-none"
                        >
                          {keyItem.label}
                        </button>
                      );
                    }
                    if (keyItem.type === 'reset') {
                      return (
                        <button
                          key={keyItem.value}
                          type="button"
                          data-testid="pin-key-reset"
                          tabIndex={authMethod === 'pin' ? 0 : -1}
                          onClick={handlePinReset}
                          style={{ touchAction: 'manipulation' }}
                          className="min-h-[48px] sm:min-h-[52px] rounded-2xl bg-white/[0.04] hover:bg-amber-400/15 border border-emerald-300/15 hover:border-amber-300/40 text-amber-200/90 text-xs font-bold active:scale-95 transition-[transform,background-color,border-color,color] duration-150 flex items-center justify-center gap-1 select-none"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset</span>
                        </button>
                      );
                    }
                    return (
                      <button
                        key={keyItem.value}
                        type="button"
                        data-testid="pin-key-backspace"
                        aria-label="Hapus digit PIN"
                        tabIndex={authMethod === 'pin' ? 0 : -1}
                        onClick={handlePinBackspace}
                        style={{ touchAction: 'manipulation' }}
                        className="min-h-[48px] sm:min-h-[52px] rounded-2xl bg-white/[0.04] hover:bg-red-500/15 border border-emerald-300/15 hover:border-red-400/40 text-emerald-100 text-base font-bold active:scale-95 transition-[transform,background-color,border-color,color] duration-150 flex items-center justify-center select-none"
                      >
                        <Delete className="w-5 h-5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Gateway Footer */}
            <div className="mt-5 pt-3.5 border-t border-amber-300/15 flex items-center justify-center gap-2 text-center">
              <ShieldCheck className="w-4 h-4 text-amber-300/85 shrink-0" />
              <span className="text-[11px] font-medium text-emerald-200/80">
                Gerbang Terenkripsi • Sinkronisasi Real-Time
              </span>
            </div>
          </div>

          {/* Social Links & Motto */}
          <div
            className="w-full max-w-[420px] flex flex-col sm:flex-row items-center justify-between gap-3.5 px-1 login-reveal"
            style={{ animationDelay: '0.25s' }}
          >
            <div className="flex items-center gap-2">
              {socialLinks.map(({ href, Icon, t, id }) => (
                <a
                  key={t}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  title={t}
                  data-testid={id}
                  className="w-9 h-9 rounded-full border border-amber-300/45 bg-[#041D15]/75 text-[#faebaa] hover:bg-amber-400 hover:text-[#03150F] flex items-center justify-center transition-colors shadow"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
            <p
              className="font-serif italic text-center sm:text-right text-sm text-[#faebaa]/90 leading-snug drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              “Berilmu, Berakhlak, Menuju Ridha Allah”
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
