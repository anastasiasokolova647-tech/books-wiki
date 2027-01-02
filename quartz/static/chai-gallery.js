;(() => {
  if (window.__chaiGalleryLoaded) return
  window.__chaiGalleryLoaded = true
  const ROOT = "/books-wiki/static/"
  const pictures = [
    {
      file: "chai-gallery/world/mountain-library.png",
      kind: "day",
      title: "Бібліотека над долиною",
      source: "Дівчинка-веселка · мотив бібліотеки",
      place: "library",
      manual: true,
      original: false,
    },
    {
      file: "chai-gallery/world/arti-field.webp",
      kind: "night",
      title: "Колода Арті й Хетті",
      source: "Сад, що слухає · Епілог",
      place: "garden",
      manual: true,
      original: false,
    },
    {
      file: "chai-gallery/world/open-forest-window.webp",
      kind: "day",
      title: "Кімната з видом на ліс",
      source: "Твій рай · Кімната з видом на ліс",
      place: "forest",
      manual: true,
      original: false,
    },
    {
      file: "chai-gallery/world/ocean-gulls.webp",
      kind: "day",
      title: "Берег із чайками",
      source: "Твій рай · Знайомство з океаном",
      place: "lake",
      manual: true,
      original: false,
    },
    {
      file: "chai-gallery/world/blue-lake.webp",
      kind: "day",
      title: "Озеро в обіймах мису",
      source: "Крила надії · Навчи сміятись сонцю у вікні",
      place: "lake",
      manual: true,
      original: false,
    },
    {
      file: "chai-gallery/world/cliff-path.webp",
      kind: "day",
      title: "Стежинка у скелях",
      source: "Ліхтар · Стежинка у скелях",
      place: "mountains",
      manual: true,
      original: false,
    },
    {
      file: "chai-gallery/world/hearth.webp",
      kind: "night",
      title: "Приходь грітися біля каміну",
      source: "Твій рай · Приходь грітися біля каміну",
      place: "home",
      manual: true,
      original: false,
    },
    {
      file: "chai-gallery/world/garden-bench.webp",
      kind: "day",
      title: "Лавка в раю",
      source: "Ліхтар · До зустрічі",
      place: "garden",
      manual: true,
      original: false,
    },
    {
      file: "chai-gallery/world/forest-lantern.webp",
      kind: "night",
      title: "Лісова стежинка біля ліхтаря",
      source: "Ліхтар · Ліхтар",
      place: "forest",
      manual: true,
      original: false,
    },
    {
      file: "chai-gallery/world/winter-tea.webp",
      kind: "night",
      title: "Зимовий вечір, теплий плед і чай",
      source: "Всесвіт у Всесвіті · Зимовий вечір, теплий плед і чай",
      place: "home",
      manual: true,
      original: false,
    },
    {
      file: "chai-gallery/cry/night-haven.webp",
      kind: "night",
      title: "Нічна пристань",
      mood: "cry",
      original: false,
    },
    {
      file: "chai-gallery/cry/under-blanket.webp",
      kind: "night",
      title: "Під ковдрою",
      mood: "cry",
      original: false,
    },
    {
      file: "chai-gallery/cry/coastal-hideaway.webp",
      kind: "night",
      title: "Далеко від світу",
      mood: "cry",
      original: false,
    },
    {
      file: "chai-gallery/cry/rainy-garden.webp",
      kind: "night",
      title: "Нехай дощ поплаче зі мною",
      mood: "cry",
      original: false,
    },
    {
      file: "chai-gallery/rest/winter-home.webp",
      kind: "night",
      title: "Зимовий дім",
      mood: "rest",
      original: false,
    },
    {
      file: "chai-gallery/rest/soft-afternoon.webp",
      kind: "day",
      title: "Після дощу",
      mood: "rest",
      original: false,
    },
    {
      file: "chai-gallery/rest/lake-evening.webp",
      kind: "night",
      title: "Вечір біля озера",
      mood: "rest",
      original: false,
    },
    {
      file: "chai-gallery/rest/spring-rain.webp",
      kind: "day",
      title: "Весняна кімната",
      mood: "rest",
      original: false,
    },
    {
      file: "chai-opivnochi-bg-2.png",
      kind: "night",
      title: "Оригінальний нічний",
      original: true,
    },
    { file: "chai-opivnochi-light.png", kind: "day", title: "Оригінальний денний", original: true },
    {
      file: "chai-gallery/chai-01.png",
      kind: "day",
      title: "Хмари над світом",
      place: "sky",
      original: false,
    },
    {
      file: "chai-gallery/chai-02.png",
      kind: "day",
      title: "Сонячна долина",
      place: "mountains",
      original: false,
    },
    {
      file: "chai-gallery/chai-03.png",
      kind: "night",
      title: "Місячна тиша",
      place: "lake",
      original: false,
    },
    {
      file: "chai-gallery/chai-04.png",
      kind: "night",
      title: "Вечірнє світло в горах",
      place: "mountains",
      original: false,
    },
    {
      file: "chai-gallery/chai-05.png",
      kind: "night",
      title: "Захід сонця над озером",
      place: "lake",
      original: false,
    },
    {
      file: "chai-gallery/chai-06.png",
      kind: "night",
      title: "Золото хмар",
      place: "sky",
      original: false,
    },
    {
      file: "chai-gallery/chai-07.png",
      kind: "day",
      title: "Будиночок біля гірського озера",
      place: "mountains",
      original: false,
    },
    {
      file: "chai-gallery/chai-08.png",
      kind: "night",
      title: "Лісова стежка з ліхтарем",
      place: "forest",
      original: false,
    },
    {
      file: "chai-gallery/chai-09.png",
      kind: "night",
      title: "Зоряне небо",
      place: "sky",
      original: false,
    },
    {
      file: "chai-gallery/chai-10.png",
      kind: "day",
      title: "Луг під горами",
      place: "mountains",
      original: false,
    },
    {
      file: "chai-gallery/chai-11.png",
      kind: "day",
      title: "Струмок у зеленому лісі",
      place: "forest",
      original: false,
    },
    {
      file: "chai-gallery/chai-12.png",
      kind: "night",
      title: "Вечір у квітучій долині",
      place: "mountains",
      original: false,
    },
    {
      file: "chai-gallery/chai-13.png",
      kind: "night",
      title: "Зорі над озером",
      place: "lake",
      original: false,
    },
    {
      file: "chai-gallery/chai-14.png",
      kind: "night",
      title: "Тераса біля нічної води",
      place: "lake",
      original: false,
    },
    {
      file: "chai-gallery/chai-15.png",
      kind: "night",
      title: "Нічний лісовий струмок",
      place: "forest",
      original: false,
    },
  ]
  // Fixed filename order matches the 5 × 7 preview atlas. New scenes fall back to lazy images.
  const previewOrder = [
    "chai-gallery/world/mountain-library.png",
    "chai-gallery/world/arti-field.webp",
    "chai-gallery/world/open-forest-window.webp",
    "chai-gallery/world/ocean-gulls.webp",
    "chai-gallery/world/blue-lake.webp",
    "chai-gallery/world/cliff-path.webp",
    "chai-gallery/world/hearth.webp",
    "chai-gallery/world/garden-bench.webp",
    "chai-gallery/world/forest-lantern.webp",
    "chai-gallery/world/winter-tea.webp",
    "chai-gallery/cry/night-haven.webp",
    "chai-gallery/cry/under-blanket.webp",
    "chai-gallery/cry/coastal-hideaway.webp",
    "chai-gallery/cry/rainy-garden.webp",
    "chai-gallery/rest/winter-home.webp",
    "chai-gallery/rest/soft-afternoon.webp",
    "chai-gallery/rest/lake-evening.webp",
    "chai-gallery/rest/spring-rain.webp",
    "chai-opivnochi-bg-2.png",
    "chai-opivnochi-light.png",
    "chai-gallery/chai-01.png",
    "chai-gallery/chai-02.png",
    "chai-gallery/chai-03.png",
    "chai-gallery/chai-04.png",
    "chai-gallery/chai-05.png",
    "chai-gallery/chai-06.png",
    "chai-gallery/chai-07.png",
    "chai-gallery/chai-08.png",
    "chai-gallery/chai-09.png",
    "chai-gallery/chai-10.png",
    "chai-gallery/chai-11.png",
    "chai-gallery/chai-12.png",
    "chai-gallery/chai-13.png",
    "chai-gallery/chai-14.png",
    "chai-gallery/chai-15.png",
  ]
  const key = "chai-gallery-choice-v1"
  const autoKey = "chai-gallery-auto-v1"
  const read = (k, fallback) => {
    try {
      return localStorage.getItem(k) ?? fallback
    } catch {
      return fallback
    }
  }
  const save = (k, v) => {
    try {
      localStorage.setItem(k, v)
    } catch {}
  }
  let selected = read(key, "chai-opivnochi-bg-2.png")
  if (!pictures.some((p) => p.file === selected)) selected = "chai-opivnochi-bg-2.png"
  let auto = read(autoKey, "off") === "on"
  const motionKey = "chai-motion-v1"
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
  let motionMode = read(motionKey, "living")
  if (!["living", "minimal", "off"].includes(motionMode)) motionMode = "minimal"
  let motionModule
  let motionRevision = 0
  const nightScene = "chai-opivnochi-bg-2.png"
  const rainScene = "chai-gallery/cry/rainy-garden.webp"
  const roomLayers = {
    "chai-gallery/cry/under-blanket.webp": "under-blanket",
    "chai-gallery/cry/night-haven.webp": "night-haven",
    "chai-gallery/rest/soft-afternoon.webp": "soft-afternoon",
    "chai-gallery/rest/winter-home.webp": "winter-home",
    "chai-gallery/rest/lake-evening.webp": "lake-evening",
    "chai-gallery/rest/spring-rain.webp": "spring-rain",
  }
  const videoFiles = {
    "chai-opivnochi-light.png": "light.mp4",
    "chai-gallery/cry/coastal-hideaway.webp": "coastal-real-surf.mp4",
  }

  let activeMotionFile
  let ambientVideo

  // Coastal terrace: the surf stays in the existing video. Local, feathered
  // layers use the original 1672 × 941 photograph and track object-fit: cover.
  const coastalScene = "chai-gallery/cry/coastal-hideaway.webp"
  let coastalOverlay, coastalFrame, coastalObserver
  const coastalStyle = `
    #chai-coastal-overlay {position:absolute;inset:0;overflow:hidden;pointer-events:none;isolation:isolate}
    #chai-coastal-frame {position:absolute;left:50%;top:50%;width:1672px;height:941px;transform-origin:center;pointer-events:none}
    #chai-coastal-frame .coastal-patch {position:absolute;overflow:hidden;pointer-events:none;mask-image:radial-gradient(ellipse closest-side,#000 21%,#000d 51%,transparent 100%);-webkit-mask-image:radial-gradient(ellipse closest-side,#000 21%,#000d 51%,transparent 100%)}
    #chai-coastal-frame .coastal-texture {position:absolute;inset:-24px;background-repeat:no-repeat;animation:coastal-cloud-drift var(--seconds) ease-in-out infinite;animation-delay:var(--delay);will-change:transform}
    #chai-coastal-frame .coastal-flowers .coastal-texture {transform-origin:50% 78%;animation-name:coastal-flower-sway}
    #chai-coastal-frame .coastal-lamp .coastal-texture {animation-name:coastal-lamp-glow;will-change:filter}
    #chai-coastal-frame .coastal-vapor {position:absolute;left:718px;top:604px;width:13px;height:58px;border-radius:65% 35% 48% 52%;background:radial-gradient(ellipse at 50% 65%,rgba(240,224,203,.34) 0%,rgba(233,218,201,.15) 32%,rgba(233,218,201,0) 73%);filter:blur(1.1px);transform-origin:50% 100%;opacity:0;animation:coastal-steam-rise var(--seconds) linear infinite;animation-delay:var(--delay);will-change:transform,opacity}
    #chai-coastal-overlay[data-minimal] .coastal-patch {opacity:.65}
    #chai-coastal-overlay[data-minimal] .coastal-vapor {animation-duration:10s}
    @keyframes coastal-cloud-drift {0%,100%{transform:translate(0,0)} 35%{transform:translate(19px,-1px)} 70%{transform:translate(-14px,3px)}}
    @keyframes coastal-flower-sway {0%,100%{transform:translate(0,0) rotate(0deg)} 29%{transform:translate(3.2px,-1px) rotate(1.25deg)} 61%{transform:translate(-2.7px,.7px) rotate(-.9deg)} 84%{transform:translate(1px,0) rotate(.35deg)}}
    @keyframes coastal-lamp-glow {0%,100%{filter:brightness(1)} 19%{filter:brightness(1.15)} 37%{filter:brightness(1.03)} 54%{filter:brightness(1.19)} 78%{filter:brightness(1.04)}}
    @keyframes coastal-steam-rise {0%{opacity:0;transform:translate(0,0) scale(.62,.62) rotate(-12deg)} 18%{opacity:.68} 46%{opacity:.6;transform:translate(9px,-19px) scale(1.1,1.1) rotate(14deg)} 72%{opacity:.25;transform:translate(-8px,-46px) scale(1.65,1.3) rotate(-17deg)} 100%{opacity:0;transform:translate(14px,-76px) scale(2.25,1.5) rotate(8deg)}}
    @media (prefers-reduced-motion:reduce){#chai-coastal-overlay{display:none!important}}
  `
  function layoutCoastal() {
    if (!coastalFrame || !coastalOverlay) return
    const box = coastalOverlay.getBoundingClientRect()
    if (!box.width || !box.height) return
    const scale = Math.max(box.width / 1672, box.height / 941)
    coastalFrame.style.transform = "translate(-50%,-50%) scale(" + scale + ")"
  }

  function syncCoastal(enabled) {
    const scene = document.getElementById("tea-presence-scene")
    if (!enabled || activeMotionFile !== coastalScene || !scene) {
      coastalObserver?.disconnect()
      coastalObserver = undefined
      coastalOverlay?.remove()
      coastalOverlay = coastalFrame = undefined
      window.removeEventListener("resize", layoutCoastal)
      return
    }
    if (!coastalOverlay || coastalOverlay.parentElement !== scene) {
      if (!document.getElementById("chai-coastal-style")) {
        const style = document.createElement("style")
        style.id = "chai-coastal-style"
        style.textContent = coastalStyle
        document.head.appendChild(style)
      }
      coastalOverlay = document.createElement("span")
      coastalOverlay.id = "chai-coastal-overlay"
      coastalOverlay.setAttribute("aria-hidden", "true")
      coastalFrame = document.createElement("span")
      coastalFrame.id = "chai-coastal-frame"
      coastalOverlay.append(coastalFrame)
      const patches = [
        // x, y, width, height, motion, period, phase in the original image
        [720, 115, 690, 210, "cloud", 34, -8],
        [615, 240, 817, 123, "cloud", 44, -17],
        [695, 477, 196, 143, "flowers", 6.9, -1.2],
        [1033, 531, 314, 110, "flowers", 9.1, -3.8],
        [371, 126, 105, 320, "flowers", 8.4, -4.4],
        [1511, 571, 155, 223, "flowers", 7.8, -2.9],
        [601, 521, 83, 127, "lamp", 4.8, -1.3],
      ]
      for (const [x, y, w, h, kind, seconds, delay] of patches) {
        const mask = document.createElement("span")
        mask.className = "coastal-patch coastal-" + kind
        Object.assign(mask.style, {
          left: x + "px",
          top: y + "px",
          width: w + "px",
          height: h + "px",
        })
        const texture = document.createElement("span")
        texture.className = "coastal-texture"
        texture.style.backgroundImage = `url("${ROOT}${coastalScene}")`
        texture.style.backgroundSize = "1672px 941px"
        texture.style.backgroundPosition = `${24 - x}px ${24 - y}px`
        texture.style.setProperty("--seconds", seconds + "s")
        texture.style.setProperty("--delay", delay + "s")
        mask.append(texture)
        coastalFrame.append(mask)
      }
      for (const [x, y, width, seconds, delay] of [
        [718, 604, 13, 5.9, -1.1],
        [730, 606, 17, 7.4, -3.9],
        [711, 611, 10, 6.8, -5.2],
        [740, 604, 12, 8.1, -2.2],
        [722, 615, 20, 7.2, -6.4],
      ]) {
        const vapor = document.createElement("span")
        vapor.className = "coastal-vapor"
        Object.assign(vapor.style, { left: x + "px", top: y + "px", width: width + "px" })
        vapor.style.setProperty("--seconds", seconds + "s")
        vapor.style.setProperty("--delay", delay + "s")
        coastalFrame.append(vapor)
      }
      scene.append(coastalOverlay)
      if ("ResizeObserver" in window) {
        coastalObserver = new ResizeObserver(layoutCoastal)
        coastalObserver.observe(scene)
      }
      window.addEventListener("resize", layoutCoastal)
    }
    coastalOverlay.toggleAttribute("data-minimal", motionMode === "minimal")
    layoutCoastal()
  }

  function syncAmbientVideo() {
    const file = videoFiles[activeMotionFile]
    const enabled =
      motionMode !== "off" &&
      !reducedMotion.matches &&
      !document.hidden &&
      document.documentElement.getAttribute("data-tea-presence") === "on"

    document.documentElement.toggleAttribute(
      "data-chai-night-loop",
      enabled && activeMotionFile === nightScene,
    )

    document.documentElement.toggleAttribute(
      "data-chai-rain-loop",
      enabled && activeMotionFile === rainScene,
    )

    syncCoastal(enabled)

    const room = roomLayers[activeMotionFile]
    const root = document.documentElement
    if (enabled && room) {
      root.setAttribute("data-chai-room-loop", room)
      root.style.setProperty(
        "--chai-room-motion",
        `url("${ROOT}animated-backgrounds/${room}-presence.svg?v=${room === "soft-afternoon" ? 5 : 3}")`,
      )
    } else {
      root.removeAttribute("data-chai-room-loop")
      root.style.removeProperty("--chai-room-motion")
    }

    if (!enabled || !file) {
      if (ambientVideo) {
        ambientVideo.pause()
        ambientVideo.remove()
        ambientVideo = null
      }
      return
    }

    if (!ambientVideo) {
      ambientVideo = document.createElement("video")
      ambientVideo.id = "chai-motion-layer"
      ambientVideo.muted = true
      ambientVideo.defaultMuted = true
      ambientVideo.loop = true
      ambientVideo.playsInline = true
      ambientVideo.setAttribute("aria-hidden", "true")
      const video = ambientVideo
      video.addEventListener("playing", () => video.setAttribute("data-ready", ""))
      video.addEventListener("error", () => video.removeAttribute("data-ready"))
      ambientVideo.style.cssText =
        "position:fixed;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:0;"
      document.body.prepend(ambientVideo)
    }

    const url = ROOT + "animated-backgrounds/" + file
    if (ambientVideo.getAttribute("src") !== url) {
      ambientVideo.removeAttribute("data-ready")
      ambientVideo.src = url
    }
    ambientVideo.playbackRate = motionMode === "minimal" ? 0.65 : 1
    ambientVideo.play().catch(() => {})
  }

  new MutationObserver(syncAmbientVideo).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-tea-presence"],
  })
  document.addEventListener("visibilitychange", syncAmbientVideo)

  function applyMotion(file) {
    activeMotionFile = file
    if (
      file === nightScene ||
      file === rainScene ||
      roomLayers[file] ||
      videoFiles[file]
    ) {
      ++motionRevision
      if (motionModule) {
        motionModule.then(({ update }) => {
          update(file, ROOT + file, "off")
          syncAmbientVideo()
        })
      } else {
        syncAmbientVideo()
      }
      return
    }
    syncAmbientVideo()
    const revision = ++motionRevision
    const mode = reducedMotion.matches ? "off" : motionMode
    if (!motionModule && mode === "off") return
    motionModule ??= import("./chai-motion.js?v=10")
    motionModule
      .then(({ update }) => {
        if (revision === motionRevision) update(file, ROOT + file, mode)
      })
      .catch(() => {})
  }
  const hourMode = () => {
    const h = new Date().getHours()
    return h >= 7 && h < 19 ? "day" : "night"
  }
  function apply() {
    if (!document.body) return
    const candidates = pictures.filter((p) => !p.mood && !p.manual && p.kind === hourMode())
    const today = Math.floor(Date.now() / 86400000)
    const file = auto ? candidates[today % candidates.length].file : selected
    document.documentElement.style.setProperty("--chai-gallery-image", `url("${ROOT}${file}")`)
    const light = document.documentElement.getAttribute("saved-theme") === "light"
    const overlay = light
      ? "linear-gradient(rgba(255,250,245,.20),rgba(255,250,245,.36))"
      : "linear-gradient(rgba(6,10,18,.24),rgba(6,10,18,.44))"
    document.body.style.setProperty(
      "background",
      `${overlay}, url("${ROOT}${file}") center center / cover ${matchMedia("(max-width: 800px)").matches ? "scroll" : "fixed"} no-repeat`,
      "important",
    )
    document.documentElement.setAttribute("data-chai-gallery", "active")
    applyMotion(file)
    const motionNote = document.querySelector("#chai-motion-system-note")
    if (motionNote) motionNote.hidden = !reducedMotion.matches || motionMode === "off"
    const label = document.querySelector("#chai-gallery-current")
    if (label)
      label.textContent =
        (pictures.find((p) => p.file === file)?.title ?? "Краєвид") + (auto ? " · автоматично" : "")
    const toggle = document.querySelector("#chai-gallery-auto")
    if (toggle) toggle.checked = auto
    document
      .querySelectorAll("[data-chai-pick]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(!auto && b.dataset.chaiPick === selected)),
      )
  }
  function mount() {
    if (!document.body || document.getElementById("chai-gallery-panel")) return
    const panel = document.createElement("details")
    panel.id = "chai-gallery-panel"
    panel.innerHTML = `<summary>🌿 Кімнати й краєвиди <span id="chai-gallery-current"></span></summary>
      <div class="chai-gallery-inner"><label class="chai-gallery-switch"><input id="chai-gallery-auto" type="checkbox"> Автоматично змінювати день / ніч (новий краєвид щодня)</label>
      <label class="chai-gallery-switch chai-motion-setting" for="chai-motion-mode">Живий простір
      <select id="chai-motion-mode"><option value="living">Живий простір</option>
      <option value="minimal">Мінімальний рух</option><option value="off">Без анімації</option></select></label>
      <small id="chai-motion-system-note" hidden>Рух призупинено системним налаштуванням.</small>
      <div class="chai-world-groups"></div></div>`
    const motionSelect = panel.querySelector("#chai-motion-mode")
    motionSelect.value = motionMode
    motionSelect.addEventListener("change", () => {
      motionMode = motionSelect.value
      save(motionKey, motionMode)
      apply()
    })
    const groups = panel.querySelector(".chai-world-groups")
    const sections = [
      ["library", "Бібліотека"],
      ["home", "Дім і камін"],
      ["garden", "Сад і галявини"],
      ["mountains", "Гори й долини"],
      ["forest", "Ліс і струмки"],
      ["lake", "Море, озера й тераси"],
      ["sky", "Небо"],
      ["rest", "Хочу тиші і відпочинку"],
      ["cry", "Хочу поплакати"],
      ["classic", "Класична Чайна"],
    ]
    const placeOf = (p) => p.mood || p.place || "classic"
    const activePlace = placeOf(pictures.find((p) => p.file === selected) || pictures[0])
    for (const [group, title] of sections) {
      const scenes = pictures.filter((p) => placeOf(p) === group)
      if (!scenes.length) continue
      const section = document.createElement("details")
      section.className = "chai-world-group"
      section.open = group === activePlace
      const heading = document.createElement("summary")
      heading.textContent = title
      const grid = document.createElement("div")
      grid.className = "chai-gallery-grid"
      section.append(heading, grid)
      section.addEventListener("toggle", () => {
        if (section.open) {
          groups.querySelectorAll(".chai-world-group[open]").forEach((other) => {
            if (other !== section) other.open = false
          })
        }
      })
      for (const p of scenes) {
        const b = document.createElement("button")
        b.type = "button"
        b.dataset.chaiPick = p.file
        b.title = [p.title, p.source, p.kind === "day" ? "день" : "ніч"].filter(Boolean).join(" · ")
        const previewIndex = previewOrder.indexOf(p.file)
        const img = document.createElement(previewIndex >= 0 ? "div" : "img")
        if (previewIndex >= 0) {
          img.className = "chai-gallery-thumb"
          img.setAttribute("aria-hidden", "true")
          const col = previewIndex % 5
          const row = Math.floor(previewIndex / 5)
          img.style.backgroundPosition = `${(col / 4) * 100}% ${(row / 6) * 100}%`
        } else {
          img.src = ROOT + p.file
          img.loading = "lazy"
          img.decoding = "async"
          img.alt = p.title
        }
        const span = document.createElement("span")
        span.textContent = p.title + (p.original ? " ★" : "")
        b.append(img, span)
        if (p.source) {
          const source = document.createElement("small")
          source.className = "chai-world-source"
          source.textContent = p.source
          b.append(source)
        }
        b.addEventListener("click", () => {
          auto = false
          selected = p.file
          save(key, selected)
          save(autoKey, "off")
          apply()
        })
        grid.appendChild(b)
      }
      groups.appendChild(section)
    }
    panel.querySelector("#chai-gallery-auto").addEventListener("change", (e) => {
      auto = e.target.checked
      save(autoKey, auto ? "on" : "off")
      apply()
    })
    document.body.appendChild(panel)
    apply()
  }
  // Start without waiting for unrelated deferred scripts or external libraries.
  if (document.body) {
    mount()
  } else {
    const bodyObserver = new MutationObserver(() => {
      if (!document.body) return
      bodyObserver.disconnect()
      mount()
    })
    bodyObserver.observe(document.documentElement, { childList: true })
  }
  document.addEventListener("DOMContentLoaded", mount, { once: true })
  document.addEventListener("nav", mount)
  setInterval(() => {
    if (auto && !document.hidden) apply()
  }, 60000)
  window.matchMedia("(max-width: 800px)").addEventListener("change", apply)
  reducedMotion.addEventListener("change", apply)
  new MutationObserver(apply).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["saved-theme"],
  })
})()

