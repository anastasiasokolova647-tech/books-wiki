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
      ? `Конверти на цьому пристрої · ${total}. Спільна стопка зараз недоступна.`
      : `Конверти біля каміна · ${total}`
}
function renderOwn() {
  byId("own-count").textContent = String(letters.length)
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
      byId("share").disabled = Boolean(letter.shared)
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
const balcony = byId("balcony-view")
const wind = byId("wind")
const windAudio = byId("wind-audio")
windAudio.addEventListener("playing", () => wind.setAttribute("aria-pressed", "true"))
windAudio.addEventListener("pause", () => wind.setAttribute("aria-pressed", "false"))
wind.onclick = async () => {
  if (!windAudio.paused) {
    windAudio.pause()
    return
  }
  byId("sound-status").textContent = ""
  try {
    await windAudio.play()
  } catch (error) {
    if (error.name !== "AbortError")
      byId("sound-status").textContent = "Не вдалося відтворити звук вітру."
  }
}
const stars = balcony.querySelector(".night-stars")
for (const [x, y, offset] of [
  [28, 5, 1],
  [35, 15, 3],
  [42, 8, 5],
  [48, 23, 2],
  [53, 12, 4],
  [58, 6, 2],
  [73, 16, 4],
  [80, 9, 1],
]) {
  const star = document.createElement("i")
  star.style.cssText = `--x:${x}%;--y:${y}%;--delay:-${offset}s`
  stars.append(star)
}
byId("open-balcony").onclick = () => {
  scene.hidden = true
  balcony.hidden = false
  byId("close-balcony").focus({ preventScroll: true })
}
byId("close-balcony").onclick = () => {
  windAudio.pause()
  balcony.hidden = true
  scene.hidden = false
  byId("open-balcony").focus({ preventScroll: true })
}
const details = {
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
  const share = !letter.shared && byId("share").checked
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
      const markedShared = letters.map((entry) =>
        entry.id === letter.id ? { ...entry, shared: true } : entry,
      )
      if (persist(markedShared)) renderOwn()
      await refresh()
    } catch {
      status.textContent = "Лист залишився у тебе. Спільний конверт не вдалося додати."
      if (!byId("letters").open) byId("letters").showModal()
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
const fullscreen = byId("fullscreen")
function showFullscreen(active) {
  document.body.classList.toggle("immersive", active)
  fullscreen.setAttribute("aria-pressed", String(active))
  fullscreen.textContent = active ? "Вийти з повного екрана" : "На весь екран"
}
document.addEventListener("fullscreenchange", () =>
  showFullscreen(Boolean(document.fullscreenElement)),
)
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    !document.fullscreenElement &&
    !document.querySelector("dialog[open]")
  )
    showFullscreen(false)
})
fullscreen.onclick = async () => {
  if (document.fullscreenElement) {
    await document.exitFullscreen()
  } else if (document.body.classList.contains("immersive")) {
    showFullscreen(false)
  } else {
    try {
      await document.body.requestFullscreen()
    } catch {
      showFullscreen(true)
    }
  }
}
const motion = byId("motion")
const lessMotion = matchMedia("(prefers-reduced-motion: reduce)").matches
if (lessMotion) motion.setAttribute("aria-pressed", "false")
motion.onclick = () => {
  const active = motion.getAttribute("aria-pressed") !== "true"
  motion.setAttribute("aria-pressed", String(active))
  for (const view of [scene, balcony]) {
    view.classList.toggle("paused", !active)
    view.classList.toggle("motion-override", active)
  }
}
for (let i = 0; i < 35; i++) {
  const flake = document.createElement("span")
  flake.style.cssText = `--left:${Math.random() * 100}%;--size:${1 + Math.random() * 3}px;--duration:${4 + Math.random() * 7}s;--delay:-${Math.random() * 10}s`
  scene.querySelector(".snow").append(flake)
}
const fireplace = byId("fireplace")
const sound = byId("sound")
const volume = byId("volume")
const soundStatus = byId("sound-status")
function setFireplaceVolume() {
  fireplace.volume = Number(volume.value) / 100
  windAudio.volume = Number(volume.value) / 210
}
setFireplaceVolume()
volume.addEventListener("input", setFireplaceVolume)
fireplace.addEventListener("playing", () => sound.setAttribute("aria-pressed", "true"))
fireplace.addEventListener("pause", () => sound.setAttribute("aria-pressed", "false"))
sound.addEventListener("click", async () => {
  if (!fireplace.paused) {
    fireplace.pause()
    return
  }
  soundStatus.textContent = ""
  try {
    await fireplace.play()
  } catch (error) {
    if (error.name !== "AbortError") soundStatus.textContent = "Не вдалося відтворити звук каміна."
  }
})
drawStack()
void refresh()
