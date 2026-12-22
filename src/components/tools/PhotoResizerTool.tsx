import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  RotateCcw,
  RotateCw,
  Upload,
  AlertTriangle,
  Move,
  SlidersHorizontal,
} from 'lucide-react';
import { canvasToBlob, formatBytes, slugifyFilename, triggerDownload } from '../../utils/format';

type PresetId = 'prc-leris' | 'cse' | 'dfa-nbi' | 'egov-philsys';
type NameTagStyle = 'typed' | 'handwritten';
type CseOrientation = 'portrait' | 'landscape';

interface PhotoPreset {
  id: PresetId;
  name: string;
  shortName: string;
  width: number;
  height: number;
  printSizeLabel: string;
  defaultNameTag: boolean;
  defaultSignatureLine: boolean;
  defaultTagStyle: NameTagStyle;
  defaultMaxKb: number;
  allowedMaxKb: number[];
  note: string;
}

const PHOTO_PRESETS: PhotoPreset[] = [
  {
    id: 'prc-leris',
    name: 'PRC LERIS Board Exam',
    shortName: 'PRC LERIS',
    width: 600,
    height: 600,
    printSizeLabel: '2×2 in · 600 × 600 px',
    defaultNameTag: true,
    defaultSignatureLine: false,
    defaultTagStyle: 'typed',
    defaultMaxKb: 200,
    allowedMaxKb: [200, 500],
    note: 'White background · Collared attire · Typed SURNAME, FIRST NAME M.I.',
  },
  {
    id: 'cse',
    name: 'Civil Service Exam (CSE)',
    shortName: 'CSE Passport',
    width: 413,
    height: 531,
    printSizeLabel: '4.5 × 3.5 cm · 413 × 531 px',
    defaultNameTag: true,
    defaultSignatureLine: true,
    defaultTagStyle: 'handwritten',
    defaultMaxKb: 200,
    allowedMaxKb: [200, 500],
    note: '300 DPI passport size · Full name tag at bottom · White background',
  },
  {
    id: 'dfa-nbi',
    name: 'DFA Passport / NBI Clearance',
    shortName: 'DFA / NBI',
    width: 413,
    height: 531,
    printSizeLabel: '4.5 × 3.5 cm · 413 × 531 px',
    defaultNameTag: false,
    defaultSignatureLine: false,
    defaultTagStyle: 'typed',
    defaultMaxKb: 200,
    allowedMaxKb: [200, 500],
    note: 'Clean unobstructed portrait · No name tag or text overlay',
  },
  {
    id: 'egov-philsys',
    name: 'eGovPH / PhilSys ID',
    shortName: 'eGovPH / PhilSys',
    width: 600,
    height: 600,
    printSizeLabel: 'Square · 600 × 600 px',
    defaultNameTag: false,
    defaultSignatureLine: false,
    defaultTagStyle: 'typed',
    defaultMaxKb: 150,
    allowedMaxKb: [150, 200],
    note: 'Strict under 150 KB · Plain white background · No border',
  },
];

interface EncodedResult {
  blob: Blob;
  sizeBytes: number;
  quality: number;
  width: number;
  height: number;
}

export function PhotoResizerTool() {
  const [presetId, setPresetId] = useState<PresetId>('prc-leris');
  const [maxKb, setMaxKb] = useState<number>(200);
  const [cseOrientation, setCseOrientation] = useState<CseOrientation>('portrait');

  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [sourceName, setSourceName] = useState<string>('');
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [zoom, setZoom] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);

  const [showNameTag, setShowNameTag] = useState<boolean>(true);
  const [fullName, setFullName] = useState<string>('DELA CRUZ, JUAN P.');
  const [autoUppercase, setAutoUppercase] = useState<boolean>(true);
  const [tagStyle, setTagStyle] = useState<NameTagStyle>('typed');
  const [showSignatureLine, setShowSignatureLine] = useState<boolean>(false);
  const [showGuides, setShowGuides] = useState<boolean>(true);

  const [encoded, setEncoded] = useState<EncodedResult | null>(null);
  const [isEncoding, setIsEncoding] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isPanning, setIsPanning] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const panStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);

  const preset = useMemo(
    () => PHOTO_PRESETS.find((p) => p.id === presetId) ?? PHOTO_PRESETS[0],
    [presetId]
  );

  const outputSize = useMemo(() => {
    if ((preset.id === 'cse' || preset.id === 'dfa-nbi') && cseOrientation === 'landscape') {
      return { width: 531, height: 413 };
    }
    return { width: preset.width, height: preset.height };
  }, [preset, cseOrientation]);

  const displayedName = useMemo(() => {
    const trimmed = fullName.trim();
    if (!trimmed) return 'SURNAME, FIRST NAME M.I.';
    return autoUppercase ? trimmed.toUpperCase() : trimmed;
  }, [fullName, autoUppercase]);

  const handleSelectPreset = (nextId: PresetId) => {
    const next = PHOTO_PRESETS.find((p) => p.id === nextId);
    if (!next) return;
    setPresetId(next.id);
    setMaxKb(next.defaultMaxKb);
    setShowNameTag(next.defaultNameTag);
    setShowSignatureLine(next.defaultSignatureLine);
    setTagStyle(next.defaultTagStyle);
    setCseOrientation('portrait');
    setOffsetX(0);
    setOffsetY(0);
  };

  const resetTransforms = () => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setRotation(0);
    setFlipH(false);
    setBrightness(100);
    setContrast(100);
  };

  const loadImageFile = useCallback((file: File) => {
    setErrorMsg('');
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please upload a JPG, PNG, or WebP portrait image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setImageEl(img);
        setSourceName(file.name);
        setZoom(1);
        setOffsetX(0);
        setOffsetY(0);
        setRotation(0);
        setFlipH(false);
      };
      img.onerror = () => {
        setErrorMsg('Could not read that image file. Try a standard JPG or PNG photo.');
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.onerror = () => {
      setErrorMsg('Failed to open file locally in the browser.');
    };
    reader.readAsDataURL(file);
  }, []);

  const drawComposition = useCallback(
    (canvas: HTMLCanvasElement, includeGuides: boolean) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = outputSize.width;
      const H = outputSize.height;
      if (canvas.width !== W) canvas.width = W;
      if (canvas.height !== H) canvas.height = H;

      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      const tagHeight = showNameTag
        ? showSignatureLine
          ? Math.round(H * 0.19)
          : Math.round(H * 0.14)
        : 0;
      const photoAreaH = H - tagHeight;

      if (imageEl) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, photoAreaH);
        ctx.clip();

        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;

        const isRotated = rotation % 180 !== 0;
        const srcW = isRotated ? imageEl.naturalHeight : imageEl.naturalWidth;
        const srcH = isRotated ? imageEl.naturalWidth : imageEl.naturalHeight;

        const baseScale = Math.max(W / srcW, photoAreaH / srcH);
        const scale = baseScale * zoom;

        ctx.translate(W / 2 + offsetX, photoAreaH / 2 + offsetY);
        ctx.rotate((rotation * Math.PI) / 180);
        if (flipH) {
          ctx.scale(-1, 1);
        }
        ctx.drawImage(
          imageEl,
          (-imageEl.naturalWidth * scale) / 2,
          (-imageEl.naturalHeight * scale) / 2,
          imageEl.naturalWidth * scale,
          imageEl.naturalHeight * scale
        );
        ctx.restore();
      } else {
        // Subtle studio framing silhouette guide before upload
        ctx.save();
        ctx.fillStyle = '#F1F5F9';
        ctx.fillRect(0, 0, W, photoAreaH);

        const cx = W / 2;
        const headR = Math.min(W, photoAreaH) * 0.2;
        const headY = photoAreaH * 0.38;

        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.ellipse(cx, headY, headR * 0.85, headR * 1.05, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(cx, photoAreaH * 0.96, headR * 2.1, headR * 1.5, 0, Math.PI, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#475569';
        ctx.textAlign = 'center';
        ctx.font = `600 ${Math.max(14, Math.round(W * 0.036))}px "Public Sans", sans-serif`;
        ctx.fillText('Upload portrait photo', cx, photoAreaH * 0.82);
        ctx.fillStyle = '#64748B';
        ctx.font = `400 ${Math.max(11, Math.round(W * 0.026))}px "Public Sans", sans-serif`;
        ctx.fillText(`${W} × ${H} px · Drag & zoom to fit`, cx, photoAreaH * 0.88);
        ctx.restore();
      }

      // Draw crisp white name tag bar
      if (showNameTag && tagHeight > 0) {
        const yTop = photoAreaH;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, yTop, W, tagHeight);

        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = Math.max(1.5, W * 0.003);
        ctx.beginPath();
        ctx.moveTo(0, yTop);
        ctx.lineTo(W, yTop);
        ctx.stroke();

        const padX = Math.round(W * 0.045);
        const maxTextW = W - padX * 2;
        const baseFontPx = Math.round(W * (tagStyle === 'handwritten' ? 0.056 : 0.05));

        const textCenterY = showSignatureLine
          ? yTop + tagHeight * 0.68
          : yTop + tagHeight * 0.54;

        if (showSignatureLine) {
          const sigY = yTop + tagHeight * 0.34;
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(padX * 1.6, sigY);
          ctx.lineTo(W - padX * 1.6, sigY);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#64748B';
          ctx.textAlign = 'center';
          ctx.font = `500 ${Math.max(9, Math.round(W * 0.021))}px "Public Sans", sans-serif`;
          ctx.fillText('SIGNATURE OVER PRINTED NAME', W / 2, sigY - 6);
        }

        let fontPx = baseFontPx;
        const fontFamily =
          tagStyle === 'handwritten'
            ? '"Georgia", "Times New Roman", serif'
            : 'Arial, "Public Sans", sans-serif';
        const fontStyle = tagStyle === 'handwritten' ? 'italic 600' : '700';

        ctx.font = `${fontStyle} ${fontPx}px ${fontFamily}`;
        while (ctx.measureText(displayedName).width > maxTextW && fontPx > 12) {
          fontPx -= 1;
          ctx.font = `${fontStyle} ${fontPx}px ${fontFamily}`;
        }

        ctx.fillStyle = '#0F172A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(displayedName, W / 2, textCenterY, maxTextW);
      }

      // Live framing guides (never exported)
      if (includeGuides) {
        ctx.save();
        ctx.strokeStyle = 'rgba(15, 61, 140, 0.48)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 5]);

        // Head oval guide
        ctx.beginPath();
        ctx.ellipse(W / 2, photoAreaH * 0.41, W * 0.23, photoAreaH * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Eye level horizontal line
        ctx.strokeStyle = 'rgba(15, 61, 140, 0.32)';
        ctx.beginPath();
        ctx.moveTo(W * 0.12, photoAreaH * 0.39);
        ctx.lineTo(W * 0.88, photoAreaH * 0.39);
        ctx.stroke();

        // Center vertical symmetry line
        ctx.beginPath();
        ctx.moveTo(W / 2, 12);
        ctx.lineTo(W / 2, photoAreaH - 12);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(15, 61, 140, 0.78)';
        ctx.font = '600 11px "Public Sans", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('Eye line', 10, photoAreaH * 0.39 - 6);
        ctx.restore();
      }

      ctx.restore();
    },
    [
      outputSize,
      showNameTag,
      showSignatureLine,
      imageEl,
      brightness,
      contrast,
      rotation,
      zoom,
      offsetX,
      offsetY,
      flipH,
      tagStyle,
      displayedName,
    ]
  );

  // Immediately repaint preview canvas whenever state changes
  useEffect(() => {
    if (previewCanvasRef.current) {
      drawComposition(previewCanvasRef.current, showGuides);
    }
  }, [drawComposition, showGuides]);

  // Debounced JPEG binary-search encoding strictly under maxKb
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      if (!exportCanvasRef.current) {
        exportCanvasRef.current = document.createElement('canvas');
      }
      const canvas = exportCanvasRef.current;
      drawComposition(canvas, false);

      setIsEncoding(true);
      try {
        const targetBytes = maxKb * 1024;
        let bestBlob: Blob | null = null;
        let bestQuality = 0.92;

        // First test high quality 0.94
        const highBlob = await canvasToBlob(canvas, 'image/jpeg', 0.94);
        if (highBlob.size <= targetBytes) {
          bestBlob = highBlob;
          bestQuality = 0.94;
        } else {
          // Binary search quality between 0.30 and 0.94
          let low = 0.3;
          let high = 0.94;
          for (let i = 0; i < 9; i++) {
            const mid = (low + high) / 2;
            const probe = await canvasToBlob(canvas, 'image/jpeg', mid);
            if (probe.size <= targetBytes) {
              bestBlob = probe;
              bestQuality = mid;
              low = mid;
            } else {
              high = mid;
            }
          }
          if (!bestBlob) {
            bestBlob = await canvasToBlob(canvas, 'image/jpeg', 0.25);
            bestQuality = 0.25;
          }
        }

        if (!cancelled && bestBlob) {
          setEncoded({
            blob: bestBlob,
            sizeBytes: bestBlob.size,
            quality: Math.round(bestQuality * 100),
            width: outputSize.width,
            height: outputSize.height,
          });
        }
      } catch {
        if (!cancelled) {
          setErrorMsg('Failed to encode JPEG inside your browser.');
        }
      } finally {
        if (!cancelled) setIsEncoding(false);
      }
    }, isPanning ? 160 : 80);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [drawComposition, maxKb, outputSize, isPanning]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imageEl) {
      fileInputRef.current?.click();
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsPanning(true);
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: offsetX,
      origY: offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!panStartRef.current || !previewCanvasRef.current) return;
    const rect = previewCanvasRef.current.getBoundingClientRect();
    const scaleRatio = outputSize.width / Math.max(1, rect.width);
    const dx = (e.clientX - panStartRef.current.x) * scaleRatio;
    const dy = (e.clientY - panStartRef.current.y) * scaleRatio;
    setOffsetX(panStartRef.current.origX + dx);
    setOffsetY(panStartRef.current.origY + dy);
  };

  const handlePointerUp = () => {
    panStartRef.current = null;
    setIsPanning(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!imageEl) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setZoom((prev) => Math.min(3.5, Math.max(0.5, Number((prev + delta).toFixed(2)))));
  };

  const handleDownload = async () => {
    if (!imageEl) {
      fileInputRef.current?.click();
      return;
    }
    let finalBlob = encoded?.blob;
    if (!finalBlob && exportCanvasRef.current) {
      drawComposition(exportCanvasRef.current, false);
      finalBlob = await canvasToBlob(exportCanvasRef.current, 'image/jpeg', 0.9);
    }
    if (!finalBlob) return;

    const cleanName = showNameTag ? slugifyFilename(fullName || 'photo') : 'portrait';
    const filename = `pinoyformkit-${preset.id}-${cleanName}-${outputSize.width}x${outputSize.height}.jpg`;
    triggerDownload(finalBlob, filename);
  };

  const isCompliant = encoded ? encoded.sizeBytes <= maxKb * 1024 : true;

  return (
    <section aria-label="PRC and Civil Service Photo Resizer" className="space-y-6">
      {/* Official Portal Presets */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-slate-700">Select official Philippine portal preset</p>
          <p className="text-xs text-slate-500">
            {preset.printSizeLabel} · Max {maxKb} KB JPEG
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Photo presets"
          className="grid grid-cols-2 lg:grid-cols-4 gap-2"
        >
          {PHOTO_PRESETS.map((item) => {
            const active = item.id === presetId;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => handleSelectPreset(item.id)}
                className={`text-left px-3.5 py-3 rounded-lg border transition-colors cursor-pointer min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-civic ${
                  active
                    ? 'bg-civic-soft border-civic text-slate-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className={`text-sm font-semibold whitespace-nowrap truncate ${active ? 'text-civic' : 'text-slate-900'}`}>
                  {item.shortName}
                </div>
                <div className="text-xs text-slate-500 mt-0.5 tabular-nums truncate">
                  {item.id === 'prc-leris' || item.id === 'egov-philsys' ? '600×600 px' : '4.5×3.5 cm'} · ≤{item.defaultMaxKb} KB
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Canvas Studio */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingFile(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) loadImageFile(dropped);
          }}
          className={`lg:col-span-6 bg-white border rounded-xl p-5 sm:p-6 transition-colors ${
            isDraggingFile ? 'border-civic bg-civic-soft/40' : 'border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div className="text-sm font-semibold text-slate-900">
              Live Output Preview
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums">
              <span>{outputSize.width} × {outputSize.height} px</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setShowGuides((v) => !v)}
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-civic cursor-pointer whitespace-nowrap"
              >
                {showGuides ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {showGuides ? 'Hide guide' : 'Show guide'}
              </button>
            </div>
          </div>

          {/* Canvas stage */}
          <div className="mt-5 flex flex-col items-center justify-center rounded-lg bg-slate-100/80 p-4 sm:p-6">
            <canvas
              ref={previewCanvasRef}
              width={outputSize.width}
              height={outputSize.height}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheel}
              className={`max-w-full h-auto shadow-md bg-white touch-none select-none ${
                imageEl
                  ? isPanning
                    ? 'cursor-grabbing'
                    : 'cursor-grab'
                  : 'cursor-pointer'
              }`}
              style={{
                maxHeight: '420px',
                aspectRatio: `${outputSize.width} / ${outputSize.height}`,
              }}
              aria-label="Interactive crop and name tag preview canvas"
            />

            <p className="mt-3 text-xs text-slate-500 flex items-center gap-1.5 text-center">
              <Move className="w-3.5 h-3.5 shrink-0" />
              {imageEl
                ? 'Drag photo to center face · Scroll or slide to zoom · Guides are not saved'
                : 'Click the preview or drop a JPG/PNG portrait anywhere in this box'}
            </p>
          </div>

          {/* File Size & Compliance Strip */}
          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold tabular-nums">
                {isCompliant ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                )}
                <span className={isCompliant ? 'text-emerald-800' : 'text-amber-800'}>
                  {isEncoding
                    ? 'Optimizing JPEG…'
                    : encoded
                      ? `${formatBytes(encoded.sizeBytes)} / ${maxKb} KB limit`
                      : `Target under ${maxKb} KB`}
                </span>
              </div>
              <p className="text-xs text-slate-500 tabular-nums">
                {imageEl && sourceName ? (
                  <>
                    Source: {sourceName.length > 26 ? `${sourceName.slice(0, 23)}…` : sourceName} · Quality {encoded?.quality ?? 92}%
                  </>
                ) : (
                  preset.note
                )}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) loadImageFile(file);
                  e.target.value = '';
                }}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-2 min-h-[44px]"
              >
                <Upload className="w-4 h-4" />
                {imageEl ? 'Change' : 'Upload Photo'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="px-4 py-2.5 text-sm font-semibold rounded-lg bg-civic text-white hover:bg-civic-dark transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-2 min-h-[44px]"
              >
                <Download className="w-4 h-4" />
                Download JPEG
              </button>
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Right: Controls */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {/* Name Tag Section */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Name Tag Overlay</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Required for PRC LERIS and Civil Service Exam; turn off for DFA / NBI / PhilSys.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer shrink-0 select-none">
                <input
                  type="checkbox"
                  checked={showNameTag}
                  onChange={(e) => setShowNameTag(e.target.checked)}
                  className="w-4 h-4 rounded accent-civic cursor-pointer"
                />
                <span className="text-sm font-medium text-slate-800 whitespace-nowrap">
                  {showNameTag ? 'On' : 'Off'}
                </span>
              </label>
            </div>

            {showNameTag && (
              <div className="space-y-4 pt-1">
                <div>
                  <label htmlFor="nametag-input" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Full Name (Surname, First Name M.I.)
                  </label>
                  <input
                    id="nametag-input"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="DELA CRUZ, JUAN P."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-civic focus:ring-2 focus:ring-civic/15"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setTagStyle('typed')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        tagStyle === 'typed'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Clean Typed
                    </button>
                    <button
                      type="button"
                      onClick={() => setTagStyle('handwritten')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        tagStyle === 'handwritten'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      CSE Serif / Script
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={autoUppercase}
                        onChange={(e) => setAutoUppercase(e.target.checked)}
                        className="w-3.5 h-3.5 accent-civic cursor-pointer"
                      />
                      <span>UPPERCASE</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showSignatureLine}
                        onChange={(e) => setShowSignatureLine(e.target.checked)}
                        className="w-3.5 h-3.5 accent-civic cursor-pointer"
                      />
                      <span>Signature line</span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* File Size Limit & Orientation */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Portal File-Size Limit</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automatically compresses JPEG quality strictly beneath your chosen KB cap.
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {preset.allowedMaxKb.map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => setMaxKb(cap)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                      maxKb === cap
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Under {cap} KB
                  </button>
                ))}
              </div>
            </div>

            {(preset.id === 'cse' || preset.id === 'dfa-nbi') && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-sm text-slate-700">4.5 × 3.5 cm Orientation</span>
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setCseOrientation('portrait')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md tabular-nums cursor-pointer whitespace-nowrap ${
                      cseOrientation === 'portrait'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Portrait (413×531)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCseOrientation('landscape')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md tabular-nums cursor-pointer whitespace-nowrap ${
                      cseOrientation === 'landscape'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Landscape (531×413)
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Crop, Zoom & Lighting Adjustments */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-slate-500" />
                Crop &amp; Lighting
              </h2>
              <button
                type="button"
                onClick={resetTransforms}
                className="text-xs font-medium text-slate-600 hover:text-civic inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <div className="flex justify-between text-xs text-slate-600 mb-1.5 tabular-nums">
                  <label htmlFor="photo-zoom">Zoom</label>
                  <span>{Math.round(zoom * 100)}%</span>
                </div>
                <input
                  id="photo-zoom"
                  type="range"
                  min={0.5}
                  max={3.5}
                  step={0.02}
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="civic-slider w-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs text-slate-600 mb-1.5 tabular-nums">
                    <label htmlFor="photo-brightness">Brightness</label>
                    <span>{brightness}%</span>
                  </div>
                  <input
                    id="photo-brightness"
                    type="range"
                    min={75}
                    max={135}
                    step={1}
                    value={brightness}
                    onChange={(e) => setBrightness(parseInt(e.target.value, 10))}
                    className="civic-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-600 mb-1.5 tabular-nums">
                    <label htmlFor="photo-contrast">Contrast</label>
                    <span>{contrast}%</span>
                  </div>
                  <input
                    id="photo-contrast"
                    type="range"
                    min={80}
                    max={130}
                    step={1}
                    value={contrast}
                    onChange={(e) => setContrast(parseInt(e.target.value, 10))}
                    className="civic-slider w-full"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1.5 min-h-[40px]"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Rotate 90°
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((v) => !v)}
                  className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1.5 min-h-[40px]"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  Flip Horizontal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOffsetX(0);
                    setOffsetY(0);
                  }}
                  className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[40px]"
                >
                  Center Photo
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
