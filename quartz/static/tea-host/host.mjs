const byId = (id) => document.getElementById(id)
const login = byId("login")
const badge = byId("badge")
const read = byId("read")
const message = byId("message")
const status = byId("status")
const api = "/api/tea-moderation/journal"
const sessionApi = "/api/tea-moderation/author-session"
const loginButton = login.querySelector('button[type="submit"]')
const welcome = status.textContent
const christmasToggle = byId("brother-christmas")
const roomSetting = byId("brother-setting")
const brotherApi = "/api/tea-moderation/brother-room"
async function loadChristmas() {
  try {
    const res = await fetch(brotherApi, { cache: "no-store" })
    if (!res.ok) throw Error()
    christmasToggle.checked = (await res.json()).christmas
    christmasToggle.disabled = false
  } catch {
    roomSetting.textContent = "Налаштування кімнати недоступне."
  }
}
christmasToggle.onchange = async () => {
  christmasToggle.disabled = true
  try {
    const res = await fetch(brotherApi, {
      method: "PUT",
      body: christmasToggle.checked ? "on" : "off",
    })
    if (!res.ok) throw Error()
    roomSetting.textContent = "Збережено."
  } catch {
    christmasToggle.checked = !christmasToggle.checked
    roomSetting.textContent = "Налаштування не збережено."
  } finally {
    christmasToggle.disabled = false
  }
}
let signedIn = false
let generation = 0
let latest = []
let acknowledged
let previousCount = 0
let timer
let refreshing = false
const time = new Intl.DateTimeFormat("uk-UA", {
  timeZone: "Europe/Kyiv",
  dateStyle: "medium",
  timeStyle: "medium",
})
const decisionName = {
  allow: "Дозволений",
  block: "Прихований / відхилений",
  review: "На перевірці",
  pending: "Очікує перевірки",
}
const isPublished = (record) =>
  Boolean(record.work && record.decision === "allow" && record.publishedAt > 0)
const publicationLabels = {
  awaiting: "Очікує схвалення",
  published: "Опубліковано",
  hidden: "Приховано",
}
const publicationStatus = (record) =>
  record.decision === "block" ? "hidden" : isPublished(record) ? "published" : "awaiting"
const publicationName = (record) => publicationLabels[publicationStatus(record)]

async function request(suffix = "", method = "GET", body) {
  const response = await fetch(api + suffix, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw Error(String(response.status))
  return response.json()
}

function updateBadge() {
  const count = latest.filter(
    (entry) => entry.metadata?.decision === "allow" && !acknowledged.has(entry.name),
  ).length
  badge.textContent = "Нових відгуків: " + count
  document.title = (count ? "(" + count + ") " : "") + "Кімната автора · Чай опівночі"
  if (count > previousCount) {
    badge.classList.remove("fresh")
    requestAnimationFrame(() => requestAnimationFrame(() => badge.classList.add("fresh")))
  }
  previousCount = count
}

async function refresh({ initial = false } = {}) {
  if (refreshing) return
  refreshing = true
  clearTimeout(timer)
  const attempt = generation
  try {
    const entries = []
    let suffix = ""
    do {
      const page = await request(suffix)
      entries.push(...page.keys)
      suffix =
        !page.list_complete && page.cursor ? "?cursor=" + encodeURIComponent(page.cursor) : ""
    } while (suffix)
    if (attempt !== generation) return
    if (!signedIn) void loadChristmas()
    signedIn = true
    latest = entries
    acknowledged ??= new Set()
    updateBadge()
    read.hidden = latest.length === 0
    renderList()
    login.hidden = true
    byId("inbox").hidden = false
    status.textContent = "Оновлюється автоматично, поки вкладка відкрита."
  } catch (error) {
    if (attempt !== generation) return
    if (error.message === "403") {
      signedIn = false
      login.hidden = false
      byId("inbox").hidden = true
      status.textContent = initial ? welcome : "Доступ завершився. Увійдіть знову."
    } else {
      status.textContent = "Не вдалося перевірити нові відгуки. Спробую ще раз."
    }
  } finally {
    refreshing = false
    if (signedIn && attempt === generation) timer = setTimeout(refresh, 30000)
  }
}

async function session(data) {
  const response = await fetch(sessionApi, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw Error(String(response.status))
}

login.addEventListener("submit", async (event) => {
  event.preventDefault()
  if (signedIn || loginButton.disabled) return
  const field = byId("key")
  const key = field.value.trim()
  if (!key) return
  field.value = ""
  loginButton.disabled = true
  try {
    await session({ action: "login", key, remember: byId("remember").checked })
    await refresh()
  } catch (error) {
    status.textContent =
      error.message === "403" ? "Ключ не підійшов." : "Не вдалося увійти. Спробуйте ще раз."
  } finally {
    loginButton.disabled = false
  }
})

byId("logout").addEventListener("click", async (event) => {
  const button = event.currentTarget
  button.disabled = true
  try {
    await session({ action: "logout" })
    generation++
    signedIn = false
    clearTimeout(timer)
    latest = []
    selected = null
    acknowledged = undefined
    previousCount = 0
    document.title = "Кімната автора · Чай опівночі"
    list.replaceChildren()
    controls.replaceChildren()
    message.textContent = ""
    message.hidden = true
    byId("inbox").hidden = true
    login.hidden = false
    status.textContent = welcome
    byId("key").focus()
  } catch {
    status.textContent = "Не вдалося вийти. Спробуйте ще раз."
  } finally {
    button.disabled = false
  }
})

byId("seen").addEventListener("click", () => {
  acknowledged = new Set(latest.map((entry) => entry.name))
  updateBadge()
})

const list = document.createElement("div")
list.className = "comment-list"
const filters = document.createElement("div")
filters.className = "comment-filters"
const search = document.createElement("input")
search.type = "search"
search.placeholder = "Пошук за твором, іменем або текстом"
search.setAttribute("aria-label", search.placeholder)
const statusFilter = document.createElement("select")
statusFilter.setAttribute("aria-label", "Фільтр за статусом")
for (const [value, label] of [["", "Усі статуси"], ...Object.entries(publicationLabels)])
  statusFilter.add(new Option(label, value))
const workFilter = document.createElement("select")
workFilter.setAttribute("aria-label", "Фільтр за твором")
const sort = document.createElement("select")
sort.setAttribute("aria-label", "Сортування")
sort.add(new Option("Спочатку нові", "new"))
sort.add(new Option("Спочатку давні", "old"))
filters.append(search, statusFilter, workFilter, sort)
read.after(filters, list)
for (const filter of [search, statusFilter, workFilter, sort])
  filter.addEventListener("input", renderList)
let selected = null
const controls = document.createElement("div")
controls.className = "comment-controls"
message.after(controls)

function renderList() {
  const selectedWork = workFilter.value
  const works = new Map(
    latest
      .filter((entry) => entry.metadata?.work)
      .map(({ metadata: { work } }) => [work.type + ":" + work.id, work.title]),
  )
  workFilter.replaceChildren(new Option("Усі твори", ""), new Option("Без прив’язки", "-"))
  for (const [id, title] of works) workFilter.add(new Option(title, id))
  if ([...workFilter.options].some((option) => option.value === selectedWork))
    workFilter.value = selectedWork
  const query = search.value.trim().toLowerCase()
  const rows = latest
    .filter(({ metadata: data }) => {
      const work = data.work ? data.work.type + ":" + data.work.id : "-"
      return (
        (!workFilter.value || work === workFilter.value) &&
        (!statusFilter.value || publicationStatus(data) === statusFilter.value) &&
        [data.name, data.message, data.work?.title, data.work?.id]
          .join(" ")
          .toLowerCase()
          .includes(query)
      )
    })
    .sort(
      (a, b) =>
        (sort.value === "old" ? 1 : -1) *
        ((a.metadata.createdAt || 0) - (b.metadata.createdAt || 0)),
    )
  list.replaceChildren()
  for (const entry of rows) {
    const data = entry.metadata
    const button = document.createElement("button")
    button.type = "button"
    button.textContent =
      (!acknowledged.has(entry.name) ? "● " : "") +
      [
        data.work?.title || "Без прив’язки",
        data.name,
        publicationName(data),
        data.createdAt ? time.format(data.createdAt) : "Час невідомий",
      ].join(" · ")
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
    acknowledged.add(entry.name)
    updateBadge()
    renderList()
    message.textContent =
      (record.name || "Без імені") +
      "\n\n" +
      record.message +
      "\n\n" +
      (record.createdAt ? time.format(record.createdAt) + " (Київ)" : "Час невідомий") +
      "\n" +
      publicationName(record) +
      (record.replies || [])
        .map(
          (reply) =>
            "\n\n" +
            (reply.visibility === "private" ? "Приватна відповідь" : "Публічна відповідь") +
            ": " +
            reply.text,
        )
        .join("")
    message.hidden = false
    const work = record.work
    let legacyFields
    if (work) {
      const link = document.createElement("a")
      link.href =
        "https://anastasiasokolova647-tech.github.io/books-wiki/" +
        work.slug.split("/").map(encodeURIComponent).join("/")
      link.textContent = work.title + " · " + work.type + " · " + work.id
      controls.append(link, document.createElement("br"))
    } else {
      const slug = document.createElement("input")
      slug.placeholder = "Шлях твору в Чайній"
      const title = document.createElement("input")
      title.placeholder = "Назва твору"
      const type = document.createElement("select")
      for (const [value, label] of [
        ["video", "Відео"],
        ["poem", "Вірш"],
        ["excerpt", "Уривок"],
        ["illustration", "Ілюстрація"],
      ])
        type.add(new Option(label, value))
      const id = document.createElement("input")
      id.placeholder = "ID відео YouTube (для відео)"
      for (const field of [slug, title, id]) field.setAttribute("aria-label", field.placeholder)
      type.setAttribute("aria-label", "Тип твору")
      const fields = document.createElement("section")
      fields.className = "comment-link-fields"
      const heading = document.createElement("h2")
      heading.textContent = "Прив’язати коментар до твору"
      const hint = document.createElement("p")
      hint.textContent =
        "Стара форма не зберегла адресу твору. Вкажіть її, щоб коментар з’явився на потрібній сторінці."
      fields.append(heading, hint)
      for (const [caption, field] of [
        ["Посилання або шлях твору в Чайній", slug],
        ["Назва твору", title],
        ["Тип твору", type],
        ["ID YouTube (лише для відео)", id],
      ]) {
        const label = document.createElement("label")
        label.textContent = caption
        label.append(field)
        fields.append(label)
      }
      controls.append(fields)
      legacyFields = () => {
        const path = decodeURIComponent(
          slug.value
            .trim()
            .replace(/^https:\/\/anastasiasokolova647-tech\.github\.io\/books-wiki\//, "")
            .replace(/^\/+|\/+$/g, ""),
        )
        return {
          slug: path,
          title: title.value.trim(),
          type: type.value,
          id: type.value === "video" ? id.value.trim() : path,
        }
      }
    }
    function action(label, method, payload) {
      const button = document.createElement("button")
      button.type = "button"
      button.textContent = label
      if (method === "DELETE") button.dataset.action = "delete"
      if (label === "Схвалити публікацію") button.dataset.action = "approve"
      button.onclick = async () => {
        if (method === "DELETE" && !confirm("Видалити цей коментар назавжди?")) return
        for (const control of controls.querySelectorAll("button")) control.disabled = true
        try {
          await request("/" + entry.name, method, payload?.())
          if (method === "DELETE") {
            selected = null
            message.hidden = true
            controls.replaceChildren()
          }
          await refresh()
          if (method !== "DELETE") await openRecord(entry)
          if (label === "Схвалити публікацію")
            status.textContent = "Коментар опубліковано на сторінці твору."
        } catch {
          status.textContent =
            "Дію не виконано. Для старого коментаря перевірте прив’язку до твору."
          for (const control of controls.querySelectorAll("button")) control.disabled = false
        }
      }
      controls.append(button)
    }
    if (!isPublished(record))
      action("Схвалити публікацію", "PATCH", () => ({
        action: "approve",
        work: legacyFields?.(),
      }))
    if (record.decision !== "block") action("Приховати", "PATCH", () => ({ action: "hide" }))
    action("Видалити", "DELETE")
    if (record.canReplyPrivately || isPublished(record)) {
      const reply = document.createElement("textarea")
      reply.placeholder = "Відповідь авторки"
      reply.setAttribute("aria-label", reply.placeholder)
      reply.maxLength = 1500
      controls.append(document.createElement("br"), reply)
      const respond = (visibility) => ({
        action: "reply",
        visibility,
        text: reply.value,
      })
      if (isPublished(record)) action("Відповісти публічно", "PATCH", () => respond("public"))
      if (record.canReplyPrivately) action("Відповісти приватно", "PATCH", () => respond("private"))
    }
    const reviewDetails = document.createElement("details")
    reviewDetails.className = "comment-review-details"
    const summary = document.createElement("summary")
    summary.textContent = "Деталі перевірки"
    const result = document.createElement("p")
    result.textContent = [decisionName[record.decision], record.category]
      .filter(Boolean)
      .join(" · ")
    reviewDetails.append(summary, result)
    controls.append(reviewDetails)
  } catch {
    status.textContent = "Не вдалося відкрити коментар."
  }
}
read.addEventListener("click", () => {
  if (latest[0]) void openRecord(latest[0])
})

void refresh({ initial: true })
