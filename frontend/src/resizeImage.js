const MAX_WIDTH = 480;
const MAX_HEIGHT = 720;

// Утасны том зургийг жижигрүүлж JPEG болгоно. Ингэснээр өгөгдлийн сан хэт томрохгүй.
export async function resizeImage(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Энэ файлыг зураг болгон нээж чадсангүй. JPG эсвэл PNG зураг сонгоно уу.');
  }
  const scale = Math.min(1, MAX_WIDTH / bitmap.width, MAX_HEIGHT / bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}
