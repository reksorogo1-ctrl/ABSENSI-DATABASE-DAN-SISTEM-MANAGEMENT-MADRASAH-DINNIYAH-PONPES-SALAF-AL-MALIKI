import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  X,
  HelpCircle,
  MessageCircle,
  Instagram,
  Youtube,
  Music2,
  KeyRound,
  Grid3x3,
  Delete,
  RotateCcw,
  AlertCircle,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { AppSettings } from '../types';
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
  onGoogleSignIn?: () => void;
  googleLoading?: boolean;
}

const LOGIN_SQUARE_LOGO =
  'https://cdn.phototourl.com/member/2026-11-24-cf78346d-63c9-44eb-99d6-25e243ba1e51.png';

const inputCls =
  'w-full pl-11 pr-11 py-3.5 rounded-2xl bg-[#02120D]/90 border border-emerald-400/20 text-emerald-50 text-sm placeholder:text-emerald-200/40 focus:outline-none focus:border-emerald-300/65 focus:ring-1 focus:ring-emerald-400/35 shadow-inner transition-[border-color,box-shadow] duration-150';

const matte3DBtnCls =
  'bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 font-semibold border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-[3px] border-b-[#02120D] shadow-[0_6px_15px_rgba(0,0,0,0.5)] hover:brightness-110 active:translate-y-[2px] active:border-b transition-[transform,translate,background-color,border-color,color,filter] duration-150 select-none';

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
    loginError,
    setLoginError,
    santriNamaInput,
    setSantriNamaInput,
    santriPasswordInput,
    setSantriPasswordInput,
    showPassword,
    setShowPassword,
    rememberMe,
    setRememberMe,
    showForgotPasswordModal,
    setShowForgotPasswordModal,
    onSubmit,
    onPinLogin,
    onGoogleSignIn,
    googleLoading = false,
  } = p;

  const [authMethod, setAuthMethod] = useState<AuthMethod>('password');
  const [pinDigits, setPinDigits] = useState<string>('');
  const [pinErrorFlash, setPinErrorFlash] = useState<boolean>(false);
  const [pinProcessing, setPinProcessing] = useState<boolean>(false);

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

  const eyeBtn = (
    <button
      type="button"
      data-testid="toggle-password-btn"
      onClick={() => setShowPassword(!showPassword)}
      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
      tabIndex={authMethod === 'password' ? 0 : -1}
      style={{ touchAction: 'manipulation' }}
      className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl flex items-center justify-center text-emerald-300/75 hover:text-emerald-100 transition-colors"
    >
      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
    </button>
  );

  return (
    <div
      className="login-screen min-h-[100dvh] w-full relative text-[#D1FAE5] font-sans overflow-x-hidden bg-[#042218] flex flex-col justify-center"
      data-testid="login-screen"
    >
      {/* Alive Emerald Radial Glow & Subtle Micro-Dot / Grid Texture (No Wallpaper Photo) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_45%,rgba(16,185,129,0.16),transparent_65%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(rgba(167, 243, 208, 0.95) 1px, transparent 1px), linear-gradient(to right, rgba(16, 185, 129, 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(16, 185, 129, 0.25) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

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
            className="w-full max-w-md rounded-2xl p-6 bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_32px_70px_-12px_rgba(0,0,0,0.85)] relative text-left"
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
              <div className="w-10 h-10 rounded-xl bg-[#05291E] border border-emerald-300/35 flex items-center justify-center text-emerald-200 shadow">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white">Bantuan Sandi & PIN Masuk</h4>
                <p className="text-[11px] text-emerald-300/85">Panduan pemulihan akses akun Madrasah & Pesantren</p>
              </div>
            </div>
            <div className="space-y-3 text-xs text-emerald-100/90 leading-relaxed">
              <div className="p-3 rounded-xl bg-[#02140E] border border-emerald-400/20">
                <b className="text-emerald-200 block mb-1">1. Wali Santri</b>
                <p>
                  Kata sandi bawaan adalah <b>Nomor Induk Santri (NIS)</b> (contoh: <code>S-1001</code>), atau gunakan <b>PIN 6 Digit</b> dari Admin.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#02140E] border border-emerald-400/20">
                <b className="text-emerald-200 block mb-1">2. Ustadz & Pengurus</b>
                <p>
                  Sandi bawaan <code>pengurus123</code> atau PIN 6 Digit sesuai pengaturan Administrator di Option Panel.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#02140E] border border-emerald-400/20">
                <b className="text-emerald-200 block mb-1">3. Administrator</b>
                <p>
                  Sandi bawaan <code>salaf123</code> dengan username <code>admin</code>, PIN bawaan <code>123456</code>, atau masuk via Google Admin.
                </p>
              </div>
            </div>
            <div className="mt-5 pt-4 border-t border-emerald-400/15 flex flex-col sm:flex-row items-center justify-between gap-3">
              <a
                href={`${resolveWaUrl(settings.link_wa)}?text=Assalamu%27alaikum%20Admin%20Pesantren%20Salaf,%20saya%20butuh%20bantuan%20sandi%20login%20SIM`}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Hubungi Admin via WA</span>
              </a>
              <button
                type="button"
                data-testid="forgot-close-btn"
                onClick={() => setShowForgotPasswordModal(false)}
                className={`w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs ${matte3DBtnCls}`}
              >
                Tutup Panduan
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Centered Dignified Double-Slider Auth Gateway */}
      <div className="relative z-10 w-full px-4 sm:px-6 py-6 sm:py-8 flex flex-col items-center justify-center gap-5">
        {/* MAIN 3D PHYSICAL CARD */}
        <div
          className="max-w-[460px] md:max-w-[960px] w-full md:min-h-[540px] mx-auto rounded-[2.25rem] bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_32px_70px_-12px_rgba(0,0,0,0.85),0_12px_25px_-8px_rgba(16,185,129,0.15)] overflow-hidden relative flex flex-col login-reveal"
          data-testid="login-card"
        >
          {/* Subtle Top Crystal Rim Highlight */}
          <div className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-emerald-200/50 to-transparent pointer-events-none z-30" />

          {/* CARD HEADER: Enlarged Tight Square Crest + Title */}
          <div className="relative z-30 px-5 pt-5 pb-4 sm:px-8 sm:pt-6 sm:pb-5 bg-black/15">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
              {/* Institutional Crest & Title */}
              <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-4 sm:gap-5 min-w-0">
                <div
                  data-testid="login-logo-round"
                  className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-2xl overflow-hidden border border-emerald-300/35 shadow-[0_14px_30px_rgba(0,0,0,0.65)] shrink-0 login-logo-slot bg-[#031811]"
                >
                  <img
                    src={LOGIN_SQUARE_LOGO}
                    alt="Logo Pondok Pesantren Salaf Al-Maliki"
                    className="w-full h-full object-cover block"
                  />
                </div>
                <div className="min-w-0">
                  <div
                    className="font-serif text-emerald-100/95 text-base sm:text-xl leading-tight"
                    style={{ fontFamily: "'Amiri', serif" }}
                    dir="rtl"
                  >
                    المدرسة الدينية الإسلامية المالكي
                  </div>
                  <h1
                    className="text-sm sm:text-lg md:text-xl font-extrabold tracking-[0.12em] text-white uppercase leading-snug mt-1"
                    data-testid="login-heading"
                  >
                    SISTEM INFORMASI TERPADU
                  </h1>
                  <p className="text-xs sm:text-sm font-medium tracking-wider text-emerald-200/85 uppercase truncate mt-0.5">
                    {settings.nama_pesantren || 'PONPES SALAF AL-MALIKI PEKALONGAN'}
                  </p>
                </div>
              </div>
            </div>

            {/* Mobile-only Concave Switcher (Username & Sandi <-> PIN 6 Digit) */}
            <div
              role="tablist"
              aria-label="Pilih Metode Login Mobile"
              className="md:hidden p-1.5 rounded-2xl bg-[#02110C] shadow-inner border border-emerald-500/15 grid grid-cols-2 gap-1.5 w-full mt-3.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authMethod === 'password'}
                data-testid="auth-method-password"
                onClick={() => switchAuthMethod('password')}
                style={{ touchAction: 'manipulation' }}
                className={`min-h-[42px] px-2 rounded-xl flex items-center justify-center gap-1.5 text-[11px] whitespace-nowrap ${
                  authMethod === 'password'
                    ? matte3DBtnCls
                    : 'text-emerald-200/70 hover:text-emerald-50 font-medium border border-transparent select-none'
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
                className={`min-h-[42px] px-2 rounded-xl flex items-center justify-center gap-1.5 text-[11px] whitespace-nowrap ${
                  authMethod === 'pin'
                    ? matte3DBtnCls
                    : 'text-emerald-200/70 hover:text-emerald-50 font-medium border border-transparent select-none'
                }`}
              >
                <Grid3x3 className="w-3.5 h-3.5 shrink-0" />
                <span>PIN 6 Digit</span>
              </button>
            </div>
          </div>

          {/* Thin Glowing Divider Line Below Header */}
          <div className="h-px w-full bg-gradient-to-r from-transparent via-emerald-400/35 to-transparent relative z-30 shrink-0" />

          {/* DOUBLE-SLIDER AUTH STAGE */}
          <div className="relative overflow-hidden flex-1 flex flex-col">
            {/* Track: 200% horizontal slider on <768px, 2-column stage on >=768px */}
            <div
              className={`flex-1 flex w-[200%] md:w-full md:grid md:grid-cols-2 md:min-h-[440px] transition-[transform,translate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:transition-none will-change-transform ${
                authMethod === 'pin' ? '-translate-x-1/2 md:translate-x-0' : 'translate-x-0'
              }`}
            >
              {/* ================= SISI KIRI: FORM USERNAME & PASSWORD + GOOGLE ADMIN ================= */}
              <div
                aria-hidden={authMethod !== 'password'}
                style={{ transitionProperty: 'transform, scale, opacity' }}
                className={`w-1/2 md:w-full shrink-0 p-6 sm:p-8 lg:px-12 lg:py-9 flex flex-col justify-center duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
                  authMethod === 'password'
                    ? 'opacity-100 scale-100 pointer-events-auto'
                    : 'md:opacity-25 md:scale-[0.97] md:pointer-events-none'
                }`}
              >
                <div className="mb-5">
                  <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-300/80">
                    Admin • Pengurus • Wali Santri
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5 tracking-tight">
                    Masuk ke Sistem
                  </h2>
                </div>

                {loginError && authMethod === 'password' && (
                  <div
                    data-testid="login-error"
                    role="alert"
                    className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-950/85 border border-red-400/45 text-red-100 text-xs flex items-start gap-2 shadow-lg animate-shake"
                  >
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span className="leading-snug">{loginError}</span>
                  </div>
                )}

                <form onSubmit={onSubmit} className="space-y-3.5" data-testid="login-form">
                  <div className="relative">
                    <User className="w-4 h-4 text-emerald-300/75 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      data-testid="login-username-input"
                      type="text"
                      value={santriNamaInput}
                      required={authMethod === 'password'}
                      tabIndex={authMethod === 'password' ? 0 : -1}
                      autoComplete="off"
                      placeholder="Username / Nama / NIS"
                      className={inputCls}
                      onChange={(e) => setSantriNamaInput(e.target.value)}
                    />
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-emerald-300/75 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      data-testid="login-password-input"
                      type={showPassword ? 'text' : 'password'}
                      value={santriPasswordInput}
                      onChange={(e) => setSantriPasswordInput(e.target.value)}
                      placeholder="Kata Sandi"
                      required={authMethod === 'password'}
                      tabIndex={authMethod === 'password' ? 0 : -1}
                      autoComplete="new-password"
                      className={`${inputCls} font-mono`}
                    />
                    {eyeBtn}
                  </div>

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <label className="flex items-center gap-2 cursor-pointer select-none text-emerald-100/85 font-medium">
                      <input
                        data-testid="remember-me-checkbox"
                        type="checkbox"
                        checked={rememberMe}
                        tabIndex={authMethod === 'password' ? 0 : -1}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 accent-emerald-500 rounded"
                      />
                      <span>Ingat Saya</span>
                    </label>
                    <button
                      type="button"
                      data-testid="forgot-password-btn"
                      tabIndex={authMethod === 'password' ? 0 : -1}
                      onClick={() => setShowForgotPasswordModal(true)}
                      style={{ touchAction: 'manipulation' }}
                      className="text-emerald-300 hover:text-emerald-100 underline underline-offset-2 font-medium"
                    >
                      Lupa Kata Sandi?
                    </button>
                  </div>

                  <button
                    type="submit"
                    data-testid="login-submit-btn"
                    tabIndex={authMethod === 'password' ? 0 : -1}
                    style={{ touchAction: 'manipulation' }}
                    className={`w-full min-h-[48px] py-3.5 px-5 rounded-2xl text-sm tracking-wide flex items-center justify-center gap-2 mt-1 ${matte3DBtnCls}`}
                  >
                    <span>Masuk ke Sistem</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </form>

                {/* Tombol Masuk dengan Google (Khusus Admin) */}
                {onGoogleSignIn && (
                  <div className="mt-4 pt-3.5 border-t border-emerald-400/15">
                    <button
                      type="button"
                      data-testid="google-login-btn"
                      disabled={googleLoading}
                      tabIndex={authMethod === 'password' ? 0 : -1}
                      onClick={onGoogleSignIn}
                      style={{ touchAction: 'manipulation' }}
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#093627] to-[#041F16] border-t border-emerald-200/25 border-x border-emerald-400/15 border-b-[3px] border-b-[#02120D] shadow-[0_6px_15px_rgba(0,0,0,0.45)] hover:brightness-110 text-emerald-50 text-xs font-semibold flex items-center justify-center gap-2.5 active:translate-y-[2px] active:border-b transition-[transform,translate,background-color,border-color,filter] duration-150 disabled:opacity-60"
                    >
                      {googleLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-emerald-300" />
                      ) : (
                        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            fill="#4285F4"
                            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                          />
                        </svg>
                      )}
                      <span>
                        {googleLoading ? 'Menghubungkan Google...' : 'Masuk dengan Google (Khusus Admin)'}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* ================= SISI KANAN: KEYPAD PIN 6 DIGIT INTERAKTIF ================= */}
              <div
                data-testid="pin-keypad-panel"
                aria-hidden={authMethod !== 'pin'}
                style={{ transitionProperty: 'transform, scale, opacity' }}
                className={`w-1/2 md:w-full shrink-0 p-6 sm:p-8 lg:px-12 lg:py-9 flex flex-col justify-center md:border-l md:border-emerald-400/10 duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
                  authMethod === 'pin'
                    ? 'opacity-100 scale-100 pointer-events-auto'
                    : 'md:opacity-25 md:scale-[0.97] md:pointer-events-none'
                }`}
              >
                <div className="mb-3.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-300/80">
                      Akses Cepat • Keypad
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5 tracking-tight">
                      PIN 6 Digit
                    </h2>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-[#05291E] border border-emerald-300/25 flex items-center justify-center text-emerald-200 shrink-0 shadow-inner">
                    <Grid3x3 className="w-4 h-4" />
                  </div>
                </div>

                {loginError && authMethod === 'pin' && (
                  <div
                    data-testid="login-error"
                    role="alert"
                    className="mb-3 px-3.5 py-2 rounded-xl bg-red-950/85 border border-red-400/45 text-red-100 text-xs flex items-start gap-2 shadow-lg animate-shake"
                  >
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span className="leading-snug">{loginError}</span>
                  </div>
                )}

                {/* 6 Glowing Emerald PIN Indicators */}
                <div className="flex flex-col items-center py-3 mb-3.5 rounded-2xl bg-[#02110C] border border-emerald-400/15 shadow-inner">
                  <span className="text-[11px] font-medium text-emerald-200/80 mb-2.5">
                    Masukkan 6 digit PIN Akses Anda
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
                              ? 'bg-emerald-400 border-emerald-200 shadow-[0_0_12px_rgba(52,211,153,0.85)] scale-110'
                              : 'bg-white/10 border-emerald-300/30 scale-100'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Matte-Futuristic 3D Number Pad (1-9, Reset, 0, Delete) */}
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
                          className={`min-h-[48px] sm:min-h-[52px] rounded-2xl text-lg flex items-center justify-center ${matte3DBtnCls}`}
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
                          className="min-h-[48px] sm:min-h-[52px] rounded-2xl bg-gradient-to-b from-[#0A3A2B] to-[#041E16] text-emerald-200 font-semibold text-xs border-t border-emerald-200/25 border-x border-emerald-400/15 border-b-[3px] border-b-[#02120D] shadow-[0_6px_15px_rgba(0,0,0,0.45)] hover:brightness-110 active:translate-y-[2px] active:border-b transition-[transform,translate,background-color,border-color,color] duration-150 flex items-center justify-center gap-1 select-none"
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
                        className="min-h-[48px] sm:min-h-[52px] rounded-2xl bg-gradient-to-b from-[#0A3A2B] to-[#041E16] text-emerald-100 font-semibold text-base border-t border-emerald-200/25 border-x border-emerald-400/15 border-b-[3px] border-b-[#02120D] shadow-[0_6px_15px_rgba(0,0,0,0.45)] hover:brightness-110 active:translate-y-[2px] active:border-b transition-[transform,translate,background-color,border-color,color] duration-150 flex items-center justify-center select-none"
                      >
                        <Delete className="w-5 h-5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ================= SLIDING SWITCH OVERLAY PANEL (DESKTOP & TABLET >=768px) ================= */}
            <div
              data-testid="sliding-switch-overlay"
              className={`hidden md:flex flex-col items-center justify-center text-center p-10 lg:p-12 absolute inset-y-0 left-0 w-1/2 z-20 will-change-transform transition-[transform,translate] duration-700 ease-[cubic-bezier(0.68,-0.15,0.265,1.15)] overflow-hidden select-none bg-gradient-to-br from-[#0B4A35] via-[#062E21] to-[#031710] border-x border-emerald-300/25 shadow-[0_0_55px_rgba(0,0,0,0.75),inset_0_1px_1px_rgba(255,255,255,0.14)] ${
                authMethod === 'password' ? 'translate-x-full' : 'translate-x-0'
              }`}
            >
              {/* Soft Abstract Emerald Corner Circles */}
              <div
                aria-hidden="true"
                className="absolute -top-16 -right-16 w-52 h-52 rounded-full bg-emerald-400/12 blur-xl pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute -top-12 -right-12 w-40 h-40 rounded-full border border-emerald-300/20 pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-16 -left-16 w-52 h-52 rounded-full bg-emerald-500/12 blur-xl pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-12 -left-12 w-44 h-44 rounded-full border border-emerald-300/15 pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-emerald-200/50 to-transparent pointer-events-none"
              />

              {/* Cross-Sliding Welcome Content */}
              <div className="relative z-10 grid grid-cols-1 w-full max-w-[320px]">
                {/* State 1: Covering Right Side (Prompt to switch to PIN 6 Digit) */}
                <div
                  aria-hidden={authMethod !== 'password'}
                  style={{ transitionProperty: 'transform, translate, opacity' }}
                  className={`col-start-1 row-start-1 flex flex-col items-center duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    authMethod === 'password'
                      ? 'translate-x-0 opacity-100 pointer-events-auto'
                      : 'translate-x-8 opacity-0 pointer-events-none'
                  }`}
                >
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-[#0E5940] to-[#063224] border-t border-emerald-200/40 border-x border-emerald-400/20 border-b-[3px] border-b-[#02120D] shadow-[0_8px_20px_rgba(0,0,0,0.45)] flex items-center justify-center text-emerald-100 mb-5">
                    <Grid3x3 className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-bold text-white tracking-tight">
                    Akses Cepat PIN 6 Digit
                  </h3>
                  <p className="mt-3 text-sm text-emerald-100/80 leading-relaxed">
                    Masuk lebih praktis dan instan cukup dengan mengetuk 6 digit PIN pribadi sesuai peran Anda.
                  </p>
                  <button
                    type="button"
                    data-testid="overlay-switch-pin-btn"
                    tabIndex={authMethod === 'password' ? 0 : -1}
                    onClick={() => switchAuthMethod('pin')}
                    style={{ touchAction: 'manipulation' }}
                    className={`mt-7 rounded-2xl px-6 py-3 text-xs sm:text-sm tracking-wide flex items-center gap-2 ${matte3DBtnCls}`}
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>Gunakan PIN 6 Digit</span>
                  </button>
                </div>

                {/* State 2: Covering Left Side (Prompt to switch back to Username & Sandi) */}
                <div
                  aria-hidden={authMethod !== 'pin'}
                  style={{ transitionProperty: 'transform, translate, opacity' }}
                  className={`col-start-1 row-start-1 flex flex-col items-center duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    authMethod === 'pin'
                      ? 'translate-x-0 opacity-100 pointer-events-auto'
                      : '-translate-x-8 opacity-0 pointer-events-none'
                  }`}
                >
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-[#0E5940] to-[#063224] border-t border-emerald-200/40 border-x border-emerald-400/20 border-b-[3px] border-b-[#02120D] shadow-[0_8px_20px_rgba(0,0,0,0.45)] flex items-center justify-center text-emerald-100 mb-5">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-bold text-white tracking-tight">
                    Masuk via Akun
                  </h3>
                  <p className="mt-3 text-sm text-emerald-100/80 leading-relaxed">
                    Gunakan username, kata sandi resmi pesantren, atau akun Google khusus Administrator.
                  </p>
                  <button
                    type="button"
                    data-testid="overlay-switch-password-btn"
                    tabIndex={authMethod === 'pin' ? 0 : -1}
                    onClick={() => switchAuthMethod('password')}
                    style={{ touchAction: 'manipulation' }}
                    className={`mt-7 rounded-2xl px-6 py-3 text-xs sm:text-sm tracking-wide flex items-center gap-2 ${matte3DBtnCls}`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Gunakan Username & Sandi</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar: PWA Install + Social Links + Motto */}
        <div
          className="w-full max-w-[460px] md:max-w-[960px] flex flex-col sm:flex-row items-center justify-between gap-3.5 px-2 login-reveal"
          style={{ animationDelay: '0.15s' }}
        >
          <div className="flex flex-wrap items-center justify-center gap-2">
            <PWAInstallButton />
            {socialLinks.map(({ href, Icon, t, id }) => (
              <a
                key={t}
                href={href}
                target="_blank"
                rel="noreferrer"
                title={t}
                data-testid={id}
                className="w-9 h-9 rounded-full border border-emerald-300/30 bg-[#072E21]/85 text-emerald-100 hover:bg-[#106B4E] hover:text-white flex items-center justify-center transition-colors shadow"
              >
                <Icon className="w-4 h-4" />
              </a>
            ))}
          </div>
          <p
            className="font-serif italic text-center sm:text-right text-sm text-emerald-100/80 leading-snug"
            style={{ fontFamily: "'Amiri', serif" }}
          >
            “Berilmu, Berakhlak, Menuju Ridha Allah”
          </p>
        </div>
      </div>
    </div>
  );
};
