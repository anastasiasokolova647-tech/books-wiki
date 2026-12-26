;(() => {
  if (window.__chaiGalleryLoaded) return
  window.__chaiGalleryLoaded = true
  const ROOT = "/books-wiki/static/"
  const pictures = [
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
    { file: "chai-gallery/chai-01.png", kind: "day", title: "Краєвид 01", original: false },
    { file: "chai-gallery/chai-02.png", kind: "day", title: "Краєвид 02", original: false },
    { file: "chai-gallery/chai-03.png", kind: "night", title: "Краєвид 03", original: false },
    { file: "chai-gallery/chai-04.png", kind: "night", title: "Краєвид 04", original: false },
    { file: "chai-gallery/chai-05.png", kind: "night", title: "Краєвид 05", original: false },
    { file: "chai-gallery/chai-06.png", kind: "night", title: "Краєвид 06", original: false },
    { file: "chai-gallery/chai-07.png", kind: "day", title: "Краєвид 07", original: false },
    { file: "chai-gallery/chai-08.png", kind: "night", title: "Краєвид 08", original: false },
    { file: "chai-gallery/chai-09.png", kind: "night", title: "Краєвид 09", original: false },
    { file: "chai-gallery/chai-10.png", kind: "day", title: "Краєвид 10", original: false },
    { file: "chai-gallery/chai-11.png", kind: "day", title: "Краєвид 11", original: false },
    { file: "chai-gallery/chai-12.png", kind: "night", title: "Краєвид 12", original: false },
    { file: "chai-gallery/chai-13.png", kind: "night", title: "Краєвид 13", original: false },
    { file: "chai-gallery/chai-14.png", kind: "night", title: "Краєвид 14", original: false },
    { file: "chai-gallery/chai-15.png", kind: "night", title: "Краєвид 15", original: false },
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

    const room = roomLayers[activeMotionFile]
    const root = document.documentElement
    if (enabled && room) {
      root.setAttribute("data-chai-room-loop", room)
      root.style.setProperty(
        "--chai-room-motion",
        `url("${ROOT}animated-backgrounds/${room}-presence.svg?v=${room === "soft-afternoon" ? 4 : 3}")`,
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
    motionModule ??= import("./chai-motion.js?v=5")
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
    const candidates = pictures.filter((p) => !p.mood && p.kind === hourMode())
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
    if (document.getElementById("chai-gallery-panel")) return
    const panel = document.createElement("details")
    panel.id = "chai-gallery-panel"
    panel.innerHTML = `<summary>🌿 Фони <span id="chai-gallery-current"></span></summary>
      <div class="chai-gallery-inner"><label class="chai-gallery-switch"><input id="chai-gallery-auto" type="checkbox"> Автоматично змінювати день / ніч (новий краєвид щодня)</label>
      <label class="chai-gallery-switch chai-motion-setting" for="chai-motion-mode">Живий простір
      <select id="chai-motion-mode"><option value="living">Живий простір</option>
      <option value="minimal">Мінімальний рух</option><option value="off">Без анімації</option></select></label>
      <small id="chai-motion-system-note" hidden>Рух призупинено системним налаштуванням.</small>
      <div class="chai-gallery-grid"></div></div>`
    const motionSelect = panel.querySelector("#chai-motion-mode")
    motionSelect.value = motionMode
    motionSelect.addEventListener("change", () => {
      motionMode = motionSelect.value
      save(motionKey, motionMode)
      apply()
    })
    const grid = panel.querySelector(".chai-gallery-grid")
    const sections = {
      cry: "Хочу поплакати",
      rest: "Хочу тиші і відпочинку",
      study: "Хочу вчитися й досліджувати",
      nature: "Хочу побути на природі",
      sleep: "Хочу спати",
      support: "Хочу підтримки",
      classic: "Попередні фони",
    }
    let previousGroup = null
    pictures.forEach((p) => {
      const group = p.mood || "classic"
      if (group !== previousGroup) {
        const heading = document.createElement("h3")
        heading.textContent = sections[group]
        heading.style.cssText =
          "grid-column: 1 / -1; margin: 10px 0 2px; font: 600 14px system-ui, sans-serif; color: #fff0e3;"
        grid.appendChild(heading)
        previousGroup = group
      }
      const b = document.createElement("button")
      b.type = "button"
      b.dataset.chaiPick = p.file
      b.title = p.title + " · " + (p.kind === "day" ? "день" : "ніч")
      const img = document.createElement("img")
      img.src = ROOT + p.file
      img.loading = "lazy"
      img.alt = p.title
      const span = document.createElement("span")
      span.textContent = p.title + (p.original ? " ★" : "")
      b.append(img, span)
      b.addEventListener("click", () => {
        auto = false
        selected = p.file
        save(key, selected)
        save(autoKey, "off")
        apply()
      })
      grid.appendChild(b)
    })
    panel.querySelector("#chai-gallery-auto").addEventListener("change", (e) => {
      auto = e.target.checked
      save(autoKey, auto ? "on" : "off")
      apply()
    })
    document.body.appendChild(panel)
    apply()
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount)
  else mount()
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
  if (document.body) apply()
})()
