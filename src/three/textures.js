import * as THREE from 'three'

const cache = new Map()
const memo = (key, create) => {
  if (!cache.has(key)) cache.set(key, create())
  return cache.get(key)
}

// Repeatable pseudo-random numbers, so a texture looks the same on every visit.
export function random(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

// Smooth noise that tiles every `period` cells.
function tilingNoise(periodX, periodY, seed) {
  const rand = random(seed)
  const grid = Float32Array.from({ length: periodX * periodY }, rand)
  const at = (x, y) => grid[(y % periodY) * periodX + (x % periodX)]
  const smooth = (t) => t * t * (3 - 2 * t)
  return (u, v) => {
    const x = u * periodX
    const y = v * periodY
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const fx = smooth(x - x0)
    const fy = smooth(y - y0)
    const a = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx
    const b = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx
    return a * (1 - fy) + b * fy
  }
}

const BUMPS = {
  // Buttercream: long horizontal spatula strokes with a little unevenness.
  cream: {
    repeat: [3, 1],
    layers: [
      [4, 26, 0.6],
      [6, 7, 0.4],
    ],
  },
  // Fine paper or fabric grain.
  grain: {
    repeat: [3, 3],
    layers: [
      [90, 90, 0.55],
      [30, 30, 0.45],
    ],
  },
  // Satin: threads running one way.
  satin: {
    repeat: [1, 1],
    layers: [
      [110, 5, 0.6],
      [5, 9, 0.4],
    ],
  },
}

export function getBump(kind) {
  return memo(`bump-${kind}`, () => {
    const size = 256
    const { repeat, layers } = BUMPS[kind]
    const noises = layers.map(([x, y, weight], i) => [tilingNoise(x, y, 101 + i * 37), weight])
    const data = new Uint8Array(size * size * 4)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let h = 0
        for (const [noise, weight] of noises) h += noise(x / size, y / size) * weight
        data.fill(Math.round(h * 255), (y * size + x) * 4, (y * size + x) * 4 + 4)
      }
    }
    const t = new THREE.DataTexture(data, size, size)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(...repeat)
    t.magFilter = THREE.LinearFilter
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = 4
    t.needsUpdate = true
    return t
  })
}

function canvasTexture(key, width, height, draw, srgb = true) {
  return memo(key, () => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    draw(canvas.getContext('2d'), width, height)
    const t = new THREE.CanvasTexture(canvas)
    if (srgb) t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  })
}

// Wrapping paper with little hearts.
export function getWrappingPaper(base, heart) {
  const t = canvasTexture(`paper-${base}-${heart}`, 256, 256, (ctx) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = heart
    const stamp = (x, y, s, r) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(r)
      ctx.scale(s, s)
      ctx.beginPath()
      ctx.moveTo(0, 9)
      ctx.bezierCurveTo(-16, -2, -9, -14, 0, -6)
      ctx.bezierCurveTo(9, -14, 16, -2, 0, 9)
      ctx.fill()
      ctx.restore()
    }
    stamp(64, 64, 1.7, 0.2)
    stamp(192, 192, 1.7, -0.2)
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(1.9, 1.9)
  return t
}

const LILY = {
  pink: { edge: '#fff4f6', center: '#f0709b', spot: '#b8305f' },
  white: { edge: '#ffffff', center: '#ffdbe5', spot: '#e58aa8' },
}

// Lily petal: blushing midrib, fine veins and freckles near the throat. v = 0 is the base.
export function getLilyTexture(tint) {
  const { edge, center, spot } = LILY[tint]
  return canvasTexture(`lily-${tint}`, 128, 256, (ctx, w, h) => {
    ctx.fillStyle = edge
    ctx.fillRect(0, 0, w, h)
    const across = ctx.createLinearGradient(0, 0, w, 0)
    across.addColorStop(0.08, `${center}00`)
    across.addColorStop(0.5, center)
    across.addColorStop(0.92, `${center}00`)
    ctx.fillStyle = across
    ctx.fillRect(0, 0, w, h)
    const tip = ctx.createLinearGradient(0, 0, 0, h)
    tip.addColorStop(0, `${edge}dd`)
    tip.addColorStop(0.6, `${edge}00`)
    ctx.fillStyle = tip
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = `${center}55`
    for (let i = 0; i < 9; i++) {
      const x = (i + 0.5) / 9
      ctx.beginPath()
      ctx.moveTo(w * (0.5 + (x - 0.5) * 0.3), h)
      ctx.quadraticCurveTo(w * (0.5 + (x - 0.5) * 1.2), h * 0.5, w * (0.5 + (x - 0.5) * 0.4), 0)
      ctx.stroke()
    }
    const rand = random(23)
    ctx.fillStyle = spot
    for (let i = 0; i < 46; i++) {
      const v = 0.42 + rand() * 0.45
      ctx.globalAlpha = 0.45 + rand() * 0.4
      ctx.beginPath()
      ctx.ellipse(w * (0.5 + (rand() - 0.5) * 0.62), h * v, 1.3 + rand() * 1.4, 2 + rand() * 2, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    const throat = ctx.createLinearGradient(0, h, 0, h * 0.78)
    throat.addColorStop(0, '#dcebA0')
    throat.addColorStop(1, '#dceba000')
    ctx.fillStyle = throat
    ctx.fillRect(0, 0, w, h)
  })
}

// Strawberry skin, paler at the top, with golden seeds.
export function getStrawberryTexture() {
  return canvasTexture('strawberry', 256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#ffb9b6')
    g.addColorStop(0.28, '#f4566f')
    g.addColorStop(1, '#e2304f')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    for (let row = 1; row < 8; row++) {
      for (let i = 0; i < 14; i++) {
        const x = ((i + (row % 2) * 0.5) / 14) * w
        const y = (row / 8) * h
        ctx.fillStyle = '#b81d3e'
        ctx.beginPath()
        ctx.ellipse(x, y, 3, 3.6, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#ffe08a'
        ctx.beginPath()
        ctx.ellipse(x, y - 0.4, 1.5, 2.3, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  })
}

// Soft round puff for the misty edge of clouds.
export function getPuffTexture() {
  return canvasTexture('puff', 128, 128, (ctx) => {
    const rand = random(7)
    for (let i = 0; i < 26; i++) {
      const a = rand() * Math.PI * 2
      const d = rand() * 26
      const x = 64 + Math.cos(a) * d
      const y = 64 + Math.sin(a) * d
      const r = 18 + rand() * 18
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgba(255,255,255,0.2)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 128, 128)
    }
  })
}
