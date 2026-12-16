import { HEIGHT } from '../core/constants.js'
import { bell, easeOut } from '../core/transitions.js'
import { lerp, unlerp } from '../core/utils.js'
import { createCardTextures } from './cardArt.js'
import { EndPanel } from './EndPanel.js'
import { BODY_FONT, DISPLAY_FONT, fontsReady } from './fonts.js'
import {
  CARD, COLORS, DEALS_PER_DECK, DECK_PANEL, DECK_POSITION, FELT_CENTER_X, MEDALLION, NAME_PLANK, PILE_X, RANKS, RIBBON, SCORE_BOX, SCORE_X,
  badgeY, handY, hex, poseOf
} from './layout.js'
import { spectator } from './spectator.js'
import { fitText, label } from './text.js'
import { buildTimeline } from './timeline.js'
import { createPlankTexture, createTableTexture } from './zellige.js'

const CARD_COUNT = 40
const DECK_LAYERS = 4
const CARDS_PER_LAYER = 10
const BADGE_FADE_MS = 160
const BADGE_RISE = 22
/** Calls worth this much are shown larger, on the colour of the player. */
const BIG_CALL_POINTS = 5
const BIG_CALL_SCALE = 1.35
const LIGHT_FADE_MS = 90
const LIGHT_LIFT = 10
/** How much a card grows halfway through a move, as if lifted off the felt. */
const MOVE_LIFT = 0.08
const SCORE_POP_MS = 450
const SCORE_POP = 0.3
/** The points just scored float up beside the score, then fade. */
const GAIN = { ms: 1100, rise: 36 }
/** The card a b'wahed would capture is framed in the colour of the player who laid it. */
const LAID = { pad: 7 }
const TOOLTIP = { pad: 14, gap: 14 }
const RANK_NAMES = { 10: 'Sota', 11: 'Caballo', 12: 'Rey' }
const SUIT_NAMES = { DHAB: 'coins', COPAS: 'cups', SBADA: 'swords', KHAL: 'clubs' }
const AVATAR_SIZE = 112
const NAME_WIDTH = NAME_PLANK.right - NAME_PLANK.left - 64
/** Player messages sit in a parchment bubble whose tail points at the speaker's nameplate. */
const BUBBLE = { textWidth: 460, padX: 20, padY: 10, radius: 12, gap: 26, tail: 16, tailX: 40 }
/** A player's cards won above this count score at the end of the deck. */
const MAJORITY = CARD_COUNT / 2
const BANNER = { width: 860, height: 200, tallHeight: 270, fadeMs: 220, rise: 26 }

const gold = hex(COLORS.gold)
const ink = hex(COLORS.ink)
const paper = hex(COLORS.paper)
const woodDark = hex(COLORS.woodDark)

/** Engraved type: small capitals, spaced, with a dark shadow cut under them. */
const ENGRAVED = {
  fontFamily: DISPLAY_FONT,
  fontWeight: 'bold',
  letterSpacing: 1,
  dropShadow: true,
  dropShadowColor: '#140a03',
  dropShadowAlpha: 0.8,
  dropShadowBlur: 3,
  dropShadowDistance: 2
}
/** Embossed gold numerals for the scores and counts. */
const GILT = {
  fontWeight: 'bold',
  fill: ['#fce39c', '#b88428'],
  stroke: '#5a3d12',
  strokeThickness: 2,
  dropShadow: true,
  dropShadowColor: '#000000',
  dropShadowAlpha: 0.85,
  dropShadowAngle: Math.PI / 2,
  dropShadowBlur: 4,
  dropShadowDistance: 3
}
/** Rising sparks around a lit card: how many, how far they rise, and how long one takes. */
const EMBERS = { count: 10, rise: 46, periodMs: 900 }
const EMBER_COLORS = [0xfff2b2, 0xffc857, 0xf58a1f]

export class RondaModule {
  static get moduleName () {
    return 'ronda'
  }

  constructor () {
    this.stepsByFrame = []
    this.frames = null
    this.current = null
    spectator.onChange(() => this.draw())
  }

  handleGlobalData (players) {
    this.players = players
  }

  handleFrameData (frameInfo, steps) {
    this.stepsByFrame.push(steps || [])
    return { index: this.stepsByFrame.length - 1 }
  }

  reinitScene (container) {
    // Hands are worked out from later frames, so this waits until all of them have arrived.
    this.frames = this.frames || buildTimeline(this.stepsByFrame)
    this.textures = this.textures || createCardTextures()

    this.tableTexture = this.tableTexture || createTableTexture(this.players.length)
    container.addChild(new PIXI.Sprite(this.tableTexture))
    this.deck = this.createDeck(container)
    this.plates = this.players.map(player => this.createPlate(container, player))

    this.cardLayer = new PIXI.Container()
    this.cardLayer.sortableChildren = true
    container.addChild(this.cardLayer)
    this.sprites = Array.from({ length: CARD_COUNT }, () => {
      const sprite = new PIXI.Sprite(this.textures.back)
      sprite.anchor.set(0.5)
      return this.cardLayer.addChild(sprite)
    })
    // At most every rank at once, plus the card played, which lies over the one it wins.
    this.outlines = Array.from({ length: RANKS.length + 1 }, () => {
      const outline = new PIXI.Sprite(this.textures.outline)
      outline.anchor.set(0.5)
      return this.cardLayer.addChild(outline)
    })
    this.embers = this.cardLayer.addChild(new PIXI.Graphics())
    this.embers.zIndex = 5000
    this.laidMark = this.cardLayer.addChild(new PIXI.Graphics())
    this.sprites.forEach(sprite => this.makeHoverable(sprite))

    this.badges = this.players.map(player => this.createBadge(container, player.index))
    this.banner = this.createBanner(container)
    this.endPanel = new EndPanel(container, this.players)
    this.tooltip = this.createTooltip(container)
    this.hovered = null
    this.draw()
    this.redrawWhenFontsLoad(container)
  }

  /** Text drawn before the fonts finish loading uses the fallback face, so the scene is built once more. */
  redrawWhenFontsLoad (container) {
    this.container = container
    if (this.fontsLoaded || this.waitingForFonts) {
      return
    }
    this.waitingForFonts = true
    fontsReady.then(() => {
      this.fontsLoaded = true
      const latest = this.container
      if (latest && !latest.destroyed) {
        latest.removeChildren().forEach(child => child.destroy({ children: true }))
        this.reinitScene(latest)
      }
    })
  }

  createDeck (container) {
    const { x, y } = DECK_POSITION
    const layers = Array.from({ length: DECK_LAYERS }, (_, i) => {
      const sprite = new PIXI.Sprite(this.textures.back)
      sprite.anchor.set(0.5)
      sprite.position.set(x - i * 2, y - i * 2)
      return container.addChild(sprite)
    })
    // Cut into the brass: dark letters with a lit lower edge.
    const engraved = {
      fontFamily: DISPLAY_FONT,
      fontWeight: 'bold',
      align: 'center',
      lineHeight: 34,
      dropShadow: true,
      dropShadowColor: '#fbe7b0',
      dropShadowAlpha: 0.7,
      dropShadowAngle: Math.PI / 2,
      dropShadowBlur: 0,
      dropShadowDistance: 1.5
    }
    const remaining = container.addChild(label('', 31, COLORS.inkBrown, engraved))
    remaining.anchor.set(0.5)
    remaining.position.set(x, (DECK_PANEL.recessBottom + DECK_PANEL.bottom) / 2)
    const deal = container.addChild(label('', 23, COLORS.inkBrown, engraved))
    deal.anchor.set(0.5)
    deal.position.set(x, (DECK_PANEL.top + DECK_PANEL.recessTop) / 2)
    return { layers, remaining, deal }
  }

  createPlate (container, player) {
    const y = handY(player.index)
    const centerX = MEDALLION.x

    const glow = container.addChild(this.createPlankGlow(y))
    const turn = container.addChild(new PIXI.Graphics())
    turn.beginFill(gold, 0.22).drawCircle(centerX, y, MEDALLION.radius + 10).endFill()
    turn.lineStyle(4, gold).drawCircle(centerX, y, MEDALLION.radius + 6)
    const ring = container.addChild(new PIXI.Graphics())
    ring.lineStyle(5, player.color).drawCircle(centerX, y, AVATAR_SIZE / 2 + 3)
    if (player.avatar) {
      const avatar = container.addChild(new PIXI.Sprite(player.avatar))
      avatar.anchor.set(0.5)
      avatar.position.set(centerX, y)
      avatar.width = avatar.height = AVATAR_SIZE
      const mask = container.addChild(new PIXI.Graphics())
      mask.beginFill(0xffffff).drawCircle(centerX, y, AVATAR_SIZE / 2).endFill()
      avatar.mask = mask
    }

    const textX = MEDALLION.x + MEDALLION.radius + 18
    const name = container.addChild(label(player.name, 44, COLORS.ivory, { ...ENGRAVED, dropShadowAlpha: 0.9, dropShadowBlur: 2 }))
    name.anchor.set(0, 0.5)
    name.position.set(textX, y)
    fitText(name, NAME_WIDTH)

    const message = this.createBubble(container, player.index, textX, y)

    const score = container.addChild(label('0', 124, COLORS.gold, GILT))
    score.anchor.set(0.5)
    score.position.set(SCORE_X, y)
    const gain = container.addChild(label('', 52, COLORS.gold, GILT))
    gain.anchor.set(0, 0.5)
    gain.visible = false

    const boxCentre = (SCORE_BOX.left - 14 + SCORE_BOX.right) / 2
    const captured = container.addChild(label('', 66, COLORS.gold, GILT))
    captured.anchor.set(0.5)
    captured.position.set(boxCentre, y + (SCORE_BOX.top + SCORE_BOX.bottom) / 2 + 2)
    const bonus = container.addChild(label('', 34, COLORS.gold, GILT))
    bonus.anchor.set(0, 0.5)
    bonus.y = captured.y + 4
    const caption = container.addChild(label('cards won', 26, COLORS.inkBrown, { fontFamily: DISPLAY_FONT, fontWeight: 'bold', letterSpacing: 1 }))
    caption.anchor.set(0.5)
    caption.position.set((RIBBON.left + RIBBON.right) / 2, y + (RIBBON.top + RIBBON.bottom) / 2 + 1)
    fitText(caption, RIBBON.right - RIBBON.left - 80)
    return { message, name, score, gain, captured, bonus, turn, glow, y }
  }

  /** Toward the middle of the table: above the plank for the bottom seat, below it for the top one. */
  createBubble (container, seat, x, plankY) {
    const below = seat === 0 ? -1 : 1
    const bubble = container.addChild(new PIXI.Container())
    bubble.position.set(x, plankY + below * (NAME_PLANK.height / 2 + BUBBLE.gap))
    bubble.below = below
    bubble.paper = bubble.addChild(new PIXI.Graphics())
    bubble.text = bubble.addChild(label('', 40, COLORS.inkBrown, {
      fontFamily: BODY_FONT, fontStyle: 'italic', fontWeight: '600', wordWrap: true, wordWrapWidth: BUBBLE.textWidth, breakWords: true, lineHeight: 40
    }))
    bubble.text.anchor.set(0, seat === 0 ? 1 : 0)
    bubble.text.position.set(BUBBLE.padX, below * BUBBLE.padY)
    bubble.shown = null
    bubble.visible = false
    return bubble
  }

  /** Redraws the bubble only when its text changes. */
  showMessage (bubble, text) {
    bubble.visible = text !== ''
    if (text === bubble.shown) {
      return
    }
    bubble.shown = text
    bubble.text.text = text
    // Italic letters lean past the measured width.
    const width = bubble.text.width + BUBBLE.padX * 2 + 8
    const height = bubble.text.height + BUBBLE.padY * 2
    // The box grows away from the plank; the tail stays on the plank's side.
    const top = bubble.below < 0 ? -height : 0
    // The tail's base sits just inside the box so that it covers the border there.
    const base = bubble.below * 2
    const tip = -bubble.below * BUBBLE.tail
    const paper = bubble.paper.clear()
    paper.beginFill(0x000000, 0.35).drawRoundedRect(3, top + 5, width, height, BUBBLE.radius).endFill()
    paper.lineStyle(3, hex(COLORS.goldMid))
    paper.beginFill(hex(COLORS.parchment))
    paper.drawRoundedRect(0, top, width, height, BUBBLE.radius)
    paper.endFill()
    paper.lineStyle(0)
    paper.beginFill(hex(COLORS.parchment))
    paper.drawPolygon([BUBBLE.tailX - 11, base, BUBBLE.tailX + 11, base, BUBBLE.tailX - 4, tip])
    paper.endFill()
    paper.lineStyle(3, hex(COLORS.goldMid))
    paper.moveTo(BUBBLE.tailX - 11, 0).lineTo(BUBBLE.tailX - 4, tip).lineTo(BUBBLE.tailX + 11, 0)
  }

  createBadge (container, player) {
    const badge = container.addChild(new PIXI.Container())
    badge.position.set(FELT_CENTER_X, badgeY(player))
    badge.plate = badge.addChild(new PIXI.Graphics())
    badge.label = badge.addChild(label('', 48, 0xffffff, { fontFamily: DISPLAY_FONT, fontWeight: 'bold' }))
    badge.label.anchor.set(0.5)
    badge.color = this.players[player].color
    badge.visible = false
    return badge
  }

  createBanner (container) {
    const banner = container.addChild(new PIXI.Container())
    banner.position.set(FELT_CENTER_X, HEIGHT / 2)
    banner.plank = banner.addChild(new PIXI.Sprite(createPlankTexture(BANNER.width, BANNER.height)))
    banner.plank.anchor.set(0.5)
    banner.tallPlank = banner.addChild(new PIXI.Sprite(createPlankTexture(BANNER.width, BANNER.tallHeight)))
    banner.tallPlank.anchor.set(0.5)
    banner.title = banner.addChild(label('', 72, COLORS.gold, { ...GILT, fontFamily: DISPLAY_FONT }))
    banner.title.anchor.set(0.5, 1)
    banner.title.y = 14
    banner.rule = banner.addChild(label('', 38, COLORS.ivory, { fontFamily: BODY_FONT, fontWeight: '600', fontStyle: 'italic' }))
    banner.rule.anchor.set(0.5, 0)
    banner.summary = banner.addChild(label('', 30, COLORS.gold, { fontWeight: 'bold' }))
    banner.summary.anchor.set(0.5, 0)
    banner.visible = false
    return banner
  }

  /** Opens each deck of a longer match: which deck it is, and what carries over. */
  drawBanner (active, now) {
    this.banner.visible = active !== null && now >= active.start && now < active.end
    if (!this.banner.visible) {
      return
    }
    this.banner.title.text = `Deck ${active.number} of ${active.of}`
    this.banner.rule.text = active.number === 1
      ? `Most points after ${active.of} decks wins`
      : 'New table, the points carry over'
    // From the second deck on, how the deck before went for each player.
    const summary = active.summary
    this.banner.plank.visible = !summary
    this.banner.tallPlank.visible = Boolean(summary)
    this.banner.title.y = summary ? -18 : 14
    this.banner.rule.y = summary ? -4 : 28
    this.banner.summary.visible = Boolean(summary)
    if (summary) {
      const lines = summary.map(({ cards, points }, player) =>
        `${this.players[player].name}: ${cards} cards, ${points === 1 ? '1 point' : points + ' points'}`)
      this.banner.summary.text = `Deck ${active.number - 1} result\n${lines.join('    ')}`
      this.banner.summary.style.align = 'center'
      this.banner.summary.y = 46
      this.banner.summary.scale.set(1)
      this.banner.summary.scale.set(Math.min(1, (BANNER.width - 80) / this.banner.summary.width))
    }
    const appeared = unlerp(active.start, active.start + BANNER.fadeMs, now)
    const leaving = unlerp(active.end - BANNER.fadeMs, active.end, now)
    this.banner.alpha = easeOut(appeared) * (1 - leaving)
    this.banner.y = HEIGHT / 2 + (1 - easeOut(appeared)) * BANNER.rise
  }

  updateScene (previous, current, progress) {
    const frame = this.frames[current.index]
    // The first frame has no duration: it is the bare table, before anything is dealt.
    this.current = { frame, now: progress * frame.duration }
    this.draw()
  }

  draw () {
    if (!this.current || !this.cardLayer || this.cardLayer.destroyed) {
      return
    }
    const { frame, now } = this.current
    const hud = frame.hud.filter(entry => entry.at <= now).pop()
    this.drawDeck(hud)
    const piles = this.drawCards(frame, now)
    this.plates.forEach((plate, player) => {
      plate.score.text = hud.score[player]
      const change = this.lastScoreChange(frame, player, now)
      plate.score.scale.set(1 + SCORE_POP * (change ? 1 - easeOut(unlerp(change.at, change.at + SCORE_POP_MS, now)) : 0))
      this.drawGain(plate, change, now)
      plate.captured.text = piles[player]
      plate.bonus.text = piles[player] > MAJORITY ? `+${piles[player] - MAJORITY}` : ''
      plate.bonus.x = plate.captured.x + plate.captured.width / 2 + 6
      this.showMessage(plate.message, frame.messages[player] || '')
      const toPlay = frame.player === player && !(frame.end && now >= frame.end.start)
      plate.turn.visible = toPlay
      plate.glow.visible = toPlay
      plate.name.tint = toPlay ? 0xffe08a : 0xffffff
    })
    this.drawLaid(frame, now)
    this.drawTooltip()
    this.drawBadges(frame, now)
    this.drawBanner(frame.banner, now)
    this.endPanel.draw(frame.end, now)
  }

  /** The player's last score change in this frame, up to now: when, and by how much. */
  lastScoreChange (frame, player, now) {
    const index = frame.hud.findLastIndex((entry, i) => i > 0 && entry.at <= now && entry.score[player] !== frame.hud[i - 1].score[player])
    return index < 0 ? null : { at: frame.hud[index].at, points: frame.hud[index].score[player] - frame.hud[index - 1].score[player] }
  }

  drawGain (plate, change, now) {
    const age = change ? unlerp(change.at, change.at + GAIN.ms, now) : 1
    plate.gain.visible = age < 1
    if (!plate.gain.visible) {
      return
    }
    plate.gain.text = `+${change.points}`
    plate.gain.alpha = 1 - age * age
    plate.gain.position.set(plate.score.x + plate.score.width / 2 + 14, plate.y - 18 - easeOut(age) * GAIN.rise)
  }

  /** Follows the nameplate's outline, from behind the medallion to the tip. */
  createPlankGlow (y) {
    const { right, height, tip } = NAME_PLANK
    const start = MEDALLION.x + MEDALLION.radius - 4
    const top = y - height / 2 - 6
    const bottom = y + height / 2 + 6
    const glow = new PIXI.Graphics()
    for (const [width, color, alpha] of [[16, gold, 0.16], [7, gold, 0.42], [2.5, 0xfff2b2, 0.95]]) {
      glow.lineStyle(width, color, alpha)
      glow.moveTo(start, top).lineTo(right + 2, top).lineTo(right + tip + 9, y).lineTo(right + 2, bottom).lineTo(start, bottom)
    }
    glow.visible = false
    return glow
  }

  /** Frames the card the last player laid, which the next player can take for a b'wahed. */
  drawLaid (frame, now) {
    const outline = this.laidMark
    const active = frame.laid.find(mark => now >= mark.start && now < mark.end)
    const sprite = active && this.sprites.find(candidate => candidate.visible && candidate.card === active.card && !candidate.moving)
    outline.visible = Boolean(sprite)
    if (!sprite) {
      return
    }
    const color = this.players[active.player].color
    const width = CARD.width + LAID.pad * 2
    const height = CARD.height + LAID.pad * 2
    outline.clear()
      .lineStyle(6, color, 0.95).drawRoundedRect(-width / 2, -height / 2, width, height, 12)
      .lineStyle(2, gold, 1).drawRoundedRect(-width / 2 + 5, -height / 2 + 5, width - 10, height - 10, 9)
    outline.position.copyFrom(sprite.position)
    outline.rotation = sprite.rotation
    outline.zIndex = sprite.zIndex - 0.4
  }

  makeHoverable (sprite) {
    sprite.interactive = true
    sprite.on('pointerover', () => {
      this.hovered = sprite
      this.drawTooltip()
    })
    sprite.on('pointerout', () => {
      if (this.hovered === sprite) {
        this.hovered = null
        this.drawTooltip()
      }
    })
  }

  createTooltip (container) {
    const tooltip = container.addChild(new PIXI.Container())
    tooltip.plate = tooltip.addChild(new PIXI.Graphics())
    tooltip.title = tooltip.addChild(label('', 32, COLORS.inkBrown, { fontFamily: DISPLAY_FONT, fontWeight: 'bold' }))
    tooltip.detail = tooltip.addChild(label('', 32, COLORS.inkBrown, { fontFamily: BODY_FONT, fontWeight: '600', fontStyle: 'italic' }))
    tooltip.shown = null
    tooltip.visible = false
    return tooltip
  }

  /** The name of the face-up card under the pointer, as the protocol spells it and in words. */
  drawTooltip () {
    const tooltip = this.tooltip
    if (!tooltip || tooltip.destroyed) {
      return
    }
    const sprite = this.hovered
    tooltip.visible = Boolean(sprite && sprite.visible && sprite.card)
    if (!tooltip.visible) {
      return
    }
    if (tooltip.shown !== sprite.card) {
      tooltip.shown = sprite.card
      const [rank, suit] = sprite.card.split('_')
      tooltip.title.text = `${rank} ${suit}`
      tooltip.detail.text = `${RANK_NAMES[rank] ? RANK_NAMES[rank] + ', ' : ''}${rank} of ${SUIT_NAMES[suit]}`
      const width = Math.max(tooltip.title.width, tooltip.detail.width) + TOOLTIP.pad * 2
      const height = tooltip.title.height + tooltip.detail.height + TOOLTIP.pad * 2
      tooltip.title.position.set(TOOLTIP.pad - width / 2, TOOLTIP.pad - height / 2)
      tooltip.detail.position.set(TOOLTIP.pad - width / 2, tooltip.title.y + tooltip.title.height)
      tooltip.plate.clear()
        .beginFill(0x000000, 0.35).drawRoundedRect(-width / 2 + 3, -height / 2 + 5, width, height, 10).endFill()
        .beginFill(paper).lineStyle(3, hex(COLORS.goldMid)).drawRoundedRect(-width / 2, -height / 2, width, height, 10).endFill()
      tooltip.boxHeight = height
    }
    // Under the cards of the top hand, over every other card.
    const below = sprite.y < HEIGHT * 0.3
    const offset = CARD.height / 2 + TOOLTIP.gap + tooltip.boxHeight / 2
    tooltip.position.set(sprite.x, sprite.y + (below ? offset : -offset))
  }

  drawDeck (hud) {
    this.deck.layers.forEach((layer, i) => {
      layer.visible = hud.deck > i * CARDS_PER_LAYER
    })
    this.deck.remaining.text = `${hud.deck} left`
    const deal = hud.deal > 0 ? `Deal ${hud.deal} of ${DEALS_PER_DECK}` : ''
    this.deck.deal.text = hud.deckCount > 1 ? `Deck ${hud.deckNumber} of ${hud.deckCount}\n${deal}` : deal
  }

  /** Returns how many cards each player has won at this point. */
  drawCards (frame, now) {
    const places = new Map(frame.before)
    const moving = new Map()
    for (const move of frame.moves) {
      if (now < move.start) {
        continue
      }
      if (move.to) {
        places.set(move.card, move.to)
      } else {
        places.delete(move.card)
      }
      if (now < move.end) {
        moving.set(move.card, move)
      } else {
        moving.delete(move.card)
      }
    }

    const lights = frame.lights.filter(light => now >= light.start && now < light.end)
    this.outlines.forEach(outline => { outline.visible = false })
    this.embers.clear()

    const piles = [0, 0]
    const entries = [...places]
    this.sprites.forEach((sprite, i) => {
      sprite.visible = i < entries.length
      if (!sprite.visible) {
        return
      }
      const [card, place] = entries[i]
      const move = moving.get(card)
      if (move) {
        this.placeMovingCard(sprite, card, move, now)
      } else {
        this.placeCard(sprite, card, poseOf(place), this.isFaceUp(place))
        const index = lights.findIndex(light => light.card === card)
        if (index >= 0) {
          this.lightCard(sprite, this.outlines[index], lights[index], now)
        }
      }
      if (place.zone === 'pile' && !move) {
        piles[place.player]++
      }
    })
    return piles
  }

  isFaceUp (place) {
    return place.faceUp || (place.zone === 'hand' && (spectator.enabled || this.players[place.player].isMe))
  }

  placeCard (sprite, card, pose, faceUp) {
    sprite.texture = (faceUp && this.textures[card]) || this.textures.back
    sprite.card = faceUp && this.textures[card] ? card : null
    sprite.moving = false
    sprite.position.set(pose.x, pose.y)
    sprite.rotation = pose.rotation
    sprite.zIndex = pose.z
    sprite.scale.set(1)
  }

  lightCard (sprite, outline, light, now) {
    const strength = easeOut(unlerp(light.start, light.start + LIGHT_FADE_MS, now))
    sprite.y -= LIGHT_LIFT * strength
    outline.visible = true
    outline.alpha = strength
    outline.position.copyFrom(sprite.position)
    outline.rotation = sprite.rotation
    outline.zIndex = sprite.zIndex - 0.5
    this.drawEmbers(sprite, strength, now - light.start)
  }

  /** Golden sparks rising from the edges of a lit card, each on its own loop. */
  drawEmbers (sprite, strength, elapsed) {
    for (let i = 0; i < EMBERS.count; i++) {
      const phase = (elapsed / EMBERS.periodMs + i / EMBERS.count) % 1
      const side = i % 2 === 0 ? -1 : 1
      const x = sprite.x + side * (CARD.width / 2 + 2 - ((i * 7) % 5) * 3) + Math.sin((phase + i) * Math.PI * 2) * 4
      const y = sprite.y + CARD.height / 2 - ((i * 53) % CARD.height) - phase * EMBERS.rise
      const alpha = strength * Math.sin(phase * Math.PI)
      this.embers.beginFill(EMBER_COLORS[i % EMBER_COLORS.length], alpha).drawCircle(x, y, 2 + (i % 3)).endFill()
    }
  }

  placeMovingCard (sprite, card, move, now) {
    const time = unlerp(move.start, move.end, now)
    const progress = easeOut(time)
    const turned = unlerp(move.flip[0], move.flip[1], time)
    const from = poseOf(move.from)
    const to = poseOf(move.to)
    const wasUp = this.isFaceUp(move.from)
    const willBeUp = this.isFaceUp(move.to)
    const pose = {
      x: lerp(from.x, to.x, progress),
      y: lerp(from.y, to.y, progress),
      rotation: lerp(from.rotation, to.rotation, progress),
      z: 1000 + to.z
    }
    this.placeCard(sprite, card, pose, turned < 0.5 ? wasUp : willBeUp)
    sprite.moving = true
    sprite.scale.set(1 + MOVE_LIFT * bell(time))
    if (wasUp !== willBeUp) {
      sprite.scale.x *= Math.abs(Math.cos(turned * Math.PI))
    }
  }

  drawBadges (frame, now) {
    this.badges.forEach((badge, player) => {
      const active = frame.badges.find(entry => entry.player === player && now >= entry.start && now < entry.end)
      badge.visible = active !== undefined
      if (!active) {
        return
      }
      if (badge.label.text !== active.text) {
        const big = active.points >= BIG_CALL_POINTS
        badge.label.text = active.text
        badge.label.tint = big ? ink : paper
        badge.scale.set(big ? BIG_CALL_SCALE : 1)
        const width = badge.label.width + 72
        badge.plate.clear()
          .beginFill(big ? badge.color : woodDark, big ? 1 : 0.96).lineStyle(6, gold).drawRoundedRect(-width / 2, -42, width, 84, 8).endFill()
          .lineStyle(2, badge.color).drawRoundedRect(-width / 2 + 7, -35, width - 14, 70, 5)
      }
      const appeared = unlerp(active.start, active.start + BADGE_FADE_MS, now)
      const leaving = unlerp(active.end - BADGE_FADE_MS, active.end, now)
      badge.alpha = appeared * (1 - leaving)
      badge.y = badgeY(player) + (1 - easeOut(appeared)) * BADGE_RISE
    })
  }
}
