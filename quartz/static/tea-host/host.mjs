const byId = (id) => document.getElementById(id)
const login = byId("login")
const badge = byId("badge")
const read = byId("read")
const message = byId("message")
const status = byId("status")
const api = "/api/tea-moderation/journal"
let key = ""
let latest = []
let acknowledged
let previousCount = 0
let timer

async function request(suffix = "", token = key, method = "GET") {
  const response = await fetch(api + suffix, {
    method,
    headers: { Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw Error(String(response.status))
  return response.json()
}

function updateBadge() {
  const count = latest.filter((entry) => !acknowledged.has(entry.name)).length
  badge.textContent = "Нових відгуків: " + count
  document.title = (count ? "(" + count + ") " : "") + "Кімната автора · Чай опівночі"
  if (count > previousCount) {
    badge.classList.remove("fresh")
    requestAnimationFrame(() => requestAnimationFrame(() => badge.classList.add("fresh")))
  }
  previousCount = count
}

async function refresh() {
  try {
    const entries = []
    let suffix = ""
    do {
      const page = await request(suffix)
      entries.push(...page.keys)
      suffix =
        !page.list_complete && page.cursor ? "?cursor=" + encodeURIComponent(page.cursor) : ""
    } while (suffix)
    latest = entries.sort((a, b) => b.expiration - a.expiration)
    acknowledged ??= new Set()
    updateBadge()
    read.hidden = latest.length === 0
    renderList()
    login.hidden = true
    byId("inbox").hidden = false
    status.textContent = "Оновлюється автоматично, поки вкладка відкрита."
  } catch (error) {
    if (error.message === "403") {
      key = ""
      login.hidden = false
      byId("inbox").hidden = true
      status.textContent = "Ключ не підійшов або доступ до журналу ще не налаштовано."
    } else {
      status.textContent = "Не вдалося перевірити нові відгуки. Спробую ще раз."
    }
  } finally {
    if (key) timer = setTimeout(refresh, 30000)
  }
}

login.addEventListener("submit", (event) => {
  event.preventDefault()
  if (key) return
  clearTimeout(timer)
  key = byId("key").value.trim()
  byId("key").value = ""
  if (key) void refresh()
})

byId("seen").addEventListener("click", () => {
  acknowledged = new Set(latest.map((entry) => entry.name))
  updateBadge()
})

const list = document.createElement("div")
read.after(list)
let selected = null
const controls = document.createElement("div")
message.after(controls)

function renderList() {
  list.replaceChildren()
  for (const entry of latest) {
    const button = document.createElement("button")
    button.type = "button"
    button.textContent =
      (entry.metadata?.decision === "allow" ? "Дозволений" : "На перевірці") +
      " · " +
      new Date((entry.expiration - 604800) * 1000).toLocaleString("uk-UA")
    button.style.display = "block"
    button.style.margin = "0.5rem 0"
    button.onclick = () => openRecord(entry)
    list.append(button)
  }
}

async function openRecord(entry) {
  selected = entry.name
  controls.replaceChildren()
  try {
    const record = await request("/" + entry.name)
    if (selected !== entry.name) return
    message.textContent = (record.name || "Без імені") + "\n\n" + record.message
    message.hidden = false
    for (const [label, method] of [
      ["Схвалити", "PATCH"],
      ["Видалити / відхилити", "DELETE"],
    ]) {
      if (method === "PATCH" && record.decision === "allow") continue
      const button = document.createElement("button")
      button.type = "button"
      button.textContent = label
      button.onclick = async () => {
        if (method === "DELETE" && !confirm("Видалити цей відгук назавжди?")) return
        button.disabled = true
        try {
          await request("/" + entry.name, key, method)
          selected = null
          message.hidden = true
          controls.replaceChildren()
          clearTimeout(timer)
          await refresh()
        } catch {
          status.textContent = "Не вдалося виконати дію."
          button.disabled = false
        }
      }
      controls.append(button)
    }
  } catch {
    status.textContent = "Не вдалося відкрити відгук."
  }
}
read.addEventListener("click", () => {
  if (latest[0]) void openRecord(latest[0])
})
