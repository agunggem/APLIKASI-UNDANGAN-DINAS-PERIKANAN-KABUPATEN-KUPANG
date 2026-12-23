import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  Copy,
  ExternalLink,
  MessageCircle,
  RotateCcw,
  SkipForward,
  Users,
  X,
} from 'lucide-react';
import type { Participant, SuratData } from '../types/surat';
import {
  type BulkWaFilter,
  buildBulkWaLinksText,
  buildBulkWaQueue,
  buildGroupWaMessage,
  buildWaMessage,
  buildWhatsappUrl,
} from '../utils/suratLogic';

interface BulkWhatsAppModalProps {
  open: boolean;
  surat: SuratData;
  waTemplate: string;
  participants: Participant[];
  selectedIds: ReadonlySet<string>;
  sentIds: ReadonlySet<string>;
  onMarkSent: (id: string) => void;
  onToggleSent: (id: string) => void;
  onResetSent: () => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function BulkWhatsAppModal({
  open,
  surat,
  waTemplate,
  participants,
  selectedIds,
  sentIds,
  onMarkSent,
  onToggleSent,
  onResetSent,
  onClose,
  onNotify,
}: BulkWhatsAppModalProps) {
  const [filter, setFilter] = useState<BulkWaFilter>(() =>
    selectedIds.size > 0 ? 'SELECTED' : 'ALL'
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedKey, setCopiedKey] = useState<'msg' | 'group' | 'links' | null>(null);

  useEffect(() => {
    if (!open) return;
    setFilter(selectedIds.size > 0 ? 'SELECTED' : 'ALL');
    setActiveIndex(0);
  }, [open, selectedIds.size]);

  const queue = useMemo(
    () => buildBulkWaQueue(participants, filter, selectedIds),
    [participants, filter, selectedIds]
  );

  // Keep activeIndex within queue bounds when filter changes
  useEffect(() => {
    if (queue.length === 0) {
      setActiveIndex(0);
      return;
    }
    if (activeIndex >= queue.length) {
      setActiveIndex(0);
    }
  }, [queue.length, activeIndex]);

  const sentInQueue = useMemo(
    () => queue.filter((p) => sentIds.has(p.id)).length,
    [queue, sentIds]
  );

  if (!open) return null;

  const activeParticipant = queue[activeIndex] || null;
  const activeMessage = activeParticipant
    ? buildWaMessage(waTemplate, surat, activeParticipant)
    : '';
  const activeWaUrl = activeParticipant
    ? buildWhatsappUrl(activeParticipant.wa, activeMessage)
    : '#';

  const progressPct = queue.length > 0 ? Math.round((sentInQueue / queue.length) * 100) : 0;
  const allCompleted = queue.length > 0 && sentInQueue === queue.length;

  const findNextUnsentIndex = (currentIdx: number, justSentId?: string): number => {
    for (let offset = 1; offset <= queue.length; offset++) {
      const idx = (currentIdx + offset) % queue.length;
      const candidate = queue[idx];
      if (candidate && candidate.id !== justSentId && !sentIds.has(candidate.id)) {
        return idx;
      }
    }
    return Math.min(currentIdx + 1, Math.max(0, queue.length - 1));
  };

  const handleOpenAndAdvance = () => {
    if (!activeParticipant) return;
    onMarkSent(activeParticipant.id);
    setActiveIndex(findNextUnsentIndex(activeIndex, activeParticipant.id));
  };

  const handleSkip = () => {
    if (queue.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % queue.length);
  };

  const copyText = async (text: string, key: 'msg' | 'group' | 'links', toastMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(toastMsg);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onNotify('Gagal menyalin ke clipboard.');
    }
  };

  const filterOptions: { id: BulkWaFilter; label: string; count: number }[] = [
    { id: 'ALL', label: 'Semua', count: buildBulkWaQueue(participants, 'ALL', selectedIds).length },
    {
      id: 'BELUM',
      label: 'Belum Konfirmasi',
      count: buildBulkWaQueue(participants, 'BELUM', selectedIds).length,
    },
    {
      id: 'HADIR',
      label: 'Hadir',
      count: buildBulkWaQueue(participants, 'HADIR', selectedIds).length,
    },
  ];

  if (selectedIds.size > 0) {
    filterOptions.unshift({
      id: 'SELECTED',
      label: 'Terpilih',
      count: buildBulkWaQueue(participants, 'SELECTED', selectedIds).length,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulkWaModalTitle"
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <h3 id="bulkWaModalTitle" className="text-base font-bold text-slate-900">
              Mode Kirim WA Massal (Antrean Cepat)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Kirim undangan terpersonalisasi satu per satu tanpa terblokir pop-up browser, atau
              salin pesan siap tempel untuk Grup WhatsApp.
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup mode kirim WA massal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter & Progress Strip */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
            {filterOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setFilter(opt.id);
                  setActiveIndex(0);
                }}
                className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  filter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label} ({opt.count})
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="text-xs font-semibold text-slate-700 tabular-nums" data-testid="bulk-wa-progress">
              Terkirim: {sentInQueue} / {queue.length} ({progressPct}%)
            </div>
            <div className="w-28 h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-700 transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {sentInQueue > 0 && (
              <button
                type="button"
                onClick={onResetSent}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {queue.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                Tidak ada peserta pada filter ini
              </p>
              <p className="text-xs text-slate-500">
                Pilih filter lain atau pastikan peserta memiliki nomor WhatsApp yang valid.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Active Recipient Composer */}
              <div className="lg:col-span-7 space-y-4">
                {allCompleted && (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3.5 flex items-center gap-2.5 text-xs text-emerald-900">
                    <CheckCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>
                      Seluruh <strong>{queue.length} peserta</strong> dalam antrean sudah ditandai
                      terkirim. Anda tetap dapat memilih peserta mana pun untuk mengirim ulang.
                    </span>
                  </div>
                )}

                {activeParticipant && (
                  <div className="border border-slate-200 rounded-xl p-4 space-y-4 bg-white">
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                      <div>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Antrean #{activeIndex + 1} dari {queue.length}
                        </p>
                        <h4
                          className="text-base font-bold text-slate-900 mt-0.5"
                          data-testid="bulk-wa-active-name"
                        >
                          {activeParticipant.nama}
                        </h4>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {activeParticipant.instansi || 'Instansi belum diisi'} ·{' '}
                          <span className="font-mono">{activeParticipant.wa}</span>
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold whitespace-nowrap ${
                          sentIds.has(activeParticipant.id)
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {sentIds.has(activeParticipant.id) ? 'Sudah Terkirim' : 'Menunggu Kirim'}
                      </span>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-700 mb-1.5">
                        Pratinjau Pesan Personal
                      </p>
                      <pre className="text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-3 whitespace-pre-wrap font-sans leading-relaxed max-h-48 overflow-y-auto">
                        {activeMessage}
                      </pre>
                    </div>

                    {/* Primary 1-Click Action */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      <a
                        href={activeWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handleOpenAndAdvance}
                        className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Buka WA &amp; Lanjut Berikutnya
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>

                      <button
                        type="button"
                        onClick={handleOpenAndAdvance}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold whitespace-nowrap transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Tandai Terkirim
                      </button>

                      <button
                        type="button"
                        onClick={handleSkip}
                        disabled={queue.length <= 1}
                        className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-semibold whitespace-nowrap transition-colors"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                        Lewati
                      </button>
                    </div>

                    {/* Secondary Copy Utilities */}
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void copyText(
                            activeMessage,
                            'msg',
                            `Pesan untuk ${activeParticipant.nama} disalin.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {copiedKey === 'msg' ? 'Tersalin' : 'Salin Pesan Ini'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void copyText(
                            buildGroupWaMessage(waTemplate, surat),
                            'group',
                            'Pesan broadcast Grup WA disalin.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors"
                      >
                        <Users className="w-3.5 h-3.5" />
                        {copiedKey === 'group' ? 'Tersalin' : 'Salin Pesan Grup WA'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void copyText(
                            buildBulkWaLinksText(queue, waTemplate, surat),
                            'links',
                            `${queue.length} tautan WA massal disalin.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {copiedKey === 'links' ? 'Tersalin' : 'Salin Semua Link WA'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Queue List Sidebar */}
              <div className="lg:col-span-5 border border-slate-200 rounded-xl overflow-hidden bg-white">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Daftar Antrean ({queue.length})</span>
                  <span className="text-[11px] font-normal text-slate-500">
                    Klik untuk pilih
                  </span>
                </div>
                <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
                  {queue.map((p, idx) => {
                    const isCurrent = idx === activeIndex;
                    const isSent = sentIds.has(p.id);
                    return (
                      <div
                        key={p.id}
                        className={`px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors ${
                          isCurrent ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          className="flex-1 text-left min-w-0"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-slate-400 tabular-nums w-5 shrink-0">
                              {idx + 1}.
                            </span>
                            <span className="font-semibold text-slate-900 truncate">{p.nama}</span>
                          </div>
                          <div className="pl-7 text-[11px] text-slate-500 truncate">
                            {p.instansi || '-'} · <span className="font-mono">{p.wa}</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleSent(p.id)}
                          aria-label={
                            isSent
                              ? `Batalkan tanda terkirim ${p.nama}`
                              : `Tandai terkirim ${p.nama}`
                          }
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                            isSent
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'border border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {isSent ? 'Terkirim' : 'Belum'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
