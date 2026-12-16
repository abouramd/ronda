/** Faces whose figures all have the same height: in Georgia a score of 0 reads as the letter o. */
export const FONT = '"Palatino Linotype", Palatino, "Times New Roman", serif'

export function label (text, fontSize, fill, style = {}) {
  return new PIXI.Text(text, { fontFamily: FONT, fontSize, fill, ...style })
}

const MIN_SCALE = 0.7

/** Shrinks the text to the width, and cuts it once it would get too small to read. */
export function fitText (text, maxWidth) {
  const full = text.text
  for (let length = full.length - 1; text.width * MIN_SCALE > maxWidth; length--) {
    text.text = full.slice(0, length) + '…'
  }
  text.scale.set(Math.min(1, maxWidth / text.width))
}
