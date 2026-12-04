import { classify } from "./policy.mjs"

const graphId = /^\d+(?:_\d+)?$/

export async function facebook(request, env, readBody) {
  const { META_APP_SECRET, META_VERIFY_TOKEN, META_PAGE_ID, META_PAGE_TOKEN, META_GRAPH_VERSION } =
    env
  if (
    !META_APP_SECRET ||
    !META_VERIFY_TOKEN ||
    !META_PAGE_TOKEN ||
    !/^\d+$/.test(META_PAGE_ID || "") ||
    !/^v\d+\.\d+$/.test(META_GRAPH_VERSION || "")
  )
    return new Response(null, { status: 503 })

  if (request.method === "GET") {
    const query = new URL(request.url).searchParams
    return query.get("hub.mode") === "subscribe" &&
      query.get("hub.verify_token") === META_VERIFY_TOKEN
      ? new Response(query.get("hub.challenge") || "")
      : new Response(null, { status: 403 })
  }
  if (request.method !== "POST") return new Response(null, { status: 405 })
  const signature = request.headers.get("X-Hub-Signature-256") || ""
  if (!/^sha256=[a-f0-9]{64}$/.test(signature)) return new Response(null, { status: 403 })
  const encode = new TextEncoder()
  const raw = await readBody(request, 128000)
  const key = await crypto.subtle.importKey(
    "raw",
    encode.encode(META_APP_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  )
  const bytes = Uint8Array.from(signature.slice(7).match(/../g), (hex) => parseInt(hex, 16))
  if (!(await crypto.subtle.verify("HMAC", key, bytes, encode.encode(raw))))
    return new Response(null, { status: 403 })

  const event = JSON.parse(raw)
  if (event.object !== "page") return new Response(null, { status: 204 })
  async function graph(id, params, method = "GET") {
    const url = new URL("https://graph.facebook.com/" + META_GRAPH_VERSION + "/" + id)
    const options = {
      method,
      headers: { Authorization: "Bearer " + META_PAGE_TOKEN },
      signal: AbortSignal.timeout(8000),
    }
    if (method === "GET") url.search = params
    else options.body = new URLSearchParams(params)
    const response = await fetch(url, options)
    if (!response.ok) throw new Error("Graph request failed")
    return response.json()
  }

  for (const entry of event.entry ?? []) {
    if (entry.id !== META_PAGE_ID) continue
    for (const change of entry.changes ?? []) {
      const comment = change.value
      if (
        change.field !== "feed" ||
        comment?.item !== "comment" ||
        !["add", "edited", "edit"].includes(comment.verb) ||
        !graphId.test(comment.comment_id || "") ||
        comment.from?.id === META_PAGE_ID
      )
        continue
      const current = await graph(comment.comment_id, {
        fields: "message,is_hidden,parent{id,message}",
      })
      if (current.is_hidden || !current.message?.trim()) continue
      const result = await classify(
        env.AI,
        current.message.slice(0, 4000),
        current.parent?.message?.slice(0, 1200),
      )
      if (result.decision !== "allow") {
        const updated = await graph(comment.comment_id, { is_hidden: "true" }, "POST")
        if (updated.success !== true) throw new Error("Graph did not confirm hide")
      }
    }
  }
  return new Response(null, { status: 204 })
}
