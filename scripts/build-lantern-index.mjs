import { readFile, writeFile, mkdir, access } from "node:fs/promises"
import { join } from "node:path"
import { slugifyFilePath } from "@quartz-community/utils"

const data = JSON.parse(await readFile("scripts/lantern-synced.json", "utf8"))
const knownGroups = new Set(data.groups.map((group) => group.id))
const knownIds = new Set()
const isFile = async (path) =>
  access(path).then(
    () => true,
    () => false,
  )
let local = 0
let video = 0
let fallback = 0
const published = []
const linkTo = async (path) => {
  const slug = slugifyFilePath(path)
  const url = "../../" + slug.split("/").map(encodeURIComponent).join("/")
  if (await isFile(join("public", slug + ".html"))) return url
  if (await isFile(join("public", slug, "index.html"))) return url + "/"
  return null
}
for (const record of data.records) {
  if (
    knownIds.has(record.id) ||
    !record.text.trim() ||
    !record.groups.length ||
    record.groups.some((group) => !knownGroups.has(group))
  ) {
    throw new Error("Invalid lantern: " + record.id)
  }
  knownIds.add(record.id)
  for (const source of record.sources) {
    const href = await linkTo(source.path)
    if (href) {
      source.href = href
      local++
    } else if (
      /^https:\/\/(?:www\.youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+$/.test(source.video)
    ) {
      source.href = source.video
      video++
    }
    delete source.path
    delete source.video
  }
  if (!record.sources.some((source) => source.href)) {
    const href = await linkTo(record.cardPath)
    if (href) {
      record.sources = [{ label: "Пов’язані твори", href }]
      fallback++
    } else {
      console.warn("Skipped lantern without published source: " + record.id)
      continue
    }
  }
  if (!record.sources.some((source) => source.href?.startsWith("../../"))) {
    record.cardHref = await linkTo(record.cardPath)
  }
  delete record.cardPath
  published.push(record)
}
data.records = published
if (!published.length) throw new Error("No published lanterns")
await mkdir("public/static/lantern", { recursive: true })
await writeFile("public/static/lantern/data.json", JSON.stringify(data))
console.log(
  `Lanterns: ${data.records.length}; published work links: ${local}; video fallbacks: ${video}; card fallbacks: ${fallback}`,
)
