import cinzel from './fonts/cinzel.js'
import cormorantSemibold from './fonts/cormorant-semibold.js'
import cormorantSemiboldItalic from './fonts/cormorant-semibold-italic.js'

/** Inscriptional capitals for names, titles and labels. */
export const DISPLAY_FONT = '"Cinzel", "Palatino Linotype", Palatino, serif'
/** A calligraphic book face for anything read as a sentence. */
export const BODY_FONT = '"Cormorant Garamond", "Palatino Linotype", Palatino, serif'

const FACES = [
  ['Cinzel', cinzel, { weight: '400 900' }],
  ['Cormorant Garamond', cormorantSemibold, { weight: '600' }],
  ['Cormorant Garamond', cormorantSemiboldItalic, { weight: '600', style: 'italic' }]
]

const bytes = base64 => Uint8Array.from(atob(base64), char => char.charCodeAt(0)).buffer

/**
 * Loaded from memory rather than from a URL, so the replay page needs no extra file and no font rule in its
 * security policy. Resolves either way: text falls back to Palatino if a face cannot load.
 */
export const fontsReady = typeof FontFace === 'undefined'
  ? Promise.resolve()
  : Promise.all(FACES.map(([family, data, descriptors]) => {
    const face = new FontFace(family, bytes(data), descriptors)
    document.fonts.add(face)
    return face.load()
  })).catch(() => undefined)
