import { facebook } from "./facebook.mjs"
import { classify } from "./policy.mjs"

const api = "/api/tea-moderation"
const fields = ["impressions", "touched", "takeaway", "supported", "recommend"]
const retention = 7 * 86400
const digest = async (value) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))),
    (byte) => byte.toString(16).padStart(2, "0"),
  ).join("")
const sameSecret = async (left, right) => {
  if (!left || !right) return false
  const hash = async (value) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)))
  const [a, b] = await Promise.all([hash(left), hash(right)])
  return a.reduce((diff, byte, index) => diff | (byte ^ b[index]), 0) === 0
}

async function body(request, limit = 16000) {
  const reader = request.body?.getReader()
  if (!reader) return ""
  const decoder = new TextDecoder()
  let result = ""
  let size = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) return result + decoder.decode()
    size += value.length
    if (size > limit) {
      await reader.cancel()
      throw new Error("Body too large")
    }
    result += decoder.decode(value, { stream: true })
  }
}

async function submit(request, env, json) {
  if (!env.AI || !env.TEA_JOURNAL || !env.TEA_RATE || !env.TEA_RATE_SECRET)
    return json({ status: "unavailable" }, 503)
  const ip = request.headers.get("CF-Connecting-IP")
  if (!ip) return json({ status: "unavailable" }, 503)
  const minute = Math.floor(Date.now() / 60000)
  const key = await digest(env.TEA_RATE_SECRET + ":" + minute + ":" + ip)
  const result = await env.TEA_RATE.batch([
    env.TEA_RATE.prepare("DELETE FROM rate WHERE minute < ?").bind(minute - 1),
    env.TEA_RATE.prepare(
      "INSERT INTO rate VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1 WHERE count < 5 RETURNING count",
    ).bind(key, minute),
  ])
  if (!result[1].results.length) return json({ status: "limited" }, 429)

  let input
  try {
    input = JSON.parse(await body(request))
  } catch {
    return json({ status: "invalid" }, 400)
  }
  if (!input || typeof input !== "object" || Array.isArray(input))
    return json({ status: "invalid" }, 400)
  const name = typeof input.name === "string" ? input.name.trim() : ""
  if (!name || name.length > 60 || /[\u0000-\u001f\u007f@<>]/u.test(name))
    return json({ status: "invalid" }, 400)
  const values = fields.map((key) => input[key] ?? "")
  if (values.some((value) => typeof value !== "string" || value.length > 1500))
    return json({ status: "invalid" }, 400)
  const message = values
    .map((value) => value.trim())
    .filter(Boolean)
    .join("\n")
  if (!message) return json({ status: "invalid" }, 400)

  let outcome
  try {
    outcome = await classify(env.AI, message)
  } catch {
    outcome = { decision: "pending", category: null }
  }
  const id = crypto.randomUUID()
  const record = { ...outcome, name, message, expires: Date.now() + retention * 1000 }
  await env.TEA_JOURNAL.put("feedback:" + id, JSON.stringify(record), {
    expirationTtl: retention,
    metadata: { decision: outcome.decision },
  })
  return json({ status: outcome.decision === "allow" ? "accepted" : "withheld" })
}

async function journal(request, env, url, json) {
  if (
    !(await sameSecret(
      request.headers.get("Authorization"),
      env.TEA_ADMIN && "Bearer " + env.TEA_ADMIN,
    ))
  )
    return json({}, 403)
  if (!env.TEA_JOURNAL) return json({}, 503)
  const key = url.pathname.slice((api + "/journal/").length)
  if (url.pathname === api + "/journal" && request.method === "GET") {
    const result = await env.TEA_JOURNAL.list({
      prefix: "feedback:",
      limit: 30,
      cursor: url.searchParams.get("cursor") || undefined,
    })
    return json(result)
  }
  if (!/^feedback:[a-f0-9-]{36}$/.test(key)) return json({}, 404)
  if (request.method === "DELETE") {
    await env.TEA_JOURNAL.delete(key)
    return json({ status: "deleted" })
  }
  const record = await env.TEA_JOURNAL.get(key, "json")
  if (!record) return json({}, 404)
  if (request.method === "GET") return json(record)
  if (request.method === "PATCH") {
    const remaining = Math.floor((record.expires - Date.now()) / 1000)
    if (remaining < 60) return json({}, 410)
    await env.TEA_JOURNAL.put(
      key,
      JSON.stringify({ ...record, decision: "allow", restored: true }),
      {
        expirationTtl: remaining,
        metadata: { decision: "allow" },
      },
    )
    return json({ status: "restored" })
  }
  return json({}, 405)
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith(api + "/")) return env.ASSETS.fetch(request)
    const origin = request.headers.get("Origin")
    const allowed = !origin || origin === url.origin || origin === env.TEA_SITE_ORIGIN
    const headers = new Headers({ "Cache-Control": "no-store", Vary: "Origin" })
    if (origin && allowed) headers.set("Access-Control-Allow-Origin", origin)
    const json = (value, status = 200) => Response.json(value, { headers, status })
    try {
      if (url.pathname === api + "/facebook") return await facebook(request, env, body)
      if (!allowed) return json({}, 403)
      if (url.pathname === api + "/feedback") {
        if (request.method === "OPTIONS") {
          headers.set("Access-Control-Allow-Methods", "POST")
          headers.set("Access-Control-Allow-Headers", "Content-Type")
          return new Response(null, { status: 204, headers })
        }
        if (
          request.method === "POST" &&
          request.headers.get("Content-Type")?.split(";")[0] === "application/json"
        )
          return await submit(request, env, json)
        return json({}, 405)
      }
      if (url.pathname === api + "/journal" || url.pathname.startsWith(api + "/journal/"))
        return await journal(request, env, url, json)
      return json({}, 404)
    } catch {
      return json({ status: "unavailable" }, 503)
    }
  },
}
