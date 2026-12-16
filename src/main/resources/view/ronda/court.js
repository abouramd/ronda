import { BLUE, INK, RED, SHEET, YELLOW, at, disc, line, piece } from './ink.js'
import { CARRIED } from './suits.js'

/** Each suit dresses its court differently: main cloth, second cloth, trim. */
const DRESS = {
  DHAB: [RED, BLUE, YELLOW],
  COPAS: [BLUE, RED, YELLOW],
  SBADA: [RED, YELLOW, BLUE],
  KHAL: [YELLOW, BLUE, RED]
}

/** A head turned slightly to the side, around its centre. */
function head (ctx) {
  piece(ctx, 'M-12 -12 C-22 -4 -19 10 -22 17 C-14 22 14 22 21 17 C17 10 21 -4 12 -12 Z', BLUE, 1.8,
    [-21, 18, 21, 18, 2, -18, 13])
  piece(ctx, 'M-5 10 V22 H6 V10 Z', SHEET, 1.6)
  piece(ctx, 'M-11 -10 C-12 4 -8 15 0 16 C8 15 12 4 11 -10 C6 -14 -6 -14 -11 -10 Z', SHEET, 1.8)
  line(ctx, 'M-8 -4 Q-5 -6 -2 -4 M3 -4 Q6 -6 9 -4 M1 -3 L-1 5 L2 5 M-3 9.5 Q0 11 4 9.5', 1.3)
  disc(ctx, -5, -1, 1.3, INK, 0)
  disc(ctx, 6, -1, 1.3, INK, 0)
}

function hand (ctx, x, y) {
  piece(ctx, `M${x - 6} ${y - 4} q6 -5 12 0 q2 6 -2 9 h-8 q-4 -4 -2 -9 Z`, SHEET, 1.7)
  line(ctx, `M${x - 5} ${y} h7 M${x - 5} ${y + 3} h6`, 1)
}

function cap (ctx, cloth, plume) {
  piece(ctx, 'M8 -17 C14 -36 30 -34 30 -22 C30 -13 20 -18 12 -12 Z', plume, 1.7, [30, -32, 30, -12, -14, 4, 5])
  piece(ctx, 'M-15 -15 C-18 -30 14 -32 15 -15 Z', cloth, 1.8, [-14, -14, 14, -14, 3, -9, 7])
  piece(ctx, 'M-19 -13 C-14 -20 14 -20 19 -13 C14 -7 -14 -7 -19 -13 Z', cloth, 1.8)
}

function ground (ctx, color) {
  piece(ctx, 'M-54 86 C-30 80 30 81 54 85 L52 92 H-53 Z', color, 0.01)
  line(ctx, 'M-52 87 H-22 M-12 85 H30 M36 88 H53 M-40 91 H6 M16 90.5 H46', 1.2)
}

const FIGURES = {
  /** The page stands with one hand on the hip. */
  10 (ctx, suit) {
    const [cloth, second, trim] = DRESS[suit]
    ground(ctx, YELLOW)
    piece(ctx, 'M-26 -26 C-48 0 -46 40 -36 58 C-16 66 16 66 24 56 C30 30 24 0 12 -26 Z', second, 2,
      [-44, 64, 28, 64, 0, -22, 15])
    const stocking = cloth === BLUE ? RED : BLUE
    piece(ctx, 'M-26 46 C-27 60 -21 70 -22 84 H-12 C-9 70 -7 60 -7 46 Z', stocking, 2, [-8, 48, -11, 84, -8, 2, 7])
    piece(ctx, 'M-4 46 C-3 60 4 70 4 84 H14 C16 70 16 60 15 46 Z', stocking, 2, [15, 48, 14, 84, -8, 2, 7])
    piece(ctx, 'M-22 82 H-11 V89 H-33 C-32 84 -26 85 -22 82 Z', RED, 1.8)
    piece(ctx, 'M4 82 H14 C18 85 25 84 26 89 H4 Z', RED, 1.8)
    piece(ctx, 'M-25 18 C-34 34 -30 46 -26 50 C-18 54 -10 52 -6 48 C0 53 10 53 16 50 C21 44 23 32 14 18 Z', cloth, 2,
      [-28, 18, 16, 18, 0, 26, 9], [-26, 54, 18, 54, 0, -14, 9])
    piece(ctx, 'M-22 -27 C-10 -33 2 -33 11 -27 C15 -10 12 6 14 18 H-25 C-22 4 -26 -10 -22 -27 Z', cloth, 2,
      [14, -24, 14, 16, -13, 3, 9])
    line(ctx, 'M-6 -28 V16', 1.8)
    for (const y of [-19, -10, -1, 8]) {
      disc(ctx, -6, y, 2.4, trim, 1.4)
    }
    piece(ctx, 'M-25 14 C-12 19 4 19 14 14 L15 22 C4 27 -14 27 -27 22 Z', trim, 1.8)
    piece(ctx, 'M-21 -27 C-34 -24 -44 -8 -47 2 C-42 12 -30 16 -22 16 L-21 7 C-28 6 -32 2 -33 0 C-30 -6 -24 -10 -20 -13 Z',
      trim === BLUE ? YELLOW : trim, 2, [-46, 8, -20, 18, 4, -14, 8])
    hand(ctx, -20, 11)
    piece(ctx, 'M9 -28 C20 -24 26 -18 31 -14 L32 -32 L43 -30 C44 -14 42 0 33 1 C24 0 15 -6 11 -10 Z',
      trim === BLUE ? YELLOW : trim, 2, [44, -24, 22, 4, -8, -8, 8])
    at(ctx, -6, -51, 1, 0, () => {
      head(ctx)
      cap(ctx, cloth === YELLOW ? RED : cloth, second)
    })
    piece(ctx, 'M-18 -31 C-10 -24 0 -24 7 -31 L9 -25 C0 -18 -12 -18 -20 -25 Z', YELLOW, 1.7)
    at(ctx, 39, -38, 1, 0, () => CARRIED[suit](ctx))
    hand(ctx, 38, -35)
  },

  /** The horse and its rider. */
  11 (ctx, suit) {
    const [cloth, second, trim] = DRESS[suit]
    const coat = suit === 'COPAS' || suit === 'SBADA' ? SHEET : BLUE
    const mane = coat === BLUE ? INK : BLUE
    ground(ctx, YELLOW)
    piece(ctx, 'M40 28 C56 32 54 54 48 72 C44 60 42 52 36 46 Z', mane, 1.8)
    piece(ctx, 'M26 46 C26 60 32 66 26 84 H36 C42 68 42 58 46 44 Z', coat, 2, [44, 46, 34, 84, -9, 0, 8])
    piece(ctx, 'M-20 50 C-34 54 -42 62 -38 76 L-30 76 C-32 66 -24 64 -12 62 Z', coat, 2)
    piece(ctx, 'M-38 74 L-29 74 L-28 81 H-40 Z', INK, 1)
    piece(ctx, 'M25 82 H37 V89 H23 Z', INK, 1)
    piece(ctx, `M-34 -18 L-31 -30 L-25 -20 C-10 -14 -6 6 4 18 C20 22 40 18 46 32 C50 48 42 60 32 60
      C14 56 6 66 -10 64 C-24 60 -28 44 -24 26 C-26 18 -28 14 -32 12 C-38 18 -44 24 -50 20
      C-56 14 -52 8 -48 2 C-44 -8 -42 -14 -34 -18 Z`, coat, 2.2,
    [-20, 66, 34, 64, 4, -14, 14], [-26, 24, -18, 60, 12, -2, 8])
    piece(ctx, 'M-31 -22 C-12 -20 0 2 4 18 L-4 16 L-5 8 L-11 8 L-12 -1 L-19 -1 L-20 -9 L-27 -10 Z', mane, 1.6)
    disc(ctx, -38, -5, 2.2, coat === BLUE ? SHEET : INK, 1.3)
    disc(ctx, -50, 14, 1.2, INK, 0)
    line(ctx, 'M-50 20 L-49 2 M-47 4 L-30 8 L-29 -14', 3.6)
    line(ctx, 'M-50 20 L-49 2 M-47 4 L-30 8 L-29 -14', 1.8, YELLOW)
    piece(ctx, 'M-6 18 C8 24 26 22 36 18 L38 42 C24 48 8 48 -4 42 Z', YELLOW, 2)
    line(ctx, 'M-2 38 C10 43 24 43 35 38', 1.6, RED)
    piece(ctx, 'M6 22 C4 38 -2 46 -2 62 H9 C12 50 22 42 24 24 Z', second === coat ? RED : second, 2, [20, 24, 8, 62, -9, 1, 8])
    piece(ctx, 'M-2 60 H9 V70 H-15 C-14 64 -6 66 -2 60 Z', RED, 1.8)
    piece(ctx, 'M-12 -22 C-2 -28 12 -28 20 -22 C24 -6 24 10 30 26 C16 32 2 32 -8 26 C-6 8 -14 -8 -12 -22 Z', cloth, 2,
      [26, -20, 29, 26, -14, 3, 10], [-8, 32, 30, 32, 0, -11, 9])
    piece(ctx, 'M-9 6 C2 10 14 10 24 6 L25 13 C14 17 2 17 -9 13 Z', trim === cloth ? YELLOW : trim, 1.8)
    line(ctx, 'M-30 8 C-24 16 -20 12 -15 8', 3.4)
    line(ctx, 'M-30 8 C-24 16 -20 12 -15 8', 1.7, YELLOW)
    piece(ctx, 'M-10 -23 C-20 -18 -24 -6 -22 2 L-14 11 L-7 4 C-12 -2 -8 -6 -5 -10 Z', second, 2, [-23, -2, -8, 10, 4, -10, 5])
    hand(ctx, -13, 8)
    piece(ctx, 'M17 -23 C25 -20 29 -16 32 -12 L33 -28 L44 -26 C45 -10 43 4 34 4 C26 2 20 -4 17 -8 Z', second, 2,
      [45, -22, 24, 6, -8, -8, 8])
    at(ctx, 4, -46, 0.95, 0, () => {
      head(ctx)
      cap(ctx, second === BLUE ? RED : second, trim === cloth ? YELLOW : trim)
    })
    piece(ctx, 'M-8 -26 C0 -20 8 -20 15 -26 L17 -20 C8 -14 0 -14 -10 -20 Z', YELLOW, 1.7)
    at(ctx, 40, -34, 1, 0, () => CARRIED[suit](ctx))
    hand(ctx, 39, -31)
  },

  /** The king, in a long robe with an ermine stole. */
  12 (ctx, suit) {
    const [cloth, second, trim] = DRESS[suit]
    piece(ctx, 'M-26 -26 C-46 -16 -52 20 -54 92 H50 C46 40 34 -8 16 -26 Z', cloth, 2.2,
      [-54, 92, 50, 92, 2, -32, 22], [-52, 20, -54, 80, 14, 4, 9])
    piece(ctx, 'M-14 -26 H4 C8 10 10 50 14 92 H-24 C-18 50 -16 10 -14 -26 Z', second, 2,
      [14, -18, 14, 92, -18, 5, 20])
    const stole = cloth === YELLOW ? SHEET : YELLOW
    piece(ctx, 'M-25 -28 L-13 -30 C-14 10 -18 50 -24 92 H-40 C-32 50 -30 10 -25 -28 Z', stole, 2)
    piece(ctx, 'M15 -28 L3 -30 C5 10 9 50 14 92 H30 C22 50 20 10 15 -28 Z', stole, 2)
    ctx.fillStyle = INK
    for (let i = 0; i < 7; i++) {
      const y = -16 + i * 16
      for (const x of [-20 - i * 1.9, 10 + i * 2]) {
        ctx.beginPath()
        ctx.ellipse(x, y, 1.8, 3.6, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    piece(ctx, 'M-18 18 C-10 22 0 22 9 18 L10 27 C0 31 -10 31 -19 27 Z', trim === second ? RED : trim, 1.8)
    disc(ctx, -5, 25, 3.4, YELLOW, 1.5)
    piece(ctx, 'M-26 -26 C-42 -18 -50 6 -50 24 C-40 36 -28 34 -18 32 L-17 20 C-26 20 -32 18 -34 14 C-32 4 -28 -4 -24 -8 Z',
      cloth, 2, [-50, 28, -18, 34, 6, -20, 10])
    hand(ctx, -14, 25)
    piece(ctx, 'M14 -27 C22 -24 27 -18 30 -14 L31 -30 L45 -28 C48 -10 46 8 36 10 C26 8 18 -2 14 -8 Z', cloth, 2,
      [46, -24, 26, 10, -9, -9, 9])
    at(ctx, -5, -49, 1, 0, () => {
      head(ctx)
      piece(ctx, 'M-11 4 C-6 7 -5 6 0 6 C5 6 7 7 11 4 C12 18 6 25 0 28 C-6 25 -12 18 -11 4 Z', BLUE, 1.7,
        [-10, 24, 10, 24, 0, -14, 7])
      line(ctx, 'M-3 11 Q0 13 4 11', 2.2, RED)
      piece(ctx, 'M-15 -11 L-20 -30 L-9 -22 L0 -33 L9 -22 L20 -30 L15 -11 C8 -15 -8 -15 -15 -11 Z', YELLOW, 1.9)
      line(ctx, 'M-15 -15 C-8 -19 8 -19 15 -15', 1.4)
      for (const [x, y] of [[-20, -31], [0, -34], [20, -31]]) {
        disc(ctx, x, y, 2.8, RED, 1.4)
      }
    })
    at(ctx, 41, -36, 1, 0, () => CARRIED[suit](ctx))
    hand(ctx, 40, -33)
  }
}

/** Draws cards 10, 11 and 12. */
export function paintCourt (ctx, rank, suit) {
  FIGURES[rank](ctx, suit)
}
