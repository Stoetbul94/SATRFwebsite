import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from '@/lib/uploadLimits';

/** Longest side to try, then JPEG quality. The first result that fits is used. */
const STEPS: [number, number][] = [
  [2000, 0.85],
  [1600, 0.8],
  [1200, 0.7],
];

/** Size that fits inside a square of `max`, never larger than the original. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This photo could not be opened. Please choose another one.'));
    };
    img.src = url;
  });
}

/** Return a photo small enough to upload. Phone photos are made smaller in the browser. */
export async function shrinkImage(file: File): Promise<File> {
  if (file.size <= MAX_UPLOAD_BYTES) return file;
  if (file.type === 'image/gif') {
    throw new Error(`GIF files can be at most ${MAX_UPLOAD_MB} MB. Please use a JPG or PNG photo.`);
  }

  const img = await loadImage(file);
  for (const [max, quality] of STEPS) {
    const { width, height } = fitWithin(img.naturalWidth, img.naturalHeight, max);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) break;
    // JPEG has no transparency, so transparent parts become white and not black.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (blob && blob.size <= MAX_UPLOAD_BYTES) {
      return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg' });
    }
  }
  throw new Error('This photo is too large to upload. Please choose a smaller one.');
}
