// One cloud of dots, drawn by Three.js on a canvas fixed behind the page.
// The layout decides where the shapes go: every element with a `data-dots` attribute is a slot.
// Dots live in page coordinates, so they stay attached to the page while it scrolls.
import {
  BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, OrthographicCamera, Points, Scene, ShaderMaterial, WebGLRenderer,
} from 'three'
import { clamp, createCloud, createEnvelope, createEye, createPlates, random, smooth } from './shapes'

const IDLE_AFTER = 10 // seconds without input before the motion settles and drawing stops

const vertexShader = /* glsl */ `
  attribute vec3 look; // size, alpha, accent
  uniform float uDpr;
  varying float vAlpha;
  varying float vAccent;
  varying float vSize;
  void main() {
    vSize = look.x * uDpr;
    // Dots thinner than a pixel fade instead of flickering.
    vAlpha = look.y * min(1.0, vSize);
    vAccent = look.z;
    gl_PointSize = max(vSize, 1.0) + 1.5;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uPaper;
  uniform vec3 uAccent;
  uniform vec3 uAccentOnInk;
  uniform float uHeight;
  uniform float uInkTop; // where the black footer starts, in device pixels from the top
  varying float vAlpha;
  varying float vAccent;
  varying float vSize;
  void main() {
    float box = max(vSize, 1.0) + 1.5;
    float d = length(gl_PointCoord - 0.5) * box;
    float alpha = vAlpha * (1.0 - smoothstep(-0.5, 0.5, d - max(vSize, 1.0) * 0.5));
    if (alpha < 0.01) discard;
    float onInk = step(uInkTop, uHeight - gl_FragCoord.y);
    vec3 plain = mix(uInk, uPaper, onInk);
    vec3 accent = mix(uAccent, uAccentOnInk, onInk);
    gl_FragColor = vec4(mix(plain, accent, vAccent), alpha);
  }
`

// Theme colours are oklch(); a 2D canvas turns any CSS colour into plain RGB.
function themeColor(name) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  const color = new Color()
  color.r = r / 255
  color.g = g / 255
  color.b = b / 255
  return color
}

export function createDotField(canvas, { still = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' })
  const scene = new Scene()
  const camera = new OrthographicCamera(0, 1, 0, -1, -10, 10)

  // Moving: one set of dots visits every shape. Still: each shape gets its own set and nothing moves.
  const small = window.innerWidth < 768
  const perShape = still ? (small ? 2000 : 4000) : small ? 2800 : 7000
  const total = still ? perShape * 4 : perShape

  const rnd = random(7)
  const eye = createEye(perShape)
  const plates = createPlates(perShape, rnd)
  const cloud = createCloud(perShape, rnd)
  const envelope = createEnvelope(perShape, rnd)
  const shapes = [eye, plates, cloud, envelope]

  const position = new Float32Array(total * 3)
  const look = new Float32Array(total * 3)
  const speed = new Float32Array(total)
  const delay = new Float32Array(total)
  const arcX = new Float32Array(total)
  const arcY = new Float32Array(total)
  for (let i = 0; i < total; i++) {
    speed[i] = 7 + rnd() * 8
    delay[i] = rnd()
    const a = rnd() * Math.PI * 2
    const d = 30 + rnd() * 130
    arcX[i] = Math.cos(a) * d
    arcY[i] = Math.sin(a) * d
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3).setUsage(DynamicDrawUsage))
  geometry.setAttribute('look', new BufferAttribute(look, 3).setUsage(DynamicDrawUsage))
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uDpr: { value: 1 },
      uHeight: { value: 1 },
      uInkTop: { value: 1e6 },
      uInk: { value: themeColor('--color-ink') },
      uPaper: { value: themeColor('--color-paper') },
      uAccent: { value: themeColor('--color-accent') },
      uAccentOnInk: { value: themeColor('--color-accent-on-ink') },
    },
  })
  const points = new Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)

  /* ---- layout ---- */
  const empty = { x: 0, y: 0, w: 0, h: 0 }
  let view = { w: 1, h: 1 }
  let slots = { eye: empty, cloud: empty, envelope: empty }
  let cards = []
  let inkTop = 1e6
  let steps = [] // the scroll range over which each shape turns into the next

  const pageRect = (el) => {
    const r = el.getBoundingClientRect()
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height }
  }

  function measure() {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (w !== view.w || h !== view.h || dpr !== renderer.getPixelRatio()) {
      view = { w, h }
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      camera.right = w
      camera.bottom = -h
      camera.updateProjectionMatrix()
      material.uniforms.uDpr.value = dpr
      material.uniforms.uHeight.value = h * dpr
    }
    for (const name of ['eye', 'cloud', 'envelope']) {
      const el = document.querySelector(`[data-dots="${name}"]`)
      slots[name] = el ? pageRect(el) : empty
    }
    const known = new Map(cards.map((c) => [c.el, c]))
    cards = [...document.querySelectorAll('[data-dots="plate"]')].map((el) => ({
      el,
      card: el.closest('[data-dots-card]'),
      seed: Number(el.dataset.dotsSeed) || 0,
      hot: known.get(el)?.hot ?? 0,
      phase: known.get(el)?.phase ?? 0,
      dt: 0,
      ...pageRect(el),
    }))
    const footer = document.querySelector('[data-dots-ink]')
    inkTop = footer ? pageRect(footer).y : 1e6

    const screen = window.innerHeight
    const last = Math.max(1, document.documentElement.scrollHeight - screen)
    const tops = [cards[0]?.y ?? slots.eye.y + slots.eye.h, slots.cloud.y, slots.envelope.y]
    let previousEnd = 24
    steps = tops.map((top) => {
      let start = Math.max(previousEnd, top - screen * 0.95)
      let end = Math.max(start + screen * 0.25, top - screen * 0.66)
      // The page can run out of scroll before the last shapes are due, so pull them in.
      end = Math.min(end, last * 0.98)
      start = Math.min(start, end - Math.min(screen * 0.3, last * 0.2))
      previousEnd = end
      return { start, end }
    })
    wake()
  }

  /* ---- input ---- */
  const pointer = { x: 0, y: 0, active: false, clientX: 0, clientY: 0, seen: false }
  let hovered = null
  let wantOpen = false
  const noHover = window.matchMedia('(hover: none)')
  let arrivedAt = Infinity

  function onPointer(e) {
    pointer.clientX = e.clientX
    pointer.clientY = e.clientY
    pointer.seen = true
    pointer.active = e.pointerType !== 'touch'
    wake()
  }
  function onLeave() { pointer.active = false; wake() }
  function onTarget(e) {
    const el = e.target instanceof Element ? e.target : null
    hovered = el?.closest('[data-dots-card]') ?? null
    wantOpen = Boolean(el?.closest('[data-dots-open]'))
    wake()
  }
  function onBlur() { hovered = null; wantOpen = false; wake() }

  /* ---- drawing ---- */
  const from = { x: 0, y: 0, size: 0, alpha: 0, accent: 0 }
  const to = { x: 0, y: 0, size: 0, alpha: 0, accent: 0 }
  const gaze = { yaw: 0, pitch: 0, blink: 0 }
  const tilt = { x: 0, y: 0 }
  let open = 0
  let time = 0
  let energy = 1
  let nextBlink = 2.5
  let lastInput = performance.now()
  let lastFrame = 0
  let frame = 0
  let first = true

  function updateShapes(dt) {
    const ease = 1 - Math.exp(-dt * 6)
    const scrollY = window.scrollY
    pointer.x = pointer.clientX + window.scrollX
    pointer.y = pointer.clientY + scrollY

    // Without a pointer the eye looks at the headline, then down as the page scrolls.
    let lookX = slots.eye.y > 0 && slots.eye.x > view.w * 0.4 ? -0.35 : 0
    let lookY = -0.12 + clamp(scrollY / view.h) * 0.7
    if (pointer.seen && !still) {
      lookX = clamp((pointer.x - slots.eye.x - slots.eye.w / 2) / 620, -1, 1) * 0.5
      lookY = clamp((pointer.y - slots.eye.y - slots.eye.h / 2) / 520, -1, 1) * 0.45
    }
    gaze.yaw += (lookX - gaze.yaw) * (first ? 1 : ease)
    gaze.pitch += (lookY - gaze.pitch) * (first ? 1 : ease)
    if (time > nextBlink + 0.6) nextBlink = time + 3 + Math.random() * 4
    gaze.blink = still ? 0 : Math.sin(clamp((time - nextBlink) / 0.32) * Math.PI)

    const tx = pointer.active ? (pointer.clientX / view.w) * 2 - 1 : 0
    const ty = pointer.active ? (pointer.clientY / view.h) * 2 - 1 : 0
    tilt.x += (tx - tilt.x) * ease
    tilt.y += (ty - tilt.y) * ease
    // Phones cannot hover, so there the envelope opens shortly after it has formed on screen.
    const middle = slots.envelope.y + slots.envelope.h / 2 - scrollY
    const formed = scrollY >= (steps[2]?.end ?? Infinity) && middle > 0 && middle < window.innerHeight
    if (!formed) arrivedAt = Infinity
    else if (arrivedAt === Infinity) arrivedAt = time
    const opens = wantOpen || (!still && noHover.matches && time - arrivedAt > 0.9)
    open += ((opens ? 1 : 0) - open) * (opens && !wantOpen ? ease * 0.45 : ease)
    for (const c of cards) {
      c.dt = dt * energy
      c.hot += ((hovered && c.card === hovered ? 1 : 0) - c.hot) * ease
    }

    eye.update(slots.eye, gaze)
    plates.update(cards, { time, pointer })
    cloud.update(slots.cloud, { time, tiltX: tilt.x })
    envelope.update(slots.envelope, { open, tiltX: tilt.x, tiltY: tilt.y })
  }

  function write(i, t, k, kLook) {
    const j = i * 3
    position[j] += (t.x - position[j]) * k
    position[j + 1] += (-t.y - position[j + 1]) * k
    look[j] += (t.size - look[j]) * kLook
    look[j + 1] += (t.alpha - look[j + 1]) * kLook
    look[j + 2] += (t.accent - look[j + 2]) * kLook
  }

  function placeStill() {
    for (let i = 0; i < total; i++) {
      shapes[Math.floor(i / perShape)].place(i % perShape, to)
      write(i, to, 1, 1)
    }
  }

  function placeMoving(dt) {
    const scrollY = window.scrollY
    let stage = 0
    let progress = 0
    steps.forEach((s, k) => {
      if (scrollY > s.start) {
        stage = k
        progress = clamp((scrollY - s.start) / Math.max(1, s.end - s.start))
      }
    })
    const a = shapes[stage]
    const b = shapes[stage + 1]
    const kLook = 1 - Math.exp(-dt * 9)
    // A blink is quicker than a drift, so the dots keep up with the eyelid.
    const hurry = stage === 0 && progress === 0 && time > nextBlink ? 4 : 1

    for (let i = 0; i < total; i++) {
      // Dots leave a few at a time; those in the upper cards go before the lower ones.
      const wait = stage === 1 ? plates.rank(i) * 0.65 + delay[i] * 0.35 : delay[i]
      const p = progress === 0 ? 0 : smooth(progress * 1.7 - wait * 0.7)
      if (p <= 0) {
        a.place(i, to)
      } else {
        b.place(i, to)
        if (p < 1) {
          a.place(i, from)
          const bulge = Math.sin(p * Math.PI)
          to.x = from.x + (to.x - from.x) * p + arcX[i] * bulge
          to.y = from.y + (to.y - from.y) * p + arcY[i] * bulge
          // In flight they are small and pale, so text stays readable over them.
          to.size = (from.size + (to.size - from.size) * p) * (1 - 0.4 * bulge)
          to.alpha = (from.alpha + (to.alpha - from.alpha) * p) * (1 - 0.65 * bulge)
          to.accent = from.accent + (to.accent - from.accent) * p
        }
      }

      // The loose shapes make room for the cursor.
      if (pointer.active && (stage > 1 || p > 0)) {
        const dx = to.x - pointer.x
        const dy = to.y - pointer.y
        const d2 = dx * dx + dy * dy
        if (d2 < 8100 && d2 > 1) {
          const d = Math.sqrt(d2)
          const push = (1 - d / 90) ** 2 * 46
          to.x += (dx / d) * push
          to.y += (dy / d) * push
        }
      }

      if (first) {
        // They arrive from a loose scatter around the first shape.
        const j = i * 3
        position[j] = to.x + arcX[i] * 2.2
        position[j + 1] = -(to.y + arcY[i] * 2.2)
      }
      write(i, to, 1 - Math.exp(-dt * speed[i] * hurry), kLook)
    }
  }

  function draw(now) {
    frame = 0
    const dt = Math.min(0.05, lastFrame ? (now - lastFrame) / 1000 : 0.016)
    lastFrame = now
    const awake = now - lastInput < IDLE_AFTER * 1000
    energy += ((awake ? 1 : 0) - energy) * (1 - Math.exp(-dt * 2))
    if (!still) time += dt * energy

    updateShapes(dt)
    if (still) placeStill()
    else placeMoving(dt)
    first = false

    geometry.attributes.position.needsUpdate = true
    geometry.attributes.look.needsUpdate = true
    camera.position.y = -window.scrollY
    material.uniforms.uInkTop.value = (inkTop - window.scrollY) * material.uniforms.uDpr.value
    renderer.render(scene, camera)

    if (!still && !document.hidden && (awake || energy > 0.01)) frame = requestAnimationFrame(draw)
    else lastFrame = 0
  }

  function wake() {
    lastInput = performance.now()
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw)
  }

  /* ---- wiring ---- */
  const cleanup = new AbortController()
  const on = (target, type, fn) => target.addEventListener(type, fn, { passive: true, signal: cleanup.signal })
  on(window, 'scroll', wake)
  on(window, 'resize', measure)
  on(document, 'visibilitychange', wake)
  if (!still) {
    on(window, 'pointermove', onPointer)
    on(window, 'pointerdown', onPointer)
    on(document, 'pointerover', onTarget)
    on(document, 'focusin', onTarget)
    on(document, 'focusout', onBlur)
    on(document.documentElement, 'pointerleave', onLeave)
  }
  const resized = new ResizeObserver(measure)
  resized.observe(document.body)
  // Filtering the projects swaps cards without always changing the page height.
  const changed = new MutationObserver(measure)
  changed.observe(document.querySelector('main') ?? document.body, { childList: true, subtree: true })
  document.fonts?.ready.then(() => { if (!cleanup.signal.aborted) measure() })
  measure()

  return {
    destroy() {
      cleanup.abort()
      resized.disconnect()
      changed.disconnect()
      cancelAnimationFrame(frame)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
    },
  }
}
