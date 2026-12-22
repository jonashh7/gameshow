const SIZE = 480

/** Beskærer til et kvadrat fra midten og skalerer ned, så billedet fylder ca. 50 KB. */
export async function toTeamPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode() // browseren vender selv billedet rigtigt ud fra EXIF
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = SIZE
    const g = canvas.getContext('2d')!
    g.fillStyle = '#0b0614' // gennemsigtige billeder får mørk bund
    g.fillRect(0, 0, SIZE, SIZE)
    g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, SIZE, SIZE)
    // Databasen tager højst 200.000 tegn. Meget detaljerede billeder komprimeres hårdere.
    for (const quality of [0.8, 0.6, 0.4]) {
      const data = canvas.toDataURL('image/jpeg', quality)
      if (data.length < 190_000) return data
    }
    throw new Error('for stort')
  } finally {
    URL.revokeObjectURL(url)
  }
}
