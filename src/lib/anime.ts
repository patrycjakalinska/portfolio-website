// Single import point for anime.js (subpath imports keep the bundle small).
import { animate } from 'animejs/animation'
import { stagger } from 'animejs/utils'
import { splitText } from 'animejs/text'
import { createDrawable } from 'animejs/svg'
export { animate, stagger, splitText }
export const svg = { createDrawable }
