import { COLORS } from './layout.js'

/** Tones from the lit top edge to the shaded bottom one. */
export const MAHOGANY = [COLORS.woodLight, COLORS.woodMid, COLORS.woodDark]
/** The nameplates and score boxes: dark slate shot with bronze. */
export const SLATE = ['#3a3d33', '#2f332c', '#1a1d19']
export const BRASS = ['#e2bf74', '#b88f45', '#80602a']

export const PEARL = '#d9e2dc'

const GRAIN_GAP = 3

/** Fills a shape with wood, its grain running along the longer side of the box. */
export function fillWood (ctx, path, box, tones = MAHOGANY) {
  const { x, y, w, h } = box
  const across = w >= h
  ctx.save()
  ctx.clip(path)
  const shade = across ? ctx.createLinearGradient(0, y, 0, y + h) : ctx.createLinearGradient(x, 0, x + w, 0)
  tones.forEach((tone, i) => shade.addColorStop(i / (tones.length - 1), tone))
  ctx.fillStyle = shade
  ctx.fillRect(x, y, w, h)

  ctx.lineWidth = 1
  const length = across ? w : h
  const lines = Math.ceil((across ? h : w) / GRAIN_GAP)
  for (let i = 0; i < lines; i++) {
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(18, 8, 2, 0.24)' : 'rgba(255, 226, 180, 0.06)'
    ctx.beginPath()
    for (let t = 0; t <= length; t += 24) {
      const wave = Math.sin((t + i * 53) / 61) * 1.4 + Math.sin((t * 3 + i * 17) / 97) * 0.8
      const along = (across ? x : y) + t
      const offset = (across ? y : x) + i * GRAIN_GAP + wave
      ctx[t === 0 ? 'moveTo' : 'lineTo'](across ? along : offset, across ? offset : along)
    }
    ctx.stroke()
  }
  ctx.restore()
}

/** A gilt edge: a dark bed, the gold, and a thin highlight on top. */
export function gild (ctx, path, width = 3) {
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.strokeStyle = 'rgba(22, 11, 4, 0.75)'
  ctx.lineWidth = width + 3
  ctx.stroke(path)
  ctx.strokeStyle = COLORS.goldMid
  ctx.lineWidth = width
  ctx.stroke(path)
  ctx.strokeStyle = 'rgba(255, 236, 170, 0.6)'
  ctx.lineWidth = 1
  ctx.stroke(path)
  ctx.restore()
}

/** A cut stone in a gold setting, lit from the top left. */
export function gem (ctx, x, y, size, color) {
  const half = size * 0.72
  const stone = new Path2D()
  stone.moveTo(x, y - size)
  stone.lineTo(x + half, y)
  stone.lineTo(x, y + size)
  stone.lineTo(x - half, y)
  stone.closePath()
  ctx.fillStyle = color
  ctx.fill(stone)
  ctx.save()
  ctx.clip(stone)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'
  ctx.beginPath()
  ctx.moveTo(x, y - size)
  ctx.lineTo(x - half, y)
  ctx.lineTo(x, y)
  ctx.fill()
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'
  ctx.beginPath()
  ctx.moveTo(x, y + size)
  ctx.lineTo(x + half, y)
  ctx.lineTo(x, y)
  ctx.fill()
  ctx.restore()
  gild(ctx, stone, 2)
}

/** Aged paper: light in the middle, browned towards the edges. */
export function fillParchment (ctx, path, box) {
  const { x, y, w, h } = box
  ctx.save()
  ctx.clip(path)
  const age = ctx.createLinearGradient(x, y, x + w * 0.6, y + h)
  age.addColorStop(0, COLORS.parchment)
  age.addColorStop(1, COLORS.parchmentMid)
  ctx.fillStyle = age
  ctx.fillRect(x, y, w, h)
  const edge = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.3, x + w / 2, y + h / 2, Math.max(w, h) * 0.7)
  edge.addColorStop(0, 'rgba(184, 160, 116, 0)')
  edge.addColorStop(1, 'rgba(150, 112, 60, 0.45)')
  ctx.fillStyle = edge
  ctx.fillRect(x, y, w, h)
  ctx.restore()
}

/** Draws with a soft shadow under the shape, as if it stood off the felt. */
export function raised (ctx, paint, blur = 18, drop = 6) {
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = blur
  ctx.shadowOffsetY = drop
  paint()
  ctx.restore()
}
