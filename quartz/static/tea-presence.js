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
  let mini
  let miniToggle
  let miniTitle
  let activated = false
  let lastFocus
  const isHome = () => document.body.dataset.slug === "index"

  function updateMini() {
    if (!mini) return
    mini.hidden = !activated || !panel.hidden
    miniTitle.textContent = tracks[current]?.title || "Музика"
    miniToggle.textContent = audio.paused ? "▶" : "Ⅱ"
    miniToggle.setAttribute("aria-label", audio.paused ? "Відтворити" : "Пауза")
  }

  function closePanel() {
    panel.hidden = true
    updateMini()
  }

  function openPanel() {
    if (root.hasAttribute("data-tea-presence")) leave()
    panel.hidden = false
    updateMini()
  }

  function playCurrent() {
    activated = true
    audio.play().catch(() => {
      status.textContent = "Не вдалося відтворити звук. Спробуй ще раз."
    })
    closePanel()
  }

  function loadTrack(index, play = false) {
    if (!tracks.length) return
    current = (index + tracks.length) % tracks.length
    select.value = String(current)
    audio.src = tracks[current].url
    audio.loop = tracks.length === 1
    status.textContent = ""
    updateMini()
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
    closePanel()
    scene.hidden = false
    root.setAttribute("data-tea-presence", "on")
    scene.focus({ preventScroll: true })
  }

  function makeShell() {
    shell = document.createElement("div")
    shell.id = "tea-presence-shell"
    shell.innerHTML = `
      <button id="tea-presence-scene" type="button" hidden aria-label="Повернути керування"></button>
      <div id="tea-presence-mini" role="group" aria-label="Мікроплеєр" hidden>
        <button id="tea-mini-toggle" type="button" aria-label="Відтворити">▶</button>
        <button id="tea-mini-title" type="button" aria-label="Відкрити плейлист"></button>
        <button id="tea-mini-next" type="button" aria-label="Наступна композиція">⏭</button>
      </div>
      <section id="tea-presence-audio" aria-label="Музика і звуки" hidden>
        <div class="tea-presence-row"><strong>Музика і звуки</strong><button type="button" id="tea-presence-close" aria-label="Згорнути плеєр">×</button></div>
        <label for="tea-presence-track">Композиція або звук</label>
        <select id="tea-presence-track"></select>
        <audio controls preload="none"></audio>
        <button type="button" id="tea-presence-play">Слухати обране й згорнути</button>
        <div class="tea-presence-row">
          <button type="button" id="tea-presence-prev" aria-label="Попередня композиція">◀</button>
          <button type="button" id="tea-presence-next" aria-label="Наступна композиція">▶</button>
          <button type="button" id="tea-presence-ambient">Звуки дому</button>
        </div>
        <label for="tea-presence-files">Власний плейлист із пристрою</label>
        <input id="tea-presence-files" type="file" accept="audio/*" multiple>
        <details id="tea-youtube-playlists">
          <summary>Мої плейлисти на YouTube</summary>
          <a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/playlist?list=PLgf50mlM2gm_r2416C2S6y5319_Hnshfn">Спокійна музика ↗</a>
          <a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/playlist?list=PLgf50mlM2gm9eik_DM8EwZRweOnChWePx">Ніжна музика ↗</a>
          <a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/playlist?list=PLgf50mlM2gm8tg3SRVdmvHjVc4woJHcYX">Сумна музика ↗</a>
          <a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/playlist?list=PLgf50mlM2gm9DnyKt39NofkTUzktM5CGw">Надихаюча музика ↗</a>
          <a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/playlist?list=PLgf50mlM2gm_qXzW6RDPxn8jul2CU-Lru">Радісна музика ↗</a>
          <a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v=tdKh-kYYa6I">Обійми Його ↗</a>
          <a target="_blank" rel="noopener noreferrer" href="https://youtu.be/TRr4Hyn8Oo0">Two cups of quiet ↗</a>
        </details>
        <p id="tea-presence-status" role="status"></p>
      </section>`
    document.body.appendChild(shell)
    audio = shell.querySelector("audio")
    select = shell.querySelector("select")
    panel = shell.querySelector("#tea-presence-audio")
    scene = shell.querySelector("#tea-presence-scene")
    status = shell.querySelector("#tea-presence-status")
    mini = shell.querySelector("#tea-presence-mini")
    miniToggle = shell.querySelector("#tea-mini-toggle")
    miniTitle = shell.querySelector("#tea-mini-title")
    audio.volume = 0.45
    miniToggle.addEventListener("click", () => {
      if (audio.paused) playCurrent()
      else audio.pause()
    })
    miniTitle.addEventListener("click", openPanel)
    shell.querySelector("#tea-mini-next").addEventListener("click", () => {
      loadTrack(current + 1, !audio.paused)
    })
    shell.querySelector("#tea-presence-play").addEventListener("click", playCurrent)
    audio.addEventListener("play", () => {
      activated = true
      updateMini()
    })
    audio.addEventListener("pause", updateMini)
    scene.addEventListener("click", leave)
    shell.querySelector("#tea-presence-close").addEventListener("click", closePanel)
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
        closePanel()
        audio.pause()
        shell.hidden = true
      }
      return
    }
    if (!shell) makeShell()
    if (!shell.isConnected) document.body.appendChild(shell)
    shell.hidden = false
    updateMini()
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
      if (panel.hidden) openPanel()
      else closePanel()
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
