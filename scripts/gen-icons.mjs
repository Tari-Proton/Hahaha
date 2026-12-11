import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')

const BG = [0xff, 0xd2, 0x3f]
const INK = [0x1f, 0x29, 0x37]

const CRC_TABLE = new Int32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c
})

function crc32(buf) {
  let c = -1
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}

function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4)
  out.writeUInt32BE(data.length, 0)
  out.write(type, 4, 'ascii')
  data.copy(out, 8)
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length)
  return out
}

function encodePNG(size, pixels) {
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0
    pixels.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function paint(size, faceScale) {
  const px = Buffer.alloc(size * size * 4)
  const cx = size / 2
  const cy = size * 0.46
  const eyeR = size * 0.07 * faceScale
  const eyeDX = size * 0.16 * faceScale
  const eyeY = size * 0.36 * faceScale + size * 0.06
  const smileR = size * 0.3 * faceScale
  const smileThick = size * 0.055 * faceScale
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      px[i] = BG[0]
      px[i + 1] = BG[1]
      px[i + 2] = BG[2]
      px[i + 3] = 255
      const inEyeL = (x - (cx - eyeDX)) ** 2 + (y - eyeY) ** 2 <= eyeR ** 2
      const inEyeR = (x - (cx + eyeDX)) ** 2 + (y - eyeY) ** 2 <= eyeR ** 2
      const d = Math.hypot(x - cx, y - cy)
      const a = Math.atan2(y - cy, x - cx)
      const deg = (a * 180) / Math.PI
      const inSmile = d >= smileR - smileThick && d <= smileR + smileThick && deg >= 15 && deg <= 165
      if (inEyeL || inEyeR || inSmile) {
        px[i] = INK[0]
        px[i + 1] = INK[1]
        px[i + 2] = INK[2]
      }
    }
  }
  return px
}

mkdirSync(root, { recursive: true })
writeFileSync(join(root, 'icon-192.png'), encodePNG(192, paint(192, 1)))
writeFileSync(join(root, 'icon-512.png'), encodePNG(512, paint(512, 1)))
writeFileSync(join(root, 'icon-512-maskable.png'), encodePNG(512, paint(512, 0.62)))
console.log('icônes générées dans public/')
