import { useCallback, useEffect, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Trash2,
  Upload,
} from 'lucide-react';
import { canvasToBlob, formatBytes, slugifyFilename, triggerDownload } from '../../utils/format';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type TargetPreset = 100 | 200 | 500 | 'custom';
type OutputFormat = 'pdf' | 'jpg';

interface SourcePage {
  id: string;
  label: string;
  canvas: HTMLCanvasElement;
}

interface CompressedOutput {
  blob: Blob;
  sizeBytes: number;
  previewUrl: string;
  pageCount: number;
  quality: number;
  scalePx: number;
  format: OutputFormat;
  filename: string;
}

const TARGET_OPTIONS: Array<{ value: TargetPreset; label: string }> = [
  { value: 100, label: 'Under 100 KB' },
  { value: 200, label: 'Under 200 KB' },
  { value: 500, label: 'Under 500 KB' },
  { value: 'custom', label: 'Custom' },
];

function drawWithGrayscale(src: HTMLCanvasElement, maxDim: number, grayscale: boolean): HTMLCanvasElement {
  const ratio = Math.min(1, maxDim / Math.max(src.width, src.height));
  const w = Math.max(120, Math.round(src.width * ratio));
  const h = Math.max(120, Math.round(src.height * ratio));

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return src;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.filter = grayscale ? 'grayscale(100%) contrast(115%)' : 'none';
  ctx.drawImage(src, 0, 0, w, h);
  return out;
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not convert blob'));
    };
    reader.onerror = () => reject(new Error('Read error'));
    reader.readAsDataURL(blob);
  });
}

async function buildPdfFromCanvases(
  canvases: HTMLCanvasElement[],
  quality: number
): Promise<{ blob: Blob; firstJpegUrl: string }> {
  const firstCanvas = canvases[0];
  const firstOrientation = firstCanvas.width >= firstCanvas.height ? 'l' : 'p';
  const doc = new jsPDF({
    orientation: firstOrientation,
    unit: 'pt',
    format: [firstCanvas.width * 0.75, firstCanvas.height * 0.75],
    compress: true,
  });

  let firstJpegUrl = '';

  for (let i = 0; i < canvases.length; i++) {
    const c = canvases[i];
    const jpegBlob = await canvasToBlob(c, 'image/jpeg', quality);
    const dataUrl = await blobToDataUrl(jpegBlob);
    if (i === 0) firstJpegUrl = dataUrl;

    const ptW = c.width * 0.75;
    const ptH = c.height * 0.75;

    if (i > 0) {
      doc.addPage([ptW, ptH], ptW >= ptH ? 'l' : 'p');
    }
    doc.addImage(dataUrl, 'JPEG', 0, 0, ptW, ptH, undefined, 'FAST');
  }

  return {
    blob: doc.output('blob'),
    firstJpegUrl,
  };
}

export function PdfCompressorTool() {
  const [sourcePages, setSourcePages] = useState<SourcePage[]>([]);
  const [originalBytes, setOriginalBytes] = useState<number>(0);
  const [baseFileName, setBaseFileName] = useState<string>('document');
  const [targetPreset, setTargetPreset] = useState<TargetPreset>(200);
  const [customKb, setCustomKb] = useState<string>('250');
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('pdf');
  const [grayscale, setGrayscale] = useState<boolean>(false);

  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [output, setOutput] = useState<CompressedOutput | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const targetKb =
    targetPreset === 'custom'
      ? Math.max(25, Math.min(5000, parseInt(customKb, 10) || 200))
      : targetPreset;

  const ingestFiles = useCallback(async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setErrorMsg('');
    setIsLoadingFiles(true);

    try {
      const addedPages: SourcePage[] = [];
      let totalSize = 0;

      for (const file of files) {
        if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
          totalSize += file.size;
          const arrayBuffer = await file.arrayBuffer();
          const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
          const maxPages = Math.min(pdf.numPages, 15);

          for (let p = 1; p <= maxPages; p++) {
            const page = await pdf.getPage(p);
            const viewport = page.getViewport({ scale: 1.8 });
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(viewport.width);
            canvas.height = Math.round(viewport.height);
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              await page.render({ canvas, canvasContext: ctx, viewport }).promise;
            }
            addedPages.push({
              id: `pdf-${Date.now()}-${p}-${Math.random().toString(36).slice(2, 6)}`,
              label: `${file.name} (p.${p})`,
              canvas,
            });
          }
          if (pdf.numPages > 15) {
            setErrorMsg('Loaded the first 15 pages to keep browser memory fast.');
          }
        } else if (file.type.startsWith('image/')) {
          totalSize += file.size;
          const dataUrl = await blobToDataUrl(file);
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('Invalid image file'));
            el.src = dataUrl;
          });
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
          }
          addedPages.push({
            id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            label: file.name,
            canvas,
          });
        } else {
          setErrorMsg('Unsupported file type. Please upload JPG, PNG, WebP, or PDF files.');
        }
      }

      if (addedPages.length > 0) {
        setSourcePages((prev) => [...prev, ...addedPages]);
        setOriginalBytes((prev) => prev + totalSize);
        if (sourcePages.length === 0) {
          const rawName = files[0].name.replace(/\.[^.]+$/, '');
          setBaseFileName(slugifyFilename(rawName) || 'document');
        }
      }
    } catch {
      setErrorMsg('Could not read that file. Make sure the PDF is not password-protected.');
    } finally {
      setIsLoadingFiles(false);
    }
  }, [sourcePages.length]);

  const clearAll = () => {
    setSourcePages([]);
    setOriginalBytes(0);
    setOutput(null);
    setErrorMsg('');
  };

  const removePage = (id: string) => {
    setSourcePages((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (next.length === 0) {
        setOriginalBytes(0);
        setOutput(null);
      }
      return next;
    });
  };

  // Run adaptive exact-KB compression loop locally
  useEffect(() => {
    if (sourcePages.length === 0) {
      setOutput(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsCompressing(true);
      setErrorMsg('');

      try {
        const targetBytes = targetKb * 1024;
        const dims = sourcePages.length > 2
          ? [1300, 1080, 900, 760, 620, 500, 420]
          : [1650, 1380, 1140, 940, 780, 640, 520, 420];
        const qualities = [0.84, 0.72, 0.6, 0.48, 0.38, 0.28, 0.2];

        let best: CompressedOutput | null = null;

        outer: for (const maxDim of dims) {
          const resizedCanvases = sourcePages.map((p) =>
            drawWithGrayscale(p.canvas, maxDim, grayscale)
          );

          for (const q of qualities) {
            if (cancelled) return;

            if (outputFormat === 'jpg') {
              const first = resizedCanvases[0];
              const blob = await canvasToBlob(first, 'image/jpeg', q);
              const candidate: CompressedOutput = {
                blob,
                sizeBytes: blob.size,
                previewUrl: await blobToDataUrl(blob),
                pageCount: 1,
                quality: Math.round(q * 100),
                scalePx: maxDim,
                format: 'jpg',
                filename: `pinoyformkit-${baseFileName}-${targetKb}kb.jpg`,
              };
              best = candidate;
              if (blob.size <= targetBytes) {
                break outer;
              }
            } else {
              const { blob, firstJpegUrl } = await buildPdfFromCanvases(resizedCanvases, q);
              const candidate: CompressedOutput = {
                blob,
                sizeBytes: blob.size,
                previewUrl: firstJpegUrl,
                pageCount: resizedCanvases.length,
                quality: Math.round(q * 100),
                scalePx: maxDim,
                format: 'pdf',
                filename: `pinoyformkit-${baseFileName}-${targetKb}kb.pdf`,
              };
              best = candidate;
              if (blob.size <= targetBytes) {
                break outer;
              }
            }
          }
        }

        if (!cancelled && best) {
          setOutput(best);
        }
      } catch {
        if (!cancelled) {
          setErrorMsg('Compression encountered a browser memory error. Try fewer pages or a higher KB target.');
        }
      } finally {
        if (!cancelled) setIsCompressing(false);
      }
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [sourcePages, targetKb, outputFormat, grayscale, baseFileName]);

  const savingsPct =
    output && originalBytes > 0
      ? Math.max(0, Math.round((1 - output.sizeBytes / originalBytes) * 100))
      : 0;
  const isUnderLimit = output ? output.sizeBytes <= targetKb * 1024 : true;

  return (
    <section aria-label="Exact-KB PDF and ID Compressor" className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Upload & Settings */}
        <div className="lg:col-span-6 space-y-5">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files?.length) {
                void ingestFiles(e.dataTransfer.files);
              }
            }}
            className={`bg-white border-2 border-dashed rounded-xl p-7 text-center transition-colors ${
              isDragging ? 'border-civic bg-civic-soft/50' : 'border-slate-300 hover:border-slate-400'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => {
                if (e.target.files?.length) {
                  void ingestFiles(e.target.files);
                }
                e.target.value = '';
              }}
              className="sr-only"
            />
            <div className="mx-auto w-11 h-11 rounded-full bg-civic-soft text-civic flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              Drop PSA, NBI, Valid ID, or PDF files
            </h2>
            <p className="mt-1 text-sm text-slate-500 max-w-sm mx-auto">
              Select JPG, PNG, WebP, or PDF. Upload front &amp; back IDs together to merge into one compressed PDF.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoadingFiles}
                className="px-4 py-2.5 text-sm font-semibold rounded-lg bg-civic text-white hover:bg-civic-dark transition-colors cursor-pointer disabled:opacity-60 min-h-[44px]"
              >
                {isLoadingFiles ? 'Reading files…' : sourcePages.length > 0 ? 'Add More Pages' : 'Choose Files'}
              </button>
              {sourcePages.length > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[44px]"
                >
                  Clear All
                </button>
              )}
            </div>
            <p className="mt-3 text-xs text-slate-500">
              100% private · Processed locally in your browser via Canvas &amp; jsPDF
            </p>
          </div>

          {/* Settings Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div>
              <p className="text-sm font-semibold text-slate-900 mb-2">Target Exact File Size</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TARGET_OPTIONS.map((opt) => {
                  const active = targetPreset === opt.value;
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      onClick={() => setTargetPreset(opt.value)}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border tabular-nums transition-colors cursor-pointer min-h-[40px] whitespace-nowrap ${
                        active
                          ? 'bg-civic-soft border-civic text-civic font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {targetPreset === 'custom' && (
                <div className="mt-3 flex items-center gap-2">
                  <label htmlFor="custom-kb" className="text-xs text-slate-600 whitespace-nowrap">
                    Max KB:
                  </label>
                  <input
                    id="custom-kb"
                    type="number"
                    min={25}
                    max={5000}
                    value={customKb}
                    onChange={(e) => setCustomKb(e.target.value)}
                    className="w-28 px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-civic"
                  />
                  <span className="text-xs text-slate-500">KB (25 – 5000)</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
              <div>
                <p className="text-sm font-medium text-slate-900">Output Format</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  PDF supports multiple merged ID/document pages.
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setOutputFormat('pdf')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                    outputFormat === 'pdf'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  PDF Document
                </button>
                <button
                  type="button"
                  onClick={() => setOutputFormat('jpg')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                    outputFormat === 'jpg'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  JPEG Image
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-100">
              <div>
                <p className="text-sm font-medium text-slate-900">Grayscale Scan Mode</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Keeps text sharper on PSA Birth Certificates and NBI forms under 100 KB.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer select-none shrink-0">
                <input
                  type="checkbox"
                  checked={grayscale}
                  onChange={(e) => setGrayscale(e.target.checked)}
                  className="w-4 h-4 accent-civic cursor-pointer rounded"
                />
                <span className="text-sm font-medium text-slate-800">
                  {grayscale ? 'On' : 'Off'}
                </span>
              </label>
            </div>
          </div>

          {sourcePages.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-600 mb-2.5">
                Loaded Pages ({sourcePages.length})
              </p>
              <ul className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                {sourcePages.map((p, idx) => (
                  <li key={p.id} className="py-2 flex items-center justify-between gap-3 text-sm">
                    <span className="text-slate-700 truncate">
                      <span className="font-mono text-xs text-slate-400 mr-2">{idx + 1}.</span>
                      {p.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => removePage(p.id)}
                      aria-label={`Remove page ${idx + 1}`}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right: Preview & Download */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Compressed Output</h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              Target ≤ {targetKb} KB · {outputFormat.toUpperCase()}
            </span>
          </div>

          {sourcePages.length === 0 ? (
            <div className="py-16 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-700">No document loaded yet</p>
              <p className="mt-1 text-xs text-slate-500 max-w-xs">
                Upload a scanned certificate, valid ID, or PDF on the left to see exact compressed size and live preview.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {/* Size Comparison */}
              <div className="grid grid-cols-3 gap-3 p-4 rounded-lg bg-slate-50 border border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Original</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-slate-700 tabular-nums">
                    {formatBytes(originalBytes)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Compressed</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {isCompressing ? '…' : output ? formatBytes(output.sizeBytes) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Saved</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-emerald-700 tabular-nums">
                    {isCompressing ? '…' : `${savingsPct}%`}
                  </p>
                </div>
              </div>

              {/* Thumbnail Preview */}
              {output && (
                <div className="rounded-lg bg-slate-100 p-4 flex items-center justify-center min-h-[260px]">
                  <img
                    src={output.previewUrl}
                    alt="Preview of compressed first page"
                    className="max-h-[340px] w-auto object-contain shadow-sm bg-white border border-slate-200"
                  />
                </div>
              )}

              {/* Status & Download */}
              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    {isCompressing ? (
                      <span className="text-slate-600">Optimizing pages…</span>
                    ) : isUnderLimit ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span className="text-emerald-800">Under {targetKb} KB · Ready</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                        <span className="text-amber-800">
                          Closest fit ({output ? formatBytes(output.sizeBytes) : '—'})
                        </span>
                      </>
                    )}
                  </div>
                  {output && (
                    <p className="text-xs text-slate-500 tabular-nums">
                      {output.pageCount} page{output.pageCount === 1 ? '' : 's'} · Quality {output.quality}% · Max {output.scalePx}px
                      {outputFormat === 'jpg' && sourcePages.length > 1 ? ' (exports page 1)' : ''}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!output || isCompressing}
                  onClick={() => {
                    if (output) triggerDownload(output.blob, output.filename);
                  }}
                  className="px-4 py-2.5 text-sm font-semibold rounded-lg bg-civic text-white hover:bg-civic-dark transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2 min-h-[44px] whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  Download {outputFormat.toUpperCase()}
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {errorMsg}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
