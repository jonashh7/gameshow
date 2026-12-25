const SIZE = 480

type Turn = { mirror?: boolean; rotate?: boolean }

/**
 * Beskærer til et kvadrat fra midten og skalerer ned, så billedet fylder ca. 50 KB.
 * mirror: selfiekameraet viser et spejlbillede, men gemmer det omvendt. Spejling giver det, man så.
 */
export async function toTeamPhoto(file: File, turn: Turn = {}): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    return await draw(url, turn)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Billedet, kameraet på siden viser lige nu. */
export const frameToTeamPhoto = (video: HTMLVideoElement, turn: Turn) => render(video, video.videoWidth, video.videoHeight, turn)

/** Spejlvender eller drejer (90° med uret) et billede, der allerede er valgt. */
export const turnPhoto = (photo: string, turn: Turn) => draw(photo, turn)

async function draw(src: string, turn: Turn): Promise<string> {
  const img = new Image()
  img.src = src
  await img.decode() // browseren vender selv billedet rigtigt ud fra EXIF
  return render(img, img.naturalWidth, img.naturalHeight, turn)
}

function render(source: CanvasImageSource, width: number, height: number, { mirror, rotate }: Turn): string {
  const side = Math.min(width, height)
  if (side === 0) throw new Error('intet billede')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const g = canvas.getContext('2d')!
  g.fillStyle = '#0b0614' // gennemsigtige billeder får mørk bund
  g.fillRect(0, 0, SIZE, SIZE)
  g.translate(SIZE / 2, SIZE / 2)
  if (mirror) g.scale(-1, 1)
  if (rotate) g.rotate(Math.PI / 2)
  g.drawImage(source, (width - side) / 2, (height - side) / 2, side, side, -SIZE / 2, -SIZE / 2, SIZE, SIZE)
  // Databasen tager højst 200.000 tegn. Meget detaljerede billeder komprimeres hårdere.
  for (const quality of [0.8, 0.6, 0.4]) {
    const data = canvas.toDataURL('image/jpeg', quality)
    if (data.length < 190_000) return data
  }
  throw new Error('for stort')
}
