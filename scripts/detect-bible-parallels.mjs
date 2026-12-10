import { createHash } from "node:crypto"
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { parse } from "yaml"
import { epigraphBlock, names } from "./build-bible-index.mjs"
import { english, source } from "./bible-scripture.mjs"

const groups = ["Поезія присутності", "Коли шукаєш відповідь (проза))"]
const boundary =
  /^(запит|опис|емоці|тіло|що я відчуваю|як моє тіло|як я реагую|дія|екстракт|моє місце|дитячі травми|автодумки|автореакції|регуляція|трансформація)/i
const digest = (value) => createHash("sha256").update(value).digest("hex")
const words = (value) =>
  value
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’ʼ']/g, "")
    .match(/[\p{L}\p{N}]+/gu) ?? []

export function authorText(markdown) {
  const front = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  const meta = front ? parse(front[1]) || {} : {}
  if (meta.draft || meta.publish === false || meta.unlisted || meta.password || meta.private)
    return ""
  const body = front ? markdown.slice(front[0].length) : markdown
  const headers = [...body.matchAll(/^#{1,6}\s+(.+)$/gm)]
  const explicit = headers.find((m) =>
    /^(текст|повний текст|текст твору|текст вірша)$/i.test(m[1].replaceAll("*", "").trim()),
  )
  const stop = headers.find((m) => boundary.test(m[1].replaceAll("*", "").trim()))
  const end = explicit
    ? headers.find(
        (m) => m.index > explicit.index && boundary.test(m[1].replaceAll("*", "").trim()),
      )
    : stop
  const excerpt = body
    .slice(explicit ? explicit.index + explicit[0].length : 0, end?.index)
    .replace(/^\s*(?:#|>|!?\[\[|!\[|.*(?:замовити|придбати)\s+(?:книг|книж))[^\n]*$/gim, "")
    .replace(/https?:\/\/\S+/g, "")
    .trim()
  return words(excerpt).length >= 18 ? excerpt : ""
}

const motifs = [
  /^(плач|заплач|сльоз|ридан)/,
  /^(самот|покинут|покинув|покинула)/,
  /^(прощ|прости|простив)/,
  /^(страх|боя|зляк|наляк)/,
  /^(стом|втом|виснаж|знемог)/,
  /^(буря|бурі|шторм|хвил)/,
  /^(мовчан|тиша|тиш|замовк)/,
  /^(обійм|пригор|обняв|обняла)/,
]

export function scriptureIndex(data) {
  const indexed = new Map()
  const byMotif = motifs.map(() => [])
  const books = new Set()
  const normalizeBook = (label) =>
    label
      .toLowerCase()
      .replace(/^iii\s+/, "3 ")
      .replace(/^ii\s+/, "2 ")
      .replace(/^i\s+/, "1 ")
  const codes = new Map(
    Object.entries(english).map(([code, label]) => [normalizeBook(label), code]),
  )
  codes.set("revelation of john", "REV")
  for (const book of data.books) {
    const code = codes.get(normalizeBook(book.name))
    if (!code) continue
    books.add(code)
    const label = Object.keys(names).find((name) => names[name] === code)
    for (const chapter of book.chapters) {
      for (const verse of chapter.verses) {
        const tokens = words(verse.text)
        if (tokens.length < 8) continue
        const ref = {
          label: label + " " + chapter.chapter + ":" + verse.verse,
          code,
          quote: verse.text.trim(),
        }
        const key = tokens.slice(0, 8).join(" ")
        indexed.set(key, [...(indexed.get(key) ?? []), { tokens, ref }])
        motifs.forEach((motif, index) => {
          if (tokens.some((token) => motif.test(token))) byMotif[index].push(ref.label)
        })
      }
    }
  }
  return { indexed, byMotif, books }
}

export function match(text, index) {
  const tokens = words(text)
  const confirmed = new Map()
  for (let start = 0; start + 8 <= tokens.length; start++) {
    const possible = index.indexed.get(tokens.slice(start, start + 8).join(" ")) ?? []
    const exact = possible.filter(({ tokens: verse }) =>
      verse.every((word, offset) => tokens[start + offset] === word),
    )
    // Psalms have edition-dependent numbering. Leave ambiguous quotes for review.
    if (exact.length === 1 && possible.length === 1 && exact[0].ref.code !== "PSA")
      confirmed.set(exact[0].ref.label, exact[0].ref)
  }
  const candidates = index.byMotif.flatMap((refs, i) =>
    tokens.some((token) => motifs[i].test(token)) ? refs : [],
  )
  return {
    confirmed: [...confirmed.values()],
    candidates: [...new Set(candidates)].filter((ref) => !confirmed.has(ref)),
  }
}

async function* works(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (/^(добірки|дуги роману|чернетки|напівготові|приватне)/i.test(entry.name)) continue
    if (entry.isDirectory()) yield* works(path)
    else if (entry.name.endsWith(".md") && !/^0 |^index\.md$/i.test(entry.name)) yield path
  }
}

async function run() {
  const corpus = process.env.BIBLE_CORPUS
    ? await readFile(process.env.BIBLE_CORPUS, "utf8")
    : await (await fetch(source, { signal: AbortSignal.timeout(60000) })).text()
  const data = JSON.parse(corpus)
  const index = scriptureIndex(data)
  if (index.books.size !== 66 || index.indexed.size < 10000)
    throw Error("Incomplete scripture corpus")
  const out = ".bible-analysis"
  const cachePath = join(out, "cache.json")
  const fingerprint = digest(corpus + (await readFile(fileURLToPath(import.meta.url), "utf8")))
  const cached = await readFile(cachePath, "utf8").then(JSON.parse, () => ({}))
  const cache = { fingerprint, works: {} }
  const review = {}
  let analyzed = 0
  let unchanged = 0
  let withoutText = 0
  let generated = 0
  for (const group of groups) {
    for await (const path of works(join("content", group))) {
      const md = await readFile(path, "utf8")
      const text = authorText(md)
      if (!text) {
        withoutText++
        continue
      }
      const hash = digest(words(text).join(" "))
      const previous = cached.fingerprint === fingerprint ? cached.works?.[path] : undefined
      const result = previous?.hash === hash ? previous.result : match(text, index)
      if (previous?.hash === hash) unchanged++
      else analyzed++
      cache.works[path] = { hash, result }
      if (result.candidates.length) review[path] = result.candidates
      if (
        !process.argv.includes("--apply") ||
        epigraphBlock(md) ||
        /^>\s*\*\*Біблійний епіграф\*\*/im.test(md) ||
        !result.confirmed.length
      )
        continue
      const block = result.confirmed.map(({ label }) => "> " + label).join("\n")
      await writeFile(path, md.trimEnd() + "\n\n> **Біблійний епіграф**\n" + block + "\n")
      generated++
    }
  }
  await mkdir(dirname(cachePath), { recursive: true })
  await writeFile(cachePath, JSON.stringify(cache))
  await writeFile(join(out, "review.json"), JSON.stringify(review, null, 2))
  console.log({ analyzed, unchanged, withoutText, generated, review: Object.keys(review).length })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await run()
