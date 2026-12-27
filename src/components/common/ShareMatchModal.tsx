import { Check, Copy, ExternalLink, Link2Off, Radio, Share2 } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import {
  buildLiveShareUrl,
  createOrUpdateShare,
  revokeShare,
} from '../../services/api';
import type { Match } from '../../types/game';
import { Modal } from './Modal';

interface ShareMatchModalProps {
  open: boolean;
  match: Match;
  existingCode: string | null;
  onCodeChange: (code: string | null) => void;
  onClose: () => void;
}

export function ShareMatchModal({
  open,
  match,
  existingCode,
  onCodeChange,
  onClose,
}: ShareMatchModalProps) {
  const [code, setCode] = useState<string | null>(existingCode);
  const [qrState, setQrState] = useState<{ url: string; dataUrl: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'code' | 'url' | null>(null);

  const activeCode = code ?? existingCode;
  const shareUrl = activeCode ? buildLiveShareUrl(activeCode) : '';
  const qrDataUrl = qrState && qrState.url === shareUrl ? qrState.dataUrl : null;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const ensureShare = async () => {
      setLoading(true);
      setError(null);
      try {
        const info = await createOrUpdateShare(match);
        if (cancelled) return;
        setCode(info.code);
        onCodeChange(info.code);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Teilen fehlgeschlagen');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void ensureShare();
    return () => {
      cancelled = true;
    };
  }, [open, match, onCodeChange]);

  useEffect(() => {
    if (!shareUrl) return;
    let cancelled = false;
    QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrState({ url: shareUrl, dataUrl: url });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [shareUrl]);

  const copyText = async (text: string, field: 'code' | 'url') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleNativeShare = async () => {
    if (!activeCode || !navigator.share) return;
    try {
      await navigator.share({
        title: `${match.title} – Live-Punktestand`,
        text: `Verfolge unseren Spielstand live (Code: ${activeCode}):`,
        url: shareUrl,
      });
    } catch {
      // user cancelled
    }
  };

  const handleRevoke = async () => {
    if (!activeCode) return;
    setLoading(true);
    await revokeShare(activeCode);
    setCode(null);
    onCodeChange(null);
    setLoading(false);
    onClose();
  };

  const formattedCode = activeCode ? `${activeCode.slice(0, 3)} ${activeCode.slice(3)}` : '';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Spielstand live teilen"
      subtitle="Alle am Tisch können Punkte & Verlauf live auf ihrem Handy mitverfolgen (nur Ansicht)"
    >
      <div className="space-y-4">
        {loading && !activeCode && (
          <div className="py-10 text-center text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
            Erstelle Live-Link…
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        {activeCode && (
          <>
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              <Radio className="h-4 w-4 animate-pulse" />
              Live-Sync aktiv – neue Runden erscheinen sofort bei allen Zuschauern
            </div>

            {/* Big Share Code */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-800 dark:bg-slate-950">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Raum-Code
              </div>
              <div className="mt-1 font-mono text-4xl font-black tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
                {formattedCode}
              </div>
              <button
                type="button"
                onClick={() => copyText(activeCode, 'code')}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200"
              >
                {copiedField === 'code' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" /> Code kopiert!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Code kopieren
                  </>
                )}
              </button>
            </div>

            {/* QR Code */}
            {qrDataUrl && (
              <div className="flex flex-col items-center">
                <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-700">
                  <img
                    src={qrDataUrl}
                    width={176}
                    height={176}
                    alt={`QR-Code für Spielstand-Code ${activeCode}`}
                    className="h-44 w-44 rounded-lg"
                  />
                </div>
                <span className="mt-1.5 text-[11px] text-slate-400">
                  Einfach mit der Handy-Kamera scannen
                </span>
              </div>
            )}

            {/* Share URL */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase text-slate-400">
                Direktlink
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                />
                <button
                  type="button"
                  onClick={() => copyText(shareUrl, 'url')}
                  className="flex shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  {copiedField === 'url' ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copiedField === 'url' ? 'Kopiert' : 'Link'}
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-2 pt-1">
              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white dark:bg-white dark:text-slate-900"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" /> Teilen…
                </button>
              )}
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ExternalLink className="h-4 w-4" /> Vorschau öffnen
              </a>
            </div>

            <button
              type="button"
              onClick={handleRevoke}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400"
            >
              <Link2Off className="h-4 w-4" /> Freigabe beenden (Link deaktivieren)
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
