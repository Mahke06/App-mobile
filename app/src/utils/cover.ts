// Réencode la photo pour limiter les lectures du fil et écarter les métadonnées de la photo.
export async function prepareCover(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Choisis une image JPEG, PNG ou WebP.');
  }
  if (file.size > 16 * 1024 * 1024) throw new Error('Choisis une image de moins de 16 Mo.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error();
    for (const width of [960, 720, 480, 320]) {
      const scale = Math.min(1, width / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const cover = canvas.toDataURL('image/jpeg', 0.72);
      if (cover.startsWith('data:image/jpeg;base64,') && cover.length <= 120000) return cover;
    }
    throw new Error();
  } catch {
    throw new Error('Impossible de préparer cette image. Essaie une autre photo.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
