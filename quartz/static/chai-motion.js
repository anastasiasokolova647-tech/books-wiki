import scenes from "./chai-motion-scenes.js?v=4"

const effects = {
  cloud: { x: 13, y: 1.4, seconds: 23, opacity: 0.79 },
  leaves: { x: 7.4, y: 3.2, seconds: 8, opacity: 0.86 },
  water: { x: 7.3, y: 3.4, seconds: 6.2, opacity: 0.88 },
  reflection: { x: 6.6, y: 3.2, seconds: 6, opacity: 0.9 },
  stream: { x: 1.8, y: 6.8, seconds: 5.2, opacity: 0.87 },
  flame: { x: 0, y: 0, seconds: 4.5, opacity: 0.87 },
  rain: { x: 0, y: 0, seconds: 7.2, opacity: 0.79 },
  steam: { x: 0, y: 0, seconds: 5.4, opacity: 0.74 },
  snow: { x: 0, y: 0, seconds: 10, opacity: 0.75 },
}

const root = document.documentElement
const mobile = matchMedia("(max-width: 800px)")
const reduced = matchMedia("(prefers-reduced-motion: reduce)")
const supportsMasks = CSS.supports("mask-image", "radial-gradient(black, transparent)")
const layer = document.createElement("div")
layer.id = "chai-motion-layer"
layer.setAttribute("aria-hidden", "true")

let request
let source
let generation = 0
let patches = []
let pendingLayout = 0

function reset() {
  generation++
  source = undefined
  patches = []
  layer.replaceChildren()
  layer.remove()
}

function layout() {
  pendingLayout = 0
  if (!source || document.hidden) return
  const isMobile = mobile.matches
  const body = document.body.getBoundingClientRect()
  const viewportWidth = root.clientWidth
  const viewportHeight = window.innerHeight
  const box = isMobile ? body : { left: 0, top: 0, width: viewportWidth, height: viewportHeight }
  const scale = Math.max(box.width / source.width, box.height / source.height)
  const width = source.width * scale
  const height = source.height * scale
  const left = box.left + (box.width - width) / 2
  const top = box.top + (box.height - height) / 2
  const gradient =
    root.getAttribute("saved-theme") === "light"
      ? "linear-gradient(rgba(255,250,245,.20),rgba(255,250,245,.36))"
      : "linear-gradient(rgba(6,10,18,.24),rgba(6,10,18,.44))"

  let remaining = request.mode === "minimal" ? 1 : isMobile ? 2 : 4
  for (const { mask, texture, region } of patches) {
    const [, x, y, w, h] = region
    const patchWidth = w * width
    const patchHeight = h * height
    const patchX = left + x * width - patchWidth / 2
    const patchY = top + y * height - patchHeight / 2
    const visible =
      patchX < viewportWidth &&
      patchX + patchWidth > 0 &&
      patchY < viewportHeight &&
      patchY + patchHeight > 0
    // Avoid large compositing surfaces on very long mobile articles.
    const centerVisible = left + x * width > 0 && left + x * width < viewportWidth
    mask.hidden =
      !visible ||
      (isMobile && !centerVisible) ||
      remaining === 0 ||
      patchWidth * patchHeight > 1200000
    if (mask.hidden) continue
    remaining--
    Object.assign(mask.style, {
      left: `${patchX}px`,
      top: `${patchY}px`,
      width: `${patchWidth}px`,
      height: `${patchHeight}px`,
    })
    if (!texture) continue
    Object.assign(texture.style, {
      backgroundImage: `${gradient}, url("${request.url}")`,
      backgroundSize: `${box.width}px ${box.height}px, ${width}px ${height}px`,
      backgroundPosition: `${box.left - patchX + 16}px ${box.top - patchY + 16}px, ${left - patchX + 16}px ${top - patchY + 16}px`,
    })
  }
}

function queueLayout() {
  if (source && !pendingLayout && !document.hidden) {
    pendingLayout = requestAnimationFrame(layout)
  }
}

function addPatch(region, index, minimal) {
  const [kind] = region
  const { x, y, seconds, opacity } = effects[kind]
  const strength = minimal ? 0.54 : 1
  const mask = document.createElement("div")
  mask.className = "chai-motion-mask"
  mask.dataset.effect = kind
  mask.style.opacity = String(opacity * (minimal ? 0.88 : 1))
  if (kind === "rain" || kind === "snow" || kind === "steam") {
    const positions =
      kind === "steam"
        ? [
            [48, 62],
            [56, 61],
            [46, 65],
          ]
        : [
            [34, 17],
            [55, 24],
            [66, 12],
            [45, 37],
          ]
    positions.slice(0, minimal ? 1 : positions.length).forEach(([left, top], offset) => {
      const drop = document.createElement("i")
      drop.className = "chai-motion-drop"
      drop.style.left = `${left}%`
      drop.style.top = `${top}%`
      drop.style.animationDuration = `${seconds + offset * 3.7}s`
      drop.style.animationDelay = `-${1.2 + index * 2.9 + offset * 2.1}s`
      mask.append(drop)
    })
    layer.append(mask)
    patches.push({ mask, texture: null, region })
    return
  }
  const texture = document.createElement("div")
  texture.className = "chai-motion-texture"
  texture.style.setProperty("--chai-motion-x", `${x * strength}px`)
  texture.style.setProperty("--chai-motion-y", `${y * strength}px`)
  texture.style.animationDuration = `${(seconds * (1 + index * 0.11)) / (minimal ? 0.78 : 1)}s`
  texture.style.animationDelay = `-${index * 2.9}s`
  mask.append(texture)
  layer.append(mask)
  patches.push({ mask, texture, region })
}

export function update(file, url, mode) {
  if (request?.file === file && request.mode === mode) {
    queueLayout()
    return
  }
  reset()
  request = { file, url, mode }
  const regions = scenes[file]
  if (!supportsMasks || reduced.matches || mode === "off" || !regions || document.hidden) return
  const current = generation
  const photo = new Image()
  photo.onload = () => {
    if (generation !== current || document.hidden || reduced.matches) return
    source = { width: photo.naturalWidth, height: photo.naturalHeight }
    const minimal = mode === "minimal"
    regions.forEach((region, index) => {
      addPatch(region, index, minimal)
    })
    document.body.prepend(layer)
    layout()
  }
  photo.src = url
}

function resume() {
  if (!request) return
  const { file, url, mode } = request
  request = undefined
  update(file, url, mode)
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (pendingLayout) cancelAnimationFrame(pendingLayout)
    pendingLayout = 0
    reset()
  } else resume()
})
reduced.addEventListener("change", resume)
mobile.addEventListener("change", resume)
window.addEventListener("resize", queueLayout)
window.addEventListener(
  "scroll",
  () => {
    if (mobile.matches) queueLayout()
  },
  { passive: true },
)
if ("ResizeObserver" in window) new ResizeObserver(queueLayout).observe(document.body)
