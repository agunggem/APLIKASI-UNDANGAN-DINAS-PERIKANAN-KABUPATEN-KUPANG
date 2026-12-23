import type React from 'react';
import { useState } from 'react';
import { ShieldPlus, Trash2 } from 'lucide-react';
import type { AdminInviteRecord } from '../types/surat';
import { FIELD_LIMITS } from '../utils/suratLogic';

interface AdminTabProps {
  admins: AdminInviteRecord[];
  loading: boolean;
  isDemo: boolean;
  onAddAdmin: (input: { name: string; email: string; opd: string }) => Promise<void>;
  onRevokeAdmin: (invite: AdminInviteRecord) => Promise<void>;
}

export function AdminTab({
  admins,
  loading,
  isDemo,
  onAddAdmin,
  onRevokeAdmin,
}: AdminTabProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [opd, setOpd] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !opd.trim()) return;
    setSubmitting(true);
    try {
      await onAddAdmin({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        opd: opd.trim(),
      });
      setName('');
      setEmail('');
      setOpd('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
        <div className="border-b border-slate-200 pb-4">
          <h2 className="text-base font-bold text-slate-900">
            Kelola Admin Dinas / OPD (Khusus Super Admin)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Daftarkan alamat Gmail resmi Admin Dinas beserta nama OPD-nya. Saat admin tersebut
            masuk dengan Google melalui Firebase Auth, akses mereka otomatis aktif dan nama OPD
            terkunci sesuai penetapan ini.
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-3">
            <label htmlFor="adminName" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Admin
            </label>
            <input
              id="adminName"
              type="text"
              required
              maxLength={FIELD_LIMITS.adminName}
              placeholder="Contoh: Maria Taneo"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="adminEmail" className="block text-xs font-semibold text-slate-700 mb-1">
              Email Google Admin
            </label>
            <input
              id="adminEmail"
              type="email"
              required
              maxLength={FIELD_LIMITS.email}
              placeholder="admin.dinas@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="adminOpd" className="block text-xs font-semibold text-slate-700 mb-1">
              OPD / Dinas Terkunci
            </label>
            <input
              id="adminOpd"
              type="text"
              required
              maxLength={FIELD_LIMITS.opd}
              placeholder="DINAS KESEHATAN"
              value={opd}
              onChange={(e) => setOpd(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold py-2 px-3 transition-colors whitespace-nowrap"
            >
              <ShieldPlus className="w-3.5 h-3.5" />
              Tambah Admin
            </button>
          </div>
        </form>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse text-xs min-w-[640px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-4">Nama Admin</th>
                <th className="py-3 px-4">Email Google</th>
                <th className="py-3 px-4">OPD Terkunci</th>
                <th className="py-3 px-4">Status Aktivasi</th>
                <th className="py-3 px-4 text-center w-24">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    Memuat daftar admin OPD...
                  </td>
                </tr>
              ) : admins.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Belum ada Admin Dinas yang didaftarkan.
                    {isDemo && ' (Data percobaan tersimpan lokal di mode pratinjau.)'}
                  </td>
                </tr>
              ) : (
                admins.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-semibold text-slate-900">{a.name}</td>
                    <td className="py-3 px-4 font-mono text-slate-700">{a.email}</td>
                    <td className="py-3 px-4 text-slate-800">{a.opd}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-medium ${
                          a.claimedUid ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {a.claimedUid ? 'Aktif (Sudah Login)' : 'Terdaftar (Menunggu Login)'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => void onRevokeAdmin(a)}
                        aria-label={`Cabut akses ${a.name}`}
                        className="inline-flex items-center gap-1 text-rose-700 hover:text-rose-900 font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Cabut
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
