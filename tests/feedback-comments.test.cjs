const test = require("node:test")
const assert = require("node:assert/strict")
const vm = require("node:vm")
const { createHash, randomUUID } = require("node:crypto")
const { buildSync } = require("esbuild")

const compiled = buildSync({
  entryPoints: ["quartz/components/FeedbackCards.tsx"],
  bundle: true,
  write: false,
  format: "cjs",
  platform: "node",
  loader: { ".scss": "empty" },
  logLevel: "silent",
}).outputFiles[0].text
const componentModule = { exports: {} }
vm.runInNewContext(compiled, { module: componentModule, require, process: { env: {} } })
const client = componentModule.exports
  .default()
  .afterDOMLoaded.replace("\nsetupTeaFeedbackCards()\n", "\n")

class Element {
  constructor(tagName) {
    this.tagName = tagName
    this.children = []
    this.textContent = ""
    this.isConnected = true
  }
  append(...children) {
    this.children.push(...children)
  }
  replaceChildren(...children) {
    this.children = children
  }
}

async function setup({ failedType } = {}) {
  const { default: worker } = await import("../moderation/worker.mjs")
  const { storeComment } = await import("../moderation/comments.mjs")
  const records = new Map()
  const kv = {
    put: async (key, value) => records.set(key, value),
    get: async (key, type) => {
      const value = records.get(key)
      return value == null ? null : type === "json" ? JSON.parse(value) : value
    },
    list: async ({ prefix, limit, cursor }) => {
      const keys = [...records.keys()].filter((key) => key.startsWith(prefix)).sort()
      const start = Number(cursor) || 0
      return {
        keys: keys.slice(start, start + limit).map((name) => ({ name })),
        list_complete: start + limit >= keys.length,
        cursor: String(start + limit),
      }
    },
  }
  const slug = "сад/морозиво"
  const videoId = "NTt0Jj3jSwI"
  const work = (type, id = type === "video" ? videoId : slug) => ({
    type,
    id,
    slug: type === "video" ? slug : id,
    title: "Найслабшим — морозиво",
  })
  const digest = async (value) => createHash("sha256").update(value).digest("hex")
  async function add(type, message, overrides = {}) {
    const key = "feedback:" + randomUUID()
    const record = {
      work: work(type),
      name: "Читачка",
      message,
      decision: "allow",
      createdAt: Date.now(),
      publishedAt: Date.now(),
      ...overrides,
    }
    await storeComment(kv, key, record, digest)
    return { key, record }
  }
  const context = vm.createContext({
    document: {
      body: { dataset: { slug } },
      createElement: (tag) => new Element(tag),
      querySelector: (selector) =>
        selector === "article h1" ? { textContent: "Найслабшим — морозиво" } : null,
      addEventListener() {},
    },
    location: { hostname: "tea.example" },
    window: { setInterval() {}, addCleanup() {} },
    localStorage: { getItem: () => null },
    URLSearchParams,
    AbortSignal,
    fetch: async (url, options = {}) => {
      if (new URL(url, "https://tea.example").searchParams.get("type") === failedType)
        return new Response(null, { status: 503 })
      return worker.fetch(new Request(new URL(url, "https://tea.example"), options), {
        TEA_JOURNAL: kv,
      })
    },
  })
  vm.runInContext(client, context)
  const parent = new Element("article")
  const refresh = context.teaMountComments(parent, context.teaCommentWorks([videoId, videoId]))
  const section = parent.children[0]
  const list = section.children.find((node) => node.tagName === "div")
  const text = () => list.children.flatMap((item) => item.children.map((p) => p.textContent))
  return { add, work, kv, context, refresh, section, list, text }
}

test("a video page displays approved excerpt, poem, illustration and video feedback together", async () => {
  const x = await setup()
  const excerpt = await x.add("excerpt", "Схвалено для уривка", {
    replies: [
      { text: "Публічна відповідь", visibility: "public", createdAt: Date.now() },
      { text: "Приватна відповідь", visibility: "private", createdAt: Date.now() },
    ],
  })
  await x.add("poem", "Схвалено для вірша")
  await x.add("illustration", "Схвалено для ілюстрації")
  await x.add("video", "Схвалено для відео")
  await x.add("excerpt", "Ще не схвалено", { publishedAt: null })
  await x.add("poem", "Відхилено", { decision: "block" })
  await x.add("excerpt", "Інший твір", { work: x.work("excerpt", "сад/інший-твір") })
  await x.refresh()
  assert.equal(x.list.children.length, 4)
  for (const message of [
    "Схвалено для уривка",
    "Схвалено для вірша",
    "Схвалено для ілюстрації",
    "Схвалено для відео",
    "Авторка: Публічна відповідь",
  ])
    assert.ok(x.text().includes(message), message)
  assert.doesNotMatch(x.text().join("\n"), /Ще не схвалено|Відхилено|Інший твір|Приватна відповідь/)
  await x.refresh()
  assert.equal(x.list.children.length, 4, "refresh does not duplicate feedback")
  await x.kv.put(
    excerpt.key,
    JSON.stringify({ ...excerpt.record, decision: "block", publishedAt: null }),
  )
  await x.refresh()
  assert.equal(x.list.children.length, 3)
  assert.ok(!x.text().includes("Схвалено для уривка"))
})

test("load more keeps every source and does not repeat feedback for a repeated video", async () => {
  const x = await setup()
  for (let i = 0; i < 31; i++) await x.add("video", "Відеовідгук " + i)
  await x.add("excerpt", "Відгук до сторінки")
  await x.refresh()
  assert.equal(x.list.children.length, 31)
  assert.equal(x.section.children.at(-1).hidden, false)
  await x.refresh(true)
  assert.equal(x.list.children.length, 32)
  assert.equal(x.section.children.at(-1).hidden, true)
  const messages = x.list.children.map((item) => item.children[1].textContent)
  assert.equal(new Set(messages).size, 32)
  await x.refresh(true)
  assert.equal(x.list.children.length, 32)
})

test("one failed source does not hide comments from the other sources", async () => {
  const x = await setup({ failedType: "poem" })
  await x.add("excerpt", "Доступний відгук")
  await x.refresh()
  assert.ok(x.text().includes("Доступний відгук"))
  assert.match(x.list.children.at(-1).textContent, /Частину коментарів не вдалося оновити/)
})
