import React from 'react';
import { UserCheck } from 'lucide-react';
import {
  AppSettings,
  GuruPengajar,
  MasterWaliKelasRecord,
  Pengurus,
} from '../types';
import { resolveWaliKelasForClass } from '../lib/waliKelasService';
import {
  buildWaliKelasGreeting,
  formatWhatsAppDisplay,
} from '../lib/whatsappHelper';
import { WhatsAppDirectButton } from './WhatsAppDirectButton';

interface WaliKelasClassHeaderBadgeProps {
  kelas: string;
  waliKelasList?: MasterWaliKelasRecord[];
  settings?: AppSettings;
  guruList?: GuruPengajar[];
  pengurusList?: Pengurus[];
  compact?: boolean;
  className?: string;
}

export const WaliKelasClassHeaderBadge: React.FC<WaliKelasClassHeaderBadgeProps> = ({
  kelas,
  waliKelasList = [],
  settings,
  guruList = [],
  pengurusList = [],
  compact = false,
  className = '',
}) => {
  const info = resolveWaliKelasForClass({
    kelas,
    waliKelasList,
    settings,
    guruList,
    pengurusList,
  });

  const waMessage = buildWaliKelasGreeting({
    namaWaliKelas: info.namaWaliKelas,
    kelas: info.kelas,
  });

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-2 bg-[#02110C]/90 border border-emerald-400/25 rounded-xl px-3 py-1.5 shadow-inner ${className}`}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span className="text-[11px] text-emerald-300/90 font-semibold whitespace-nowrap">
          Wali Kelas:
        </span>
        <span className="text-xs font-extrabold text-white truncate max-w-[190px] sm:max-w-[240px]">
          {info.namaWaliKelas}
        </span>
        {!compact && info.noWa && (
          <span className="hidden sm:inline text-[10px] font-mono text-emerald-300/80 bg-[#041D15] px-2 py-0.5 rounded-md border border-emerald-400/20">
            {formatWhatsAppDisplay(info.noWa)}
          </span>
        )}
      </div>

      <WhatsAppDirectButton
        phone={info.noWa}
        message={waMessage}
        label="💬 Hubungi WA"
        size="xs"
        title={`Chat WhatsApp Wali Kelas ${info.kelas}: ${info.namaWaliKelas}`}
      />
    </div>
  );
};
