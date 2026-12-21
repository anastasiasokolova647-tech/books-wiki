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
  let youtubeDock
  let youtubeFrame
  let youtubePlayer
  let youtubeApi
  let youtubeGeneration = 0
  const observedPlayers = new WeakSet()
  const articlePlayers = new Set()
  const isHome = () => document.body.dataset.slug === "index"

  function getYouTubeApi() {
    if (window.YT?.Player) return Promise.resolve(window.YT)
    if (youtubeApi) return youtubeApi
    youtubeApi = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        previous?.()
        resolve(window.YT)
      }
      const script = document.createElement("script")
      script.src = "https://www.youtube.com/iframe_api"
      script.dataset.persist = ""
      script.onerror = () => {
        youtubeApi = null
        script.remove()
        reject(new Error("YouTube API unavailable"))
      }
      document.head.appendChild(script)
    })
    return youtubeApi
  }

  function pauseMusic() {
    audio?.pause()
    youtubePlayer?.pauseVideo?.()
  }

  function closeYouTube() {
    youtubeGeneration += 1
    youtubePlayer?.destroy?.()
    youtubePlayer = null
    youtubeFrame?.remove()
    youtubeFrame = null
    youtubeDock.hidden = true
  }

  function startYouTube(button) {
    audio.pause()
    closeYouTube()
    const generation = youtubeGeneration
    const url = new URL(button.dataset.embed)
    url.searchParams.set("enablejsapi", "1")
    url.searchParams.set("origin", location.origin)
    url.searchParams.set("autoplay", "1")
    url.searchParams.set("playsinline", "1")
    const frame = document.createElement("iframe")
    frame.src = url.href
    frame.title = button.textContent
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"
    frame.allowFullscreen = true
    frame.referrerPolicy = "strict-origin-when-cross-origin"
    youtubeFrame = frame
    youtubeDock.querySelector(".tea-youtube-caption").textContent = button.textContent
    youtubeDock.querySelector(".tea-youtube-frame").replaceChildren(frame)
    youtubeDock.hidden = false
    closePanel()
    getYouTubeApi()
      .then((YT) => {
        if (generation !== youtubeGeneration || !frame.isConnected) return
        youtubePlayer = new YT.Player(frame, {
          events: {
            onStateChange: (event) => {
              if (event.data !== YT.PlayerState.PLAYING) return
              audio.pause()
              for (const player of articlePlayers) {
                if (player.getIframe?.()?.isConnected) player.pauseVideo?.()
              }
              document.querySelectorAll("#quartz-root video").forEach((video) => video.pause())
            },
          },
        })
        observeArticleVideos()
      })
      .catch(() => {
        status.textContent = "Автопауза YouTube недоступна. Музику можна зупинити вручну."
      })
  }

  function observeArticleVideos() {
    if (!shell || youtubeDock.hidden) return
    const frames = Array.from(document.querySelectorAll("#quartz-root iframe")).filter((frame) => {
      if (observedPlayers.has(frame)) return false
      try {
        const url = new URL(frame.src)
        return (
          ["www.youtube.com", "www.youtube-nocookie.com", "youtube.com"].includes(url.hostname) &&
          url.pathname.startsWith("/embed/")
        )
      } catch {
        return false
      }
    })
    for (const player of articlePlayers) {
      if (!player.getIframe?.()?.isConnected) articlePlayers.delete(player)
    }
    if (!frames.length) return
    getYouTubeApi()
      .then((YT) => {
        for (const frame of frames) {
          if (!frame.isConnected || observedPlayers.has(frame)) continue
          observedPlayers.add(frame)
          const url = new URL(frame.src)
          url.searchParams.set("enablejsapi", "1")
          url.searchParams.set("origin", location.origin)
          if (frame.src !== url.href) frame.src = url.href
          const player = new YT.Player(frame, {
            events: {
              onStateChange: (event) => {
                if (event.data === YT.PlayerState.PLAYING) pauseMusic()
              },
            },
          })
          articlePlayers.add(player)
        }
      })
      .catch(() => {})
  }

  function updateMini() {
    if (!mini) return
    mini.hidden = !activated || !panel.hidden || !youtubeDock.hidden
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
    closeYouTube()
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
      <section id="tea-youtube-dock" aria-label="Плеєр YouTube" hidden>
        <div class="tea-presence-row">
          <button class="tea-youtube-caption" type="button" aria-label="Змінити плейлист"></button>
          <button type="button" id="tea-youtube-close" aria-label="Закрити YouTube-плеєр">×</button>
        </div>
        <div class="tea-youtube-frame"></div>
      </section>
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
        <details id="tea-youtube-playlists" open>
          <summary>Музичні плейлисти</summary>
          <button type="button" data-embed="https://www.youtube.com/embed/videoseries?list=PLgf50mlM2gm_r2416C2S6y5319_Hnshfn">Спокійна музика</button>
          <button type="button" data-embed="https://www.youtube.com/embed/videoseries?list=PLgf50mlM2gm9eik_DM8EwZRweOnChWePx">Ніжна музика</button>
          <button type="button" data-embed="https://www.youtube.com/embed/videoseries?list=PLgf50mlM2gm8tg3SRVdmvHjVc4woJHcYX">Сумна музика</button>
          <button type="button" data-embed="https://www.youtube.com/embed/videoseries?list=PLgf50mlM2gm9DnyKt39NofkTUzktM5CGw">Надихаюча музика</button>
          <button type="button" data-embed="https://www.youtube.com/embed/videoseries?list=PLgf50mlM2gm_qXzW6RDPxn8jul2CU-Lru">Радісна музика</button>
          <button type="button" data-embed="https://www.youtube.com/embed/tdKh-kYYa6I">Обійми Його</button>
          <button type="button" data-embed="https://www.youtube.com/embed/TRr4Hyn8Oo0">Two cups of quiet</button>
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
    youtubeDock = shell.querySelector("#tea-youtube-dock")
    shell.querySelector("#tea-youtube-close").addEventListener("click", () => {
      closeYouTube()
      updateMini()
    })
    shell.querySelector(".tea-youtube-caption").addEventListener("click", openPanel)
    shell.querySelectorAll("[data-embed]").forEach((button) => {
      button.addEventListener("click", () => startYouTube(button))
    })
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
      closeYouTube()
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
        observeArticleVideos()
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
  new MutationObserver((mutations) => {
    const addedFrame = mutations.some((mutation) =>
      Array.from(mutation.addedNodes).some(
        (node) =>
          node instanceof Element && (node.matches("iframe") || node.querySelector("iframe")),
      ),
    )
    if (addedFrame) observeArticleVideos()
  }).observe(document.body, { childList: true, subtree: true })
  document.addEventListener("prenav", leave)
  document.addEventListener("nav", mount)
  document.addEventListener(
    "play",
    (event) => {
      if (event.target instanceof HTMLVideoElement && !shell?.contains(event.target)) pauseMusic()
    },
    true,
  )
})()
