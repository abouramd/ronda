import { HEIGHT, WIDTH } from '../core/constants.js'
import {
  CARD, COLORS, CRADLE, DECK_PANEL, DECK_POSITION, FRAME, MEDALLION, NAME_PLANK, PILE_X, RAIL, RANKS, RIBBON,
  SCORE_BOX, WOOD_RIM, FELT_CENTER_X, handY, slotX
} from './layout.js'
import { star } from './star.js'
import { FONT } from './text.js'
import { BRASS, MAHOGANY, PEARL, SLATE, fillParchment, fillWood, gem, gild, raised } from './woodwork.js'

const TILE_GAP = 1.5
const CORNER_REACH = 110
const FILIGREE = 'rgba(197, 155, 67, 0.16)'
const SLOT_EDGE = 'rgba(197, 155, 67, 0.24)'
const SLOT_NUMBER = 'rgba(176, 178, 128, 0.34)'

function rectPath (x, y, w, h, radius = 0) {
  const path = new Path2D()
  path.roundRect(x, y, w, h, radius)
  return path
}

function paintFelt (ctx) {
  const cx = WIDTH * 0.52
  const cy = HEIGHT / 2
  const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, WIDTH * 0.62)
  light.addColorStop(0, COLORS.felt)
  light.addColorStop(0.58, COLORS.feltMid)
  light.addColorStop(1, COLORS.feltDark)
  ctx.fillStyle = light
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // The weave: a fine diagonal hatch, then short fibres lighter or darker than the cloth.
  ctx.globalAlpha = 0.08
  ctx.strokeStyle = '#d8f0d8'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = 0; x < WIDTH + HEIGHT; x += 4) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x - HEIGHT, HEIGHT)
  }
  ctx.stroke()
  ctx.globalAlpha = 1
  for (let i = 0; i < 16000; i++) {
    const x = (i * 7919) % WIDTH
    const y = (i * 104729) % HEIGHT
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 244, 214, 0.03)' : 'rgba(0, 12, 6, 0.09)'
    ctx.fillRect(x, y, 1 + i % 3, 1 + i % 2)
  }
}

/** The frame and the rail throw a shadow onto the cloth along their edges. */
function paintFeltShadow (ctx) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(RAIL.right, FRAME, WIDTH - FRAME - RAIL.right, HEIGHT - FRAME * 2)
  ctx.clip()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)'
  ctx.shadowBlur = 36
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = 40
  ctx.strokeRect(RAIL.right - 20, FRAME - 20, WIDTH - FRAME - RAIL.right + 40, HEIGHT - FRAME * 2 + 40)
  ctx.restore()
}

/** A bracket of scrolls for the corner of a frame, drawn for the top-left corner. */
function bracket (ctx, size, width) {
  const scroll = new Path2D()
  scroll.moveTo(0, size)
  scroll.lineTo(0, size * 0.28)
  scroll.quadraticCurveTo(0, 0, size * 0.28, 0)
  scroll.lineTo(size, 0)
  scroll.moveTo(size * 0.16, size * 0.62)
  scroll.bezierCurveTo(size * 0.16, size * 0.3, size * 0.3, size * 0.16, size * 0.62, size * 0.16)
  scroll.moveTo(size * 0.325, size * 0.24)
  scroll.arc(size * 0.24, size * 0.24, size * 0.085, 0, Math.PI * 2)
  ctx.lineWidth = width
  ctx.stroke(scroll)
}

/** An empty place: a recessed outline with a Moorish filigree frame and the rank in muted gold. */
function paintPlace (ctx, x, y, rank) {
  const w = CARD.width
  const h = CARD.height
  const outline = rectPath(x - w / 2, y - h / 2, w, h, 8)
  ctx.fillStyle = 'rgba(2, 22, 12, 0.32)'
  ctx.fill(outline)
  ctx.save()
  ctx.clip(outline)
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)'
  ctx.shadowBlur = 10
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = 6
  ctx.stroke(rectPath(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, 10))
  ctx.restore()
  ctx.strokeStyle = SLOT_EDGE
  ctx.lineWidth = 1.5
  ctx.stroke(outline)

  ctx.strokeStyle = FILIGREE
  const inset = 10
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    ctx.save()
    ctx.translate(x - sx * (w / 2 - inset), y - sy * (h / 2 - inset))
    ctx.scale(sx, sy)
    bracket(ctx, 40, 2)
    ctx.restore()
  }
  ctx.lineWidth = 1.5
  ctx.beginPath()
  for (const sy of [-1, 1]) {
    ctx.moveTo(x, y + sy * (h / 2 - 22))
    ctx.lineTo(x + 8, y + sy * (h / 2 - 32))
    ctx.lineTo(x, y + sy * (h / 2 - 42))
    ctx.lineTo(x - 8, y + sy * (h / 2 - 32))
    ctx.closePath()
  }
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x, y + 2, 38, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = SLOT_NUMBER
  ctx.fillText(rank, x, y + 4)
}

function paintPlaces (ctx) {
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `bold 50px ${FONT}`
  RANKS.forEach((rank, slot) => paintPlace(ctx, slotX(slot), HEIGHT / 2, rank))
}

/** One tile of the mosaic: a cream stone with an eight-pointed star, terracotta and emerald by turns. */
function paintTile (ctx, x, y, size, index) {
  const half = size / 2
  ctx.fillStyle = COLORS.tileCream
  ctx.fillRect(x + TILE_GAP, y + TILE_GAP, size - TILE_GAP * 2, size - TILE_GAP * 2)
  star(ctx, x + half, y + half, half - 2.5)
  ctx.fillStyle = index % 2 === 0 ? COLORS.tileClay : COLORS.tileGreen
  ctx.fill()
  star(ctx, x + half, y + half, half * 0.42)
  ctx.fillStyle = COLORS.goldMid
  ctx.fill()
}

function bandPath (outer, inner) {
  const path = new Path2D()
  path.rect(outer, outer, WIDTH - outer * 2, HEIGHT - outer * 2)
  path.rect(inner, inner, WIDTH - inner * 2, HEIGHT - inner * 2)
  return path
}

function paintMosaic (ctx) {
  const size = FRAME - WOOD_RIM
  ctx.save()
  ctx.clip(bandPath(WOOD_RIM, FRAME), 'evenodd')
  ctx.fillStyle = COLORS.woodDark
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  const span = WIDTH - WOOD_RIM * 2
  const columns = Math.round(span / size)
  const stepX = (span - size) / (columns - 1)
  const rows = Math.round((HEIGHT - WOOD_RIM * 2) / size)
  const stepY = (HEIGHT - WOOD_RIM * 2 - size) / (rows - 1)
  for (let i = 0; i < columns; i++) {
    paintTile(ctx, WOOD_RIM + i * stepX, WOOD_RIM, size, i)
    paintTile(ctx, WOOD_RIM + i * stepX, HEIGHT - FRAME, size, i)
  }
  for (let i = 1; i < rows - 1; i++) {
    paintTile(ctx, WOOD_RIM, WOOD_RIM + i * stepY, size, i)
    paintTile(ctx, WIDTH - FRAME, WOOD_RIM + i * stepY, size, i)
  }
  ctx.restore()
}

/** Four mitred lengths of mahogany outside the mosaic, bevelled with a dark inner shadow. */
function paintWoodRim (ctx) {
  const i = WOOD_RIM
  const sides = [
    [[0, 0], [WIDTH, 0], [WIDTH - i, i], [i, i]],
    [[0, HEIGHT], [WIDTH, HEIGHT], [WIDTH - i, HEIGHT - i], [i, HEIGHT - i]],
    [[0, 0], [i, i], [i, HEIGHT - i], [0, HEIGHT]],
    [[WIDTH, 0], [WIDTH - i, i], [WIDTH - i, HEIGHT - i], [WIDTH, HEIGHT]]
  ]
  for (const corners of sides) {
    const path = new Path2D()
    corners.forEach(([x, y], n) => path[n === 0 ? 'moveTo' : 'lineTo'](x, y))
    path.closePath()
    const xs = corners.map(([x]) => x)
    const ys = corners.map(([, y]) => y)
    const box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
    fillWood(ctx, path, box, MAHOGANY)
  }
  ctx.save()
  ctx.clip(bandPath(0, WOOD_RIM), 'evenodd')
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)'
  ctx.shadowBlur = 18
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = 10
  ctx.strokeRect(-5, -5, WIDTH + 10, HEIGHT + 10)
  ctx.restore()
  for (const inset of [1, WOOD_RIM, FRAME]) {
    ctx.strokeStyle = COLORS.goldMid
    ctx.lineWidth = inset === FRAME ? 2 : 1
    ctx.strokeRect(inset + 0.5, inset + 0.5, WIDTH - inset * 2 - 1, HEIGHT - inset * 2 - 1)
  }
}

/** The carved panel on the left, behind the avatars and the deck, and the trim bar between it and the felt. */
function paintRail (ctx) {
  const rail = rectPath(FRAME, FRAME, RAIL.right - FRAME, HEIGHT - FRAME * 2)
  fillWood(ctx, rail, { x: FRAME, y: FRAME, w: RAIL.right - FRAME, h: HEIGHT - FRAME * 2 }, MAHOGANY)
  const bar = rectPath(RAIL.right - 4, FRAME, 10, HEIGHT - FRAME * 2)
  const metal = ctx.createLinearGradient(RAIL.right - 4, 0, RAIL.right + 6, 0)
  metal.addColorStop(0, COLORS.goldDark)
  metal.addColorStop(0.45, COLORS.gold)
  metal.addColorStop(1, COLORS.goldDark)
  ctx.fillStyle = metal
  ctx.fill(bar)
  ctx.strokeStyle = 'rgba(30, 15, 4, 0.8)'
  ctx.lineWidth = 1
  ctx.stroke(bar)
  // Engraving: small lozenges down the bar.
  ctx.fillStyle = 'rgba(60, 35, 8, 0.6)'
  for (let y = FRAME + 20; y < HEIGHT - FRAME - 10; y += 22) {
    ctx.beginPath()
    ctx.moveTo(RAIL.right + 1, y - 5)
    ctx.lineTo(RAIL.right + 4, y)
    ctx.lineTo(RAIL.right + 1, y + 5)
    ctx.lineTo(RAIL.right - 2, y)
    ctx.fill()
  }
}

/** Gilt brackets in the inner corners, and etched leaves along the top and bottom edges of the felt. */
function paintOrnaments (ctx) {
  ctx.strokeStyle = COLORS.goldMid
  const corners = [
    [RAIL.right + 8, FRAME + 2, 1, 1], [WIDTH - FRAME - 2, FRAME + 2, -1, 1],
    [RAIL.right + 8, HEIGHT - FRAME - 2, 1, -1], [WIDTH - FRAME - 2, HEIGHT - FRAME - 2, -1, -1]
  ]
  for (const [x, y, sx, sy] of corners) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(sx, sy)
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)'
    ctx.shadowBlur = 4
    ctx.shadowOffsetY = 2
    bracket(ctx, CORNER_REACH, 3)
    ctx.restore()
  }
  ctx.strokeStyle = 'rgba(197, 155, 67, 0.32)'
  ctx.lineWidth = 2
  const middle = FELT_CENTER_X
  for (const [y, sy] of [[FRAME + 14, 1], [HEIGHT - FRAME - 14, -1]]) {
    for (const sx of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(middle + sx * 14, y)
      ctx.bezierCurveTo(middle + sx * 60, y - sy * 2, middle + sx * 110, y + sy * 18, middle + sx * 170, y + sy * 4)
      ctx.stroke()
      for (let leaf = 0; leaf < 4; leaf++) {
        ctx.beginPath()
        ctx.ellipse(middle + sx * (40 + leaf * 34), y + sy * (12 + leaf * 2.5), 4, 9, sx * sy * 0.7, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    ctx.beginPath()
    ctx.arc(middle, y + sy * 4, 6, 0, Math.PI * 2)
    ctx.stroke()
  }
}

/** Gilt scrolls curling under a nameplate. */
function paintScrollwork (ctx, x, bottom) {
  for (const side of [-1, 1]) {
    const scroll = new Path2D()
    scroll.moveTo(x, bottom - 2)
    scroll.bezierCurveTo(x + side * 18, bottom + 4, x + side * 34, bottom + 14, x + side * 52, bottom + 8)
    gild(ctx, scroll, 1.5)
    const curl = new Path2D()
    curl.arc(x + side * 56, bottom + 14, 6, 0, Math.PI * 1.6)
    gild(ctx, curl, 1.5)
  }
}

/** The slate-bronze nameplate: a double gilt frame and a pointed tip set with a diamond. */
function paintNamePlate (ctx, y) {
  const { left, right, height, tip } = NAME_PLANK
  const top = y - height / 2
  const shape = inset => {
    const path = new Path2D()
    path.moveTo(left, top + inset)
    path.lineTo(right - inset * 0.4, top + inset)
    path.lineTo(right + tip - inset * 1.4, y)
    path.lineTo(right - inset * 0.4, top + height - inset)
    path.lineTo(left, top + height - inset)
    path.closePath()
    return path
  }
  const plate = shape(0)
  raised(ctx, () => {
    ctx.fillStyle = SLATE[2]
    ctx.fill(plate)
  })
  fillWood(ctx, plate, { x: left, y: top, w: right + tip - left, h: height }, SLATE)
  gild(ctx, plate, 3)
  ctx.strokeStyle = 'rgba(197, 155, 67, 0.75)'
  ctx.lineWidth = 1.5
  ctx.stroke(shape(8))
  paintScrollwork(ctx, (left + right) / 2 + 40, top + height)
  gem(ctx, right + tip, y, 15, PEARL)
}

/** The bronze ring the avatar sits in, with an emerald at each cardinal point. */
function paintMedallion (ctx, y) {
  const { x, radius } = MEDALLION
  const ring = new Path2D()
  ring.arc(x, y, radius, 0, Math.PI * 2)
  raised(ctx, () => {
    ctx.fillStyle = COLORS.bronzeDark
    ctx.fill(ring)
  })
  const bronze = ctx.createRadialGradient(x - 24, y - 28, 8, x, y, radius)
  bronze.addColorStop(0, '#c6a062')
  bronze.addColorStop(0.55, '#8a6a3c')
  bronze.addColorStop(1, COLORS.bronzeDark)
  ctx.fillStyle = bronze
  ctx.fill(ring)
  // Tarnish: darker, greener blotches in the metal.
  ctx.save()
  ctx.clip(ring)
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4
    ctx.fillStyle = 'rgba(40, 52, 36, 0.16)'
    ctx.beginPath()
    ctx.arc(x + Math.cos(angle) * radius * 0.85, y + Math.sin(angle) * radius * 0.85, 9 + (i % 3) * 4, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
  gild(ctx, ring, 3)
  const well = new Path2D()
  well.arc(x, y, radius - 14, 0, Math.PI * 2)
  ctx.fillStyle = '#12100c'
  ctx.fill(well)
  gild(ctx, well, 2)
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2
    gem(ctx, x + Math.cos(angle) * (radius - 6), y + Math.sin(angle) * (radius - 6), 9, COLORS.emerald)
  }
}

/** A mahogany cradle for the won cards, and a slate box and parchment ribbon for their count. */
function paintWonDock (ctx, y) {
  const cradleLeft = PILE_X - CRADLE.width / 2
  const cradle = rectPath(cradleLeft, y - CRADLE.height / 2, CRADLE.width, CRADLE.height, 10)
  raised(ctx, () => {
    ctx.fillStyle = COLORS.woodDark
    ctx.fill(cradle)
  })
  fillWood(ctx, cradle, { x: cradleLeft, y: y - CRADLE.height / 2, w: CRADLE.width, h: CRADLE.height }, MAHOGANY)
  ctx.fillStyle = 'rgba(10, 5, 2, 0.55)'
  ctx.fill(rectPath(PILE_X - CARD.width / 2 - 3, y - CARD.height / 2 - 2, CARD.width + 6, CARD.height + 4, 8))
  gild(ctx, cradle, 3)

  const { left, right, tip } = SCORE_BOX
  const top = y + SCORE_BOX.top
  const bottom = y + SCORE_BOX.bottom
  const middle = (top + bottom) / 2
  const box = new Path2D()
  box.moveTo(left - 14, top)
  box.lineTo(right, top)
  box.lineTo(right + tip, middle)
  box.lineTo(right, bottom)
  box.lineTo(left - 14, bottom)
  box.closePath()
  raised(ctx, () => {
    ctx.fillStyle = SLATE[2]
    ctx.fill(box)
  })
  fillWood(ctx, box, { x: left - 14, y: top, w: right + tip - left + 14, h: bottom - top }, SLATE)
  gild(ctx, box, 3)
  ctx.strokeStyle = 'rgba(197, 155, 67, 0.6)'
  ctx.lineWidth = 1.2
  ctx.strokeRect(left - 6, top + 7, right - left, bottom - top - 14)
  gem(ctx, right + tip, middle, 12, PEARL)

  // The ribbon: parchment with swallowtail ends, held by a rivet at each end.
  const r = RIBBON
  const centre = y + (r.top + r.bottom) / 2
  const ribbon = new Path2D()
  ribbon.moveTo(r.left, y + r.top)
  ribbon.lineTo(r.right, y + r.top)
  ribbon.lineTo(r.right - 14, centre)
  ribbon.lineTo(r.right, y + r.bottom)
  ribbon.lineTo(r.left, y + r.bottom)
  ribbon.lineTo(r.left + 14, centre)
  ribbon.closePath()
  raised(ctx, () => {
    ctx.fillStyle = COLORS.parchmentShadow
    ctx.fill(ribbon)
  }, 10, 4)
  fillParchment(ctx, ribbon, { x: r.left, y: y + r.top, w: r.right - r.left, h: r.bottom - r.top })
  ctx.strokeStyle = COLORS.goldDark
  ctx.lineWidth = 2
  ctx.stroke(ribbon)
  for (const rx of [r.left + 26, r.right - 26]) {
    const rivet = ctx.createRadialGradient(rx - 1.5, centre - 1.5, 0.5, rx, centre, 5)
    rivet.addColorStop(0, COLORS.gold)
    rivet.addColorStop(1, COLORS.goldDark)
    ctx.fillStyle = rivet
    ctx.beginPath()
    ctx.arc(rx, centre, 5, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** A parchment header, a dark well for the deck, and a brass pill for the count. */
function paintDeckDock (ctx) {
  const { x } = DECK_POSITION
  const { width, top, recessTop, recessBottom, bottom } = DECK_PANEL
  const left = x - width / 2
  const tray = rectPath(left, top, width, bottom - top, 8)
  raised(ctx, () => {
    ctx.fillStyle = COLORS.woodDark
    ctx.fill(tray)
  })
  fillWood(ctx, tray, { x: left, y: top, w: width, h: bottom - top }, MAHOGANY)
  gild(ctx, tray, 3)

  const header = rectPath(left + 8, top + 8, width - 16, recessTop - top - 16, 4)
  fillParchment(ctx, header, { x: left + 8, y: top + 8, w: width - 16, h: recessTop - top - 16 })
  ctx.strokeStyle = COLORS.goldDark
  ctx.lineWidth = 1.5
  ctx.stroke(header)

  const well = rectPath(left + 8, recessTop, width - 16, recessBottom - recessTop, 3)
  ctx.fillStyle = '#140b06'
  ctx.fill(well)
  ctx.save()
  ctx.clip(well)
  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)'
  ctx.shadowBlur = 16
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = 12
  ctx.stroke(rectPath(left + 2, recessTop - 6, width - 4, recessBottom - recessTop + 12))
  ctx.restore()
  gild(ctx, well, 2)

  const pillTop = recessBottom + 9
  const pillHeight = bottom - pillTop - 9
  const pill = rectPath(left + 14, pillTop, width - 28, pillHeight, pillHeight / 2)
  fillWood(ctx, pill, { x: left + 14, y: pillTop, w: width - 28, h: pillHeight }, BRASS)
  ctx.strokeStyle = COLORS.goldDark
  ctx.lineWidth = 1.5
  ctx.stroke(pill)
  gem(ctx, x, top - 2, 12, PEARL)
  gem(ctx, x, bottom + 2, 12, PEARL)
}

/** A gilt-edged slate plank, for notices laid over the table. */
export function createPlankTexture (width, height) {
  const margin = 24
  const canvas = document.createElement('canvas')
  canvas.width = width + margin * 2
  canvas.height = height + margin * 2
  const ctx = canvas.getContext('2d')
  const plank = rectPath(margin, margin, width, height, 12)
  raised(ctx, () => {
    ctx.fillStyle = SLATE[2]
    ctx.fill(plank)
  }, 20, 8)
  fillWood(ctx, plank, { x: margin, y: margin, w: width, h: height }, SLATE)
  gild(ctx, plank, 4)
  ctx.strokeStyle = 'rgba(197, 155, 67, 0.7)'
  ctx.lineWidth = 1.5
  ctx.stroke(rectPath(margin + 10, margin + 10, width - 20, height - 20, 6))
  gem(ctx, margin, margin + height / 2, 16, PEARL)
  gem(ctx, margin + width, margin + height / 2, 16, PEARL)
  return PIXI.Texture.from(canvas)
}

/** The table, with the painted fixtures of the HUD for the given number of players. */
export function createTableTexture (players) {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  paintFelt(ctx)
  paintPlaces(ctx)
  paintFeltShadow(ctx)
  paintRail(ctx)
  paintOrnaments(ctx)
  paintMosaic(ctx)
  paintWoodRim(ctx)
  paintDeckDock(ctx)
  for (let player = 0; player < players; player++) {
    const y = handY(player)
    paintNamePlate(ctx, y)
    paintMedallion(ctx, y)
    paintWonDock(ctx, y)
  }
  return PIXI.Texture.from(canvas)
}
