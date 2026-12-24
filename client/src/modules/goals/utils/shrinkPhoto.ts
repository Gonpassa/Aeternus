export const PHOTO_LONG_SIDE = 2000;
const JPEG_QUALITY = 0.85;

// Scales to fit the long side within `max`, never up: a small photo keeps its size.
export const fitWithin = (
  width: number,
  height: number,
  max: number = PHOTO_LONG_SIDE,
): { width: number; height: number } => {
  const longSide = Math.max(width, height);
  if (longSide <= max) return { width, height };
  const scale = max / longSide;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
};

// What the browser can hand the server: a PDF as it is, a photo redrawn as JPEG at about 2,000
// px. Redrawing also drops the photo's embedded location, and `from-image` applies its EXIF
// rotation first, which the redraw would otherwise lose.
export const prepareFile = async (file: File): Promise<{ blob: Blob; fileName: string }> => {
  if (file.type === 'application/pdf') return { blob: file, fileName: file.name };
  if (!file.type.startsWith('image/')) {
    throw new Error('Choose a photo or a PDF.');
  }
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY);
  });
  if (!blob) throw new Error('That photo could not be read.');
  return { blob, fileName: `${file.name.replace(/\.[^.]+$/, '')}.jpg` };
};
