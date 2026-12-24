;(() => {
  "use strict"
  const $ = (id) => document.getElementById(id)
  const storageKey = "tea-lantern-saved-v1"
  let data,
    pool = [],
    current = null,
    seen = new Set(),
    mode = "all",
    selected = null
  let saved = new Set()
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || "[]")
    if (Array.isArray(raw)) saved = new Set(raw.map(String))
  } catch {}
  const norm = (s) =>
    String(s || "")
      .toLocaleLowerCase("uk")
      .replace(/[’ʼ`']/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
  const stop = new Set([
    "я",
    "і",
    "й",
    "а",
    "у",
    "в",
    "з",
    "мені",
    "мене",
    "не",
    "дуже",
    "що",
    "це",
    "будь",
  ])
  const tokens = (s) =>
    norm(s)
      .split(/\s+/)
      .filter((t) => t && !stop.has(t))
  const matches = (word, token) =>
    word === token ||
    (token.length >= 4 && word.startsWith(token.slice(0, token.length >= 7 ? -2 : -1)))
  function score(record, query) {
    const q = tokens(query)
    if (!q.length) return 0
    const phrase = tokens(record.text),
      context = tokens(record.search)
    const words = data.groups
      .filter((g) => record.groups.includes(g.id))
      .flatMap((g) => tokens(g.words))
    let score = 0,
      count = 0
    for (const t of q) {
      const n = phrase.some((w) => matches(w, t))
        ? 8
        : context.some((w) => matches(w, t))
          ? 4
          : words.some((w) => matches(w, t))
            ? 1
            : 0
      score += n
      if (n) count++
    }
    if (count < Math.ceil(q.length / 2)) return 0
    return score + (norm(record.text).includes(norm(query)) ? 12 : 0)
  }
  const status = (text) => {
    $("status").textContent = text || ""
  }
  function updateSaved() {
    $("saved-count").textContent = saved.size ? "(" + saved.size + ")" : ""
    const on = current && saved.has(current.id)
    $("save").setAttribute("aria-pressed", String(Boolean(on)))
    $("save").textContent = on ? "♥ Збережено" : "♡ Забрати з собою"
  }
  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved]))
      return true
    } catch {
      return false
    }
  }
  function workUrl(record) {
    const href =
      record?.sources.find((source) => source.href?.startsWith("../../"))?.href || record?.cardHref
    if (!href?.startsWith("../../")) return null
    return new URL(href, "https://anastasiasokolova647-tech.github.io/books-wiki/static/lantern/")
      .href
  }
  async function copyWorkLink() {
    const url = workUrl(current)
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      status("Посилання скопійовано.")
    } catch {
      const link = document.createElement("a")
      link.href = url
      link.textContent = url
      $("status").replaceChildren(link)
    }
  }
  function render(record) {
    current = record || null
    $("source").hidden = !record
    $("actions").hidden = !record
    $("copy-work-link").hidden = !workUrl(record)
    $("next").disabled = pool.length < 2
    if (!record) {
      $("phrase").textContent =
        mode === "saved"
          ? "Тут будуть слова, які ти забереш із собою."
          : "Не знайшли відповідної фрази. Можеш обрати стан або просто запалити ліхтарик."
      updateSaved()
      return
    }
    $("phrase").textContent = record.text
    $("kind").textContent = record.kind === "excerpt" ? "Рядки з твору" : "Ключ до твору"
    const src = record.sources.find((s) => s.href)
    $("source").hidden = !src
    if (src) {
      $("source-link").textContent = src.label + " →"
      $("source-link").href = src.href
    }
    updateSaved()
  }
  function pick() {
    if (!pool.length) {
      render(null)
      return
    }
    let choices = pool.filter((r) => !seen.has(r.id) && r.id !== current?.id)
    if (!choices.length) {
      seen.clear()
      choices = pool.filter((r) => r.id !== current?.id)
    }
    const next = choices[Math.floor(Math.random() * choices.length)] || pool[0]
    seen.add(next.id)
    render(next)
  }
  function setMode(nextMode, value = null, keep = null) {
    mode = nextMode
    selected = value
    seen.clear()
    for (const b of $("categories").querySelectorAll("button"))
      b.setAttribute("aria-pressed", String(mode === "group" && b.dataset.id === value))
    $("collection").setAttribute("aria-pressed", String(mode === "saved"))
    $("selection").hidden = mode === "all"
    $("saved-list").hidden = mode !== "saved"
    if (mode === "group") {
      pool = data.records.filter((r) => r.groups.includes(value))
      $("selection-label").textContent = data.groups.find((g) => g.id === value).label
    } else if (mode === "search") {
      const ranked = data.records
        .map((r) => ({ r, n: score(r, value) }))
        .filter((x) => x.n > 0)
        .sort((a, b) => b.n - a.n)
      pool = ranked.filter((x) => x.n >= Math.max(1, (ranked[0]?.n || 0) * 0.45)).map((x) => x.r)
      $("selection-label").textContent = "Пошук: " + value
    } else if (mode === "saved") {
      pool = data.records.filter((r) => saved.has(r.id))
      $("selection-label").textContent = "Мої ліхтарики"
    } else {
      pool = data.records
    }
    if (mode !== "search") $("search-input").value = ""
    status("")
    if (mode === "saved") renderSavedList()
    if (keep && pool.some((r) => r.id === keep.id)) render(keep)
    else pick()
  }
  function renderSavedList() {
    const list = $("saved-list")
    list.replaceChildren()
    for (const r of pool) {
      const b = document.createElement("button")
      b.type = "button"
      b.className = "saved-item"
      b.textContent = r.text
      b.addEventListener("click", () => render(r))
      list.append(b)
    }
  }
  function toggleSave() {
    if (!current) return
    const id = current.id,
      removing = saved.has(id)
    if (removing) saved.delete(id)
    else saved.add(id)
    const persisted = persist()
    if (mode === "saved") setMode("saved", null, current)
    updateSaved()
    status(
      persisted
        ? removing
          ? "Прибрано зі збережених."
          : "Ліхтарик залишиться з тобою на цьому пристрої."
        : "Збережено на час цієї сторінки: браузер не дозволяє постійне збереження.",
    )
  }
  function wrap(ctx, text, width) {
    const lines = []
    for (const paragraph of text.split("\n")) {
      let line = ""
      for (const word of paragraph.split(/\s+/)) {
        const test = line ? line + " " + word : word
        if (line && ctx.measureText(test).width > width) {
          lines.push(line)
          line = word
        } else line = test
      }
      if (line) lines.push(line)
    }
    return lines
  }
  async function share() {
    if (!current) return
    const record = current
    const link = workUrl(record)
    const canvas = document.createElement("canvas")
    canvas.width = 1080
    canvas.height = 1080
    const ctx = canvas.getContext("2d")
    if (!ctx) {
      status("Не вдалося створити картинку. Спробуй скопіювати фразу.")
      return
    }
    const grad = ctx.createRadialGradient(540, 168, 15, 540, 390, 850)
    grad.addColorStop(0, "#67503b")
    grad.addColorStop(0.42, "#23364d")
    grad.addColorStop(1, "#101b2d")
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 1080, 1080)
    ctx.strokeStyle = "#d9bf9e"
    ctx.lineWidth = 2
    ctx.strokeRect(55, 55, 970, 970)
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillStyle = "#fff9f0"
    ctx.font = "32px system-ui"
    ctx.fillText("Чай опівночі", 540, 155)
    let size = 68,
      lines
    do {
      ctx.font = size + "px Georgia, serif"
      lines = wrap(ctx, record.text, 870)
      if (lines.length * size * 1.3 <= 580) break
      size -= 4
    } while (size > 28)
    const space = size * 1.3
    lines.forEach((line, i) => ctx.fillText(line, 540, 528 + (i - (lines.length - 1) / 2) * space))
    ctx.font = "29px system-ui"
    ctx.fillStyle = "#e0e8f0"
    const label =
      record.kind === "excerpt"
        ? "Анастасія Соколова · Рядки з твору"
        : "Анастасія Соколова · Ключ до твору"
    ctx.fillText(label, 540, 906)
    ctx.font = "23px system-ui"
    ctx.fillText("Фраза, що триматиме", 540, 958)
    const blob = await new Promise((res) => canvas.toBlob(res, "image/png"))
    if (!blob) {
      status("Картинку не вдалося створити.")
      return
    }
    const file = new File([blob], "chai-lantern.png", { type: "image/png" })
    const payload = { files: [file], title: "Фраза, що триматиме", ...(link ? { text: link } : {}) }
    if (navigator.canShare?.(payload) && navigator.share) {
      try {
        await navigator.share(payload)
        status(link ? "Картинку й посилання передано." : "Картинку передано.")
        return
      } catch (e) {
        if (e.name === "AbortError") return
      }
    }
    const url = URL.createObjectURL(blob),
      a = document.createElement("a")
    a.href = url
    a.download = file.name
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
    status(
      link
        ? "Картинку збережено окремо. Посилання можна скопіювати кнопкою поруч."
        : "Картинка готова до збереження.",
    )
  }
  async function init() {
    try {
      const response = await fetch("data.json")
      if (!response.ok) throw Error("data")
      data = await response.json()
      if (!data.records?.length || !data.groups?.length) throw Error("empty")
    } catch {
      $("phrase").textContent =
        "Ліхтарик поки не запалився. Онови сторінку або відкрий каталог нижче."
      return
    }
    saved = new Set([...saved].filter((id) => data.records.some((r) => r.id === id)))
    for (const g of data.groups) {
      const b = document.createElement("button")
      b.type = "button"
      b.dataset.id = g.id
      b.textContent = g.label
      b.setAttribute("aria-pressed", "false")
      b.addEventListener("click", () => {
        setMode("group", g.id)
        $("phrase").scrollIntoView({ block: "nearest", behavior: "auto" })
      })
      $("categories").append(b)
    }
    $("search-form").addEventListener("submit", (e) => {
      e.preventDefault()
      const q = $("search-input").value.trim()
      setMode(q ? "search" : "all", q)
      $("phrase").scrollIntoView({ block: "nearest", behavior: "auto" })
    })
    $("reset").addEventListener("click", () => setMode("all"))
    $("random").addEventListener("click", () => setMode("all"))
    $("next").addEventListener("click", () => {
      status("")
      pick()
    })
    $("save").addEventListener("click", toggleSave)
    $("collection").addEventListener("click", () => setMode(mode === "saved" ? "all" : "saved"))
    $("copy-work-link").addEventListener("click", copyWorkLink)
    $("share").addEventListener("click", () =>
      share().catch(() => status("Не вдалося поділитися. Спробуй ще раз.")),
    )
    $("random").disabled = false
    setMode("all")
  }
  init()
})()(() => {
  function switchTab(folders) {
    document.querySelectorAll("#categories button").forEach((b) => {
      b.hidden = b.dataset.id.startsWith("folder-") !== folders
    })
    document.getElementById("tab-folders").setAttribute("aria-pressed", String(folders))
    document.getElementById("tab-feelings").setAttribute("aria-pressed", String(!folders))
  }

  const tabs = document.getElementById("category-tabs")
  if (!tabs) return
  let folders = true
  document.getElementById("tab-folders").addEventListener("click", () => {
    folders = true
    switchTab(folders)
  })
  document.getElementById("tab-feelings").addEventListener("click", () => {
    folders = false
    switchTab(folders)
  })
  new MutationObserver(() => switchTab(folders)).observe(document.getElementById("categories"), {
    childList: true,
  })
  switchTab(folders)
})()
