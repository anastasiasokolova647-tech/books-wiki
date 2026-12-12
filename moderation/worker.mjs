import { analytics } from "./analytics.mjs"
import { facebook } from "./facebook.mjs"
import { classify } from "./policy.mjs"

const api = "/api/tea-moderation"
const fields = ["impressions", "touched", "takeaway", "supported", "recommend"]
import { commentKey, isPublished, publicComments, storeComment, workOf } from "./comments.mjs"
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
  const work = workOf(input.work)
  if (!work) return json({ status: "work-required" }, 400)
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
  const receipt =
    typeof input.receipt === "string" && /^[a-f0-9]{64}$/.test(input.receipt)
      ? await digest(input.receipt)
      : null
  const record = {
    ...outcome,
    name,
    message,
    work,
    receipt,
    createdAt: Date.now(),
    publishedAt: null,
  }
  await storeComment(env.TEA_JOURNAL, "feedback:" + id, record, digest)
  return json({ status: "accepted", id })
}

const cookieName = "__Host-tea_author"
const cookieAttrs = "; Path=/; Secure; HttpOnly; SameSite=Strict"
const cookieToken = (request) =>
  request.headers.get("Cookie")?.match(/(?:^|; *)__Host-tea_author=([a-f0-9]{64})(?:;|$)/)?.[1]
const sessionKey = async (env, token) =>
  "author-session:" + (await digest(JSON.stringify([env.TEA_ADMIN, token])))

async function authorSession(request, env, url, headers, json) {
  // Auth cookies are issued and revoked only by this origin's author room.
  if (
    request.method !== "POST" ||
    request.headers.get("Origin") !== url.origin ||
    request.headers.get("Content-Type")?.split(";")[0] !== "application/json"
  )
    return json({}, 403)
  if (!env.TEA_JOURNAL || !env.TEA_ADMIN) return json({}, 503)
  let input
  try {
    input = JSON.parse(await body(request, 4096))
  } catch {
    return json({}, 400)
  }
  if (input?.action === "logout") {
    const token = cookieToken(request)
    if (token) await env.TEA_JOURNAL.delete(await sessionKey(env, token))
    headers.set("Set-Cookie", cookieName + "=" + cookieAttrs + "; Max-Age=0")
    return json({ status: "signed-out" })
  }
  if (
    input?.action !== "login" ||
    typeof input.key !== "string" ||
    !(await sameSecret(input.key, env.TEA_ADMIN))
  )
    return json({}, 403)
  const prior = cookieToken(request)
  if (prior) await env.TEA_JOURNAL.delete(await sessionKey(env, prior))
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")
  const ttl = input.remember === true ? 30 * 86400 : 12 * 3600
  await env.TEA_JOURNAL.put(await sessionKey(env, token), String(Date.now() + ttl * 1000), {
    expirationTtl: ttl,
  })
  headers.set(
    "Set-Cookie",
    cookieName + "=" + token + cookieAttrs + (input.remember === true ? "; Max-Age=" + ttl : ""),
  )
  return json({ status: "signed-in" })
}

async function authorAllowed(request, env, url) {
  if (!env.TEA_ADMIN) return false
  if (request.headers.has("Authorization"))
    return sameSecret(request.headers.get("Authorization"), "Bearer " + env.TEA_ADMIN)
  if (request.method !== "GET" && request.headers.get("Origin") !== url.origin) return false
  const token = cookieToken(request)
  if (!token || !env.TEA_JOURNAL) return false
  const expires = await env.TEA_JOURNAL.get(await sessionKey(env, token))
  return Number(expires) > Date.now()
}

async function journal(request, env, url, json) {
  if (!(await authorAllowed(request, env, url))) return json({}, 403)
  if (!env.TEA_JOURNAL) return json({}, 503)
  const key = url.pathname.slice((api + "/journal/").length)
  if (url.pathname === api + "/journal" && request.method === "GET") {
    const result = await env.TEA_JOURNAL.list({
      prefix: "feedback:",
      limit: 30,
      cursor: url.searchParams.get("cursor") || undefined,
    })
    const keys = await Promise.all(
      result.keys.map(async (entry) => {
        const record = await env.TEA_JOURNAL.get(entry.name, "json")
        if (!record || record.decision === "deleted") return null
        // Legacy feedback lacked work identity and expired after seven days.
        // Preserve existing records without making any previously private text public.
        if (!record.createdAt && record.expires) {
          record.createdAt = record.expires - 604800000
          delete record.expires
          await storeComment(env.TEA_JOURNAL, entry.name, record, digest)
        }
        return {
          name: entry.name,
          metadata: {
            decision: record.decision,
            work: record.work || null,
            name: record.name,
            message: record.message,
            createdAt: record.createdAt || (record.expires ? record.expires - 604800000 : null),
            publishedAt: record.publishedAt || null,
          },
        }
      }),
    )
    return json({ ...result, keys: keys.filter(Boolean) })
  }
  if (!commentKey.test(key)) return json({}, 404)
  const record = await env.TEA_JOURNAL.get(key, "json")
  if (!record || record.decision === "deleted") return json({}, 404)
  if (request.method === "GET") {
    const { receipt, ...entry } = record
    return json({
      ...entry,
      createdAt: record.createdAt || (record.expires ? record.expires - 604800000 : null),
      canReplyPrivately: Boolean(receipt),
    })
  }
  if (request.method === "DELETE") {
    await storeComment(env.TEA_JOURNAL, key, { decision: "deleted" }, digest)
    return json({ status: "deleted" })
  }
  if (request.method === "PATCH") {
    let input
    try {
      input = JSON.parse(await body(request))
    } catch {
      return json({}, 400)
    }
    if (!input || typeof input !== "object") return json({}, 400)
    if (input.work) {
      if (record.work || !workOf(input.work)) return json({}, 400)
      record.work = workOf(input.work)
    }
    if (input.action === "approve") {
      if (!record.work) return json({ status: "work-required" }, 409)
      record.decision = "allow"
      record.publishedAt = Date.now()
    } else if (input.action === "hide") {
      record.decision = "block"
      record.publishedAt = null
    } else if (input.action === "reply") {
      const text = typeof input.text === "string" ? input.text.trim() : ""
      if (
        !text ||
        text.length > 1500 ||
        (record.replies || []).length >= 30 ||
        !["private", "public"].includes(input.visibility) ||
        (input.visibility === "private" && !record.receipt) ||
        (input.visibility === "public" && !isPublished(record))
      )
        return json({}, 400)
      record.replies = [
        ...(record.replies || []),
        {
          text,
          visibility: input.visibility,
          createdAt: Date.now(),
        },
      ]
    } else return json({}, 400)
    await storeComment(env.TEA_JOURNAL, key, record, digest)
    return json({ status: "updated" })
  }
  return json({}, 405)
}

async function teaRoom(request, env, url, json) {
  if (
    request.method !== "POST" ||
    request.headers.get("Origin") !== url.origin ||
    request.headers.get("Content-Type")?.split(";")[0] !== "application/json"
  )
    return json({}, 403)
  if (!env.TEA_ROOM_PASSWORD || !env.TEA_RATE || !env.TEA_RATE_SECRET)
    return json({ status: "unavailable" }, 503)
  const ip = request.headers.get("CF-Connecting-IP")
  if (!ip) return json({ status: "unavailable" }, 503)
  const minute = Math.floor(Date.now() / 60000)
  const key = await digest(env.TEA_RATE_SECRET + ":room:" + minute + ":" + ip)
  const result = await env.TEA_RATE.batch([
    env.TEA_RATE.prepare("DELETE FROM rate WHERE minute < ?").bind(minute - 1),
    env.TEA_RATE.prepare(
      "INSERT INTO rate VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1 WHERE count < 5 RETURNING count",
    ).bind(key, minute),
  ])
  if (!result[1].results.length) return json({ status: "limited" }, 429)
  let input
  try {
    input = JSON.parse(await body(request, 4096))
  } catch {
    return json({}, 400)
  }
  if (
    typeof input?.password !== "string" ||
    !(await sameSecret(input.password, env.TEA_ROOM_PASSWORD))
  )
    return json({ status: "denied" }, 403)
  return json({
    status: "quiet",
    letter: "Я радий, що ти прийшла. Побудемо вдвох, киць?",
    sources: [],
  })
}

const envelopePrefix = "brother-room:envelope:"
const christmasKey = "brother-room:christmas"

async function brotherRoom(request, env, url, json) {
  const kv = env.TEA_JOURNAL
  if (!kv) return json({}, 503)
  if (request.method === "GET") {
    const christmas = (await kv.get(christmasKey)) === "on"
    let count = 0
    let cursor
    do {
      const page = await kv.list({ prefix: envelopePrefix, cursor })
      count += page.keys.length
      cursor = page.list_complete ? undefined : page.cursor
    } while (cursor)
    return json({ count, christmas })
  }
  if (request.method === "POST") {
    if (!request.headers.get("Origin")) return json({}, 403)
    const id = await request.text()
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id))
      return json({}, 400)
    await kv.put(envelopePrefix + id, "1")
    return json({ status: "added" }, 201)
  }
  if (request.method === "PUT") {
    if (!(await authorAllowed(request, env, url))) return json({}, 403)
    const value = await request.text()
    if (value !== "on" && value !== "off") return json({}, 400)
    await kv.put(christmasKey, value)
    return json({ christmas: value === "on" })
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
      if (url.pathname.startsWith(api + "/analytics/"))
        return await analytics(request, env, url, json, authorAllowed)
      if (url.pathname === api + "/brother-room") return await brotherRoom(request, env, url, json)
      if (url.pathname === api + "/tea-room") return await teaRoom(request, env, url, json)
      if (url.pathname === api + "/author-session")
        return await authorSession(request, env, url, headers, json)
      if (url.pathname === api + "/comments" && request.method === "GET") {
        if (!env.TEA_JOURNAL) return json({}, 503)
        const work = workOf(Object.fromEntries(url.searchParams))
        if (!work) return json({}, 400)
        return json(
          await publicComments(
            env.TEA_JOURNAL,
            work,
            digest,
            url.searchParams.get("cursor") || undefined,
          ),
        )
      }
      if (url.pathname === api + "/replies") {
        if (request.method === "OPTIONS") {
          headers.set("Access-Control-Allow-Methods", "POST")
          headers.set("Access-Control-Allow-Headers", "Content-Type")
          return new Response(null, { status: 204, headers })
        }
        if (request.method !== "POST") return json({}, 405)
        let input
        try {
          input = JSON.parse(await body(request, 1024))
        } catch {
          return json({}, 400)
        }
        const key = "feedback:" + input?.id
        if (
          !commentKey.test(key) ||
          typeof input?.receipt !== "string" ||
          !/^[a-f0-9]{64}$/.test(input.receipt)
        )
          return json({}, 404)
        const record = await env.TEA_JOURNAL.get(key, "json")
        if (!(await sameSecret(record?.receipt, await digest(input.receipt)))) return json({}, 404)
        return json({
          replies: (record.replies || [])
            .filter((reply) => reply.visibility === "private")
            .map(({ text, createdAt }) => ({ text, createdAt })),
        })
      }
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
