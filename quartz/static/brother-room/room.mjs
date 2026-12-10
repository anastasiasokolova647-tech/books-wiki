const byId = (id) => document.getElementById(id)
const scene = byId("scene")
const editor = byId("text")
const status = byId("letter-status")
const key = "midnight-tea:brother-letters:v1"
const api = new URL(
  "/api/tea-moderation/brother-room",
  location.hostname.endsWith(".github.io") ? "https://v5.quartz-b07.pages.dev" : location.origin,
)
let letters = []
let editing = null
let sharedCount = null
try {
  letters = JSON.parse(localStorage.getItem(key) || "[]")
} catch {
  status.textContent = "Попередні листи не вдалося прочитати."
}
function persist(next) {
  try {
    localStorage.setItem(key, JSON.stringify(next))
    letters = next
    return true
  } catch {
    status.textContent = "Браузер не зберіг лист. Можна завантажити свій текст."
    return false
  }
}
function drawStack(arriving = false) {
  const localOnly = letters.filter((letter) => !letter.shared).length
  const total = sharedCount === null ? letters.length : sharedCount + localOnly
  const stack = byId("envelopes")
  stack.replaceChildren()
  for (let i = 0; i < Math.min(total, 8); i++) {
    const envelope = document.createElement("span")
    envelope.className = "envelope" + (arriving && i === Math.min(total, 8) - 1 ? " arriving" : "")
    stack.append(envelope)
  }
  byId("shared").textContent =
    sharedCount === null
      ? "Спільна стопка зараз недоступна."
      : `Спільна стопка · ${sharedCount} конвертів`
}
function renderOwn() {
  const list = byId("own")
  list.replaceChildren()
  for (const letter of letters) {
    const item = document.createElement("li")
    const open = document.createElement("button")
    open.textContent = "Відкрити · " + new Date(letter.date).toLocaleString("uk-UA")
    open.onclick = () => {
      editor.value = letter.text
      editing = letter.id
      byId("share").checked = false
      byId("share").disabled = true
      editor.focus()
    }
    const remove = document.createElement("button")
    remove.textContent = "Видалити"
    remove.onclick = () => {
      if (!confirm("Видалити цей лист із пристрою?")) return
      if (!persist(letters.filter((entry) => entry.id !== letter.id))) return
      if (editing === letter.id) resetEditor()
      renderOwn()
      drawStack()
    }
    item.append(open, remove)
    list.append(item)
  }
}
function resetEditor() {
  editing = null
  editor.value = ""
  byId("share").checked = false
  byId("share").disabled = false
}
async function refresh() {
  try {
    const response = await fetch(api, {
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    })
    if (!response.ok) throw Error()
    const data = await response.json()
    sharedCount = data.count
    scene.classList.toggle("christmas", data.christmas === true)
    byId("room").src = data.christmas === true ? "christmas.webp" : "room.webp"
    byId("open-gifts").hidden = data.christmas !== true
  } catch {
    sharedCount = null
  }
  drawStack()
}
byId("open-letters").onclick = () => {
  renderOwn()
  byId("letters").showModal()
  void refresh()
}
const details = {
  balcony: [
    "Балкон",
    "За фіранками видно темні вершини й місяць над долиною. На балконі можна трохи побути.",
  ],
  desk: [
    "Стіл і книжки",
    "На столі — рукопис, книжка Конні й квіти від міс Хелен. Поруч ціла стіна книжок.",
  ],
}
for (const button of document.querySelectorAll("[data-room-detail]")) {
  button.onclick = () => {
    const [title, body] = details[button.dataset.roomDetail]
    byId("detail-title").textContent = title
    byId("detail-body").textContent = body
    byId("detail").showModal()
  }
}
byId("open-gifts").onclick = () => byId("gifts").showModal()
byId("save").onclick = async () => {
  const text = editor.value.trim()
  if (!text) return editor.focus()
  const saved = letters.find((entry) => entry.id === editing)
  const letter = saved
    ? { ...saved, text }
    : { id: crypto.randomUUID(), date: Date.now(), text, shared: false }
  const share = !saved && byId("share").checked
  if (
    !persist(
      saved
        ? letters.map((entry) => (entry.id === letter.id ? letter : entry))
        : [letter, ...letters],
    )
  )
    return
  resetEditor()
  renderOwn()
  status.textContent = "Лист збережено на цьому пристрої."
  if (!saved) {
    byId("letters").close()
    drawStack(true)
  }
  if (share) {
    try {
      const response = await fetch(api, {
        method: "POST",
        body: letter.id,
        credentials: "omit",
        referrerPolicy: "no-referrer",
      })
      if (!response.ok) throw Error()
      persist(letters.map((entry) => (entry.id === letter.id ? { ...entry, shared: true } : entry)))
      await refresh()
    } catch {
      status.textContent = "Лист залишився у тебе. Спільний конверт не вдалося додати."
      byId("letters").showModal()
    }
  }
}
byId("download").onclick = () => {
  if (!editor.value.trim()) return editor.focus()
  const url = URL.createObjectURL(new Blob([editor.value], { type: "text/plain;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = "мій-лист.txt"
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const motion = byId("motion")
const lessMotion = matchMedia("(prefers-reduced-motion: reduce)").matches
if (lessMotion) motion.setAttribute("aria-pressed", "false")
motion.onclick = () => {
  const active = motion.getAttribute("aria-pressed") !== "true"
  motion.setAttribute("aria-pressed", String(active))
  scene.classList.toggle("paused", !active)
  scene.classList.toggle("motion-override", active)
}
for (let i = 0; i < 35; i++) {
  const flake = document.createElement("span")
  flake.style.cssText = `--left:${Math.random() * 100}%;--size:${1 + Math.random() * 3}px;--duration:${4 + Math.random() * 7}s;--delay:-${Math.random() * 10}s`
  scene.querySelector(".snow").append(flake)
}
let audio, master, timer
const sound = byId("sound")
const volume = byId("volume")
function crackle() {
  if (audio?.state !== "running") return
  const length = Math.floor(audio.sampleRate * (0.024 + Math.random() * 0.035))
  const buffer = audio.createBuffer(1, length, audio.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3
  const source = audio.createBufferSource()
  const filter = audio.createBiquadFilter()
  filter.type = "bandpass"
  filter.frequency.value = 550 + Math.random() * 1900
  source.buffer = buffer
  source.connect(filter).connect(master)
  source.start()
  timer = setTimeout(crackle, 90 + Math.random() * 550)
}
sound.onclick = async () => {
  const active = sound.getAttribute("aria-pressed") === "true"
  if (active) {
    clearTimeout(timer)
    await audio.suspend()
    sound.setAttribute("aria-pressed", "false")
    return
  }
  if (!audio) {
    const Context = window.AudioContext || window.webkitAudioContext
    if (!Context) return
    audio = new Context()
    master = audio.createGain()
    master.connect(audio.destination)
  }
  master.gain.value = Number(volume.value) / 350
  await audio.resume()
  clearTimeout(timer)
  sound.setAttribute("aria-pressed", "true")
  crackle()
}
volume.oninput = () => {
  if (master) master.gain.value = Number(volume.value) / 350
}
drawStack()
void refresh()
