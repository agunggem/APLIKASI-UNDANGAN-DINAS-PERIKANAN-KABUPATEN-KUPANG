import { LogOut, ShieldCheck, UserX } from 'lucide-react';
import type { AppUser } from '../types/surat';
import { SUPER_ADMIN_EMAIL } from '../utils/suratLogic';

interface AuthGateProps {
  loading: boolean;
  authError: string | null;
  unauthorizedUser: AppUser | null;
  onGoogleLogin: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onEnterDemo: () => void;
}

export function AuthGate({
  loading,
  authError,
  unauthorizedUser,
  onGoogleLogin,
  onSignOut,
  onEnterDemo,
}: AuthGateProps) {
  if (unauthorizedUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
        <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <UserX className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                Akun Belum Terdaftar sebagai Admin OPD
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Email <span className="font-mono text-slate-900">{unauthorizedUser.email}</span>{' '}
                berhasil diautentikasi melalui Firebase, namun belum didaftarkan oleh Super Admin.
              </p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-700 space-y-1.5">
            <p className="font-semibold text-slate-900">Langkah Aktivasi Akses:</p>
            <p>
              Hubungi Super Admin (<span className="font-mono">{SUPER_ADMIN_EMAIL}</span>) untuk
              menambahkan email Google Anda beserta nama OPD pada menu{' '}
              <span className="font-semibold">Kelola Admin</span>.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium py-2.5 px-4 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Keluar &amp; Gunakan Akun Lain
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Institutional Context Panel */}
        <div className="lg:col-span-6 bg-slate-900 text-white p-8 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <div className="w-11 h-11 rounded-lg bg-emerald-700 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <p className="text-xs text-emerald-300 font-medium">
                Pemerintah Kabupaten Kupang · Oelamasi
              </p>
              <h1 className="text-2xl font-bold tracking-tight leading-snug [text-wrap:balance]">
                Sistem Surat Undangan &amp; Daftar Hadir Terpadu
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Penyusunan surat undangan resmi berstandar Tata Naskah Dinas, distribusi
                WhatsApp dan Email, tanda tangan kehadiran digital, serta arsip cloud per OPD.
              </p>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-5 space-y-2 text-xs text-slate-400">
            <p className="text-slate-200 font-medium">Kontrol Akses Berbasis Peran (RBAC)</p>
            <p>
              Super Admin (<span className="font-mono text-slate-200">{SUPER_ADMIN_EMAIL}</span>)
              mengelola daftar email Admin Dinas dan penguncian nama OPD secara terpusat di
              Firebase.
            </p>
          </div>
        </div>

        {/* Right Firebase Sign-In Panel */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-slate-900">Masuk ke Workspace</h2>
            <p className="text-sm text-slate-600">
              Gunakan akun Google resmi yang telah terdaftar di sistem Firebase Pemkab Kupang.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700"
            >
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => void onGoogleLogin()}
            className="w-full inline-flex items-center justify-center gap-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold text-sm py-3 px-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.49-1.72 4.38-5.27 4.38-3.17 0-5.76-2.63-5.76-5.86s2.59-5.86 5.76-5.86c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.22 14.68 3.3 12.17 3.3 7.21 3.3 3.2 7.31 3.2 12.6s4.01 9.3 8.97 9.3c5.18 0 8.61-3.64 8.61-8.77 0-.59-.07-1.35-.43-2.03z"
              />
            </svg>
            {loading ? 'Memverifikasi akun Firebase...' : 'Masuk dengan Akun Google'}
          </button>

          <div className="border-t border-slate-200 pt-5 space-y-3">
            <div className="text-xs text-slate-500">
              Ingin melihat tampilan dan mencoba fitur sebelum login Firebase?
            </div>
            <button
              type="button"
              onClick={onEnterDemo}
              className="w-full inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold py-2.5 px-4 transition-colors"
            >
              Buka Mode Pratinjau Lokal (Tanpa Cloud)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
