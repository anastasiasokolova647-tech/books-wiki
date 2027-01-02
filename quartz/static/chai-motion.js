import scenes from "./chai-motion-scenes.js?v=6"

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
let canopy
const field = "chai-gallery/world/arti-field.webp"
const fieldFallback = [
  ["leaves", 0.15, 0.18, 0.17, 0.34],
  ["leaves", 0.26, 0.12, 0.19, 0.25],
  ["leaves", 0.39, 0.18, 0.24, 0.29],
  ["leaves", 0.5, 0.065, 0.25, 0.16],
  ["leaves", 0.58, 0.15, 0.19, 0.21],
  ["leaves", 0.7, 0.045, 0.22, 0.12],
  ["leaves", 0.12, 0.43, 0.1, 0.18],
  ["leaves", 0.94, 0.43, 0.12, 0.23],
]

function presenceScene() {
  return root.getAttribute("data-tea-presence") === "on"
    ? document.getElementById("tea-presence-scene")
    : null
}

function mountLayer() {
  // Keep the same canvas mounted: moving a composited canvas into a button
  // can break painting in installed Chromium apps.
  if (layer.parentElement !== document.body) document.body.prepend(layer)
  layer.style.position = "fixed"
  layer.style.pointerEvents = "none"
  // Above the fullscreen scene but below its later music controls at the same z-index.
  layer.style.zIndex = presenceScene() ? "2147483647" : "-1"
}

// The same continuous canopy movement on browsers without WebGL.
// SVG has a static base and a feathered local deformation, so the sky and
// architecture do not slide and no isolated moving circles are needed.
function makeSvgCanopy(photo, minimal) {
  if (!document.createElementNS || !CSS.supports("filter", "blur(1px)")) return null
  const w = photo.naturalWidth
  const h = photo.naturalHeight
  const frame = document.createElement("div")
  frame.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none"
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
  if (typeof svg.pauseAnimations !== "function") return null
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`)
  svg.setAttribute("preserveAspectRatio", "none")
  svg.style.cssText = "position:absolute;display:block;overflow:hidden;pointer-events:none"
  const period = minimal ? 17 : 11
  svg.innerHTML = `
    <defs>
      <filter id="chai-field-feather" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="10"/>
      </filter>
      <mask id="chai-field-foliage" maskUnits="userSpaceOnUse"
        x="0" y="0" width="${w}" height="${h}">
        <g filter="url(#chai-field-feather)">
          <g transform="scale(${w / 1000} ${h / 1000})">
            <path fill="white" d="M 65 -65 H 860 L 860 49 L 710 90 L 690 205
              L 570 270 L 525 328 L 465 340 L 370 320 L 290 295 L 210 350
              L 135 405 L 85 370 L 72 265 L 100 112 Z"/>
            <path fill="none" stroke="black" stroke-width="25" stroke-linecap="round"
              d="M 53 405 Q 68 210 190 -35 M 110 180 Q 230 105 400 -30"/>
            <ellipse fill="#777" cx="944" cy="423" rx="68" ry="135"/>
            <ellipse fill="#777" cx="112" cy="442" rx="43" ry="100"/>
            <ellipse fill="#666" cx="390" cy="460" rx="41" ry="70"/>
          </g>
        </g>
      </mask>
      <filter id="chai-field-wind" filterUnits="userSpaceOnUse"
        x="-50" y="-50" width="${w + 100}" height="${Math.ceil(h * 0.64) + 100}" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".006 .011"
          numOctaves="2" seed="7" result="noise"/>
        <feOffset in="noise" dx="0" dy="0" result="movingNoise">
          <animate attributeName="dx" values="-28;22;-12;-28" dur="${period}s" repeatCount="indefinite"/>
          <animate attributeName="dy" values="0;12;-9;0" dur="${period}s" repeatCount="indefinite"/>
        </feOffset>
        <feDisplacementMap in="SourceGraphic" in2="movingNoise"
          scale="${minimal ? 9 : 23}" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </defs>
    <image data-still width="${w}" height="${h}"/>
    <g mask="url(#chai-field-foliage)">
      <image data-wind width="${w}" height="${h}" filter="url(#chai-field-wind)"/>
    </g>
  `
  svg.querySelectorAll("image").forEach((image) => image.setAttribute("href", photo.src))
  frame.append(svg)
  const shade = document.createElement("div")
  shade.style.cssText = "position:absolute;inset:0;pointer-events:none;background-repeat:no-repeat"
  frame.append(shade)
  return {
    canvas: frame,
    layout(box, left, top, width, height, viewportWidth, viewportHeight, scene) {
      Object.assign(svg.style, {
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${height}px`,
      })
      shade.style.backgroundImage = scene
        ? "none"
        : root.getAttribute("saved-theme") === "light"
          ? "linear-gradient(rgba(255,250,245,.20),rgba(255,250,245,.36))"
          : "linear-gradient(rgba(6,10,18,.24),rgba(6,10,18,.44))"
      shade.style.backgroundSize = `${box.width}px ${box.height}px`
      shade.style.backgroundPosition = `${box.left}px ${box.top}px`
    },
    dispose() {
      svg.pauseAnimations()
    },
  }
}

function makeCanopy(photo, minimal) {
  const canvas = document.createElement("canvas")
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false })
  if (!gl) return null
  canvas.style.cssText = "display:block;width:100%;height:100%;pointer-events:none"
  const compile = (type, body) => {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, body)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader)
      throw new Error("Canopy shader failed")
    }
    return shader
  }
  let program
  let vertex
  let fragment
  try {
    vertex = compile(gl.VERTEX_SHADER, `
      attribute vec2 pos;
      varying vec2 screen;
      void main() {
        screen = vec2((pos.x + 1.0) * 0.5, (1.0 - pos.y) * 0.5);
        gl_Position = vec4(pos, 0.0, 1.0);
      }
    `)
    fragment = compile(gl.FRAGMENT_SHADER, `
      #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif
      varying vec2 screen;
      uniform sampler2D image;
      uniform vec4 crop;
      uniform vec2 gradientY;
      uniform float time;
      uniform float strength;
      uniform float theme;
      float oval(vec2 p, vec2 c, vec2 r) {
        return 1.0 - smoothstep(0.48, 1.0, length((p - c) / r));
      }
      float segment(vec2 p, vec2 a, vec2 b) {
        vec2 d = b - a;
        return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0));
      }
      void main() {
        vec2 p = crop.xy + screen * crop.zw;
        // A continuous wind field, not independently sliding rectangular copies.
        // The silhouette follows the whole overhanging canopy.
        float bottom = mix(0.37, 0.32, smoothstep(0.18, 0.52, p.x));
        bottom = mix(bottom, 0.22, smoothstep(0.48, 0.68, p.x));
        bottom = mix(bottom, 0.09, smoothstep(0.67, 0.85, p.x));
        float crown = (1.0 - smoothstep(bottom - 0.055, bottom + 0.018, p.y))
          * smoothstep(0.065, 0.155, p.x) * (1.0 - smoothstep(0.81, 0.86, p.x));
        // The trunk and thick main limbs stay fixed.
        float anchor = smoothstep(0.016, 0.045, segment(p, vec2(0.065, 0.26), vec2(0.20, 0.0)));
        anchor *= smoothstep(0.012, 0.038, segment(p, vec2(0.12, 0.14), vec2(0.39, 0.0)));
        crown *= anchor;
        float distant = max(oval(p, vec2(0.94, 0.43), vec2(0.105, 0.14)),
          max(oval(p, vec2(0.12, 0.43), vec2(0.05, 0.12)),
          oval(p, vec2(0.39, 0.46), vec2(0.048, 0.075))));
        float amount = max(crown, distant * 0.25) * strength;
        float wind = sin(time * 1.22 + p.x * 14.0 + p.y * 8.0);
        float flutter = sin(time * 2.4 - p.x * 64.0 + p.y * 36.0);
        vec2 drift = vec2(0.0042 * wind + 0.0016 * flutter,
          0.0031 * sin(time * 1.17 + p.x * 16.0 - p.y * 10.0) + 0.0011 * flutter);
        vec3 color = texture2D(image, clamp(p + amount * drift, 0.0, 1.0)).rgb;
        float y = clamp(gradientY.x + screen.y * gradientY.y, 0.0, 1.0);
        if (theme > 1.5) color = mix(color, vec3(1.0, 0.9804, 0.9608), mix(0.20, 0.36, y));
        else if (theme > 0.5) color = mix(color, vec3(0.0235, 0.0392, 0.0706), mix(0.24, 0.44, y));
        gl_FragColor = vec4(color, 1.0);
      }
    `)
    program = gl.createProgram()
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Canopy link failed")
  } catch {
    if (program) gl.deleteProgram(program)
    if (vertex) gl.deleteShader(vertex)
    if (fragment) gl.deleteShader(fragment)
    return null
  }
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const pos = gl.getAttribLocation(program, "pos")
  gl.enableVertexAttribArray(pos)
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo)
  const uniforms = Object.fromEntries(
    ["crop", "gradientY", "time", "strength", "theme"].map((name) => [
      name,
      gl.getUniformLocation(program, name),
    ]),
  )
  gl.uniform1f(uniforms.strength, minimal ? 0.42 : 1)
  let frame = 0
  let last = -Infinity
  const start = performance.now()
  function draw(now) {
    frame = requestAnimationFrame(draw)
    if (now - last < (minimal ? 65 : 32)) return
    last = now
    gl.uniform1f(uniforms.time, (now - start) / 1000 * (minimal ? 0.7 : 1))
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  return {
    canvas,
    layout(box, left, top, width, height, viewportWidth, viewportHeight, scene) {
      const ratio = Math.min(1, 1440 / Math.max(viewportWidth, viewportHeight))
      const canvasWidth = Math.max(1, Math.round(viewportWidth * ratio))
      const canvasHeight = Math.max(1, Math.round(viewportHeight * ratio))
      if (canvas.width !== canvasWidth) canvas.width = canvasWidth
      if (canvas.height !== canvasHeight) canvas.height = canvasHeight
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform4f(uniforms.crop, -left / width, -top / height, viewportWidth / width, viewportHeight / height)
      gl.uniform2f(uniforms.gradientY, -box.top / box.height, viewportHeight / box.height)
      gl.uniform1f(uniforms.theme, scene ? 0 : root.getAttribute("saved-theme") === "light" ? 2 : 1)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      if (!frame) frame = requestAnimationFrame(draw)
    },
    dispose() {
      cancelAnimationFrame(frame)
      gl.deleteTexture(texture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}


function reset() {
  generation++
  canopy?.dispose()
  canopy = undefined
  source = undefined
  patches = []
  layer.replaceChildren()
  layer.remove()
}

function layout() {
  pendingLayout = 0
  if (!source || document.hidden) return
  mountLayer()
  const scene = presenceScene()
  const isMobile = mobile.matches && !scene
  const body = document.body.getBoundingClientRect()
  const viewportWidth = root.clientWidth
  const viewportHeight = window.innerHeight
  const box = isMobile ? body : { left: 0, top: 0, width: viewportWidth, height: viewportHeight }
  const scale = Math.max(box.width / source.width, box.height / source.height)
  const width = source.width * scale
  const height = source.height * scale
  const left = box.left + (box.width - width) / 2
  const top = box.top + (box.height - height) / 2
  if (canopy) {
    canopy.layout(box, left, top, width, height, viewportWidth, viewportHeight, scene)
    return
  }
  const gradient =
    root.getAttribute("saved-theme") === "light"
      ? "linear-gradient(rgba(255,250,245,.20),rgba(255,250,245,.36))"
      : "linear-gradient(rgba(6,10,18,.24),rgba(6,10,18,.44))"

  let remaining = request.mode === "minimal" ? 1 : request.file === field ? 8 : isMobile ? 2 : 4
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
      (isMobile && !centerVisible && request.file !== field) ||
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
      backgroundImage: scene ? `url("${request.url}")` : `${gradient}, url("${request.url}")`,
      backgroundSize: scene ? `${width}px ${height}px` : `${box.width}px ${box.height}px, ${width}px ${height}px`,
      backgroundPosition: scene
        ? `${left - patchX + 16}px ${top - patchY + 16}px`
        : `${box.left - patchX + 16}px ${box.top - patchY + 16}px, ${left - patchX + 16}px ${top - patchY + 16}px`,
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
  const regions = file === field ? fieldFallback : scenes[file]
  if (!supportsMasks || reduced.matches || mode === "off" || !regions || document.hidden) return
  const current = generation
  const photo = new Image()
  photo.onload = () => {
    if (generation !== current || document.hidden || reduced.matches) return
    source = { width: photo.naturalWidth, height: photo.naturalHeight }
    const minimal = mode === "minimal"
    if (file === field) {
      try {
        canopy = makeCanopy(photo, minimal)
      } catch {
        canopy = undefined
      }
      if (!canopy) {
        try {
          canopy = makeSvgCanopy(photo, minimal)
        } catch {
          canopy = undefined
        }
      }
    }
    if (canopy) {
      const canvas = canopy.canvas
      canvas.addEventListener("webglcontextlost", () => {
        if (canopy?.canvas !== canvas) return
        canopy.dispose()
        canopy = undefined
        layer.replaceChildren()
        try {
          canopy = makeSvgCanopy(photo, minimal)
        } catch {}
        if (canopy) layer.append(canopy.canvas)
        else regions.forEach((region, index) => addPatch(region, index, minimal))
        layout()
      }, { once: true })
      layer.append(canvas)
    } else {
      regions.forEach((region, index) => addPatch(region, index, minimal))
    }
    mountLayer()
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
new MutationObserver(() => {
  if (source && !document.hidden) {
    layout()
    queueLayout()
  }
}).observe(root, {
  attributes: true,
  attributeFilter: ["data-tea-presence"],
})
window.addEventListener(
  "scroll",
  () => {
    if (mobile.matches) queueLayout()
  },
  { passive: true },
)
if ("ResizeObserver" in window) new ResizeObserver(queueLayout).observe(document.body)

