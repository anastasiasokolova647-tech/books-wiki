const get = (id) => document.getElementById(id)
const names = {
  visit: "Відвідування",
  shop: "Книгарня",
  book: "Перегляди книжок",
  order_click: "Натискання «Замовити»",
  telegram_click: "Кліки до Telegram",
}
const sourceNames = {
  direct: "Прямий",
  other: "Інше",
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  telegram: "Telegram",
}
const deviceNames = { phone: "Телефон", tablet: "Планшет", desktop: "Комп’ютер" }
const day = (date) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Kyiv",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
const setText = (el, text) => {
  el.textContent = text
  return el
}
const status = get("status")
let rows = []
function table(title, records) {
  const target = get("tables")
  target.append(setText(document.createElement("h3"), title))
  if (!records.length) {
    target.append(setText(document.createElement("p"), "Даних поки немає."))
    return
  }
  const list = document.createElement("table")
  const max = Math.max(...records.map(([, n]) => n))
  for (const [label, count] of records) {
    const row = list.insertRow()
    row.insertCell().textContent = label
    row.insertCell().textContent = String(count)
    const bar = document.createElement("progress")
    bar.max = max
    bar.value = count
    bar.setAttribute("aria-label", label)
    row.insertCell().append(bar)
  }
  target.append(list)
}
function group(event, key, labels = {}, chronological = false) {
  const totals = new Map()
  for (const row of rows) {
    const value = row[key]
    if (row.event === event && value) totals.set(value, (totals.get(value) || 0) + row.total)
  }
  return [...totals]
    .sort((a, b) => (chronological ? a[0].localeCompare(b[0]) : b[1] - a[1]))
    .slice(0, 100)
    .map(([k, v]) => [labels[k] || k, v])
}
async function load() {
  const period = get("period").value
  const now = new Date()
  if (period !== "custom") {
    get("to").value = day(now)
    get("from").value = period === "all" ? "" : day(new Date(now - (Number(period) - 1) * 86400000))
  }
  const params = new URLSearchParams({ from: get("from").value, to: get("to").value })
  status.textContent = "Завантажую статистику…"
  try {
    const response = await fetch("/api/tea-moderation/analytics/report?" + params, {
      cache: "no-store",
    })
    if (response.status === 403) {
      get("panel").hidden = true
      status.textContent = "Увійди через Кімнату автора."
      return
    }
    if (!response.ok) throw Error()
    const data = await response.json()
    rows = data.breakdown
    get("totals").replaceChildren()
    const visits = data.events.find((entry) => entry.event === "visit")?.visitors ?? 0
    const totals = Object.entries(names).map(([event, label]) => [
      label,
      data.events.find((x) => x.event === event)?.total ?? 0,
    ])
    totals.push(
      ["Приблизно унікальних браузерів", visits],
      ["Нових", data.newVisitors],
      ["Повторних", Math.max(0, visits - data.newVisitors)],
    )
    for (const [label, count] of totals)
      get("totals").append(setText(document.createElement("li"), label + " · " + count))
    get("tables").replaceChildren()
    table("Відвідування за днями", group("visit", "day", {}, true))
    table("Перегляди книжок", group("book", "book"))
    table("Джерела переходів", group("visit", "source", sourceNames))
    table("Пристрої", group("visit", "device", deviceNames))
    table("UTM-кампанії", group("visit", "campaign"))
    table(
      "Позначені платні відвідування",
      group("visit", "medium").filter(([medium]) =>
        ["paid", "cpc", "ppc", "paid_social"].includes(medium),
      ),
    )
    get("panel").hidden = false
    status.textContent =
      "Період за київським часом. Унікальність приблизна й визначається за браузером."
  } catch {
    status.textContent = "Статистика тимчасово недоступна. Спробуй оновити сторінку."
  }
}
get("filter").onsubmit = (event) => {
  event.preventDefault()
  void load()
}
get("period").onchange = () => {
  if (get("period").value !== "custom") void load()
}
get("csv").onclick = () => {
  const keys = ["day", "event", "book", "source", "device", "campaign", "medium", "total"]
  const quote = (value) => '"' + String(value ?? "").replaceAll('"', '""') + '"'
  const content =
    keys.join(",") + "\n" + rows.map((row) => keys.map((k) => quote(row[k])).join(",")).join("\n")
  const href = URL.createObjectURL(
    new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8" }),
  )
  const link = document.createElement("a")
  link.href = href
  link.download = "chai-analytics.csv"
  link.click()
  setTimeout(() => URL.revokeObjectURL(href), 1000)
}
const site = "https://anastasiasokolova647-tech.github.io/books-wiki/"
get("exclude").href = site + "?tea_test=1"
get("include").href = site + "?tea_test=0"
void load()
