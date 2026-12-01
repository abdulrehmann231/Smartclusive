/**
 * Source rectangle of a centered square guide drawn over a video shown with object-fit: cover.
 * `fraction` is the guide's side relative to the shorter side of the view.
 */
export function boxCrop(videoW: number, videoH: number, viewW: number, viewH: number, fraction: number) {
  const scale = Math.max(viewW / videoW, viewH / videoH)
  const side = Math.min((Math.min(viewW, viewH) * fraction) / scale, videoW, videoH)
  return { x: (videoW - side) / 2, y: (videoH - side) / 2, side }
}
