/** Inks of the woodcut cards: three flat colours and a black line on off-white paper. */
export const RED = '#d9382b'
export const BLUE = '#1f70b4'
export const YELLOW = '#e9c924'
export const INK = '#17130f'
export const SHEET = '#f4ead1'

/**
 * Fills and outlines one piece of a drawing, given as an SVG path.
 * Each cut is a row of tapering strokes [x0, y0, x1, y1, dx, dy, count]: they start
 * on the line (x0, y0)-(x1, y1), point along (dx, dy) and stay inside the piece.
 */
export function piece (ctx, d, fill, lineWidth = 2, ...cuts) {
  const path = new Path2D(d)
  ctx.fillStyle = fill
  ctx.fill(path)
  if (cuts.length > 0) {
    ctx.save()
    ctx.clip(path)
    cuts.forEach(cut => hatch(ctx, cut))
    ctx.restore()
  }
  ctx.strokeStyle = INK
  ctx.lineWidth = lineWidth
  ctx.stroke(path)
}

function hatch (ctx, [x0, y0, x1, y1, dx, dy, count]) {
  // Half the gap between strokes is ink where they start.
  const halfX = (x1 - x0) / count / 4
  const halfY = (y1 - y0) / count / 4
  ctx.fillStyle = INK
  ctx.beginPath()
  for (let i = 0; i < count; i++) {
    const x = x0 + (x1 - x0) * (i + 0.5) / count
    const y = y0 + (y1 - y0) * (i + 0.5) / count
    ctx.moveTo(x - halfX, y - halfY)
    ctx.lineTo(x + dx, y + dy)
    ctx.lineTo(x + halfX, y + halfY)
  }
  ctx.fill()
}

export function line (ctx, d, lineWidth = 2, color = INK) {
  ctx.strokeStyle = color
  ctx.lineWidth = lineWidth
  ctx.stroke(new Path2D(d))
}

export function disc (ctx, x, y, radius, fill, lineWidth = 2) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  if (lineWidth > 0) {
    ctx.strokeStyle = INK
    ctx.lineWidth = lineWidth
    ctx.stroke()
  }
}

/** Runs a drawing made around the origin at another place, size and angle. */
export function at (ctx, x, y, scale, rotation, draw) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rotation)
  ctx.scale(scale, scale)
  draw()
  ctx.restore()
}
