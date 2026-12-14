/** Wait for an image to load and decode before replacing its source. */
export function verifyDiagramImage(url: string, onReady: () => void, createImage: () => HTMLImageElement = () => new Image()): () => void {
  const image = createImage()
  let active = true
  image.onload = () => {
    const decoded = typeof image.decode === 'function' ? image.decode() : Promise.resolve()
    void decoded.then(() => { if (active && image.naturalWidth > 0) onReady() }).catch(() => {})
  }
  image.onerror = () => {}
  image.src = url
  return () => { active = false; image.onload = null; image.onerror = null; image.src = '' }
}
