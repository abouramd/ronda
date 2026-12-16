/** Traces a khatam, the eight-pointed star made of two overlapping squares. */
export function star (ctx, x, y, radius) {
  const inner = radius * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8)
  ctx.beginPath()
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8
    const r = i % 2 === 0 ? radius : inner
    ctx[i === 0 ? 'moveTo' : 'lineTo'](x + r * Math.cos(angle), y + r * Math.sin(angle))
  }
  ctx.closePath()
}
