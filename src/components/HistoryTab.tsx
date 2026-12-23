import { BookmarkPlus, FilePlus2, FolderOpen, Trash2 } from 'lucide-react';
import type { InvitationRecord } from '../types/surat';
import { formatTanggalIndo } from '../utils/suratLogic';

interface HistoryTabProps {
  invitations: InvitationRecord[];
  activeInvitationId: string | null;
  loading: boolean;
  saving: boolean;
  isDemo: boolean;
  onSaveCurrent: () => void;
  onCreateNew: () => void;
  onOpenInvitation: (inv: InvitationRecord) => void;
  onDeleteInvitation: (inv: InvitationRecord) => void;
}

export function HistoryTab({
  invitations,
  activeInvitationId,
  loading,
  saving,
  isDemo,
  onSaveCurrent,
  onCreateNew,
  onOpenInvitation,
  onDeleteInvitation,
}: HistoryTabProps) {
  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Riwayat Surat Undangan &amp; Daftar Hadir
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isDemo
              ? 'Mode Pratinjau Lokal — arsip disimpan di sesi browser ini.'
              : 'Tersinkron ke database Firebase Firestore dan terisolasi per akun OPD.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Buat Surat Baru
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onSaveCurrent}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            {saving ? 'Menyimpan...' : 'Simpan Draf Saat Ini'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 animate-pulse"
            >
              <div className="h-4 bg-slate-200 rounded w-3/4" />
              <div className="h-3 bg-slate-100 rounded w-1/2" />
              <div className="h-8 bg-slate-100 rounded w-1/3" />
            </div>
          ))}
        </div>
      ) : invitations.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-800">Belum ada arsip surat tersimpan</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Simpan draf surat undangan yang sedang Anda susun agar dapat dibuka kembali, dicetak
            ulang, atau ditindaklanjuti daftar hadirnya kapan saja.
          </p>
          <button
            type="button"
            onClick={onSaveCurrent}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            Simpan Arsip Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {invitations.map((inv) => {
            const isCurrent = inv.id === activeInvitationId;
            return (
              <div
                key={inv.id}
                className={`bg-white rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                  isCurrent ? 'border-emerald-600' : 'border-slate-200'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">
                      {inv.surat.acara || 'Tanpa Judul Acara'}
                    </h3>
                    {isCurrent && (
                      <span className="text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
                        Aktif di Editor
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-mono">{inv.surat.nomor || '-'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{inv.surat.opd}</span>
                  </div>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                    <span>Rapat: {formatTanggalIndo(inv.surat.tanggalRapat, false)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{inv.participantCount} peserta</span>
                    <span aria-hidden="true">·</span>
                    <span>Diperbarui {inv.savedAtLabel}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onOpenInvitation(inv)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Buka di Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteInvitation(inv)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
