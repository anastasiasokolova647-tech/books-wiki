import { readdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { createHash } from "node:crypto"

const base = "6 Фраза, що триматиме"
const categories = [
  "Вибір",
  "Всесвіт",
  "Любов",
  "Надія",
  "Повага",
  "Полегшення",
  "Присутність",
  "Розвиток",
  "Свобода",
  "Сміливість",
  "Турбота",
  "Хочу поплакати",
]

const data = JSON.parse(await readFile("scripts/lantern-keys.json", "utf8"))
const byPath = new Map(data.records.map((r) => [r.cardPath, r]))
const ids = new Set(data.records.map((r) => r.id))
const catalog = []
let added = 0
let ready = 0
let drafts = 0
let skipped = 0

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const e of entries) {
    const path = join(dir, e.name)
    if (e.isDirectory()) files.push(...(await walk(path)))
    else if (e.name.endsWith(".md")) files.push(path)
  }
  return files.sort()
}

for (const category of categories) {
  const group = "folder-" + categories.indexOf(category)
  if (!data.groups.some((g) => g.id === group)) {
    data.groups.push({ id: group, label: category, words: [category] })
  }

  const links = []
  const files = await walk(join("content", base, category))

  for (const file of files) {
    const raw = (await readFile(file, "utf8")).replace(/^\uFEFF/, "").replace(/\r\n/g, "\n")
    const fm = raw.match(/^---\n([\s\S]*?)\n---\n/)
    const meta = fm?.[1] || ""

    if (/^(draft|private):\s*true\s*$/im.test(meta) || /^publish:\s*false\s*$/im.test(meta)) {
      drafts++
      continue
    }

    const path = file.replace(/\\/g, "/").replace(/^content\//, "")
    const body = raw.slice(fm?.[0].length || 0).trim()
    const title = meta.match(/^title:\s*(.+)$/m)?.[1]?.replace(/^["']|["']$/g, "")
    const sadId = meta.match(/^lantern_id:\s*(.+)$/m)?.[1]?.trim()
    const bold = body.match(/^\*\*(.+?)\*\*/m)?.[1]
    const heading = body.match(/^# (.+)$/m)?.[1]
    const quote = sadId
      ? body.split(/\n\n\*(?:Авторський уривок|Редакційна добірка)/)[0].trim()
      : (bold || heading || title || "").trim()

    if (!quote) {
      skipped++
      console.warn("Needs review:", path)
      continue
    }

    ready++
    const label = (title || quote.split("\n")[0]).replace(/[\[\]|]/g, "")
    links.push(`- [[${path.slice(0, -3)}|${label}]]`)

    const existing = byPath.get(path)
    if (existing) {
      existing.groups = [...new Set([...existing.groups, group])]
      continue
    }

    const id = sadId || "card-" + createHash("sha256").update(path).digest("hex").slice(0, 20)
    if (ids.has(id)) throw new Error("Duplicate ID: " + id)

    const sources = []
    for (const m of body.matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)) {
      const target = m[1]
      if (!target.includes("/") || target.startsWith(base + "/")) continue
      sources.push({
        path: target.endsWith(".md") ? target : target + ".md",
        label: m[2] || target.split("/").pop(),
      })
    }

    data.records.push({
      id,
      text: quote,
      kind: sadId && !body.includes("Редакційна добірка авторських реплік") ? "excerpt" : "key",
      groups: [group],
      search: category + " " + quote,
      sources,
      cardPath: path,
    })
    ids.add(id)
    added++
  }

  catalog.push(`## ${category} (${links.length})\n\n${links.join("\n")}`)
  console.log(category + ": " + links.length)
}

await writeFile("scripts/lantern-synced.json", JSON.stringify(data, null, 2), "utf8")

await writeFile(
  "content/phrases-catalog.md",
  "---\ntitle: Каталог фраз, що триматимуть\n---\n\n" +
    `Готових карток: ${ready}. Авторські уривки та редакційні ключі.\n\n` +
    catalog.join("\n\n") +
    "\n",
  "utf8",
)

console.log({ ready, drafts, skipped, added, total: data.records.length })
