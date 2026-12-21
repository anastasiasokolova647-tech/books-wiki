;(() => {
  if (window.__teaPresenceLoaded) return
  window.__teaPresenceLoaded = true
  const root = document.documentElement
  const staticRoot = "/books-wiki/static/"
  const ambient = [
    { title: "Камін", url: staticRoot + "brother-room/fireplace.mp3" },
    { title: "Вітер", url: staticRoot + "brother-room/balcony-wind.mp3" },
  ]
  let tracks = ambient
  let localUrls = []
  let current = 0
  let shell
  let audio
  let select
  let panel
  let scene
  let status
  let lastFocus
  const isHome = () => document.body.dataset.slug === "index"

  function loadTrack(index, play = false) {
    if (!tracks.length) return
    current = (index + tracks.length) % tracks.length
    select.value = String(current)
    audio.src = tracks[current].url
    audio.loop = tracks.length === 1
    status.textContent = ""
    if (play) {
      audio.play().catch(() => {
        status.textContent = "Натисни відтворення, щоб увімкнути звук."
      })
    }
  }

  function setTracks(next) {
    audio.pause()
    audio.removeAttribute("src")
    audio.load()
    localUrls.forEach((url) => URL.revokeObjectURL(url))
    localUrls = next.filter((track) => track.local).map((track) => track.url)
    tracks = next
    select.replaceChildren()
    tracks.forEach((track, index) => {
      const option = document.createElement("option")
      option.value = String(index)
      option.textContent = track.title
      select.appendChild(option)
    })
    loadTrack(0)
  }

  function leave() {
    if (!root.hasAttribute("data-tea-presence")) return
    root.removeAttribute("data-tea-presence")
    scene.hidden = true
    if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true })
  }

  function enter() {
    if (!isHome()) return
    lastFocus = document.activeElement
    panel.hidden = true
    scene.hidden = false
    root.setAttribute("data-tea-presence", "on")
    scene.focus({ preventScroll: true })
  }

  function makeShell() {
    shell = document.createElement("div")
    shell.id = "tea-presence-shell"
    shell.innerHTML = `
      <button id="tea-presence-scene" type="button" hidden aria-label="Повернути керування"></button>
      <section id="tea-presence-audio" aria-label="Музика і звуки" hidden>
        <div class="tea-presence-row"><strong>Музика і звуки</strong><button type="button" id="tea-presence-close" aria-label="Згорнути плеєр">×</button></div>
        <label for="tea-presence-track">Композиція або звук</label>
        <select id="tea-presence-track"></select>
        <audio controls preload="none"></audio>
        <div class="tea-presence-row">
          <button type="button" id="tea-presence-prev" aria-label="Попередня композиція">◀</button>
          <button type="button" id="tea-presence-next" aria-label="Наступна композиція">▶</button>
          <button type="button" id="tea-presence-ambient">Звуки дому</button>
        </div>
        <label for="tea-presence-files">Власний плейлист із пристрою</label>
        <input id="tea-presence-files" type="file" accept="audio/*" multiple>
        <p id="tea-presence-status" role="status"></p>
      </section>`
    document.body.appendChild(shell)
    audio = shell.querySelector("audio")
    select = shell.querySelector("select")
    panel = shell.querySelector("#tea-presence-audio")
    scene = shell.querySelector("#tea-presence-scene")
    status = shell.querySelector("#tea-presence-status")
    audio.volume = 0.45
    scene.addEventListener("click", leave)
    shell.querySelector("#tea-presence-close").addEventListener("click", () => {
      panel.hidden = true
    })
    shell.querySelector("#tea-presence-prev").addEventListener("click", () => {
      loadTrack(current - 1, !audio.paused)
    })
    shell.querySelector("#tea-presence-next").addEventListener("click", () => {
      loadTrack(current + 1, !audio.paused)
    })
    shell.querySelector("#tea-presence-ambient").addEventListener("click", () => {
      setTracks(ambient)
    })
    shell.querySelector("#tea-presence-files").addEventListener("change", (event) => {
      const files = Array.from(event.target.files || [])
      if (!files.length) return
      setTracks(
        files.map((file) => ({
          title: file.name,
          url: URL.createObjectURL(file),
          local: true,
        })),
      )
    })
    select.addEventListener("change", () => loadTrack(Number(select.value), !audio.paused))
    audio.addEventListener("ended", () => loadTrack(current + 1, true))
    audio.addEventListener("error", () => {
      status.textContent = "Не вдалося відтворити цей файл. Обери інший."
    })
    setTracks(ambient)
  }

  function mount() {
    if (!isHome()) {
      if (shell) {
        leave()
        panel.hidden = true
        audio.pause()
        shell.hidden = true
      }
      return
    }
    if (!shell) makeShell()
    if (!shell.isConnected) document.body.appendChild(shell)
    shell.hidden = false
    const nav = document.querySelector('nav[aria-label="Можливості Чаю опівночі"]')
    if (!nav || nav.querySelector("#tea-presence-enter")) return
    const enterButton = document.createElement("button")
    enterButton.type = "button"
    enterButton.id = "tea-presence-enter"
    enterButton.textContent = "☕ Просто побути"
    enterButton.addEventListener("click", enter)
    const musicButton = document.createElement("button")
    musicButton.type = "button"
    musicButton.id = "tea-presence-music"
    musicButton.textContent = "♫ Музика"
    musicButton.addEventListener("click", () => {
      panel.hidden = !panel.hidden
    })
    nav.prepend(enterButton, musicButton)
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") leave()
  })
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount)
  } else {
    mount()
  }
  document.addEventListener("nav", mount)
})()
