import { BLUE, INK, RED, YELLOW, at, disc, line, piece } from './ink.js'

const QUARTER = Math.PI / 2
const HALF = Math.PI

function rays (ctx, count, base, tip, spread) {
  ctx.fillStyle = INK
  ctx.beginPath()
  for (let i = 0; i < count; i++) {
    const angle = i * 2 * Math.PI / count
    ctx.moveTo(base * Math.cos(angle - spread), base * Math.sin(angle - spread))
    ctx.lineTo(tip * Math.cos(angle), tip * Math.sin(angle))
    ctx.lineTo(base * Math.cos(angle + spread), base * Math.sin(angle + spread))
  }
  ctx.fill()
}

/** A coin 100 units across. */
function coin (ctx) {
  disc(ctx, 0, 0, 48, YELLOW, 4)
  disc(ctx, 0, 0, 40, YELLOW, 2)
  rays(ctx, 16, 40, 27, 0.17)
  disc(ctx, 0, 0, 25, YELLOW, 2.5)
  rays(ctx, 8, 5, 21, 0.75)
  disc(ctx, 0, 0, 5.5, YELLOW, 2)
}

/** A squat cup 100 units wide. */
function cup (ctx) {
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(side, 1)
    piece(ctx, 'M3 14 C18 12 40 22 33 32 C28 38 14 30 3 16 Z', BLUE, 3)
    piece(ctx, 'M0 14 C12 18 20 34 10 35 L0 35 Z', BLUE, 3)
    ctx.restore()
  }
  piece(ctx, 'M-38 33 H38 V43 H-38 Z', RED, 3)
  piece(ctx, 'M-48 -22 V4 C-36 18 36 18 48 4 V-22 Z', YELLOW, 3.5,
    [-44, 16, 52, 16, 9, -27, 9])
  piece(ctx, 'M-48 -22 C-40 -48 40 -48 48 -22 C36 -9 -36 -9 -48 -22 Z', RED, 3.5,
    [-46, -10, 46, -10, 10, -24, 11])
}

/** A sword pointing up. The hilt keeps its size whatever the length. */
function sword (ctx, length, hilt = 1) {
  const guard = length / 2 - 40 * hilt
  const tip = -length / 2
  const half = 7 * hilt
  piece(ctx, `M0 ${tip} L${half} ${tip + 13 * hilt} V${guard} H${-half} V${tip + 13 * hilt} Z`, BLUE, 2.2)
  line(ctx, `M0 ${tip + 10 * hilt} V${guard}`, 1.8)
  at(ctx, 0, guard, hilt, 0, () => {
    piece(ctx, 'M-5 4 C-9 12 -8 22 -4 29 H4 C8 22 9 12 5 4 Z', RED, 2.2, [8, 2, 8, 34, -14, 5, 6])
    piece(ctx, 'M-21 -5 C-12 3 12 3 21 -5 L23 1 C12 10 -12 10 -23 1 Z', YELLOW, 2)
    disc(ctx, -22, -3, 4, YELLOW)
    disc(ctx, 22, -3, 4, YELLOW)
    disc(ctx, 0, 34, 6, YELLOW)
  })
}

/** A cudgel, thick end up, with knots of another colour. */
function club (ctx, length, width, color, knots) {
  const h = length / 2
  const w = width / 2
  piece(ctx,
    `M${-w * 0.45} ${h} C${-w * 0.4} ${h * 0.2} ${-w} ${-h * 0.1} ${-w} ${-h * 0.6}
     C${-w} ${-h * 1.12} ${w} ${-h * 1.12} ${w} ${-h * 0.6}
     C${w} ${-h * 0.1} ${w * 0.4} ${h * 0.2} ${w * 0.5} ${h * 0.92} Z`,
    color, 2.3, [w, -h * 0.85, w * 0.3, h * 0.8, -w * 0.9, w * 0.25, Math.round(length / 5)])
  piece(ctx, `M${-w * 0.5} ${h} Q0 ${h * 0.82} ${w * 0.55} ${h * 0.92} Q0 ${h * 1.08} ${-w * 0.5} ${h} Z`, knots, 1.8)
  for (const [x, y] of [[-0.72, 0.02], [0.72, -0.08], [-0.5, 0.48], [0.46, 0.4]]) {
    disc(ctx, x * w, y * h, 3.3, knots, 1.8)
  }
}

function flower (ctx, petals, heart) {
  piece(ctx, 'M0 8 C2 20 0 28 -3 36 L1 36 C5 28 5 18 3 8 Z', BLUE, 1.5)
  piece(ctx, 'M2 26 C6 14 14 13 19 14 C18 22 12 27 2 28 Z', YELLOW, 1.6)
  piece(ctx, 'M0 30 C-6 18 -13 17 -18 18 C-17 26 -10 31 0 32 Z', RED, 1.6)
  for (let i = 0; i < 5; i++) {
    const angle = i * 2 * Math.PI / 5 - QUARTER
    disc(ctx, 10 * Math.cos(angle), 10 * Math.sin(angle), 7.5, petals, 1.8)
  }
  disc(ctx, 0, 0, 5.5, heart, 1.8)
}

const LEFT = -24
const RIGHT = 26
const ROUND_PIPS = {
  2: [[0, -42], [0, 42]],
  3: [[0, -58], [0, 0], [0, 58]],
  4: [[LEFT, -42], [RIGHT, -42], [LEFT, 46], [RIGHT, 46]],
  5: [[LEFT, -48], [RIGHT, -48], [1, 0], [LEFT, 48], [RIGHT, 48]],
  6: [[LEFT, -50], [RIGHT, -50], [LEFT, 4], [RIGHT, 4], [LEFT, 58], [RIGHT, 58]],
  7: [[LEFT, -50], [RIGHT, -62], [RIGHT, -20], [LEFT, 4], [RIGHT, 22], [LEFT, 58], [RIGHT, 64]]
}
const COIN_SIZE = { 2: 0.8, 3: 0.54, 4: 0.48, 5: 0.46, 6: 0.48, 7: 0.4 }
const CUP_SIZE = { 2: 0.8, 3: 0.58, 4: 0.48, 5: 0.48, 6: 0.48, 7: 0.42 }

/** Length, hilt size, then x, y and angle of each sword. */
const SWORD_PLACES = {
  2: [152, 1, [-24, 4, 0], [25, -4, HALF]],
  3: [148, 0.8, [-34, 6, 0], [0, 0, HALF], [35, 6, 0]],
  4: [80, 0.72, [-30, -38, 0], [32, -42, HALF], [-30, 46, 0], [32, 42, HALF]],
  5: [72, 0.7, [-30, -46, 0], [32, -52, HALF], [0, 0, QUARTER], [-30, 54, 0], [32, 50, HALF]],
  6: [80, 0.62, [-36, -38, 0], [0, -44, HALF], [37, -44, 0], [-36, 48, HALF], [0, 44, 0], [37, 42, HALF]],
  7: [68, 0.6, [-36, -44, 0], [0, -52, HALF], [37, -52, 0], [0, 0, QUARTER], [-36, 54, HALF], [0, 52, 0], [37, 48, HALF]]
}

/** Length and width, then x, y, angle and optional length of each club. */
const CLUB_PLACES = {
  2: [150, 38, [-25, 8, 0], [27, -2, HALF]],
  3: [164, 34, [0, 4, -0.5], [0, 4, 0.5], [0, 2, 0]],
  4: [82, 30, [-31, -34, -0.35], [32, -42, 0.35], [-31, 48, HALF + 0.35], [32, 44, HALF - 0.35]],
  5: [66, 27, [-30, -42, -0.45], [31, -50, 0.45], [0, 2, QUARTER, 100], [-30, 54, HALF + 0.45], [31, 52, HALF - 0.45]],
  6: [76, 27, [-36, -34, HALF], [0, -44, 0], [37, -44, HALF], [-36, 48, 0], [0, 44, HALF], [37, 38, 0]],
  7: [64, 25, [-36, -42, HALF], [0, -54, 0], [37, -54, HALF], [0, 0, QUARTER, 104], [-36, 54, 0], [0, 54, HALF], [37, 46, 0]]
}
const CLUB_COLORS = [[RED, YELLOW], [BLUE, RED], [YELLOW, BLUE]]

const roundCard = (emblem, sizes) => (ctx, rank) =>
  ROUND_PIPS[rank].forEach(([x, y]) => at(ctx, x, y, sizes[rank], 0, () => emblem(ctx)))

const NUMBER_CARDS = {
  DHAB: roundCard(coin, COIN_SIZE),
  COPAS: roundCard(cup, CUP_SIZE),

  SBADA (ctx, rank) {
    const [length, hilt, ...places] = SWORD_PLACES[rank]
    places.forEach(([x, y, angle]) => {
      const size = angle === QUARTER ? 100 : length
      at(ctx, x, y, 1, angle, () => sword(ctx, size, hilt))
    })
    if (rank === 4) {
      at(ctx, 1, -10, 0.85, 0, () => flower(ctx, RED, YELLOW))
    }
  },

  KHAL (ctx, rank) {
    const [length, width, ...places] = CLUB_PLACES[rank]
    places.forEach(([x, y, angle, size = length], i) => {
      const [color, knots] = CLUB_COLORS[i % CLUB_COLORS.length]
      at(ctx, x, y, 1, angle, () => club(ctx, size, width, color, knots))
    })
    if (rank === 4) {
      at(ctx, 1, -6, 0.9, 0, () => flower(ctx, YELLOW, RED))
    }
  }
}

function banner (ctx) {
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(side, 1)
    piece(ctx, 'M30 -63 C48 -58 40 -44 53 -36 C38 -32 30 -42 24 -56 Z', RED, 2, [50, -60, 50, -34, -20, 2, 6])
    ctx.restore()
  }
  piece(ctx, 'M-46 -62 C-20 -84 20 -84 46 -62 L38 -46 C18 -63 -18 -63 -38 -46 Z', BLUE, 2.3)
  line(ctx, 'M-38 -58 L-30 -61 L-24 -69 L-14 -65 L-7 -74 L0 -67 L7 -74 L14 -65 L24 -69 L30 -61 L38 -58', 2, YELLOW)
}

const ACES = {
  DHAB (ctx) {
    banner(ctx)
    at(ctx, 0, 0, 1, HALF, () => banner(ctx))
    at(ctx, 0, 0, 0.98, 0, () => coin(ctx))
  },

  COPAS (ctx) {
    piece(ctx, 'M-36 78 L-28 66 H28 L36 78 L30 86 H-30 Z', YELLOW, 2.3)
    piece(ctx, 'M-24 66 C-8 58 -12 50 -10 42 H10 C12 50 8 58 24 66 Z', BLUE, 2.3, [-20, 68, 20, 68, 0, -18, 9])
    piece(ctx, 'M-18 44 C-10 36 10 36 18 44 L14 50 H-14 Z', RED, 2)
    piece(ctx, 'M-50 2 C-48 30 -22 40 0 40 C22 40 48 30 50 2 Z', BLUE, 2.5, [-40, 42, 40, 42, 0, -16, 16])
    piece(ctx, 'M-51 -14 H51 V6 C30 18 -30 18 -51 6 Z', RED, 2.5)
    line(ctx, 'M-48 -4 L-38 6 L-28 -6 L-18 9 L-8 -5 L0 10 L8 -5 L18 9 L28 -6 L38 6 L48 -4', 2.6, YELLOW)
    piece(ctx, 'M-51 -14 C-44 -36 -14 -38 -9 -64 H9 C14 -38 44 -36 51 -14 C30 -6 -30 -6 -51 -14 Z', YELLOW, 2.5,
      [-44, -8, 44, -8, 0, -20, 17], [-9, -64, 9, -64, 0, 16, 5])
    piece(ctx, 'M-14 -62 C-12 -72 12 -72 14 -62 C8 -57 -8 -57 -14 -62 Z', RED, 2)
    disc(ctx, 0, -76, 8.5, BLUE, 2.2)
  },

  SBADA (ctx) {
    piece(ctx, 'M-50 20 C-30 -2 18 34 46 4 L50 18 C22 48 -22 14 -42 34 Z', RED, 2.2, [-46, 36, 46, 30, 4, -14, 14])
    at(ctx, 2, 0, 1, HALF + 0.3, () => sword(ctx, 178, 1.45))
    piece(ctx, 'M-18 14 C-4 12 10 22 22 20 L21 34 C8 36 -6 28 -20 28 Z', YELLOW, 2.2, [-18, 32, 20, 36, 2, -10, 7])
    at(ctx, -34, 60, 0.75, 0, () => flower(ctx, RED, YELLOW))
    at(ctx, 41, -40, 0.75, 0, () => flower(ctx, BLUE, YELLOW))
  },

  KHAL (ctx) {
    for (const [x, y, angle, size] of [[14, -38, 0.95, 1], [17, 0, 1.15, 1], [-12, 14, -1.1, 1], [12, 40, 1.05, 0.8], [-10, 46, -1, 0.8]]) {
      at(ctx, x, y, size, angle, () => {
        piece(ctx, 'M-6 4 C-7 -12 -5 -22 -9 -34 L5 -38 C6 -24 6 -10 7 4 Z', BLUE, 2.2, [7, -34, 7, 4, -9, 2, 7])
        piece(ctx, 'M-10 -34 C-6 -42 3 -43 7 -38 C3 -32 -5 -30 -10 -34 Z', YELLOW, 2)
      })
    }
    at(ctx, 0, 0, 1, -0.14, () => {
      piece(ctx, `M-10 80 C-4 50 -12 30 -14 6 C-16 -14 -30 -34 -26 -58 C-22 -84 22 -86 26 -58
        C29 -34 14 -12 13 8 C12 34 8 56 14 80 Z`, RED, 2.8,
      [27, -70, 12, 78, -15, 5, 26])
      piece(ctx, 'M-11 80 C-6 72 8 72 15 80 C8 88 -6 88 -11 80 Z', YELLOW, 2.3)
      disc(ctx, -9, -26, 4, YELLOW)
      disc(ctx, 3, 24, 4, YELLOW)
    })
  }
}

/** Draws cards 1 to 7. */
export function paintNumber (ctx, rank, suit) {
  rank === 1 ? ACES[suit](ctx) : NUMBER_CARDS[suit](ctx, rank)
}

/** The emblem a court figure carries, with its hand at the origin. */
export const CARRIED = {
  DHAB: ctx => at(ctx, 0, -20, 0.42, 0, () => coin(ctx)),
  COPAS: ctx => at(ctx, 0, -18, 0.42, 0, () => cup(ctx)),
  SBADA: ctx => at(ctx, 0, -20, 1, 0.12, () => sword(ctx, 78, 0.72)),
  KHAL: ctx => at(ctx, 0, -18, 1, 0.12, () => club(ctx, 74, 22, RED, YELLOW))
}
