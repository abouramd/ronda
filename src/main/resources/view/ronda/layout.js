import { HEIGHT, WIDTH } from '../core/constants.js'

export const RANKS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12]
export const SUITS = ['DHAB', 'COPAS', 'SBADA', 'KHAL']
export const HAND_SIZE = 3
export const DEALS_PER_DECK = 6

/** Carved wood outside, a band of mosaic inside it: the felt starts at FRAME. */
export const WOOD_RIM = 34
export const FRAME = 64
export const CARD = { width: 132, height: 204 }

export const COLORS = {
  felt: '#1e5638',
  feltMid: '#16442b',
  feltDark: '#0d2b1b',
  ink: '#2b1d12',
  paper: '#f4ead3',
  brass: '#c59b43',
  brassDark: '#7a5821',
  gold: '#f4d06f',
  goldMid: '#c59b43',
  goldDark: '#7a5821',
  ivory: '#f5e6c8',
  woodDark: '#2c1810',
  woodMid: '#4a2a18',
  woodLight: '#6e4127',
  bronzeDark: '#3a2b1c',
  emerald: '#2ea876',
  parchment: '#f3e9d2',
  parchmentMid: '#e2d1ae',
  parchmentShadow: '#b8a074',
  inkBrown: '#2b1d12',
  tileGreen: '#1f7a56',
  tileClay: '#a8452a',
  tileCream: '#ecdcb6'
}

/** Graphics take colours as numbers. PIXI's own converter is not loaded yet when modules are imported. */
export const hex = color => parseInt(color.slice(1), 16)

/** The wood rail on the left. */
export const RAIL = { right: 272 }
/** The middle of the felt, between the rail and the right edge of the frame: the table row and hands centre on it. */
export const FELT_CENTER_X = (RAIL.right + WIDTH - FRAME) / 2
const TABLE_Y = HEIGHT / 2
const SLOT_PITCH = 144
const FIRST_SLOT_X = FELT_CENTER_X - (RANKS.length - 1) / 2 * SLOT_PITCH
const HAND_PITCH = 146
const HAND_OFFSET = 365

export const DECK_POSITION = { x: 166, y: TABLE_Y }

/** Player 0 sits at the bottom. */
const side = player => player === 0 ? 1 : -1

export const handY = player => TABLE_Y + side(player) * HAND_OFFSET
export const badgeY = player => TABLE_Y + side(player) * 182
export const slotX = slot => FIRST_SLOT_X + slot * SLOT_PITCH
export const PILE_X = 1500

/** The plaques painted under the HUD; text and avatars are laid over them. */
export const MEDALLION = { x: 150, radius: 78 }
export const NAME_PLANK = { left: 196, right: 500, height: 78, tip: 34 }
export const SCORE_X = 620
export const DECK_PANEL = { width: 180, top: 326, recessTop: 424, recessBottom: 656, bottom: 714 }
/** Won cards rest in a cradle; their count sits in a bronze box over a parchment ribbon. */
export const CRADLE = { width: CARD.width + 30, height: CARD.height + 14 }
export const SCORE_BOX = { left: PILE_X + CARD.width / 2 + 30, right: 1772, top: -78, bottom: 8, tip: 26 }
export const RIBBON = { left: PILE_X + CARD.width / 2 + 22, right: 1800, top: 20, bottom: 68 }

// Small fixed tilts, so that piles look handled and every replay looks the same.
const tilt = index => ((index * 37) % 11 - 5) / 100

/** Where a card lies, from its logical place. */
export function poseOf (place) {
  switch (place.zone) {
    case 'deck':
      return { ...DECK_POSITION, rotation: 0, z: 0 }
    case 'hand':
      return {
        x: FELT_CENTER_X + (place.slot - 1) * HAND_PITCH,
        y: handY(place.player),
        rotation: 0,
        z: 100 + place.slot
      }
    case 'table':
      return {
        x: slotX(place.slot) + (place.onTop ? 16 : 0),
        y: TABLE_Y + (place.onTop ? -22 : 0),
        rotation: place.onTop ? 0.06 : 0,
        z: place.onTop ? 60 : 50
      }
    case 'pile':
      return {
        x: PILE_X + place.slot * 0.5,
        y: handY(place.player) - place.slot * 0.5,
        rotation: tilt(place.slot),
        z: place.slot
      }
  }
}
