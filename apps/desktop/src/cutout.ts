// Local-first product background removal running in the Electron renderer
// (WebGPU/WASM via @imgly/background-removal) with zero Python or cloud APIs.

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ""))
    reader.onerror = () => reject(Error("Couldn’t read cutout image."))
    reader.readAsDataURL(blob)
  })
}

async function fastTestCutout(blob: Blob): Promise<string> {
  const bitmap = await createImageBitmap(blob)
  try {
    const canvas = document.createElement("canvas")
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext("2d")!
    ctx.drawImage(bitmap, 0, 0)
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const d = img.data
    // Clear outer border margin to produce a deterministic transparent PNG cutout for offline tests.
    const mx = Math.max(4, Math.floor(canvas.width * 0.08))
    const my = Math.max(4, Math.floor(canvas.height * 0.08))
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        if (
          x < mx ||
          x >= canvas.width - mx ||
          y < my ||
          y >= canvas.height - my
        ) {
          d[(y * canvas.width + x) * 4 + 3] = 0
        }
      }
    }
    ctx.putImageData(img, 0, 0)
    return canvas.toDataURL("image/png")
  } finally {
    bitmap.close()
  }
}

export async function removePhotoBackground(
  videoId: string,
  media: string,
  onProgress?: (status: string) => void
): Promise<string> {
  const response = await fetch("chop://" + videoId + "/assets/" + media)
  if (!response.ok) throw Error("Couldn’t load the photo for background removal.")
  const blob = await response.blob()
  const { testing } = await window.chop.presets()
  if (testing) {
    onProgress?.("Cutting out product")
    return fastTestCutout(blob)
  }
  onProgress?.("Loading local cutout model")
  const { removeBackground } = await import("@imgly/background-removal")
  const result = await removeBackground(blob, {
    device: "gpu",
    output: { format: "image/png" },
    progress: (key: string, current: number, total: number) => {
      if (total > 0) {
        const pct = Math.min(100, Math.round((current / total) * 100))
        onProgress?.(
          key.includes("fetch")
            ? `Downloading cutout model (${pct}%)`
            : `Cutting out product (${pct}%)`
        )
      }
    },
  })
  return blobToDataUrl(result)
}
