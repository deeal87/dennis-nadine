/** Decodes an image and draws it scaled down to fit `maxSize`. */
async function drawScaled(file: Blob, maxSize: number): Promise<HTMLCanvasElement> {
  if (!file.type.startsWith('image/')) throw new Error('Bitte eine Bilddatei auswählen.');
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Dieses Bildformat kann der Browser nicht lesen.');
  });
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Bild konnte nicht verarbeitet werden.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

/** Compact JPEG data URL (used when the shared photo storage isn't available). */
export async function fileToDataUrl(file: File, maxSize = 1280, quality = 0.82): Promise<string> {
  return (await drawScaled(file, maxSize)).toDataURL('image/jpeg', quality);
}

/** Compact JPEG for shared photos (~200–300 KB). */
export async function compressPhoto(file: Blob, maxSize = 1600, quality = 0.8): Promise<Blob> {
  const canvas = await drawScaled(file, maxSize);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Bild konnte nicht verarbeitet werden.'))), 'image/jpeg', quality),
  );
}

export function isDataImage(value?: string): boolean {
  return !!value && /^data:image\/(jpeg|png|webp|gif);base64,/.test(value);
}
