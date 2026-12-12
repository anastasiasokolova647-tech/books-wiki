import { readFile, writeFile } from "node:fs/promises"

const novels = [
  { folder: "Дівчинка-веселка", book: "Дівчинка-веселка", slug: "rainbow", route: "Уривки" },
  { folder: "Крізь ніч", book: "Крізь ніч", slug: "kriz-nich", route: "Уривки" },
  { folder: "Сад що слухає", book: "Сад, що слухає", slug: "garden" },
]
const anthologies = new Map([
  ["Ліхтар", "Ліхтар"],
  ["1 Крила надії", "Крила надії"],
  ["6 Світло в серці", "Світло в серці"],
  ["7 Твій рай", "Твій рай"],
  ["9 Всесвіт у Всесвіті", "Всесвіт у Всесвіті"],
  ["Країна вільних людей", "Країна вільних людей"],
])

const index = JSON.parse(await readFile("public/static/contentIndex.json", "utf8"))
const poems = JSON.parse(await readFile("public/static/tea-postman-pool.json", "utf8"))
const publishedPoems = new Map(poems.map((poem) => [poem.id, poem]))
const series = new Map(novels.map((novel) => [novel.slug, []]))
const standalone = []
const usedVideos = new Set()
const videoPattern =
  /https:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{11})(?![\w-])/u

for (const { filePath, slug, title } of Object.values(index)) {
  const parts = filePath?.split("/")
  if (!parts || parts.includes("..")) continue
  const [section, folder, route] = parts
  const novel = novels.find((item) => item.folder === folder)
  let part = Number(parts.at(-1).match(/^(\d+)\s*[.)]?\s+/u)?.[1])
  // The print edition places these chapters at the following positions.
  if (novel?.slug === "rainbow" && part === 45 && parts.at(-1).includes("Ти не бачила Його"))
    part = 46
  if (novel?.slug === "kriz-nich" && part === 21 && parts.at(-1).includes("Ніжність і біль"))
    continue
  const isSection =
    section === "Коли шукаєш відповідь (проза))" &&
    novel &&
    part > 0 &&
    (novel.route ? parts.length === 4 && novel.route === route : parts.length === 3)
  const book = section === "Поезія присутності" && parts.length === 4 && anthologies.get(folder)
  if (!isSection && !book) continue
  const raw = await readFile("content/" + filePath, "utf8")
  const media = raw.match(videoPattern)?.[1]
  if (isSection) {
    series.get(novel.slug).push({
      id: novel.slug + ":" + part,
      part,
      title: parts.at(-1).replace(/^\d+\s*[.)]?\s+|\.md$/gu, ""),
      video: media ? "https://www.youtube.com/watch?v=" + media : null,
    })
    continue
  }
  const source = publishedPoems.get(slug)
  const duplicateVideo = media && usedVideos.has(media)
  if (media) usedVideos.add(media)
  standalone.push({
    id: slug,
    book,
    title: source?.title ?? parts.at(-1).replace(/^\d+\s*[.)]?\s+|\.md$/gu, ""),
    ...(source ? { text: source.text } : {}),
    ...(!source && media && !duplicateVideo
      ? { video: "https://www.youtube.com/watch?v=" + media }
      : {}),
  })
}
const catalog = novels.map(({ book, slug }) => {
  const rows = series.get(slug)
  const numbered = []
  const byNumber = new Map()
  for (const entry of rows) {
    const previous = byNumber.get(entry.part)
    if (previous?.video && entry.video && previous.video !== entry.video) {
      console.warn(`Review conflicting public videos in ${book}, part ${entry.part}`)
      byNumber.set(entry.part, {
        part: entry.part,
        title: previous.title,
        video: null,
        conflict: true,
      })
      continue
    }
    if (!previous || (!previous.conflict && !previous.video && entry.video))
      byNumber.set(entry.part, entry)
  }
  for (let part = 1; part <= Math.max(0, ...byNumber.keys()); part++) {
    numbered.push(byNumber.get(part) ?? { part, title: "", video: null })
  }
  return { book, id: slug, chapters: numbered }
})
await writeFile(
  "public/static/tea-postman-catalog.json",
  JSON.stringify({ series: catalog, standalone }),
)
console.log(
  JSON.stringify({
    series: catalog.map(({ book, chapters }) => ({
      book,
      chapters: chapters.length,
      ready: chapters.filter((chapter) => chapter.video).length,
      missing: chapters.filter((chapter) => !chapter.video).map((chapter) => chapter.part),
    })),
    standalone: standalone.length,
    ready: standalone.filter((work) => work.text || work.video).length,
  }),
)
