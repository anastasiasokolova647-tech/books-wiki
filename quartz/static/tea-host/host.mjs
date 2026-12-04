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

async function request(suffix = "", token = key) {
  const response = await fetch(api + suffix, {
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
      entries.push(...page.keys.filter((entry) => entry.metadata?.decision === "allow"))
      suffix =
        !page.list_complete && page.cursor ? "?cursor=" + encodeURIComponent(page.cursor) : ""
    } while (suffix)
    latest = entries.sort((a, b) => b.expiration - a.expiration)
    acknowledged ??= new Set()
    updateBadge()
    read.hidden = latest.length === 0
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

read.addEventListener("click", async () => {
  const entry = latest[0]
  if (!entry) return
  try {
    const record = await request("/" + entry.name)
    message.textContent = record.decision === "allow" ? record.message : ""
    message.hidden = !message.textContent
  } catch {
    status.textContent = "Не вдалося відкрити відгук."
  }
})
