import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Check, Eraser, PenTool, X } from 'lucide-react';
import type { Participant } from '../types/surat';
import { type StrokePoint, strokesToSvgPath } from '../utils/suratLogic';

interface SignatureTabProps {
  participants: Participant[];
  onSaveSignature: (participantId: string, signaturePath: string) => Promise<void>;
}

export function SignatureTab({ participants, onSaveSignature }: SignatureTabProps) {
  const [activeParticipant, setActiveParticipant] = useState<Participant | null>(null);
  const [saving, setSaving] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<StrokePoint[][]>([]);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (!activeParticipant) return;
    strokesRef.current = [];
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [activeParticipant]);

  const getPoint = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): StrokePoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    strokesRef.current.push([pt]);

    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    const currentStroke = strokesRef.current[strokesRef.current.length - 1];
    if (currentStroke) {
      const prev = currentStroke[currentStroke.length - 1];
      const dx = pt.x - prev.x;
      const dy = pt.y - prev.y;
      if (dx * dx + dy * dy < 4) return;
      currentStroke.push(pt);
    }
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleClear = () => {
    strokesRef.current = [];
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const handleSave = async () => {
    if (!activeParticipant) return;
    const path = strokesToSvgPath(strokesRef.current);
    if (!path) return;
    setSaving(true);
    try {
      await onSaveSignature(activeParticipant.id, path);
      setActiveParticipant(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Daftar Hadir &amp; Tanda Tangan Digital
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tanda tangan disimpan sebagai vektor resolusi tinggi agar tajam saat dicetak ke PDF
            dan langsung menandai peserta sebagai Hadir.
          </p>
        </div>
        <div className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
          Sudah TTD: {participants.filter((p) => Boolean(p.signaturePath)).length} /{' '}
          {participants.length}
        </div>
      </div>

      {participants.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-500">
          Belum ada peserta. Tambahkan peserta pada tab WA &amp; Email terlebih dahulu.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {participants.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3.5"
            >
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">{p.nama}</h3>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      p.status === 'Hadir'
                        ? 'text-emerald-700'
                        : p.status === 'Tidak'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {p.instansi || 'Instansi belum diisi'} · <span className="font-mono">{p.wa}</span>
                </p>
              </div>

              <div className="h-24 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center p-2">
                {p.signaturePath ? (
                  <svg
                    viewBox="0 0 400 180"
                    className="w-full h-full"
                    aria-label={`Tanda tangan tersimpan milik ${p.nama}`}
                  >
                    <path
                      d={p.signaturePath}
                      fill="none"
                      stroke="#0f172a"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <span className="text-xs text-slate-400">Belum ada tanda tangan</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveParticipant(p)}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
              >
                <PenTool className="w-3.5 h-3.5" />
                {p.signaturePath ? `Ubah TTD ${p.nama}` : `Tanda Tangan ${p.nama}`}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Signature Modal */}
      {activeParticipant && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sigModalHeading"
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 id="sigModalHeading" className="text-sm font-bold text-slate-900">
                  Tanda Tangan Digital
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {activeParticipant.nama} — {activeParticipant.instansi || 'Peserta Rapat'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup panel tanda tangan"
                onClick={() => setActiveParticipant(null)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="border-2 border-dashed border-slate-300 rounded-lg overflow-hidden bg-white">
              <canvas
                ref={canvasRef}
                width={400}
                height={180}
                data-testid="signature-canvas"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="signature-canvas w-full h-44 block"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Eraser className="w-3.5 h-3.5" />
                Bersihkan
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveParticipant(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold"
                >
                  <Check className="w-3.5 h-3.5" />
                  Simpan TTD
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
