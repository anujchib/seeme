// The four things the dots can be. Each shape is given a rectangle on the page (in page pixels)
// and writes where dot `i` belongs into `out`: x, y, size (diameter), alpha, accent (0 ink, 1 teal).

const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const TAU = Math.PI * 2

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export const smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t) }
const mix = (a, b, t) => a + (b - a) * t

// Small seeded generator, so the dots land in the same places on every visit.
export function random(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffled(n, rnd) {
  const list = Uint32Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    const swap = list[i]
    list[i] = list[j]
    list[j] = swap
  }
  return list
}

/* Hero: an eye that follows the cursor. The spiral of dots is centred on the pupil. */
export function createEye(n) {
  const theta = new Float32Array(n)
  const phi = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    theta[i] = Math.acos(1 - (1.6 * (i + 0.5)) / n)
    phi[i] = (i * GOLDEN) % TAU
  }
  let cx, cy, r, gap, sinYaw, cosYaw, sinPitch, cosPitch, lid, glintX, glintY

  return {
    update(rect, { yaw, pitch, blink }) {
      cx = rect.x + rect.w / 2
      cy = rect.y + rect.h / 2
      r = Math.min(rect.w, rect.h) * 0.48
      gap = r * Math.sqrt((TAU * 1.6) / n)
      sinYaw = Math.sin(yaw); cosYaw = Math.cos(yaw)
      sinPitch = Math.sin(pitch); cosPitch = Math.cos(pitch)
      lid = 1 - 0.94 * blink
      glintX = sinYaw * 0.8 - 0.17
      glintY = sinPitch * 0.8 - 0.19
    },
    place(i, out) {
      const t = theta[i]
      const s = Math.sin(t)
      const lx = s * Math.cos(phi[i])
      const ly = s * Math.sin(phi[i])
      const lz = Math.cos(t)
      const y = ly * cosPitch + lz * sinPitch
      const z1 = lz * cosPitch - ly * sinPitch
      const x = lx * cosYaw + z1 * sinYaw
      const z = z1 * cosYaw - lx * sinYaw

      out.x = cx + x * r
      out.y = cy + y * r * lid
      out.accent = 0
      let size
      if (t < 0.23) {
        size = gap * 1.25
      } else if (t < 0.53) {
        const fibres = 0.5 + 0.5 * Math.sin(phi[i] * 21 + Math.sin(phi[i] * 5) * 2)
        size = gap * mix(0.62, 0.98, fibres)
        out.accent = 1
      } else if (t < 0.585) {
        size = gap * 0.95
      } else {
        // Shaded like a printed halftone: light from the upper left.
        const light = clamp(-0.45 * x - 0.6 * y + 0.66 * z)
        size = gap * mix(0.74, 0.2, light)
      }
      const glint = Math.hypot(x - glintX, y - glintY)
      if (z > 0 && glint < 0.1) size *= smooth((glint - 0.065) / 0.035)
      out.size = size
      out.alpha = smooth((z + 0.02) / 0.16)
    },
  }
}

/* Work: each project card gets a halftone plate with its own pattern. */
const patterns = [
  // rings
  (u, v, a, t) => 0.5 + 0.5 * Math.sin(Math.hypot((u - 0.3) * a, v - 0.55) * 17 - t * 1.1),
  // folded waves
  (u, v, a, t) => 0.5 + 0.5 * Math.sin((u * a + v * 0.7) * 8 + Math.sin(v * 6 + t * 0.7) * 0.9 - t * 0.6),
  // a lit ball
  (u, v, a, t) => {
    const x = (u - 0.5) * a * 2.3
    const y = (v - 0.5) * 2.3
    const d = x * x + y * y
    if (d > 1) return 0.1
    const z = Math.sqrt(1 - d)
    return clamp(0.98 - (Math.cos(t * 0.5) * 0.55 * x - 0.55 * y + 0.62 * z))
  },
  // two sources interfering
  (u, v, a, t) => 0.5 + 0.25 * (Math.sin(Math.hypot(u * a, v) * 19 - t) + Math.sin(Math.hypot((1 - u) * a, 1 - v) * 19 - t)),
  // soft checks
  (u, v, a, t) => 0.5 + 0.5 * Math.sin(u * a * 11 + t * 0.5) * Math.sin(v * 11 - t * 0.35),
  // hills
  (u, v, a, t) => smooth((v - 0.52 - 0.2 * Math.sin(u * a * 3.1 + t * 0.4) - 0.08 * Math.sin(u * a * 8 - t * 0.6)) * 2.6 + 0.35),
]

export function createPlates(n, rnd) {
  const order = shuffled(n, rnd)
  let plates = []

  return {
    // 0 for dots in the first plate on the page, 1 for the last: earlier plates empty first.
    rank: (i) => (plates.length > 1 ? (order[i] % plates.length) / (plates.length - 1) : 0),
    update(list, { time, pointer }) {
      plates = list
      const each = list.length ? Math.floor(n / list.length) : 0
      for (const p of list) {
        const pad = 14
        const w = p.w - pad * 2
        const h = p.h - pad * 2
        const gap = Math.max(7, Math.sqrt((w * h) / Math.max(1, each)))
        p.cols = Math.max(2, Math.floor(w / gap))
        p.rows = Math.max(2, Math.floor(h / gap))
        p.gap = Math.min(w / p.cols, h / p.rows)
        p.left = p.x + pad
        p.top = p.y + pad
        p.stepX = w / p.cols
        p.stepY = h / p.rows
        p.phase += p.dt * (1 + 2.5 * p.hot)
        p.time = time * 0.6 + p.phase
        p.px = pointer.active ? pointer.x : -1e5
        p.py = pointer.active ? pointer.y : -1e5
        p.pattern = patterns[p.seed % patterns.length]
      }
    },
    place(i, out) {
      out.accent = 0
      out.size = 0
      out.alpha = 0
      if (!plates.length) return
      const k = order[i]
      const p = plates[k % plates.length]
      const cell = Math.floor(k / plates.length)
      const used = cell < p.cols * p.rows
      const c = cell % p.cols
      const row = Math.floor(cell / p.cols) % p.rows
      out.x = p.left + (c + 0.5) * p.stepX
      out.y = p.top + (row + 0.5) * p.stepY
      if (!used) return
      let v = p.pattern((c + 0.5) / p.cols, (row + 0.5) / p.rows, p.w / p.h, p.time)
      const dx = out.x - p.px
      const dy = out.y - p.py
      v = clamp(v + 0.7 * p.hot * Math.exp(-(dx * dx + dy * dy) / 1800))
      out.size = p.gap * mix(0.16, 0.94, v)
      out.alpha = 1
      out.accent = p.hot
    },
  }
}

/* About: the same dots with nothing to do yet, drifting. */
export function createCloud(n, rnd) {
  const px = new Float32Array(n)
  const py = new Float32Array(n)
  const pz = new Float32Array(n)
  const weight = new Float32Array(n)
  const puffs = [[-0.5, 0.14, 0, 0.3], [0, -0.12, 0.1, 0.4], [0.46, 0.1, -0.1, 0.32], [0.1, 0.26, 0.25, 0.32], [-0.2, 0.2, -0.3, 0.3]]
  for (let i = 0; i < n; i++) {
    const [ox, oy, oz, s] = puffs[Math.floor(rnd() * puffs.length)]
    const a = rnd() * TAU
    const c = rnd() * 2 - 1
    const q = Math.sqrt(1 - c * c)
    const d = s * (0.25 + 1.0 * Math.pow(rnd(), 0.6))
    px[i] = ox + Math.cos(a) * q * d
    py[i] = oy + Math.sin(a) * q * d
    pz[i] = oz + c * d
    weight[i] = rnd()
  }
  let cx, cy, sx, sy, sin, cos, t

  return {
    update(rect, { time, tiltX }) {
      cx = rect.x + rect.w / 2
      cy = rect.y + rect.h / 2
      sx = Math.min(rect.w * 0.56, rect.h * 1.5)
      sy = Math.min(rect.h * 0.78, sx * 0.85)
      const turn = Math.sin(time * 0.16) * 0.7 + tiltX * 0.35
      sin = Math.sin(turn)
      cos = Math.cos(turn)
      t = time
    },
    place(i, out) {
      const x = px[i] * cos + pz[i] * sin
      const z = pz[i] * cos - px[i] * sin
      out.x = cx + (x + 0.03 * Math.sin(t * 0.5 + py[i] * 9 + weight[i] * 4)) * sx
      out.y = cy + (py[i] + 0.035 * Math.sin(t * 0.42 + px[i] * 7 + weight[i] * 5)) * sy
      const near = clamp(z * 0.8 + 0.5)
      out.size = mix(1.2, 4.4, near * weight[i] + 0.12)
      out.alpha = mix(0.3, 0.95, near)
      out.accent = weight[i] > 0.93 ? 1 : 0
    },
  }
}

/* Contact: a sealed envelope. It opens when the email button is hovered or focused. */
export function createEnvelope(n, rnd) {
  const order = shuffled(n, rnd)
  const PAPER = 0, FLAP = 1, LETTER = 2, SEAL = 3, SPARE = 4
  const kind = new Uint8Array(n)
  const ux = new Float32Array(n)
  const uy = new Float32Array(n)
  const heavy = new Float32Array(n)
  const H = 0.66 // height when the width is 1
  const TIP = 0.4 // how far down the flap reaches

  const spots = []
  const line = (k, x0, y0, x1, y1, count, w = 1) => {
    for (let j = 0; j < count; j++) {
      const f = j / count
      spots.push([k, mix(x0, x1, f), mix(y0, y1, f), w])
    }
  }
  const edge = Math.round(n * 0.045)
  line(PAPER, 0, 0, 1, 0, edge)
  line(PAPER, 1, 0, 1, H, Math.round(edge * H))
  line(PAPER, 1, H, 0, H, edge)
  line(PAPER, 0, H, 0, 0, Math.round(edge * H))
  line(PAPER, 0, H, 0.37, 0.3, Math.round(edge * 0.52), 0.7)
  line(PAPER, 1, H, 0.63, 0.3, Math.round(edge * 0.52), 0.7)
  line(FLAP, 0, 0, 0.45, TIP * 0.9, Math.round(edge * 0.64))
  line(FLAP, 1, 0, 0.55, TIP * 0.9, Math.round(edge * 0.64))
  for (let r = 0; r < 6; r++) line(LETTER, 0.2, 0.09 + r * 0.055, r === 5 ? 0.5 : 0.8, 0.09 + r * 0.055, Math.round(edge * 0.55), 0.7)
  const seal = Math.round(n * 0.035)
  for (let j = 0; j < seal; j++) {
    const d = 0.058 * Math.sqrt((j + 0.5) / seal)
    spots.push([SEAL, 0.5 + Math.cos(j * GOLDEN) * d, TIP + Math.sin(j * GOLDEN) * d, 1])
  }
  const step = Math.sqrt(H / (n * 0.34))
  for (let y = step; y < H - step / 2; y += step) {
    for (let x = step; x < 1 - step / 2; x += step) {
      const flapY = TIP * (1 - Math.abs(x - 0.5) * 2)
      if (Math.hypot(x - 0.5, y - TIP) < 0.066) continue // leave room for the seal
      spots.push([y < flapY ? FLAP : PAPER, x, y, 0.32])
    }
  }
  for (let i = 0; i < n; i++) {
    const s = spots[order[i]]
    kind[i] = s ? s[0] : SPARE
    ux[i] = s ? s[1] : 0.5
    uy[i] = s ? s[2] : 0.3
    heavy[i] = s ? s[3] : 0
  }

  let cx, cy, w, open, flap, sinX, cosX, sinY, cosY, unit
  return {
    update(rect, state) {
      cx = rect.x + rect.w / 2
      w = Math.min(rect.w * 0.86, (rect.h * 0.74) / H)
      open = smooth(state.open)
      cy = rect.y + rect.h / 2 + open * w * 0.17 // drops a little to make room for the flap
      flap = Math.cos(open * Math.PI * 0.86)
      unit = Math.max(2.6, w * 0.0105)
      sinX = Math.sin(-state.tiltY * 0.3); cosX = Math.cos(-state.tiltY * 0.3)
      sinY = Math.sin(state.tiltX * 0.45); cosY = Math.cos(state.tiltX * 0.45)
    },
    place(i, out) {
      const k = kind[i]
      let y = uy[i]
      let z = 0
      if (k === FLAP || k === SEAL) {
        z = y * Math.sin(open * Math.PI * 0.86) * 0.7
        y *= flap
      } else if (k === LETTER) {
        y -= open * 0.27
      }
      const x = ux[i] - 0.5
      y -= H / 2
      const x1 = x * cosY + z * sinY
      const z1 = z * cosY - x * sinY
      const y1 = y * cosX - z1 * sinX
      const persp = 1 / (1 - (z1 * cosX + y * sinX) * 0.45)
      out.x = cx + x1 * persp * w
      out.y = cy + y1 * persp * w
      out.size = unit * (0.35 + 0.75 * heavy[i])
      out.alpha = k === SPARE ? 0 : k === LETTER ? open * 0.9 : mix(0.45, 1, heavy[i])
      out.accent = k === SEAL ? 1 : 0
      if (k === SPARE) out.size = 0
    },
  }
}
