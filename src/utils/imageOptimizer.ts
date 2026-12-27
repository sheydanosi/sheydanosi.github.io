// Обрабатываем файлы по одному, чтобы не держать в памяти несколько больших снимков.
export async function optimizeImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  const image = new Image()
  try {
    image.src = url
    await image.decode()
    const ratio = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error()
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const jpeg = canvas.toDataURL('image/jpeg', 0.85)
    if (!jpeg.startsWith('data:image/jpeg;base64,')) throw new Error()
    return jpeg
  } catch {
    throw new Error('Не удалось обработать «' + file.name + '». Попробуйте сохранить фото в JPEG и выбрать его снова.')
  } finally {
    URL.revokeObjectURL(url)
  }
}
