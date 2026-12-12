const events = ["visit", "shop", "book", "order_click", "telegram_click"]
const sources = ["facebook", "instagram", "youtube", "telegram", "direct", "other"]
const devices = ["phone", "tablet", "desktop"]
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const identifier = /^[a-z0-9][a-z0-9_-]{0,59}$/i
const schema = `CREATE TABLE IF NOT EXISTS tea_analytics (
  id TEXT PRIMARY KEY, visitor TEXT NOT NULL, day TEXT NOT NULL,
  event TEXT NOT NULL, book TEXT NOT NULL, source TEXT NOT NULL,
  device TEXT NOT NULL, campaign TEXT NOT NULL, medium TEXT NOT NULL
)`
let ready
function dbReady(db) {
  ready ??= db
    .prepare(schema)
    .run()
    .catch((error) => {
      ready = undefined
      throw error
    })
  return ready
}
const kyivDay = (date) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Kyiv",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
const validDay = (s) =>
  typeof s === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s
const field = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback)
const label = (value) => (typeof value === "string" && identifier.test(value) ? value : "")

export async function analytics(request, env, url, json, authorize) {
  const db = env.TEA_RATE
  if (request.method === "POST" && url.pathname.endsWith("/event")) {
    if (!request.headers.get("Origin")) return json({}, 403)
    const raw = await request.text()
    if (raw.length > 1500) return json({}, 413)
    let data
    try {
      data = JSON.parse(raw)
    } catch {
      return json({}, 400)
    }
    if (!data || !events.includes(data.event) || !uuid.test(data.id) || !uuid.test(data.visitor))
      return json({}, 400)
    if (!db) return json({}, 503)
    await dbReady(db)
    await db
      .prepare("INSERT OR IGNORE INTO tea_analytics VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(
        data.id,
        data.visitor,
        kyivDay(new Date()),
        data.event,
        label(data.book),
        field(data.source, sources, "other"),
        field(data.device, devices, "desktop"),
        label(data.campaign),
        label(data.medium),
      )
      .run()
    return json({ accepted: true })
  }
  if (request.method !== "GET" || !url.pathname.endsWith("/report")) return json({}, 405)
  if (!(await authorize(request, env, url))) return json({}, 403)
  const from = url.searchParams.get("from") || "0001-01-01"
  const to = url.searchParams.get("to") || kyivDay(new Date())
  if (!validDay(from) || !validDay(to) || from > to) return json({}, 400)
  if (!db) return json({}, 503)
  await dbReady(db)
  const query = (sql) =>
    db
      .prepare(sql)
      .bind(from, to)
      .all()
      .then(({ results }) => results)
  const [eventTotals, first, breakdown] = await Promise.all([
    query(`SELECT event, COUNT(*) AS total, COUNT(DISTINCT visitor) AS visitors
       FROM tea_analytics WHERE day BETWEEN ? AND ? GROUP BY event`),
    query(`SELECT COUNT(*) AS new_visitors FROM
       (SELECT MIN(day) AS first FROM tea_analytics WHERE event='visit' GROUP BY visitor)
       WHERE first BETWEEN ? AND ?`),
    query(`SELECT day, event, book, source, device, campaign, medium, COUNT(*) AS total
       FROM tea_analytics WHERE day BETWEEN ? AND ?
       GROUP BY day,event,book,source,device,campaign,medium ORDER BY day DESC`),
  ])
  return json({ events: eventTotals, newVisitors: first[0]?.new_visitors ?? 0, breakdown })
}
