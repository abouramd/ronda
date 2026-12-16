import { HEIGHT, WIDTH } from '../core/constants.js'
import { easeOut } from '../core/transitions.js'
import { unlerp } from '../core/utils.js'
import { BODY_FONT, DISPLAY_FONT } from './fonts.js'
import { COLORS, FELT_CENTER_X, hex } from './layout.js'
import { star } from './star.js'
import { fitText, label } from './text.js'
import { MAHOGANY, fillParchment, fillWood, gem, gild, raised } from './woodwork.js'

/** The fixed part of the sheet's height; each bonus row adds ROW_HEIGHT, and a disqualification adds its line. */
const PANEL = { width: 1000, height: 470, frame: 30 }
const REASON_HEIGHT = 56
const PADDING = 74
const ROW_HEIGHT = 50
const COLUMNS = [640, 860]
const COLUMN_WIDTH = 190
const CREST = { radius: 82, avatar: 120 }
const FADE_MS = 400
/** The sheet grows from this size as it fades in. */
const START_SCALE = 0.92
const COUNT_MS = 900
const SPARKS = { count: 16, rise: 60, periodMs: 1600 }
const SPARK_COLORS = [0xfff2b2, 0xffc857, 0xf58a1f]
const ROWS = [
  ['RONDA', 'Ronda'],
  ['TRINGA', 'Tringa'],
  ['MISSA', 'Missa'],
  ['DARBA', 'Darba'],
  ['MAJORITY', 'Cards above 20']
]

/** Embossed gold, as on the scores of the table. */
const GILT = {
  fontWeight: 'bold',
  fill: ['#fce39c', '#b88428'],
  stroke: '#5a3d12',
  strokeThickness: 3,
  dropShadow: true,
  dropShadowColor: '#2b1d12',
  dropShadowAlpha: 0.6,
  dropShadowAngle: Math.PI / 2,
  dropShadowBlur: 3,
  dropShadowDistance: 3
}

/** The score sheet shown over the table once the match is over. */
export class EndPanel {
  constructor (container, players) {
    this.players = players
    this.root = container.addChild(new PIXI.Container())
    this.root.visible = false
    this.shown = null
  }

  draw (end, now) {
    this.root.visible = end !== null && now >= end.start
    if (!this.root.visible) {
      return
    }
    if (this.shown !== end) {
      this.build(end)
      this.shown = end
    }
    const appeared = easeOut(unlerp(end.start, end.start + FADE_MS, now))
    this.root.alpha = appeared
    this.sheet.scale.set(START_SCALE + (1 - START_SCALE) * appeared)
    const counted = easeOut(unlerp(end.start + FADE_MS / 2, end.start + FADE_MS / 2 + COUNT_MS, now))
    this.totals.forEach((total, i) => {
      total.text = Math.round(end.score[i] * counted)
    })
    this.drawSparks(now - end.start)
  }

  build (end) {
    this.root.removeChildren().forEach(child => child.destroy({ children: true }))
    const shade = this.root.addChild(new PIXI.Graphics())
    shade.beginFill(hex(COLORS.feltDark), 0.78).drawRect(0, 0, WIDTH, HEIGHT).endFill()

    const winner = end.winner ?? null
    // Wood plays without the bonuses, so its sheet has fewer rows.
    const rows = ROWS.filter(([bonus]) => bonus in end.breakdown[0])
    const height = PANEL.height + rows.length * ROW_HEIGHT + (end.reason ? REASON_HEIGHT : 0)

    // Centred on the felt, and scaled about its middle as it appears.
    this.sheet = this.root.addChild(new PIXI.Container())
    this.sheet.pivot.set(PANEL.width / 2, height / 2)
    this.sheet.position.set(FELT_CENTER_X, HEIGHT / 2 + CREST.radius / 3)
    const paper = this.sheet.addChild(new PIXI.Sprite(PIXI.Texture.from(paintSheet(PANEL.width, height))))
    paper.position.set(-SHEET_MARGIN, -SHEET_MARGIN)

    this.sparks = this.sheet.addChild(new PIXI.Graphics())
    this.crest(winner)

    let y = CREST.radius + 26
    const heading = this.write(winner === null ? 'The match is drawn' : 'Winner', PANEL.width / 2, y, 30, {
      fontFamily: DISPLAY_FONT, fontWeight: 'bold', fill: COLORS.goldDark, letterSpacing: 8
    }, 0.5)
    y += heading.height + 2
    const title = this.write(winner === null ? 'Draw' : this.players[winner].name, PANEL.width / 2, y, 70, {
      ...GILT, fontFamily: DISPLAY_FONT
    }, 0.5)
    fitText(title, PANEL.width - PADDING * 2)
    y += 86
    if (end.reason) {
      const loser = this.players[1 - winner].name
      const reason = this.write(`${loser} ${end.reason}`, PANEL.width / 2, y, 32, {
        fontFamily: BODY_FONT, fontWeight: '600', fontStyle: 'italic', fill: COLORS.tileClay
      }, 0.5)
      fitText(reason, PANEL.width - PADDING * 2)
      y += REASON_HEIGHT
    }
    y += 12

    const table = this.sheet.addChild(new PIXI.Graphics())
    const tableTop = y
    const tableBottom = tableTop + 60 + rows.length * ROW_HEIGHT + 96
    if (winner !== null) {
      // The winner's column is lit, like a ledger line picked out in gold.
      table.beginFill(hex(COLORS.gold), 0.22).lineStyle(2, hex(COLORS.goldMid), 0.7)
        .drawRoundedRect(COLUMNS[winner] - COLUMN_WIDTH + 30, tableTop - 6, COLUMN_WIDTH - 10, tableBottom - tableTop + 12, 10).endFill()
    }
    this.players.forEach((player, i) => {
      const name = this.write(player.name, COLUMNS[i], y + 14, 30, { fontFamily: DISPLAY_FONT, fontWeight: 'bold', fill: COLORS.inkBrown }, 1)
      fitText(name, COLUMN_WIDTH - 60)
      table.lineStyle(0).beginFill(player.color).drawCircle(COLUMNS[i] - name.width - 18, y + 14 + name.height / 2, 8).endFill()
    })
    y += 60
    this.rule(table, y, 3, 1)
    rows.forEach(([bonus, name], index) => {
      if (index % 2 === 1) {
        table.lineStyle(0).beginFill(hex(COLORS.parchmentShadow), 0.16).drawRect(PADDING, y, PANEL.width - PADDING * 2, ROW_HEIGHT).endFill()
      }
      this.write(name, PADDING + 14, y + 6, 33, { fontFamily: BODY_FONT, fontWeight: '600', fill: COLORS.inkBrown })
      end.breakdown.forEach((points, i) => this.write(points[bonus], COLUMNS[i], y + 6, 31, { fontWeight: 'bold', fill: COLORS.inkBrown }, 1))
      y += ROW_HEIGHT
      this.rule(table, y, 1, 0.35)
    })
    this.rule(table, y + 6, 3, 1)
    y += 22
    this.write('Total', PADDING + 14, y + 16, 40, { fontFamily: DISPLAY_FONT, fontWeight: 'bold', fill: COLORS.inkBrown })
    this.totals = end.score.map((score, i) => this.write(score, COLUMNS[i], y, 62, GILT, 1))
    this.winner = winner
  }

  /** A gold medallion over the top edge, holding the winner's avatar, or a star for a draw. */
  crest (winner) {
    const x = PANEL.width / 2
    const medal = this.sheet.addChild(new PIXI.Graphics())
    medal.beginFill(0x000000, 0.35).drawCircle(x + 3, 7, CREST.radius + 6).endFill()
    medal.beginFill(hex(COLORS.goldDark)).drawCircle(x, 0, CREST.radius + 6).endFill()
    medal.beginFill(hex(COLORS.goldMid)).drawCircle(x, 0, CREST.radius).endFill()
    medal.beginFill(hex(COLORS.woodDark)).drawCircle(x, 0, CREST.radius - 10).endFill()
    medal.lineStyle(2, hex(COLORS.gold), 0.9).drawCircle(x, 0, CREST.radius - 3)
    const player = winner === null ? null : this.players[winner]
    if (player && player.avatar) {
      medal.lineStyle(6, player.color).drawCircle(x, 0, CREST.avatar / 2 + 4)
      const avatar = this.sheet.addChild(new PIXI.Sprite(player.avatar))
      avatar.anchor.set(0.5)
      avatar.position.set(x, 0)
      avatar.width = avatar.height = CREST.avatar
      const mask = this.sheet.addChild(new PIXI.Graphics())
      mask.beginFill(0xffffff).drawCircle(x, 0, CREST.avatar / 2).endFill()
      avatar.mask = mask
    } else {
      const emblem = this.sheet.addChild(new PIXI.Graphics())
      const points = []
      const radius = CREST.radius - 26
      const inner = radius * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8)
      for (let i = 0; i < 16; i++) {
        const angle = i * Math.PI / 8
        const r = i % 2 === 0 ? radius : inner
        points.push(x + r * Math.cos(angle), r * Math.sin(angle))
      }
      emblem.beginFill(hex(COLORS.gold)).lineStyle(2, hex(COLORS.goldDark)).drawPolygon(points).endFill()
    }
  }

  /** Sparks rising around the winner's medallion, each on its own loop. */
  drawSparks (elapsed) {
    this.sparks.clear()
    if (this.winner === null) {
      return
    }
    const x = PANEL.width / 2
    for (let i = 0; i < SPARKS.count; i++) {
      const phase = (elapsed / SPARKS.periodMs + i / SPARKS.count) % 1
      const angle = Math.PI + (i / (SPARKS.count - 1)) * Math.PI
      const spread = CREST.radius + 10 + (i % 3) * 8
      const sx = x + Math.cos(angle) * spread + Math.sin((phase + i) * Math.PI * 2) * 6
      const sy = Math.sin(angle) * spread * 0.6 - phase * SPARKS.rise
      const alpha = Math.sin(phase * Math.PI)
      this.sparks.beginFill(SPARK_COLORS[i % SPARK_COLORS.length], alpha).drawCircle(sx, sy, 2.5 + (i % 3)).endFill()
    }
  }

  write (text, x, y, size, style = {}, anchorX = 0) {
    const line = this.sheet.addChild(label(String(text), size, style.fill || COLORS.ink, style))
    line.anchor.set(anchorX, 0)
    line.position.set(x, y)
    return line
  }

  rule (graphics, y, thickness, alpha) {
    graphics.lineStyle(0).beginFill(hex(COLORS.brassDark), alpha).drawRect(PADDING, y, PANEL.width - PADDING * 2, thickness).endFill()
  }
}

/** Room around the sheet for its shadow. */
const SHEET_MARGIN = 30

/** A carved mahogany frame with gilt edges and emerald corners, around aged parchment. */
function paintSheet (width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width + SHEET_MARGIN * 2
  canvas.height = height + SHEET_MARGIN * 2
  const ctx = canvas.getContext('2d')
  ctx.translate(SHEET_MARGIN, SHEET_MARGIN)
  const { frame } = PANEL

  const outer = roundedRect(0, 0, width, height, 18)
  raised(ctx, () => {
    ctx.fillStyle = COLORS.woodDark
    ctx.fill(outer)
  }, 26, 10)
  fillWood(ctx, outer, { x: 0, y: 0, w: width, h: height }, MAHOGANY)
  gild(ctx, outer, 4)

  const inner = roundedRect(frame, frame, width - frame * 2, height - frame * 2, 8)
  fillParchment(ctx, inner, { x: frame, y: frame, w: width - frame * 2, h: height - frame * 2 })
  gild(ctx, inner, 3)
  ctx.strokeStyle = 'rgba(122, 88, 33, 0.55)'
  ctx.lineWidth = 1.5
  ctx.stroke(roundedRect(frame + 10, frame + 10, width - (frame + 10) * 2, height - (frame + 10) * 2, 4))

  // Small eight-pointed stars at the inner corners, and emeralds set in the frame.
  ctx.fillStyle = 'rgba(197, 155, 67, 0.55)'
  for (const [cx, cy] of [[frame + 26, frame + 26], [width - frame - 26, frame + 26], [frame + 26, height - frame - 26], [width - frame - 26, height - frame - 26]]) {
    star(ctx, cx, cy, 11)
    ctx.fill()
  }
  for (const [cx, cy] of [[frame / 2, frame / 2], [width - frame / 2, frame / 2], [frame / 2, height - frame / 2], [width - frame / 2, height - frame / 2]]) {
    gem(ctx, cx, cy, 11, COLORS.emerald)
  }
  return canvas
}

function roundedRect (x, y, w, h, r) {
  const path = new Path2D()
  path.moveTo(x + r, y)
  path.arcTo(x + w, y, x + w, y + h, r)
  path.arcTo(x + w, y + h, x, y + h, r)
  path.arcTo(x, y + h, x, y, r)
  path.arcTo(x, y, x + w, y, r)
  path.closePath()
  return path
}
