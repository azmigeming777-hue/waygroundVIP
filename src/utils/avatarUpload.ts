/**
 * Reads an uploaded image File and returns an optimized Data URL suitable for
 * fast, reliable avatar upload (center-cropped & resized up to 512x512 for raster images).
 */
export const MAX_AVATAR_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB raw input allowed before compression

export async function prepareAvatarDataUrl(file: File): Promise<string> {
  if (!file) {
    throw new Error('File gambar tidak ditemukan.');
  }

  const isImageByType = file.type.startsWith('image/');
  const isImageByExt = /\.(png|jpe?g|jfif|webp|gif|svg|avif|bmp|ico)$/i.test(file.name || '');

  if (!isImageByType && !isImageByExt) {
    throw new Error('Format file harus berupa gambar (PNG, JPG, WebP, GIF, SVG, atau AVIF).');
  }

  if (file.size > MAX_AVATAR_UPLOAD_BYTES) {
    throw new Error('Ukuran file terlalu besar (maksimal 15MB).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:')) {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar dari perangkat.'));
    reader.readAsDataURL(file);
  });

  // Preserve SVG or small GIFs directly so vector sharpness / animation is kept intact
  const lowerType = (file.type || '').toLowerCase();
  const lowerName = (file.name || '').toLowerCase();
  if (
    lowerType.includes('svg') ||
    lowerName.endsWith('.svg') ||
    ((lowerType === 'image/gif' || lowerName.endsWith('.gif')) && file.size <= 2 * 1024 * 1024)
  ) {
    return rawDataUrl;
  }

  // Compress & center-crop raster images onto a crisp 512x512 canvas so uploads are fast & reliable
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gambar tidak dapat didekode oleh browser.'));
      el.src = rawDataUrl;
    });

    const maxDim = 512;
    const srcW = img.naturalWidth || img.width || maxDim;
    const srcH = img.naturalHeight || img.height || maxDim;

    // Center square crop for avatar frame
    const side = Math.min(srcW, srcH);
    const sx = Math.max(0, (srcW - side) / 2);
    const sy = Math.max(0, (srcH - side) / 2);
    const targetSize = Math.min(maxDim, Math.max(128, side));

    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;

    const ctx = canvas.getContext('2d');
    if (!ctx) return rawDataUrl;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

    // Keep alpha channel for PNG/WebP, use high-quality JPEG for opaque photos
    const keepAlpha = lowerType === 'image/png' || lowerType === 'image/webp' || lowerName.endsWith('.png') || lowerName.endsWith('.webp');
    const outMime = keepAlpha ? 'image/webp' : 'image/jpeg';
    const compressed = canvas.toDataURL(outMime, 0.88);

    // Fallback to PNG if browser doesn't support image/webp encoding
    if (outMime === 'image/webp' && !compressed.startsWith('data:image/webp')) {
      return canvas.toDataURL('image/png');
    }

    return compressed;
  } catch {
    // Fallback to raw data URL if canvas processing fails
    return rawDataUrl;
  }
}
