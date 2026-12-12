import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const collections = new Map([
  ["Ліхтар", { book: "Ліхтар", heading: "## Текст твору" }],
  ["1 Крила надії", { book: "Крила надії", heading: "# Текст" }],
])

export async function buildPostmanPool(root) {
  const index = JSON.parse(
    await readFile(path.join(root, "public/static/contentIndex.json"), "utf8"),
  )
  const pools = new Map()
  const works = new Set()
  for (const entry of Object.values(index).sort((a, b) => a.slug.localeCompare(b.slug, "uk"))) {
    const parts = entry.filePath?.split("/")
    const config = collections.get(parts?.[1])
    if (parts?.[0] !== "Поезія присутності" || !config || parts.some((part) => part === "..")) {
      continue
    }
    const source = await readFile(path.join(root, "content", ...parts), "utf8")
    const lines = source.split(/\r?\n/)
    const start = lines.findIndex((line) => line.trim() === config.heading)
    if (start === -1) continue
    const end = lines.findIndex((line, i) => i > start && /^\s*#{1,6}\s/u.test(line))
    const text = lines
      .slice(start + 1, end === -1 ? undefined : end)
      .map((line) => line.trimEnd())
      .join("\n")
      .trim()
    const verse = text.replace(/\s+/gu, " ")
    if (
      verse.length < 80 ||
      text.length > 4500 ||
      /\[\[|\]\(|https?:|^\s*(?:>|---|<)/mu.test(text)
    ) {
      continue
    }
    const title = entry.title.replace(/^\s*\d+[.)]\s*/u, "").trim()
    if (!title || works.has(verse)) continue
    works.add(verse)
    const pool = pools.get(config.book) ?? []
    pool.push({
      id: entry.slug,
      book: config.book,
      title,
      text,
    })
    pools.set(config.book, pool)
  }
  const poems = []
  const lists = [...pools.values()]
  for (let i = 0; i < Math.max(0, ...lists.map((list) => list.length)); i++) {
    for (const list of lists) {
      if (list[i]) poems.push(list[i])
    }
  }
  if (!poems.length) throw new Error("Postman pool has no eligible published poems")
  return poems
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = process.cwd()
  const poems = await buildPostmanPool(root)
  await writeFile(path.join(root, "public/static/tea-postman-pool.json"), JSON.stringify(poems))
  console.log(`Postman pool: ${poems.length} published poems`)
}
