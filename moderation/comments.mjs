export const commentKey = /^feedback:[a-f0-9-]{36}$/
const kinds = new Set(["video", "poem", "excerpt", "illustration"])
export function workOf(input) {
  if (
    !input ||
    !kinds.has(input.type) ||
    typeof input.title !== "string" ||
    !input.title.trim() ||
    input.title.length > 250 ||
    typeof input.id !== "string" ||
    typeof input.slug !== "string" ||
    input.slug.length > 700 ||
    !input.slug
      .split("/")
      .every((part) => part && part !== "." && part !== ".." && !/[\\?#%\u0000-\u001f]/u.test(part))
  )
    return null
  if (input.type === "video" ? !/^[\w-]{11}$/.test(input.id) : input.id !== input.slug) return null
  return { id: input.id, slug: input.slug, type: input.type, title: input.title.trim() }
}

export async function publicPrefix(work, digest) {
  return "public:" + (await digest(work.type + ":" + work.id)) + ":"
}

export function isPublished(record) {
  return Boolean(
    record?.work &&
    record.decision === "allow" &&
    Number.isSafeInteger(record.publishedAt) &&
    record.publishedAt > 0,
  )
}

export async function storeComment(kv, key, record, digest) {
  await kv.put(key, JSON.stringify(record), {
    metadata: {
      decision: record.decision,
      work: record.work,
      createdAt: record.createdAt,
      publishedAt: record.publishedAt || null,
    },
  })
  if (isPublished(record)) {
    await kv.put((await publicPrefix(record.work, digest)) + key, "1")
  }
}

export async function publicComments(kv, work, digest, cursor) {
  const prefix = await publicPrefix(work, digest)
  const page = await kv.list({ prefix, limit: 30, cursor })
  const comments = await Promise.all(
    page.keys.map(async ({ name }) => {
      const key = name.slice(prefix.length)
      const record = await kv.get(key, "json")
      if (!isPublished(record) || record.work?.id !== work.id || record.work.type !== work.type)
        return null
      return {
        id: key.slice(9),
        name: record.name,
        message: record.message,
        createdAt: record.createdAt,
        replies: (record.replies || [])
          .filter((reply) => reply.visibility === "public")
          .map(({ text, createdAt }) => ({ text, createdAt })),
      }
    }),
  )
  return { comments: comments.filter(Boolean), cursor: page.list_complete ? null : page.cursor }
}
