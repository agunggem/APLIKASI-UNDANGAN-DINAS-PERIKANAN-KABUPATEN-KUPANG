import { Printer } from 'lucide-react';
import type { Participant, PrintDocType, SuratData } from '../types/surat';
import { DocumentPaper } from './DocumentPaper';

interface PrintTabProps {
  surat: SuratData;
  participants: Participant[];
  logoUrl: string;
  docType: PrintDocType;
  blankRowCount: number;
  onChangeDocType: (type: PrintDocType) => void;
  onChangeBlankRowCount: (count: number) => void;
}

export function PrintTab({
  surat,
  participants,
  logoUrl,
  docType,
  blankRowCount,
  onChangeDocType,
  onChangeBlankRowCount,
}: PrintTabProps) {
  return (
    <div className="space-y-4">
      <div className="no-print bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="printDocType" className="sr-only">
            Pilih jenis dokumen cetak
          </label>
          <select
            id="printDocType"
            value={docType}
            onChange={(e) => onChangeDocType(e.target.value as PrintDocType)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="surat">Cetak Surat Undangan Resmi (+ Lampiran)</option>
            <option value="hadir_auto">Cetak Daftar Hadir Otomatis (Dengan TTD Digital)</option>
            <option value="hadir_blank">Cetak Daftar Hadir Kosong (TTD Basah)</option>
          </select>

          {docType === 'hadir_blank' && (
            <>
              <label htmlFor="blankRowCount" className="sr-only">
                Jumlah baris kosong
              </label>
              <select
                id="blankRowCount"
                value={blankRowCount}
                onChange={(e) => onChangeBlankRowCount(Number(e.target.value))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value={20}>20 Baris</option>
                <option value={30}>30 Baris</option>
                <option value={40}>40 Baris</option>
              </select>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-5 py-2.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Printer className="w-4 h-4" />
          Cetak / Simpan sebagai PDF
        </button>
      </div>

      <div className="print-only-container a4-wrapper bg-slate-200/75 rounded-xl p-4 border border-slate-300">
        <DocumentPaper
          surat={surat}
          participants={participants}
          logoUrl={logoUrl}
          docType={docType}
          blankRowCount={blankRowCount}
        />
      </div>
    </div>
  );
}
