// The board's colors: the ones you pick, ready-made pairs, and random ones for "new colors every game".
// Everything on screen is drawn from the CSS variables made here. Names, numbers and icons are nudged
// lighter or darker when a picked color would be hard to read on the picked background.

export const CLASSIC = { me: '#8cc2ff', them: '#ffab88', bg: '#0b0b1a' }
export const PRESETS = [
  { name: 'Classic', ...CLASSIC },
  { name: 'Fury & Calm', me: '#ff6b5e', them: '#5fd08a', bg: '#140b0d' },
  { name: 'Mind & Order', me: '#5fb4ff', them: '#ffd84d', bg: '#0a1020' },
  { name: 'Body & Chaos', me: '#ff9a45', them: '#c08bff', bg: '#120d1a' },
  { name: 'Neon', me: '#39ffd0', them: '#ff5fd8', bg: '#08060f' },
  { name: 'Daylight', me: '#1f5fd0', them: '#b8430f', bg: '#f4f1ea' },
]

export const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
/** Three valid colors, whatever was saved. */
export const clean = (c) => Object.fromEntries(Object.entries(CLASSIC).map(([k, v]) => [k, isHex(c?.[k]) ? c[k].toLowerCase() : v]))
export const same = (a, b) => a.me === b.me && a.them === b.them && a.bg === b.bg

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
/** a with `part` (0..1) of b mixed in. */
export const mix = (a, b, part) => {
  const x = rgb(a), y = rgb(b)
  return hex(x.map((v, i) => v + (y[i] - v) * part))
}
const light = (c) => {
  const [r, g, b] = rgb(c).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** WCAG contrast between two colors, 1 to 21. */
export const contrast = (a, b) => {
  const [hi, lo] = [light(a), light(b)].sort((p, q) => q - p)
  return (hi + 0.05) / (lo + 0.05)
}
const inkFor = (bg) => (contrast('#ffffff', bg) >= contrast('#000000', bg) ? '#ffffff' : '#000000')
/** The color itself when it reads well on all of these backgrounds, or the nearest shade of it that does. */
export function readable(color, backgrounds, ratio = 4.5) {
  const ink = inkFor(backgrounds[0])
  for (let part = 0; part < 1; part += 0.05) {
    const c = mix(color, ink, part)
    if (backgrounds.every((bg) => contrast(c, bg) >= ratio)) return c
  }
  return ink
}

/** CSS variables for these colors. Classic needs none: the stylesheet already has it. */
export function cssVars(colors) {
  if (same(colors, CLASSIC)) return {}
  const { bg } = colors, ink = inkFor(bg), dark = ink === '#ffffff'
  // Dialogs are a little lighter than the board, or darker when lighter would leave white text faint.
  let panel = mix(bg, '#ffffff', dark ? 0.06 : 0.45)
  if (dark && contrast(ink, panel) < 7) panel = mix(bg, '#000000', 0.25)
  const on = (c, ratio) => readable(c, [bg, panel], ratio) // text is used on both
  return {
    '--bg': bg,
    '--panel': panel,
    '--line': mix(bg, ink, 0.2),
    '--bar-mid': mix(bg, colors.me, 0.12),
    '--text': on(mix(ink, bg, 0.08), 7),
    '--dim': on(mix(ink, bg, 0.4)),
    '--pts': ink,
    '--me': on(colors.me),
    '--them': on(colors.them),
    '--gold': on('#f4d58d'),
    '--xp': on('#c9a6ff'),
    '--danger': on('#ff8f8f'),
    '--ok': on('#7ee787'),
    '--warn': on('#e3b341'),
  }
}

function hsl(h, s, l) {
  const f = (n) => {
    const k = (n + h / 30) % 12
    return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
  }
  return hex([f(0), f(8), f(4)])
}
export function hue(color) {
  const [r, g, b] = rgb(color), max = Math.max(r, g, b), d = max - Math.min(r, g, b)
  if (!d) return 0
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return (h * 60 + 360) % 360
}
export const hueGap = (a, b) => {
  const d = Math.abs(a - b) % 360
  return Math.min(d, 360 - d)
}

/** Two bright colors well apart from each other on a dark background, clearly different from the last ones. */
export function randomColors(last = CLASSIC, random = Math.random) {
  const between = (a, b) => a + random() * (b - a)
  const h = (hue(last.me) + between(50, 310)) % 360
  const other = (h + between(100, 260)) % 360
  return {
    me: hsl(h, between(0.8, 1), between(0.66, 0.76)),
    them: hsl(other, between(0.8, 1), between(0.66, 0.76)),
    bg: hsl((h + between(-40, 40) + 360) % 360, between(0.25, 0.5), between(0.05, 0.09)),
  }
}
