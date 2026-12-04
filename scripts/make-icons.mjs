// Builds the PNG app icons (Android home screen, iOS, Windows install) from the Planora mark.
// Run once after changing the logo:  npm run icons
import { mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

/** The P-from-a-reminder mark. `rx` rounds the tile; `scale` shrinks the mark to leave a safe margin. */
const mark = (rx, scale) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="${rx}" fill="#0071e3"/>
  <g transform="translate(16 16) scale(${scale}) translate(-16 -16)">
    <path d="M11 7.5V25" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="17" cy="13.5" r="6" fill="none" stroke="#fff" stroke-width="2.8"/>
    <path d="M14.4 13.7l1.9 1.9 3.3-3.8" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`

const icons = [
  ['public/icons/icon-192.png', 192, mark(8, 1)],
  ['public/icons/icon-512.png', 512, mark(8, 1)],
  // Maskable: full square, mark kept inside the central safe zone so Android can crop it to any shape.
  ['public/icons/maskable-512.png', 512, mark(0, 0.72)],
  // iOS rounds the corners itself, so it gets a full square too.
  ['public/apple-touch-icon.png', 180, mark(0, 0.86)],
]

mkdirSync('public/icons', { recursive: true })
for (const [path, size, svg] of icons) {
  writeFileSync(path, await sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png().toBuffer())
  console.log('wrote', path)
}
