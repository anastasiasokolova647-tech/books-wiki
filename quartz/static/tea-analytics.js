;(() => {
  if (window.teaAnalytics) return
  const endpoint = new URL("/api/tea-moderation/analytics/event", "https://v5.quartz-b07.pages.dev")
  const params = new URLSearchParams(location.search)
  const clean = (value) => (/^[a-z0-9_-]{1,60}$/i.test(value || "") ? value.toLowerCase() : "")
  const fromHost = (raw) => {
    try {
      const host = new URL(raw).hostname
      for (const [source, domain] of Object.entries({
        facebook: "facebook.com",
        instagram: "instagram.com",
        youtube: "youtube.com",
        telegram: "t.me",
      }))
        if (host === domain || host.endsWith("." + domain)) return source
      return host === "youtu.be" ? "youtube" : host === location.hostname ? "" : "other"
    } catch {
      return raw ? "other" : ""
    }
  }
  const sourceAliases = { fb: "facebook", ig: "instagram", yt: "youtube", tg: "telegram" }
  const known = ["facebook", "instagram", "youtube", "telegram"]
  const utm = clean(params.get("utm_source"))
  const device = matchMedia("(pointer: coarse)").matches
    ? Math.min(screen.width, screen.height) >= 600
      ? "tablet"
      : "phone"
    : "desktop"
  let visitor, attribution
  try {
    if (params.get("tea_test") === "1") localStorage.setItem("tea:analytics:exclude", "1")
    if (params.get("tea_test") === "0") localStorage.removeItem("tea:analytics:exclude")
    if (localStorage.getItem("tea:analytics:exclude")) return
    visitor = localStorage.getItem("tea:analytics:visitor") || crypto.randomUUID()
    localStorage.setItem("tea:analytics:visitor", visitor)
    if (params.has("utm_source") || params.has("utm_campaign") || fromHost(document.referrer)) {
      const found = sourceAliases[utm] || utm || fromHost(document.referrer)
      sessionStorage.setItem(
        "tea:analytics:source",
        JSON.stringify({
          source: known.includes(found) ? found : found ? "other" : "direct",
          campaign: clean(params.get("utm_campaign")),
          medium: clean(params.get("utm_medium")),
        }),
      )
    }
    attribution = JSON.parse(
      sessionStorage.getItem("tea:analytics:source") || '{"source":"direct"}',
    )
  } catch {
    return
  }
  function send(event, book = "") {
    const body = JSON.stringify({
      ...attribution,
      event,
      book: clean(book),
      id: crypto.randomUUID(),
      visitor,
      device,
    })
    void fetch(endpoint, {
      method: "POST",
      body,
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    }).catch(() => {})
  }
  window.teaAnalytics = send
  function page() {
    const path = location.pathname
    if (/\/static\/tea-host(?:\/|$)/.test(path)) return
    send("visit")
    if (/\/static\/walk\/bookshop(?:\.html|\/)?$/.test(path)) send("shop")
  }
  let last = location.pathname
  page()
  document.addEventListener("nav", () => {
    if (location.pathname === last) return
    last = location.pathname
    page()
  })
  document.addEventListener(
    "click",
    (event) => {
      const link = event.target.closest?.("a[href]")
      if (!link) return
      if (link.hasAttribute("data-tea-order")) send("order_click", link.dataset.book)
      if (
        link.hostname !== "t.me" ||
        link.pathname.toLowerCase() !== "/midnight_tea_bookstore_bot"
      )
        return
      const book = new URL(link.href).searchParams.get("start")?.match(/^book_(.+)$/)?.[1]
      if (book && !link.hasAttribute("data-tea-order")) send("order_click", book)
      send("telegram_click", book)
    },
    { capture: true },
  )
})()
