import type React from 'react';
import { useMemo, useState } from 'react';
import {
  CheckCheck,
  Download,
  Mail,
  MessageCircle,
  Pencil,
  Search,
  Send,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import type { AttendanceStatus, Participant, SuratData } from '../types/surat';
import {
  FIELD_LIMITS,
  buildEmailSubject,
  buildMailtoUrl,
  buildWaMessage,
  buildWhatsappUrl,
  formatTanggalIndo,
  generateParticipantsCsv,
  parseBulkParticipants,
} from '../utils/suratLogic';
import { BulkWhatsAppModal } from './BulkWhatsAppModal';

interface ParticipantsTabProps {
  surat: SuratData;
  participants: Participant[];
  emailSubjectTemplate: string;
  waTemplate: string;
  onChangeEmailSubject: (val: string) => void;
  onChangeWaTemplate: (val: string) => void;
  onAddParticipant: (draft: {
    nama: string;
    instansi: string;
    wa: string;
    email: string;
  }) => Promise<void>;
  onBulkAddParticipants: (
    drafts: { nama: string; instansi: string; wa: string; email: string }[]
  ) => Promise<void>;
  onEditParticipant: (
    id: string,
    draft: { nama: string; instansi: string; wa: string; email: string }
  ) => Promise<void>;
  onUpdateStatus: (id: string, status: AttendanceStatus) => Promise<void>;
  onDeleteParticipant: (id: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function ParticipantsTab({
  surat,
  participants,
  emailSubjectTemplate,
  waTemplate,
  onChangeEmailSubject,
  onChangeWaTemplate,
  onAddParticipant,
  onBulkAddParticipants,
  onEditParticipant,
  onUpdateStatus,
  onDeleteParticipant,
  onNotify,
}: ParticipantsTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AttendanceStatus>('ALL');

  // Add form state
  const [addNama, setAddNama] = useState('');
  const [addInstansi, setAddInstansi] = useState('');
  const [addWa, setAddWa] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Bulk modal state
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');

  // Bulk WhatsApp Queue state
  const [bulkWaOpen, setBulkWaOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [sentWaIds, setSentWaIds] = useState<Set<string>>(() => new Set());

  // Edit modal state
  const [editing, setEditing] = useState<Participant | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editInstansi, setEditInstansi] = useState('');
  const [editWa, setEditWa] = useState('');
  const [editEmail, setEditEmail] = useState('');

  const stats = useMemo(() => {
    const total = participants.length;
    const hadir = participants.filter((p) => p.status === 'Hadir').length;
    const tidak = participants.filter((p) => p.status === 'Tidak').length;
    const belum = participants.filter((p) => p.status === 'Belum').length;
    return { total, hadir, tidak, belum };
  }, [participants]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return participants.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.nama.toLowerCase().includes(q) ||
        p.instansi.toLowerCase().includes(q) ||
        p.wa.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q)
      );
    });
  }, [participants, search, statusFilter]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addNama.trim() || !addWa.trim()) return;
    setSubmitting(true);
    try {
      await onAddParticipant({
        nama: addNama.trim(),
        instansi: addInstansi.trim(),
        wa: addWa.trim(),
        email: addEmail.trim(),
      });
      setAddNama('');
      setAddInstansi('');
      setAddWa('');
      setAddEmail('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkSubmit = async () => {
    const parsed = parseBulkParticipants(bulkText);
    if (parsed.length === 0) {
      onNotify('Format tidak valid. Gunakan: Nama, Instansi, No WA, Email');
      return;
    }
    setSubmitting(true);
    try {
      await onBulkAddParticipants(parsed);
      setBulkText('');
      setBulkOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (p: Participant) => {
    setEditing(p);
    setEditNama(p.nama);
    setEditInstansi(p.instansi);
    setEditWa(p.wa);
    setEditEmail(p.email);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editNama.trim() || !editWa.trim()) return;
    setSubmitting(true);
    try {
      await onEditParticipant(editing.id, {
        nama: editNama.trim(),
        instansi: editInstansi.trim(),
        wa: editWa.trim(),
        email: editEmail.trim(),
      });
      setEditing(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    const csv = generateParticipantsCsv(participants);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Peserta_${(surat.acara || 'Rapat').replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Daftar peserta diekspor ke CSV.');
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((p) => selectedIds.has(p.id));

  const toggleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filtered.forEach((p) => next.delete(p.id));
      } else {
        filtered.forEach((p) => next.add(p.id));
      }
      return next;
    });
  };

  const markWaSent = (id: string) => {
    setSentWaIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const toggleWaSent = (id: string) => {
    setSentWaIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const resetWaSent = () => {
    setSentWaIds(new Set());
    onNotify('Progres kirim WA massal direset.');
  };

  const emailSubject = buildEmailSubject(emailSubjectTemplate, surat);

  return (
    <div className="space-y-5">
      {/* Sync context strip */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="text-slate-700">
          <span className="font-semibold text-slate-900">{surat.acara || 'Agenda belum diisi'}</span>
          <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
          <span>{formatTanggalIndo(surat.tanggalRapat, true)}</span>
          <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
          <span>{surat.jam}</span>
          <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
          <span>{surat.tempat}</span>
        </div>
        <span className="text-slate-500 whitespace-nowrap shrink-0">CP: {surat.cp || '-'}</span>
      </div>

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">Total Peserta</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1" data-testid="stat-total">
            {stats.total}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-emerald-700">Konfirmasi Hadir</p>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1" data-testid="stat-hadir">
            {stats.hadir}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-rose-700">Tidak Hadir</p>
          <p className="text-2xl font-bold text-rose-700 tabular-nums mt-1" data-testid="stat-tidak">
            {stats.tidak}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-amber-700">Belum Konfirmasi</p>
          <p className="text-2xl font-bold text-amber-700 tabular-nums mt-1" data-testid="stat-belum">
            {stats.belum}
          </p>
        </div>
      </div>

      {/* Templates & Add Participant */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-3.5">
          <h2 className="text-sm font-bold text-slate-900">Template Pesan WA &amp; Subjek Email</h2>
          <div>
            <label
              htmlFor="emailSubjectTemplate"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Subjek Email Otomatis
            </label>
            <input
              id="emailSubjectTemplate"
              type="text"
              maxLength={FIELD_LIMITS.emailSubjectTemplate}
              value={emailSubjectTemplate}
              onChange={(e) => onChangeEmailSubject(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div>
            <label htmlFor="waTemplate" className="block text-xs font-semibold text-slate-700 mb-1">
              Isi Pesan Undangan (WA &amp; Email)
            </label>
            <textarea
              id="waTemplate"
              rows={6}
              maxLength={FIELD_LIMITS.waTemplate}
              value={waTemplate}
              onChange={(e) => onChangeWaTemplate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Token tersedia: {'{nama}'}, {'{nomor}'}, {'{acara}'}, {'{tanggal}'}, {'{jam}'},{' '}
              {'{tempat}'}, {'{dokumen}'}, {'{cp}'}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4">
          <form onSubmit={(e) => void handleAddSubmit(e)} className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Tambah Peserta Undangan</h2>
            <div>
              <label htmlFor="addNama" className="sr-only">
                Nama Lengkap
              </label>
              <input
                id="addNama"
                type="text"
                required
                maxLength={FIELD_LIMITS.participantNama}
                placeholder="Nama Lengkap *"
                value={addNama}
                onChange={(e) => setAddNama(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="addInstansi" className="sr-only">
                Instansi atau Jabatan
              </label>
              <input
                id="addInstansi"
                type="text"
                maxLength={FIELD_LIMITS.participantInstansi}
                placeholder="Instansi / Jabatan"
                value={addInstansi}
                onChange={(e) => setAddInstansi(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="addWa" className="sr-only">
                Nomor WhatsApp
              </label>
              <input
                id="addWa"
                type="tel"
                required
                maxLength={FIELD_LIMITS.participantWa}
                placeholder="No. WhatsApp (08xxx) *"
                value={addWa}
                onChange={(e) => setAddWa(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="addEmail" className="sr-only">
                Alamat Email
              </label>
              <input
                id="addEmail"
                type="email"
                maxLength={FIELD_LIMITS.participantEmail}
                placeholder="Alamat Email (Opsional)"
                value={addEmail}
                onChange={(e) => setAddEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold py-2.5 px-4 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Tambahkan Peserta
            </button>
          </form>

          <div className="space-y-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              disabled={participants.length === 0}
              onClick={() => setBulkWaOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              Kirim WA Massal ({selectedIds.size > 0 ? `${selectedIds.size} Terpilih` : `${participants.length} Peserta`})
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setBulkOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Import Massal
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Participant Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="searchPeserta" className="sr-only">
              Cari peserta
            </label>
            <input
              id="searchPeserta"
              type="text"
              placeholder="Cari nama, instansi, WA, atau email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
            {(['ALL', 'Hadir', 'Belum', 'Tidak'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  statusFilter === status
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'ALL' ? 'Semua' : status}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[860px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-3 text-center w-10">
                  <input
                    type="checkbox"
                    aria-label="Pilih semua peserta"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAllFiltered}
                    className="rounded border-slate-300 accent-emerald-700 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-3 text-center w-12">No</th>
                <th className="py-3 px-4">Nama &amp; Instansi</th>
                <th className="py-3 px-4">Kontak WA &amp; Email</th>
                <th className="py-3 px-4 text-center">Distribusi Undangan</th>
                <th className="py-3 px-4 text-center">Status Kehadiran</th>
                <th className="py-3 px-4 text-center w-24">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    {participants.length === 0
                      ? 'Belum ada peserta terdaftar. Tambahkan peserta menggunakan formulir di atas.'
                      : 'Tidak ada peserta yang cocok dengan pencarian atau filter.'}
                  </td>
                </tr>
              ) : (
                filtered.map((p, idx) => {
                  const message = buildWaMessage(waTemplate, surat, p);
                  const waHref = buildWhatsappUrl(p.wa, message);
                  const mailHref = p.email ? buildMailtoUrl(p.email, emailSubject, message) : '';
                  const isSent = sentWaIds.has(p.id);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Pilih ${p.nama}`}
                          checked={selectedIds.has(p.id)}
                          onChange={() => toggleSelect(p.id)}
                          className="rounded border-slate-300 accent-emerald-700 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3 text-center tabular-nums text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{p.nama}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{p.instansi || '-'}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        <div className="text-slate-800">{p.wa}</div>
                        <div className="text-slate-500 mt-0.5">
                          {p.email || 'Belum ada email'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => markWaSent(p.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold whitespace-nowrap transition-colors"
                          >
                            {isSent ? (
                              <CheckCheck className="w-3.5 h-3.5" />
                            ) : (
                              <MessageCircle className="w-3.5 h-3.5" />
                            )}
                            {isSent ? 'WA · Terkirim' : 'WA'}
                          </a>
                          {p.email ? (
                            <a
                              href={mailHref}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-semibold whitespace-nowrap transition-colors"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              Email
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium whitespace-nowrap transition-colors"
                            >
                              + Email
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <select
                          aria-label={`Status kehadiran ${p.nama}`}
                          value={p.status}
                          onChange={(e) =>
                            void onUpdateStatus(p.id, e.target.value as AttendanceStatus)
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        >
                          <option value="Belum">Belum</option>
                          <option value="Hadir">Hadir</option>
                          <option value="Tidak">Tidak</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            aria-label={`Edit ${p.nama}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteParticipant(p.id)}
                            aria-label={`Hapus ${p.nama}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Bulk Import */}
      {bulkOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulkModalTitle"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 id="bulkModalTitle" className="text-sm font-bold text-slate-900">
                Import Massal Peserta
              </h3>
              <button
                type="button"
                aria-label="Tutup modal import"
                onClick={() => setBulkOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Format satu peserta per baris:{' '}
              <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-800">
                Nama, Instansi, No WA, Email
              </code>
            </p>
            <textarea
              rows={6}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder="Budi Santoso, Bagian Umum, 081234567890, budi@kupangkab.go.id"
              className="w-full rounded-lg border border-slate-300 p-3 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleBulkSubmit()}
                className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
              >
                Import Peserta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit Participant */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="editModalTitle"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 id="editModalTitle" className="text-sm font-bold text-slate-900">
                Edit Data Peserta
              </h3>
              <button
                type="button"
                aria-label="Tutup modal edit"
                onClick={() => setEditing(null)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleEditSubmit(e)} className="space-y-3">
              <div>
                <label htmlFor="editNama" className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap
                </label>
                <input
                  id="editNama"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.participantNama}
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="editInstansi" className="block text-xs font-semibold text-slate-700 mb-1">
                  Instansi / Jabatan
                </label>
                <input
                  id="editInstansi"
                  type="text"
                  maxLength={FIELD_LIMITS.participantInstansi}
                  value={editInstansi}
                  onChange={(e) => setEditInstansi(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="editWa" className="block text-xs font-semibold text-slate-700 mb-1">
                  No. WhatsApp
                </label>
                <input
                  id="editWa"
                  type="tel"
                  required
                  maxLength={FIELD_LIMITS.participantWa}
                  value={editWa}
                  onChange={(e) => setEditWa(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="editEmail" className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat Email
                </label>
                <input
                  id="editEmail"
                  type="email"
                  maxLength={FIELD_LIMITS.participantEmail}
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Bulk WhatsApp Queue & Broadcast */}
      <BulkWhatsAppModal
        open={bulkWaOpen}
        surat={surat}
        waTemplate={waTemplate}
        participants={participants}
        selectedIds={selectedIds}
        sentIds={sentWaIds}
        onMarkSent={markWaSent}
        onToggleSent={toggleWaSent}
        onResetSent={resetWaSent}
        onClose={() => setBulkWaOpen(false)}
        onNotify={onNotify}
      />
    </div>
  );
}
