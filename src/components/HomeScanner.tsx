import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  Flame,
  ImagePlus,
  Loader2,
  RotateCcw,
  ScanLine,
  VideoOff,
} from 'lucide-react';
import type { ScanCategory, ScanRecord, UserProfile } from '../types';
import { RecyclingLogo } from './RecyclingLogo';

interface HomeScannerProps {
  user: UserProfile;
  localDate: string;
  onScanImage: (imageBase64: string, mimeType: string) => Promise<{
    scan: ScanRecord;
    streakIncremented: boolean;
  }>;
}

const CATEGORY_STYLES: Record<
  ScanCategory,
  { accent: string; label: string; sublabel: string }
> = {
  Plastic: {
    accent: 'text-[#39FF14]',
    label: 'Plastic',
    sublabel: 'Eligible for plastic recycling stream',
  },
  Paper: {
    accent: 'text-[#00F0FF]',
    label: 'Paper',
    sublabel: 'Clean & dry fiber recycling stream',
  },
  Other: {
    accent: 'text-amber-300',
    label: 'Other',
    sublabel: 'Non-plastic / non-paper material',
  },
};

function compressImageToJpeg(
  source: HTMLVideoElement | HTMLImageElement,
  sourceWidth: number,
  sourceHeight: number
): string {
  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image canvas.');
  }
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export function HomeScanner({ user, localDate, onScanImage }: HomeScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<{
    scan: ScanRecord;
    streakIncremented: boolean;
  } | null>(null);

  const todayClaimed = user.lastScanDate === localDate;

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    setScanError(null);
    setLastResult(null);
    setCapturedPreview(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Live camera is unavailable in this browser. Use Upload Photo below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      });
    } catch {
      setCameraError('Camera access was blocked or unavailable. You can still upload a photo.');
      setCameraActive(false);
    }
  };

  const handleCaptureFromCamera = async () => {
    if (!videoRef.current || isScanning) return;
    const video = videoRef.current;
    if (video.videoWidth === 0 || video.videoHeight === 0) {
      setScanError('Camera feed is still warming up. Try again in a moment.');
      return;
    }

    setScanError(null);
    setIsScanning(true);
    try {
      const dataUrl = compressImageToJpeg(video, video.videoWidth, video.videoHeight);
      setCapturedPreview(dataUrl);
      stopCamera();
      const result = await onScanImage(dataUrl, 'image/jpeg');
      setLastResult(result);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Scan failed. Please try again.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setCameraError(null);
    setScanError(null);
    setLastResult(null);
    setIsScanning(true);
    stopCamera();

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read the selected image.'));
        reader.readAsDataURL(file);
      });

      const compressed = await new Promise<string>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          try {
            resolve(compressImageToJpeg(img, img.naturalWidth, img.naturalHeight));
          } catch (error) {
            reject(error);
          }
        };
        img.onerror = () => reject(new Error('Selected file is not a valid image.'));
        img.src = dataUrl;
      });

      setCapturedPreview(compressed);
      const result = await onScanImage(compressed, 'image/jpeg');
      setLastResult(result);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to scan image.');
    } finally {
      setIsScanning(false);
    }
  };

  const resetScanner = () => {
    setCapturedPreview(null);
    setLastResult(null);
    setScanError(null);
  };

  const activeCategory = lastResult?.scan.category ?? null;

  return (
    <div className="flex flex-col gap-5">
      {/* Daily Streak Strip on Home Page */}
      <section
        aria-label="Daily recycling streak"
        className="rounded-3xl bg-white/90 backdrop-blur-md border border-black/10 p-4 sm:p-5 shadow-[0_12px_32px_rgba(4,24,18,0.12)]"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#041812] text-[#39FF14] flex items-center justify-center shrink-0">
              <Flame className="w-6 h-6" strokeWidth={2.25} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#041812]/65">
                Daily Collection Streak
              </p>
              <div className="flex items-baseline gap-2">
                <span className="font-mono-num text-3xl font-bold text-[#041812] leading-none">
                  {user.currentStreak}
                </span>
                <span className="text-sm font-semibold text-[#041812]/80">
                  {user.currentStreak === 1 ? 'day' : 'days'}
                </span>
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="text-xs font-semibold text-[#041812]/80">
              {todayClaimed ? 'Today claimed' : 'Scan to extend'}
            </p>
            <p className="mt-0.5 font-mono-num text-xs text-[#041812]/60">
              {user.totalRecycledItems} total · Best {user.highestStreak}d
            </p>
          </div>
        </div>
      </section>

      {/* Central Scanner Module */}
      <section
        aria-label="Product material scanner"
        className="rounded-3xl bg-[#041812] text-white p-4 sm:p-6 shadow-[0_20px_48px_rgba(4,24,18,0.28)] border border-white/10"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
              Material Scanner
            </h1>
            <p className="text-xs sm:text-sm text-white/65">
              Point at an item or upload a photo to classify Plastic, Paper, or Other.
            </p>
          </div>
          {cameraActive && (
            <button
              type="button"
              onClick={stopCamera}
              className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white/85 text-xs font-semibold flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39FF14]"
            >
              <VideoOff className="w-4 h-4" />
              <span>Stop</span>
            </button>
          )}
        </div>

        {/* Viewfinder Frame */}
        <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#07261D] border border-white/15 flex items-center justify-center">
          {cameraActive ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          ) : capturedPreview ? (
            <img
              src={capturedPreview}
              alt={lastResult ? lastResult.scan.itemName : 'Scanned item preview'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-center px-6 py-8">
              <div className="w-16 h-16 rounded-2xl bg-white/8 border border-white/15 flex items-center justify-center mb-3 text-[#39FF14]">
                <ScanLine className="w-8 h-8" />
              </div>
              <p className="font-display text-base font-semibold text-white">
                Scanner ready
              </p>
              <p className="mt-1 text-xs text-white/65 max-w-xs">
                Start your camera or choose a photo to identify plastic, paper, or other items.
              </p>
            </div>
          )}

          {/* Viewfinder Corner Reticle */}
          <div className="pointer-events-none absolute inset-4" aria-hidden="true">
            <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-[#39FF14] rounded-tl-md" />
            <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-[#00F0FF] rounded-tr-md" />
            <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-[#39FF14] rounded-bl-md" />
            <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-[#00F0FF] rounded-br-md" />
          </div>

          {/* Scanning Overlay */}
          {isScanning && (
            <div className="absolute inset-0 bg-[#041812]/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 px-4">
              <Loader2 className="w-9 h-9 text-[#39FF14] animate-spin" />
              <p className="text-sm font-semibold text-white">
                Identifying material...
              </p>
            </div>
          )}
        </div>

        {/* Live 3-Category Readout Strip */}
        <div
          className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-white/6 p-1.5"
          aria-label="Material classification"
        >
          {(['Plastic', 'Paper', 'Other'] as ScanCategory[]).map((cat) => {
            const isMatch = activeCategory === cat;
            return (
              <div
                key={cat}
                className={`py-2 px-3 rounded-xl text-center transition-colors ${
                  isMatch
                    ? 'bg-white text-[#041812] font-bold shadow-sm'
                    : 'text-white/65 font-medium'
                }`}
              >
                <span className="text-xs sm:text-sm whitespace-nowrap">{cat}</span>
              </div>
            );
          })}
        </div>

        {/* Scan Result Panel */}
        {lastResult && (
          <div
            role="status"
            className="mt-4 rounded-2xl bg-white/10 border border-white/15 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-white/65">
                  Detected ·{' '}
                  <span className={CATEGORY_STYLES[lastResult.scan.category].accent}>
                    {CATEGORY_STYLES[lastResult.scan.category].label}
                  </span>
                </p>
                <h2 className="mt-0.5 font-display text-lg font-bold text-white">
                  {lastResult.scan.itemName}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#39FF14] shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {lastResult.streakIncremented ? '+1d Streak' : 'Item logged'}
                </span>
              </div>
            </div>
            <p className="mt-2 text-xs sm:text-sm text-white/80 leading-relaxed">
              {lastResult.scan.guidance}
            </p>
            <p className="mt-2 text-xs text-white/55">
              {CATEGORY_STYLES[lastResult.scan.category].sublabel} ·{' '}
              {lastResult.scan.recyclable ? 'Curbside recyclable' : 'Check local disposal'}
            </p>
          </div>
        )}

        {/* Errors */}
        {(cameraError || scanError) && (
          <div
            role="alert"
            className="mt-4 rounded-2xl bg-rose-500/15 border border-rose-400/30 px-4 py-3 text-xs sm:text-sm text-rose-100"
          >
            {scanError || cameraError}
          </div>
        )}

        {/* Primary Thumb-Friendly Scanner Controls */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {cameraActive ? (
            <button
              type="button"
              disabled={isScanning}
              onClick={handleCaptureFromCamera}
              className="min-h-[48px] w-full rounded-2xl bg-[#39FF14] hover:bg-[#55ff38] active:scale-[0.99] text-[#041812] font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <ScanLine className="w-5 h-5" />
              <span>Scan Item Now</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isScanning}
              onClick={startCamera}
              className="min-h-[48px] w-full rounded-2xl bg-[#39FF14] hover:bg-[#55ff38] active:scale-[0.99] text-[#041812] font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Camera className="w-5 h-5" />
              <span>{capturedPreview ? 'Open Camera Again' : 'Open Camera'}</span>
            </button>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              disabled={isScanning}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[48px] flex-1 rounded-2xl bg-white/12 hover:bg-white/18 active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00F0FF]"
            >
              <ImagePlus className="w-5 h-5" />
              <span>Upload Photo</span>
            </button>

            {capturedPreview && !isScanning && (
              <button
                type="button"
                onClick={resetScanner}
                aria-label="Clear scanned preview"
                className="min-h-[48px] min-w-[48px] rounded-2xl bg-white/10 hover:bg-white/18 text-white/85 flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Select or capture an item photo to scan"
        />
      </section>

      {/* Recycling Logo Directly Below Scanner */}
      <RecyclingLogo />
    </div>
  );
}
