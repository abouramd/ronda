import { paintCourt } from './court.js'
import { INK, SHEET } from './ink.js'
import { CARD, COLORS, RANKS, SUITS } from './layout.js'
import { paintNumber } from './suits.js'
import { star } from './star.js'

const { width: W, height: H } = CARD
const SCALE = 2
const MARGIN = 44
const CORNER = 6
const FRAME_INSET = 6

const FIRST_COURT_RANK = 10

const BACK_WOOD = '#7d5634'
const BACK_DEEP = '#4a2e18'
const BACK_LINE = '#e9c46a'
const BACK_CREAM = '#efe0bd'
const BACK_DOT = 'rgba(236, 202, 140, 0.22)'
const HAIRLINE = '#3b2b1d'
const BACK_CELL = 10

/** "La pinta": the number of gaps in the frame names the suit on Spanish cards. */
const FRAME_GAPS = { DHAB: 0, COPAS: 1, SBADA: 2, KHAL: 3 }
const GAP = 9

/** The card stock: warm ivory, lit from the top left, with a dark hairline edge and a shadow on the table. */
function paintSheet (ctx) {
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = 12 * SCALE
  ctx.shadowOffsetY = 6 * SCALE
  ctx.beginPath()
  ctx.roundRect(-W / 2, -H / 2, W, H, CORNER)
  ctx.fillStyle = SHEET
  ctx.fill()
  ctx.restore()
  const stock = ctx.createLinearGradient(-W / 2, -H / 2, W / 2 * 0.6, H / 2)
  stock.addColorStop(0, '#f6eedc')
  stock.addColorStop(1, '#e6d7b9')
  ctx.beginPath()
  ctx.roundRect(-W / 2, -H / 2, W, H, CORNER)
  ctx.fillStyle = stock
  ctx.fill()
  ctx.beginPath()
  ctx.roundRect(-W / 2 + 0.75, -H / 2 + 0.75, W - 1.5, H - 1.5, CORNER - 0.5)
  ctx.strokeStyle = HAIRLINE
  ctx.lineWidth = 1.2
  ctx.stroke()
}

function paintFrame (ctx, suit) {
  const x = W / 2 - FRAME_INSET
  const y = H / 2 - FRAME_INSET
  const gaps = FRAME_GAPS[suit]
  ctx.strokeStyle = INK
  ctx.lineWidth = 2
  ctx.strokeRect(-x, -y, x * 2, y * 2)
  ctx.fillStyle = SHEET
  for (let i = 1; i <= gaps; i++) {
    const center = -x + (2 * x * i) / (gaps + 1)
    ctx.fillRect(center - GAP / 2, -y - 2, GAP, 4)
    ctx.fillRect(center - GAP / 2, y - 2, GAP, 4)
  }
}

/** The rank, in both corners. The outline keeps it readable over the drawing. */
function paintIndex (ctx, rank) {
  ctx.font = `bold ${rank < FIRST_COURT_RANK ? 27 : 23}px Verdana, "DejaVu Sans", sans-serif`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.strokeStyle = SHEET
  ctx.lineWidth = 5
  ctx.fillStyle = INK
  for (const turn of [0, Math.PI]) {
    ctx.save()
    ctx.rotate(turn)
    ctx.strokeText(rank, -W / 2 + 10, -H / 2 + 31)
    ctx.fillText(rank, -W / 2 + 10, -H / 2 + 31)
    ctx.restore()
  }
}

function paintFace (ctx, rank, suit) {
  paintSheet(ctx)
  ctx.save()
  ctx.beginPath()
  ctx.rect(-W / 2 + FRAME_INSET, -H / 2 + FRAME_INSET, W - FRAME_INSET * 2, H - FRAME_INSET * 2)
  ctx.clip()
  rank < FIRST_COURT_RANK ? paintNumber(ctx, rank, suit) : paintCourt(ctx, rank, suit)
  paintIndex(ctx, rank)
  ctx.restore()
  paintFrame(ctx, suit)
}

/** A carved-looking back: a dotted brown field, a gilt border, a rosette and a fleuron in each corner. */
function paintBack (ctx) {
  paintSheet(ctx)
  // A cream border, then a gold one, around the sepia field.
  ctx.beginPath()
  ctx.roundRect(-W / 2 + 3, -H / 2 + 3, W - 6, H - 6, CORNER - 1)
  ctx.fillStyle = BACK_CREAM
  ctx.fill()
  ctx.beginPath()
  ctx.roundRect(-W / 2 + 5.5, -H / 2 + 5.5, W - 11, H - 11, CORNER - 2)
  ctx.strokeStyle = COLORS.goldMid
  ctx.lineWidth = 2
  ctx.stroke()
  const inset = 8
  const field = new Path2D()
  field.roundRect(-W / 2 + inset, -H / 2 + inset, W - inset * 2, H - inset * 2, CORNER - 3)
  const wood = ctx.createRadialGradient(0, 0, 10, 0, 0, H * 0.6)
  wood.addColorStop(0, BACK_WOOD)
  wood.addColorStop(1, BACK_DEEP)
  ctx.fillStyle = wood
  ctx.fill(field)
  ctx.save()
  ctx.clip(field)
  ctx.fillStyle = BACK_DOT
  for (let y = -H / 2; y < H / 2; y += BACK_CELL) {
    for (let x = -W / 2 + ((y / BACK_CELL) % 2 === 0 ? 0 : BACK_CELL / 2); x < W / 2; x += BACK_CELL) {
      ctx.fillRect(x, y, 2, 2)
    }
  }
  ctx.restore()

  // Embossed: every gold line casts a small shadow down and to the right.
  ctx.save()
  ctx.shadowColor = 'rgba(20, 8, 0, 0.75)'
  ctx.shadowOffsetX = 1
  ctx.shadowOffsetY = 1.5
  ctx.strokeStyle = BACK_LINE
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.roundRect(-W / 2 + 13, -H / 2 + 13, W - 26, H - 26, 4)
  ctx.stroke()

  // The rosette: an eight-pointed star in a ring, with petals between its points.
  for (let i = 0; i < 8; i++) {
    ctx.save()
    ctx.rotate(i * Math.PI / 4 + Math.PI / 8)
    ctx.beginPath()
    ctx.ellipse(0, -30, 6, 13, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
  ctx.beginPath()
  ctx.arc(0, 0, 22, 0, Math.PI * 2)
  ctx.stroke()
  star(ctx, 0, 0, 18)
  ctx.fillStyle = 'rgba(236, 202, 140, 0.35)'
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 0, 5, 0, Math.PI * 2)
  ctx.fillStyle = BACK_LINE
  ctx.fill()

  // Lozenges above and below the rosette, and a fleuron in each corner.
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(0, side * 50)
    ctx.lineTo(10, side * 66)
    ctx.lineTo(0, side * 82)
    ctx.lineTo(-10, side * 66)
    ctx.closePath()
    ctx.stroke()
  }
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = sx * (W / 2 - 13)
    const y = sy * (H / 2 - 13)
    ctx.beginPath()
    ctx.moveTo(x, y - sy * 26)
    ctx.quadraticCurveTo(x - sx * 18, y - sy * 18, x - sx * 26, y)
    ctx.moveTo(x - sx * 4, y - sy * 16)
    ctx.quadraticCurveTo(x - sx * 14, y - sy * 14, x - sx * 16, y - sy * 4)
    ctx.stroke()
  }
  ctx.restore()
}

function toTexture (paint) {
  const canvas = document.createElement('canvas')
  canvas.width = (W + MARGIN * 2) * SCALE
  canvas.height = (H + MARGIN * 2) * SCALE
  const ctx = canvas.getContext('2d')
  ctx.scale(SCALE, SCALE)
  ctx.translate(W / 2 + MARGIN, H / 2 + MARGIN)
  ctx.lineJoin = 'round'
  paint(ctx)
  return PIXI.Texture.from(canvas, { resolution: SCALE, mipmap: PIXI.MIPMAP_MODES.ON })
}

/** A white outline just outside the card, to be tinted. */
/** The aura of a lit card: a pale core, then gold, then a wide amber haze. */
function paintOutline (ctx) {
  const layers = [
    ['rgba(245, 138, 31, 0.55)', 32, 10],
    ['rgba(255, 200, 87, 0.85)', 18, 6],
    ['#fff2b2', 8, 2]
  ]
  for (const [color, blur, spread] of layers) {
    ctx.beginPath()
    ctx.roundRect(-W / 2 - spread / 2, -H / 2 - spread / 2, W + spread, H + spread, CORNER + spread / 2)
    ctx.shadowColor = color
    ctx.shadowBlur = blur
    ctx.strokeStyle = color
    ctx.lineWidth = spread
    ctx.stroke()
    ctx.stroke()
  }
}

/** Textures by card code ("7_DHAB"), plus "back" and "outline". */
export function createCardTextures () {
  const textures = { back: toTexture(paintBack), outline: toTexture(paintOutline) }
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      textures[`${rank}_${suit}`] = toTexture(ctx => paintFace(ctx, rank, suit))
    }
  }
  return textures
}
