import { HAND_SIZE, RANKS, SUITS } from './layout.js'

const DEAL_STAGGER = 60
const TAKE_STAGGER = 45
/** Cards won from the table light up one rank after the other before they leave. */
const LIGHT_MS = 420
const LIGHT_STAGGER = 110
/** The last rank of a long chain still shows lit this long before the cards leave. */
const LIGHT_MIN_MS = 150

/** Part of a move during which a card turns over: early when played, on arrival when won. */
const FLIP_EARLY = [0, 0.5]
const FLIP_ON_ARRIVAL = [0.4, 0.9]
const REVEAL_MS = 250

const rankSlot = card => RANKS.indexOf(parseInt(card))
const suitIndex = card => SUITS.indexOf(card.split('_')[1])
const byRankThenSuit = (a, b) => rankSlot(a) - rankSlot(b) || suitIndex(a) - suitIndex(b)

/**
 * Turns the steps sent by ReplayFeed.java into frames that can be drawn at any point in time.
 *
 * Each frame holds where the cards were when it started and the moves that follow. Nothing is animated
 * incrementally, so the replay can be scrubbed in both directions.
 */
export function buildTimeline (stepsByFrame) {
  const cards = new Map()
  const hud = { score: [0, 0], deck: 40, deckNumber: 0, deckCount: 1, deal: 0 }
  // The card the last player laid without capturing: the one a b'wahed would take. It can stay marked across frames.
  let laid = null
  let deckStartScore = [0, 0]

  return stepsByFrame.map((steps, frameIndex) => {
    const frame = {
      duration: steps.reduce((total, step) => total + step.ms, 0),
      before: new Map(cards),
      moves: [],
      hud: [{ at: 0, ...hud }],
      lights: [],
      badges: [],
      banner: null,
      laid: [],
      messages: [],
      player: null,
      end: null
    }

    let now = 0
    if (laid) {
      laid = { ...laid, start: 0, end: Infinity }
      frame.laid.push(laid)
    }
    const unmark = () => {
      if (laid) {
        laid.end = Math.max(laid.start, now)
      }
      laid = null
    }
    const move = (card, to, start, end, flip = FLIP_EARLY) => {
      frame.moves.push({ card, from: cards.get(card), to, start, end, flip })
      cards.set(card, to)
    }
    const updateHud = patch => {
      Object.assign(hud, patch)
      frame.hud.push({ at: now, ...hud })
    }
    // A new deck starts on a bare table, with no cards won.
    const clearTable = () => {
      for (const card of cards.keys()) {
        frame.moves.push({ card, from: cards.get(card), to: null, start: now, end: now })
      }
      cards.clear()
    }

    steps.forEach((step, stepIndex) => {
      const end = now + step.ms
      switch (step.kind) {
        case 'TITLE': {
          unmark()
          const summary = step.number > 1 ? [0, 1].map(player => ({
            cards: [...cards.values()].filter(place => place.zone === 'pile' && place.player === player).length,
            points: hud.score[player] - deckStartScore[player]
          })) : null
          deckStartScore = [...hud.score]
          clearTable()
          updateHud({ deck: 40, deckNumber: step.number, deckCount: step.of, deal: 0 })
          frame.banner = { number: step.number, of: step.of, summary, start: now, end }
          break
        }

        case 'DECK':
          unmark()
          clearTable()
          updateHud({ deck: step.deck, deckNumber: step.number, deckCount: step.of, deal: 0 })
          step.cards.forEach((card, i) => {
            cards.set(card, { zone: 'deck' })
            move(card, { zone: 'table', slot: rankSlot(card), faceUp: true }, now + i * DEAL_STAGGER, end - (3 - i) * DEAL_STAGGER)
          })
          break

        case 'DEAL': {
          // The first card of a deal never scores on the last card of the deal before.
          unmark()
          updateHud({ deck: step.deck, deal: step.number })
          const hands = [0, 1].map(player => findHand(stepsByFrame, frameIndex, stepIndex, player))
          for (let i = 0; i < HAND_SIZE * 2; i++) {
            const player = i % 2
            const slot = Math.floor(i / 2)
            const card = hands[player][slot]
            cards.set(card, { zone: 'deck' })
            move(card, { zone: 'hand', player, slot, faceUp: false }, now + i * DEAL_STAGGER, end - (5 - i) * DEAL_STAGGER)
          }
          break
        }

        case 'BADGE':
          (step.cards || []).forEach(card => move(card, { ...cards.get(card), faceUp: true }, now, now + REVEAL_MS))
          updateHud({ score: step.score })
          frame.badges.push({ player: step.player, text: step.text, points: step.points, start: now, end })
          break

        case 'PLAY': {
          const slot = rankSlot(step.card)
          const onTop = [...cards.values()].some(place => place.zone === 'table' && place.slot === slot)
          move(step.card, { zone: 'table', slot, onTop, faceUp: true }, now, end - 100)
          unmark()
          const later = steps.slice(stepIndex + 1)
          const captures = later.some(next => next.kind === 'TAKE' && next.cards.includes(step.card))
          if (!captures) {
            laid = { card: step.card, player: step.player, start: end - 100, end: Infinity }
            frame.laid.push(laid)
          }
          frame.player = step.player
          if (step.text) {
            frame.messages[step.player] = step.text
          }
          break
        }

        case 'TAKE': {
          if (laid && step.cards.includes(laid.card)) {
            unmark()
          }
          const pile = [...cards.values()].filter(place => place.zone === 'pile' && place.player === step.player).length
          const last = step.cards.length - 1
          const slots = [...new Set(step.cards.map(rankSlot))].sort((a, b) => a - b)
          const stagger = Math.min(LIGHT_STAGGER, (LIGHT_MS - LIGHT_MIN_MS) / Math.max(1, slots.length - 1))
          step.cards.forEach((card, i) => {
            const start = now + LIGHT_MS + i * TAKE_STAGGER
            if (cards.get(card).zone === 'table') {
              frame.lights.push({ card, player: step.player, start: now + slots.indexOf(rankSlot(card)) * stagger, end: start })
            }
            move(card, { zone: 'pile', player: step.player, slot: pile + i, faceUp: false }, start, end - (last - i) * TAKE_STAGGER, FLIP_ON_ARRIVAL)
          })
          break
        }

        case 'END':
          frame.end = { winner: step.player, reason: step.text, score: step.score, breakdown: step.breakdown, start: now, end }
          break
      }
      now = end
    })
    return frame
  })
}

/**
 * The server never sends a hidden hand. Every card is played sooner or later, though, so the rest of the replay
 * tells what the hand was. Cards left over when a match stops early stay unknown.
 */
function findHand (stepsByFrame, frameIndex, stepIndex, player) {
  const hand = new Set()
  for (let f = frameIndex; f < stepsByFrame.length; f++) {
    const steps = f === frameIndex ? stepsByFrame[f].slice(stepIndex + 1) : stepsByFrame[f]
    if (f > frameIndex && steps.some(step => step.kind === 'DEAL')) {
      break
    }
    for (const step of steps) {
      if (step.player === player && step.kind === 'PLAY') {
        hand.add(step.card)
      } else if (step.player === player && step.kind === 'BADGE' && step.cards) {
        step.cards.forEach(card => hand.add(card))
      }
    }
  }
  const known = [...hand].sort(byRankThenSuit)
  while (known.length < HAND_SIZE) {
    known.push(`unknown_${frameIndex}_${player}_${known.length}`)
  }
  return known
}
