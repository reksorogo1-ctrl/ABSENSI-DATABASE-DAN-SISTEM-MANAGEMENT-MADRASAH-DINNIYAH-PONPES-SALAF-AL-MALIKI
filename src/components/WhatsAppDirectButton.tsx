import React from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl, isValidWhatsAppNumber } from '../lib/whatsappHelper';

interface WhatsAppDirectButtonProps {
  phone?: string | null;
  message?: string;
  label?: string;
  size?: 'xs' | 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
  title?: string;
}

export const WhatsAppDirectButton: React.FC<WhatsAppDirectButtonProps> = ({
  phone,
  message,
  label = 'Hubungi WA',
  size = 'sm',
  fullWidth = false,
  className = '',
  title,
}) => {
  const valid = isValidWhatsAppNumber(phone);
  const href = valid ? buildWhatsAppUrl(phone, message) : '';

  const sizeClass =
    size === 'xs'
      ? 'px-2.5 py-1 text-[11px] rounded-lg gap-1'
      : size === 'md'
      ? 'px-4 py-2.5 text-xs sm:text-sm rounded-xl gap-2'
      : 'px-3 py-1.5 text-xs rounded-xl gap-1.5';

  const iconClass =
    size === 'xs' ? 'w-3 h-3' : size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  if (!valid || !href) {
    return (
      <span
        className={`inline-flex items-center justify-center font-bold bg-[#031811] text-emerald-200/45 border border-emerald-400/15 cursor-not-allowed select-none whitespace-nowrap ${sizeClass} ${
          fullWidth ? 'w-full' : ''
        } ${className}`}
        title={title || 'Nomor WhatsApp belum diisi'}
      >
        <MessageCircle className={`${iconClass} opacity-50 shrink-0`} />
        <span>No WA Kosong</span>
      </span>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={title || `Chat WhatsApp ke ${phone}`}
      className={`inline-flex items-center justify-center font-extrabold text-white bg-gradient-to-b from-[#25D366] via-[#16A34A] to-[#0D6E35] border-t border-l border-emerald-200/45 border-b-2 border-r border-black/80 shadow-[0_10px_22px_-6px_rgba(22,163,74,0.55),inset_0_1px_0_rgba(255,255,255,0.25)] hover:brightness-110 active:scale-95 transition-[transform,filter] duration-150 select-none whitespace-nowrap ${sizeClass} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      <MessageCircle className={`${iconClass} shrink-0`} />
      <span>{label}</span>
    </a>
  );
};
