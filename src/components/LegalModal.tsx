import { useEffect } from 'react';
import { X, Mail, ShieldCheck, Info } from 'lucide-react';

export type LegalModalType = 'about' | 'privacy' | 'contact' | null;

interface LegalModalProps {
  modalType: LegalModalType;
  onClose: () => void;
}

export function LegalModal({ modalType, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!modalType) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modalType, onClose]);

  if (!modalType) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {modalType === 'about' && <Info className="w-5 h-5 text-civic shrink-0" />}
            {modalType === 'privacy' && <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />}
            {modalType === 'contact' && <Mail className="w-5 h-5 text-civic shrink-0" />}
            <h2 id="legal-modal-title" className="text-lg font-semibold text-slate-900">
              {modalType === 'about' && 'About PinoyFormKit'}
              {modalType === 'privacy' && 'Privacy Policy'}
              {modalType === 'contact' && 'Contact Us'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4 text-sm text-slate-600 leading-relaxed max-h-[75vh] overflow-y-auto">
          {modalType === 'about' && (
            <>
              <p>
                <strong className="text-slate-900">PinoyFormKit</strong> is a free, mobile-first utility suite built for Philippine board exam takers, college students, job applicants, and employees.
              </p>
              <p>
                Every tool—from PRC LERIS and Civil Service photo resizing with name tags, to Philippine 1.00–5.00 GWA computation, 2027 take-home salary estimation, and exact-KB PDF/ID compression—runs directly inside your browser with zero sign-up required.
              </p>
              <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                Disclaimer: PinoyFormKit is an independent utility website and is not officially affiliated with PRC, CSC, DFA, PSA, SSS, PhilHealth, Pag-IBIG, BIR, or eGovPH. Always double-check official portal circulars prior to filing.
              </p>
            </>
          )}

          {modalType === 'privacy' && (
            <>
              <p>
                <strong className="text-slate-900">100% Local Browser Processing.</strong> PinoyFormKit does not have a backend file server and never uploads, stores, inspects, or shares your photos, PSA Birth Certificates, valid IDs, NBI clearances, grades, or salary figures.
              </p>
              <p>
                Image cropping, name-tag stamping, PDF rendering, and exact-KB compression are executed exclusively on your device using HTML5 Canvas, PDF.js, and jsPDF. Once you close or refresh the tab, all uploaded files are cleared from memory.
              </p>
              <p>
                Only optional student convenience data—specifically your GWA calculator subject rows—is saved locally in your own browser’s <code className="font-mono text-xs text-slate-800">localStorage</code> so you do not lose your list between visits. You may clear it anytime using the Clear All button.
              </p>
            </>
          )}

          {modalType === 'contact' && (
            <>
              <p>
                Have a correction for an updated PRC, Civil Service, SSS, PhilHealth, or Pag-IBIG guideline, or spotted a browser issue? Reach out to our team directly:
              </p>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">Email Support</p>
                  <a
                    href="mailto:support@pinoyformkit.ph"
                    className="text-base font-semibold text-civic hover:underline"
                  >
                    support@pinoyformkit.ph
                  </a>
                </div>
                <Mail className="w-5 h-5 text-slate-400 shrink-0" />
              </div>
              <p className="text-xs text-slate-500">
                Please avoid emailing copies of your personal IDs, birth certificates, or passwords—we only need the browser name and tool name to troubleshoot issues.
              </p>
            </>
          )}
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-civic text-white hover:bg-civic-dark transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
