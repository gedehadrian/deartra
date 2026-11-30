// Pratinjau karya ber-watermark, dibuat di browser artist sebelum diunggah.
// Klien hanya bisa membuka pratinjau ini sampai pesanan disetujui; file asli terbuka setelahnya.

export const PREVIEWABLE = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

/** Kembalikan Blob JPEG (sisi terpanjang maks. 1280 px) dengan teks watermark diagonal berulang. */
export async function makeWatermarkedPreview(file, label, maxSide = 1280) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close?.()

  const size = Math.max(14, Math.round(Math.min(w, h) / 16))
  const text = `DEARTRA · PRATINJAU · ${label}`
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.rotate(-Math.PI / 6)
  ctx.font = `600 ${size}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineWidth = Math.max(1, size / 16)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)'
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)'
  const diag = Math.hypot(w, h)
  const stepX = ctx.measureText(text).width + size * 2
  const stepY = size * 3.2
  let row = 0
  for (let y = -diag / 2; y <= diag / 2; y += stepY, row++) {
    const offset = row % 2 ? stepX / 2 : 0
    for (let x = -diag / 2 - offset; x <= diag / 2; x += stepX) {
      ctx.strokeText(text, x, y)
      ctx.fillText(text, x, y)
    }
  }
  ctx.restore()

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Gagal membuat pratinjau.'))), 'image/jpeg', 0.82),
  )
}
