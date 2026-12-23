import type React from 'react';
import { AlertCircle, BookmarkPlus, ImagePlus, Trash2 } from 'lucide-react';
import type { Participant, SignatoryType, SuratData } from '../types/surat';
import { FIELD_LIMITS, validateSurat } from '../utils/suratLogic';
import { DocumentPaper } from './DocumentPaper';

interface SuratTabProps {
  surat: SuratData;
  participants: Participant[];
  logoUrl: string;
  opdLocked: boolean;
  saving: boolean;
  onChangeField: <K extends keyof SuratData>(key: K, value: SuratData[K]) => void;
  onUploadLogo: (dataUrl: string) => void;
  onResetLogo: () => void;
  onSaveDraft: () => void;
}

export function SuratTab({
  surat,
  participants,
  logoUrl,
  opdLocked,
  saving,
  onChangeField,
  onUploadLogo,
  onResetLogo,
  onSaveDraft,
}: SuratTabProps) {
  const missingFields = validateSurat(surat);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        onUploadLogo(ev.target.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {missingFields.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <p className="font-semibold">Kelengkapan Wajib Surat Undangan:</p>
            <p className="mt-0.5">Belum terisi: {missingFields.join(', ')}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form Editor */}
        <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-bold text-slate-900">Formulir Surat Undangan</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tersinkron otomatis ke WA, Email, Daftar Hadir, dan PDF
              </p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={onSaveDraft}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              {saving ? 'Menyimpan...' : 'Simpan Arsip'}
            </button>
          </div>

          {/* Logo Kop Surat */}
          <div className="pb-4 border-b border-slate-100 flex items-center gap-3.5">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Preview Logo Kop Surat"
                referrerPolicy="no-referrer"
                className="w-12 h-12 object-contain bg-slate-50 rounded-lg border border-slate-200 p-1 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                <ImagePlus className="w-5 h-5" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-800">
                Logo Pemkab Kupang (Kop Surat)
              </p>
              <p className="text-[11px] text-slate-500 mb-2">
                Disimpan lokal pada perangkat ini untuk cetak A4.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer transition-colors">
                  Pilih PNG/JPG
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                </label>
                {logoUrl && (
                  <button
                    type="button"
                    onClick={onResetLogo}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Input Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="sOpd" className="block text-xs font-semibold text-slate-700 mb-1">
                Nama OPD / Dinas {opdLocked && '(Terkunci sesuai akun OPD)'}
              </label>
              <input
                id="sOpd"
                type="text"
                maxLength={FIELD_LIMITS.opd}
                disabled={opdLocked}
                value={surat.opd}
                onChange={(e) => onChangeField('opd', e.target.value)}
                className="w-full rounded-lg border border-slate-300 disabled:bg-slate-100 disabled:text-slate-600 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="sAlamatKop"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Alamat Kop Surat
              </label>
              <input
                id="sAlamatKop"
                type="text"
                maxLength={FIELD_LIMITS.alamatKop}
                value={surat.alamatKop}
                onChange={(e) => onChangeField('alamatKop', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="sNomor" className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Surat
              </label>
              <input
                id="sNomor"
                type="text"
                maxLength={FIELD_LIMITS.nomor}
                value={surat.nomor}
                onChange={(e) => onChangeField('nomor', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label
                htmlFor="sTanggalSurat"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Tanggal Surat (Oelamasi)
              </label>
              <input
                id="sTanggalSurat"
                type="date"
                value={surat.tanggalSurat}
                onChange={(e) => onChangeField('tanggalSurat', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="sSifat" className="block text-xs font-semibold text-slate-700 mb-1">
                Sifat
              </label>
              <input
                id="sSifat"
                type="text"
                maxLength={FIELD_LIMITS.sifat}
                value={surat.sifat}
                onChange={(e) => onChangeField('sifat', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label
                htmlFor="sLampiran"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Lampiran
              </label>
              <input
                id="sLampiran"
                type="text"
                maxLength={FIELD_LIMITS.lampiran}
                value={surat.lampiran}
                onChange={(e) => onChangeField('lampiran', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="sHal" className="block text-xs font-semibold text-slate-700 mb-1">
                Hal / Perihal
              </label>
              <input
                id="sHal"
                type="text"
                maxLength={FIELD_LIMITS.hal}
                value={surat.hal}
                onChange={(e) => onChangeField('hal', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="sTujuan" className="block text-xs font-semibold text-slate-700 mb-1">
                Daftar Tujuan Undangan *
              </label>
              <input
                id="sTujuan"
                type="text"
                maxLength={FIELD_LIMITS.tujuan}
                value={surat.tujuan}
                onChange={(e) => onChangeField('tujuan', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="sAcara" className="block text-xs font-semibold text-slate-700 mb-1">
                Agenda / Acara Utama Rapat *
              </label>
              <input
                id="sAcara"
                type="text"
                maxLength={FIELD_LIMITS.acara}
                value={surat.acara}
                onChange={(e) => onChangeField('acara', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label
                htmlFor="sTanggalRapat"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Hari / Tanggal Rapat *
              </label>
              <input
                id="sTanggalRapat"
                type="date"
                value={surat.tanggalRapat}
                onChange={(e) => onChangeField('tanggalRapat', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="sJam" className="block text-xs font-semibold text-slate-700 mb-1">
                Pukul (WITA) *
              </label>
              <input
                id="sJam"
                type="text"
                maxLength={FIELD_LIMITS.jam}
                placeholder="09.00 WITA – selesai"
                value={surat.jam}
                onChange={(e) => onChangeField('jam', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="sTempat" className="block text-xs font-semibold text-slate-700 mb-1">
                Tempat / Lokasi Spesifik *
              </label>
              <input
                id="sTempat"
                type="text"
                maxLength={FIELD_LIMITS.tempat}
                value={surat.tempat}
                onChange={(e) => onChangeField('tempat', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="sDokumen"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Kelengkapan Dokumen (Opsional)
              </label>
              <input
                id="sDokumen"
                type="text"
                maxLength={FIELD_LIMITS.dokumen}
                value={surat.dokumen}
                onChange={(e) => onChangeField('dokumen', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="sCp" className="block text-xs font-semibold text-slate-700 mb-1">
                Narahubung / CP *
              </label>
              <input
                id="sCp"
                type="text"
                maxLength={FIELD_LIMITS.cp}
                value={surat.cp}
                onChange={(e) => onChangeField('cp', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            {/* Penandatangan */}
            <div className="sm:col-span-2 pt-3 border-t border-slate-200">
              <label
                htmlFor="sTipeTtd"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Tipe Penandatangan
              </label>
              <select
                id="sTipeTtd"
                value={surat.tipeTtd}
                onChange={(e) => onChangeField('tipeTtd', e.target.value as SignatoryType)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="asn">Pejabat ASN (Lengkap Gelar, Pangkat/Gol &amp; NIP)</option>
                <option value="bupati">Bupati Kupang (Tanpa Gelar/NIP)</option>
              </select>
            </div>

            {surat.tipeTtd === 'asn' && (
              <div className="sm:col-span-2">
                <label
                  htmlFor="sJabatanTtd"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Jabatan Penandatangan
                </label>
                <input
                  id="sJabatanTtd"
                  type="text"
                  maxLength={FIELD_LIMITS.jabatanTtd}
                  value={surat.jabatanTtd}
                  onChange={(e) => onChangeField('jabatanTtd', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label
                htmlFor="sNamaTtd"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Nama Penandatangan
              </label>
              <input
                id="sNamaTtd"
                type="text"
                maxLength={FIELD_LIMITS.namaTtd}
                value={surat.namaTtd}
                onChange={(e) => onChangeField('namaTtd', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            {surat.tipeTtd === 'asn' && (
              <>
                <div>
                  <label
                    htmlFor="sPangkatTtd"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Pangkat / Golongan
                  </label>
                  <input
                    id="sPangkatTtd"
                    type="text"
                    maxLength={FIELD_LIMITS.pangkatTtd}
                    value={surat.pangkatTtd}
                    onChange={(e) => onChangeField('pangkatTtd', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sNipTtd"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    NIP
                  </label>
                  <input
                    id="sNipTtd"
                    type="text"
                    maxLength={FIELD_LIMITS.nipTtd}
                    value={surat.nipTtd}
                    onChange={(e) => onChangeField('nipTtd', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Live A4 Preview */}
        <div className="xl:col-span-7 space-y-2.5">
          <div className="flex items-center justify-between px-1 text-xs">
            <span className="font-semibold text-slate-800">
              Pratinjau Dokumen Surat Undangan (A4)
            </span>
            <span className="text-slate-500">
              Lampiran otomatis mengikuti daftar peserta ({participants.length} orang)
            </span>
          </div>
          <div className="a4-wrapper bg-slate-200/75 rounded-xl p-4 border border-slate-300">
            <DocumentPaper
              surat={surat}
              participants={participants}
              logoUrl={logoUrl}
              docType="surat"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
