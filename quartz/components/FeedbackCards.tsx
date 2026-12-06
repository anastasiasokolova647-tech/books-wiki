import { QuartzComponent, QuartzComponentConstructor } from "./types"
import styles from "./styles/feedbackCards.scss"

const FeedbackCards: QuartzComponentConstructor = () => {
  const Component: QuartzComponent = () => null

  Component.css = styles
  Component.afterDOMLoaded = `
const TEA_FEEDBACK_BASE = ${JSON.stringify(process.env.TEA_FEEDBACK_BASE || "")}
const teaRules = location.hostname.endsWith(".github.io") ? "/books-wiki/rules/" : "/rules/"
const teaNotice = "<p class='tea-feedback-privacy'>Коментар може бути опублікований. Не додавайте приватних даних. <a href='" + teaRules + "'>Правила простору</a>.</p>"

function teaWork(videoId) {
  let slug = document.body.dataset.slug || ""
  try { slug = decodeURIComponent(slug) } catch {}
  const type = videoId ? "video" : slug.includes("поезія") ? "poem" :
    document.querySelector("article figure img") ? "illustration" : "excerpt"
  return { id: videoId || slug, slug, type, title: teaPageTitle() }
}

function teaReceiptKey(work) {
  return "tea-comment-receipts:" + work.type + ":" + work.id
}

function teaReceipts(work) {
  try {
    const receipts = JSON.parse(localStorage.getItem(teaReceiptKey(work)) || "[]")
    return Array.isArray(receipts) ? receipts.filter(receipt => receipt && typeof receipt.id === "string" && typeof receipt.receipt === "string") : []
  }
  catch { return [] }
}

function teaCommentWorks(videoIds = []) {
  const page = teaWork()
  return [
    ...["excerpt", "poem", "illustration"].map(type => ({ ...page, type })),
    ...videoIds.map(id => teaWork(id)),
  ]
}

function teaMountComments(parent, works) {
  const endpoint = TEA_FEEDBACK_BASE + "/api/tea-moderation/"
  const sources = Array.from(new Map(works.map(work => [work.type + ":" + work.id, work])).values())
    .map(work => ({ work, cursor: null, comments: [] }))
  const section = document.createElement("section")
  section.className = "tea-feedback-card"
  const heading = document.createElement("h2")
  heading.textContent = "Коментарі"
  const list = document.createElement("div")
  const controls = document.createElement("button")
  controls.type = "button"
  controls.textContent = "Оновити коментарі"
  const more = document.createElement("button")
  more.type = "button"
  more.textContent = "Ще коментарі"
  more.hidden = true
  section.append(heading, controls, list, more)
  parent.append(section)
  let generation = 0
  let privateReplies = []
  function line(container, text) {
    const p = document.createElement("p")
    p.textContent = text
    container.append(p)
  }
  async function load(append = false) {
    if (!TEA_FEEDBACK_BASE && location.hostname.endsWith(".github.io")) return
    const request = ++generation
    try {
      const targets = append ? sources.filter(source => source.cursor) : sources
      const results = await Promise.allSettled(targets.map(async source => {
        const query = new URLSearchParams(source.work)
        if (append) query.set("cursor", source.cursor)
        const response = await fetch(endpoint + "comments?" + query, {
          cache: "no-store", signal: AbortSignal.timeout(10000),
        })
        if (!response.ok) throw Error()
        const result = await response.json()
        if (!Array.isArray(result.comments)) throw Error()
        return result
      }))
      if (request !== generation || !section.isConnected) return
      let failed = false
      results.forEach((result, index) => {
        if (result.status === "rejected") { failed = true; return }
        const source = targets[index]
        source.comments = append ? [...source.comments, ...result.value.comments] : result.value.comments
        source.cursor = result.value.cursor
      })
      if (!append) {
        const receipts = Array.from(new Map(sources.flatMap(source => teaReceipts(source.work))
          .map(receipt => [receipt.id, receipt])).values())
        const replies = await Promise.all(receipts.map(async receipt => {
          try {
            const response = await fetch(endpoint + "replies", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify(receipt), signal: AbortSignal.timeout(10000),
            })
            return response.ok ? (await response.json()).replies : []
          } catch { return [] }
        }))
        if (request !== generation || !section.isConnected) return
        privateReplies = replies.flat()
      }
      const comments = Array.from(new Map(sources.flatMap(source => source.comments)
        .map(comment => [comment.id, comment])).values())
        .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
      list.replaceChildren()
      for (const comment of comments) {
        const item = document.createElement("div")
        line(item, comment.name)
        line(item, comment.message)
        for (const reply of comment.replies) line(item, "Авторка: " + reply.text)
        list.append(item)
      }
      for (const reply of privateReplies) line(list, "Приватна відповідь авторки: " + reply.text)
      if (failed) line(list, results.every(result => result.status === "rejected")
        ? "Коментарі тимчасово недоступні."
        : "Частину коментарів не вдалося оновити. Спробуйте ще раз.")
      else if (!comments.length && !privateReplies.length) line(list, "Коментарів поки немає.")
      more.hidden = !sources.some(source => source.cursor)
    } catch {
      if (request === generation && !append) {
        list.replaceChildren()
        line(list, "Коментарі тимчасово недоступні.")
      }
    }
  }
  controls.onclick = () => void load()
  more.onclick = () => void load(true)
  void load()
  const timer = window.setInterval(() => { if (section.isConnected && !document.hidden) void load() }, 30000)
  window.addCleanup?.(() => clearInterval(timer))
  return load
}

function teaPageTitle() {
  return (
    document.querySelector("article h1")?.textContent?.trim() ||
    document.querySelector(".article-title")?.textContent?.trim() ||
    document.title.replace(/\\s*[|·-]\\s*Чай опівночі\\s*$/i, "").trim() ||
    "Без назви"
  )
}

function teaYoutubeId(rawUrl) {
  try {
    const url = new URL(rawUrl, window.location.href)
    const host = url.hostname.replace(/^www\\./, "")

    if (host === "youtu.be") return url.pathname.split("/").filter(Boolean)[0] || null

    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      if (url.pathname === "/watch") return url.searchParams.get("v")
      const parts = url.pathname.split("/").filter(Boolean)
      if (["embed", "shorts", "live"].includes(parts[0])) return parts[1] || null
    }
  } catch {}

  return null
}

function teaChoice(name, value, label) {
  return (
    "<label class='tea-feedback-choice'>" +
      "<input type='radio' name='" + name + "' value='" + value + "'>" +
      "<span>" + label + "</span>" +
    "</label>"
  )
}

function teaFeedbackActions() {
  return (
    "<div class='tea-feedback-actions'>" +
      "<button class='tea-feedback-submit' type='submit'>Поділитися відповіддю</button>" +
      "<button class='tea-feedback-later' type='button' data-feedback-later>Не зараз</button>" +
    "</div>" +
    "<p class='tea-feedback-status' role='status' aria-live='polite'></p>"
  )
}

function teaVideoFeedbackCard() {
  const card = document.createElement("section")
  card.className = "tea-feedback-card tea-feedback-card--video"
  card.hidden = true
  card.innerHTML =
    "<div class='tea-feedback-glow' aria-hidden='true'></div>" +
    "<div class='tea-feedback-heading'>" +
      "<span class='tea-feedback-kicker'>Після прослуховування</span>" +
      "<h2>Як цей уривок відгукнувся вам?</h2>" +
      "<p>Можна відповісти кількома словами або лише на одне запитання. Тут немає правильних відповідей.</p>" +
    "</div>" +
    "<form class='tea-feedback-form' data-feedback-kind='після відео'>" +
      "<label class='tea-feedback-field'>" +
        "<span>Що ви відчули або помітили під час прослуховування?</span>" +
        "<textarea name='impressions' rows='3' placeholder='Можна кількома словами…'></textarea>" +
      "</label>" +
      "<fieldset class='tea-feedback-fieldset'>" +
        "<legend>Чи торкнувся уривок того, з чим ви прийшли?</legend>" +
        "<div class='tea-feedback-choices'>" +
          teaChoice("touched", "Так", "Так") +
          teaChoice("touched", "Частково", "Частково") +
          teaChoice("touched", "Поки не знаю", "Поки не знаю") +
          teaChoice("touched", "Не цього разу", "Не цього разу") +
        "</div>" +
      "</fieldset>" +
      "<label class='tea-feedback-field'>" +
        "<span>Що вам хочеться забрати із собою після цієї історії?</span>" +
        "<textarea name='takeaway' rows='3' placeholder='Я забираю із собою…'></textarea>" +
      "</label>" +
      "<details class='tea-feedback-prompts'>" +
        "<summary>Важко підібрати слова?</summary>" +
        "<div>" +
          "<button type='button' data-feedback-prompt='Під час прослуховування я…'>Під час прослуховування я…</button>" +
          "<button type='button' data-feedback-prompt='Найбільше мене зачепило…'>Найбільше мене зачепило…</button>" +
          "<button type='button' data-feedback-prompt='Після цього уривка я зрозуміла / зрозумів…'>Після цього уривка я зрозуміла / зрозумів…</button>" +
          "<button type='button' data-feedback-prompt='Із собою я забираю…'>Із собою я забираю…</button>" +
        "</div>" +
      "</details>" +
      "<label class='tea-feedback-field'><span>Як до вас звертатися?</span><input name='name' required maxlength='60' placeholder='Ім’я або псевдонім' autocomplete='nickname'></label>" +
      teaNotice +
      teaFeedbackActions() +
    "</form>"

  return card
}

function teaCardFeedback() {
  const card = document.createElement("section")
  card.className = "tea-feedback-card tea-feedback-card--short"
  card.innerHTML =
    "<div class='tea-feedback-glow' aria-hidden='true'></div>" +
    "<div class='tea-feedback-heading'>" +
      "<span class='tea-feedback-kicker'>Кілька слів перед дорогою</span>" +
      "<h2>Перш ніж іти…</h2>" +
      "<p>Можна відповісти лише на одне запитання.</p>" +
    "</div>" +
    "<form class='tea-feedback-form' data-feedback-kind='картка'>" +
      "<fieldset class='tea-feedback-fieldset'>" +
        "<legend>Чи підтримав вас цей уривок?</legend>" +
        "<div class='tea-feedback-choices'>" +
          teaChoice("supported", "Так", "Так") +
          teaChoice("supported", "Трохи", "Трохи") +
          teaChoice("supported", "Поки не знаю", "Поки не знаю") +
          teaChoice("supported", "Не цього разу", "Не цього разу") +
        "</div>" +
      "</fieldset>" +
      "<label class='tea-feedback-field'>" +
        "<span>Що вам хочеться забрати із собою з цієї історії?</span>" +
        "<textarea name='takeaway' rows='3' placeholder='Я забираю із собою…'></textarea>" +
      "</label>" +
      "<label class='tea-feedback-field'>" +
        "<span>Кому б ви порадили «Чай опівночі»?</span>" +
        "<textarea name='recommend' rows='3' placeholder='Людині, яка…'></textarea>" +
      "</label>" +
      "<label class='tea-feedback-field'><span>Як до вас звертатися?</span><input name='name' required maxlength='60' placeholder='Ім’я або псевдонім' autocomplete='nickname'></label>" +
      teaNotice +
      teaFeedbackActions() +
    "</form>"

  return card
}

function teaRevealFeedback(card) {
  if (!card || !card.hidden) return
  card.hidden = false
  card.classList.add("is-visible")
  window.setTimeout(() => card.classList.remove("is-visible"), 900)
}

function teaFinishFeedback(card) {
  card.innerHTML = "<p class='tea-feedback-thanks' role='status'>Дякую за ваш коментар.</p>"
}

function teaBindFeedbackCard(card, work, refresh) {
  if (!card || card.dataset.feedbackReady === "true") return
  card.dataset.feedbackReady = "true"

  const form = card.querySelector(".tea-feedback-form")
  if (!form) return

  for (const prompt of form.querySelectorAll("[data-feedback-prompt]")) {
    const onPrompt = () => {
      const textarea = form.querySelector("textarea[name='takeaway']")
      if (!textarea) return
      const phrase = prompt.dataset.feedbackPrompt || ""
      textarea.value = textarea.value.trim() ? textarea.value + "\\n" + phrase : phrase
      textarea.focus()
      textarea.setSelectionRange(textarea.value.length, textarea.value.length)
    }
    prompt.addEventListener("click", onPrompt)
    window.addCleanup?.(() => prompt.removeEventListener("click", onPrompt))
  }

  const later = form.querySelector("[data-feedback-later]")
  if (later) {
    const onLater = () => card.classList.add("is-dismissed")
    later.addEventListener("click", onLater)
    window.addCleanup?.(() => later.removeEventListener("click", onLater))
  }

  const onSubmit = async (event) => {
    event.preventDefault()

    const data = new FormData(form)
    const answers = ["impressions", "touched", "takeaway", "supported", "recommend"]
      .map((name) => String(data.get(name) || "").trim())

    const status = form.querySelector(".tea-feedback-status")
    const submit = form.querySelector(".tea-feedback-submit")

    if (!answers.some(Boolean)) {
      if (status) status.textContent = "Можна відповісти хоча б на одне запитання — навіть одним словом."
      form.querySelector("textarea, input[type='radio']")?.focus()
      return
    }

    const payload = Object.fromEntries(
      ["impressions", "touched", "takeaway", "supported", "recommend"]
        .map((field, index) => [field, answers[index]]),
    )

    payload.name = String(data.get("name") || "").trim()
    if (!payload.name) {
      if (status) status.textContent = "Напишіть, будь ласка, ім’я або псевдонім."
      return
    }

    if (submit) {
      submit.disabled = true
      submit.textContent = "Надсилаю…"
    }
    if (status) status.textContent = ""

    payload.work = work
    payload.receipt = Array.from(crypto.getRandomValues(new Uint8Array(32)),
      byte => byte.toString(16).padStart(2, "0")).join("")
    try {
      const path = "/api/tea-moderation/feedback"
      if (!TEA_FEEDBACK_BASE && location.hostname.endsWith(".github.io")) throw new Error()
      const response = await fetch(TEA_FEEDBACK_BASE + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const result = await response.json()
      if (result.status === "work-required") {
        if (status) status.textContent = "Оновіть сторінку твору й надішліть коментар ще раз."
        return
      }
      if (response.ok && ["accepted", "withheld"].includes(result.status)) {
        if (result.id) {
          try {
            localStorage.setItem(teaReceiptKey(work), JSON.stringify([
              ...teaReceipts(work), { id: result.id, receipt: payload.receipt },
            ]))
          } catch {}
        }
        teaFinishFeedback(card)
        void refresh()
      } else {
        throw new Error()
      }
    } catch {
      if (status) status.textContent = "Надсилання зараз недоступне. Спробуйте пізніше."
    } finally {
      if (submit) {
        submit.disabled = false
        submit.textContent = "Поділитися відповіддю"
      }
    }
  }

  form.addEventListener("submit", onSubmit)
  window.addCleanup?.(() => form.removeEventListener("submit", onSubmit))
}

function teaLoadYoutubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (window.__teaYoutubeApiPromise) return window.__teaYoutubeApiPromise

  window.__teaYoutubeApiPromise = new Promise((resolve) => {
    const previousReady = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === "function") previousReady()
      resolve(window.YT)
    }

    if (!document.getElementById("tea-youtube-api")) {
      const script = document.createElement("script")
      script.id = "tea-youtube-api"
      script.src = "https://www.youtube.com/iframe_api"
      script.async = true
      document.head.appendChild(script)
    }
  })

  return window.__teaYoutubeApiPromise
}

function teaPlaceVideo(link, videoId, index, refreshComments) {
  const article = link.closest("article")
  if (!article) return null

  const originalUrl = link.href
  const block = document.createElement("section")
  block.className = "tea-video-block"
  block.dataset.teaVideo = videoId

  const frameWrap = document.createElement("div")
  frameWrap.className = "tea-video-frame"

  const frame = document.createElement("iframe")
  frame.id = "tea-youtube-player-" + Date.now() + "-" + index
  frame.src =
    "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(videoId) +
    "?enablejsapi=1&rel=0&playsinline=1&origin=" + encodeURIComponent(window.location.origin)
  frame.title = "Прослухати уривок «" + teaPageTitle() + "»"
  frame.loading = "lazy"
  frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
  frame.allowFullscreen = true
  frame.referrerPolicy = "strict-origin-when-cross-origin"
  frameWrap.appendChild(frame)

  const beneath = document.createElement("div")
  beneath.className = "tea-video-beneath"
  beneath.innerHTML =
    "<span>Послухайте у своєму темпі.</span>" +
    "<span class='tea-video-links'>" +
      "<button type='button' class='tea-video-feedback-now'>Поділитися враженням зараз</button>" +
      "<a href='" + originalUrl.replace(/'/g, "%27") + "' target='_blank' rel='noopener noreferrer'>Відкрити на YouTube ↗</a>" +
    "</span>"

  const feedback = teaVideoFeedbackCard()
  block.append(frameWrap, feedback, beneath)
  const work = teaWork(videoId)
  teaBindFeedbackCard(feedback, work, refreshComments)

  const paragraph = link.closest("p")
  const anchor = paragraph && article.contains(paragraph) ? paragraph : link
  anchor.insertAdjacentElement("afterend", block)
  link.remove()

  if (paragraph && !paragraph.textContent?.trim() && !paragraph.querySelector("img, video, iframe, button")) {
    paragraph.remove()
  }

  const showNow = beneath.querySelector(".tea-video-feedback-now")
  const onShowNow = () => {
    teaRevealFeedback(feedback)
    feedback.scrollIntoView({ behavior: "smooth", block: "nearest" })
  }
  showNow?.addEventListener("click", onShowNow)
  window.addCleanup?.(() => showNow?.removeEventListener("click", onShowNow))

  teaLoadYoutubeApi()
    .then((YT) => {
      if (!document.getElementById(frame.id) || !YT?.Player) return
      const player = new YT.Player(frame, {
        events: {
          onStateChange: (event) => {
            if (event.data === YT.PlayerState.ENDED) teaRevealFeedback(feedback)
          },
        },
      })
      window.addCleanup?.(() => {
        try { player.destroy() } catch {}
      })
    })
    .catch(() => {})

  return block
}

function setupTeaFeedbackCards() {
  const slug = document.body.dataset.slug || ""
  if (!slug || slug === "index" || slug === "rules" || slug.endsWith("/index")) return

  const article = document.querySelector("article")
  if (!article || article.dataset.teaFeedbackReady === "true") return
  article.dataset.teaFeedbackReady = "true"

  const youtubeLinks = Array.from(article.querySelectorAll("a[href]"))
    .map((link) => ({ link, id: teaYoutubeId(link.href) }))
    .filter((item) => item.id && !item.link.classList.contains("tea-original-video") && !item.link.closest(".tea-video-block"))

  const videos = new Set()
  let refreshComments = () => Promise.resolve()
  const refresh = () => refreshComments()
  for (const frame of article.querySelectorAll("iframe[src]")) {
    const id = teaYoutubeId(frame.src)
    if (!id || videos.has(id) || frame.closest(".tea-video-block")) continue
    videos.add(id)
    const panel = document.createElement("section")
    const card = teaVideoFeedbackCard()
    card.hidden = false
    panel.append(card)
    frame.after(panel)
    const work = teaWork(id)
    teaBindFeedbackCard(card, work, refresh)
  }
  for (const { link, id } of youtubeLinks) {
    if (videos.has(id)) continue
    videos.add(id)
    teaPlaceVideo(link, id, videos.size, refresh)
  }
  if (!videos.size) {
    const card = teaCardFeedback()
    article.appendChild(card)
    teaBindFeedbackCard(card, teaWork(), refresh)
  }
  refreshComments = teaMountComments(article, teaCommentWorks(Array.from(videos)))
}

setupTeaFeedbackCards()
document.addEventListener("nav", setupTeaFeedbackCards)
document.addEventListener("render", setupTeaFeedbackCards)
`

  return Component
}

export default FeedbackCards
