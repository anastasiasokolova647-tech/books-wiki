import test from "node:test"
import assert from "node:assert/strict"
import { readFile, mkdtemp, mkdir, writeFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { epigraphBlock, references, combine, build } from "../scripts/build-bible-index.mjs"
import { matches } from "../quartz/static/bible-search/search.mjs"
import { populateScripture } from "../scripts/bible-scripture.mjs"
import { slugifyFilePath } from "@quartz-community/utils"
const text =
  "> **Біблійний епіграф**\n> [Івана 11:33–36](https://www.bible.com/uk/bible/186/JHN.11.33-36.UBIO)\n> Дотичні місця: 1 Івана 3:1; Римлян 12:15\n\n# Емоція\nсекрет"
test("block stops before any psychological heading", () => {
  assert.ok(!epigraphBlock(text).includes("секрет"))
  assert.equal(references(epigraphBlock(text)).length, 3)
})
test("range search includes contained verse and excludes wrong chapter", () => {
  const row = {
    title: "Лазар",
    book: "Дівчинка-веселка",
    epigraph: "",
    references: references(epigraphBlock(text)),
  }
  assert.ok(matches(row, "Івана 11:35"))
  assert.ok(matches(row, "Івана 11"))
  assert.ok(!matches(row, "Івана 1:35"))
  assert.ok(!matches(row, "Івана 11:37"))
  assert.ok(matches(row, "Лазар", "Дівчинка-веселка"))
  assert.ok(!matches(row, "Лазар", "Ліхтар"))
  assert.ok(matches(row, "1 Івана 3:1"))
})
test("duplicates merge references, not books", () => {
  const a = {
    title: "111. Люцик",
    book: "Дівчинка-веселка",
    slug: "готові/111.-люцик",
    epigraph: "a",
    references: [{ url: "a" }],
  }
  const b = { ...a, slug: "уривки/111.-люцик", epigraph: "b", references: [{ url: "b" }] }
  const c = { ...a, book: "Ліхтар" }
  const out = combine([a, b, c])
  assert.equal(out.length, 2)
  assert.equal(out[0].references.length, 2)
  assert.deepEqual(out[0].aliases, ["уривки/111.-люцик"])
})
test("numbered works with the same title stay separate", () => {
  const row = { book: "Ліхтар", epigraph: "", references: [] }
  const works = combine([
    { ...row, title: "5. До зустрічі", slug: "ліхтар/5.-до-зустрічі" },
    { ...row, title: "104. До зустрічі", slug: "ліхтар/104.-до-зустрічі" },
  ])
  assert.equal(works.length, 2)
  assert.equal(works.filter((work) => matches(work, "До зустрічі 104")).length, 1)
  const psalm = { ...row, title: "", references: references("Псалом 90:4") }
  assert.ok(matches(psalm, "Псалми 90:4"))
  assert.ok(!matches(psalm, "Псалми 90:5"))
})
test("build reads Markdown rather than stripped search content and excludes private/draft/unpublished", async () => {
  const dir = await mkdtemp(join(tmpdir(), "bible-test-")),
    root = join(dir, "content"),
    out = join(dir, "public"),
    book = "Поезія присутності/Ліхтар"
  try {
    await mkdir(join(root, book), { recursive: true })
    await mkdir(join(out, "static"), { recursive: true })
    const pub = {}
    for (const [name, front] of [
      ["живий", ""],
      ["чернетка", "draft: true"],
      ["приватний", "password: secret"],
      ["непублічний", "unlisted: true"],
      ["прихований", "publish: false"],
      ["відсутній", ""],
    ]) {
      const path = book + "/" + name + ".md"
      await writeFile(join(root, path), (front ? "---\n" + front + "\n---\n" : "") + text)
      if (name !== "відсутній") pub[slugifyFilePath(path)] = { title: name, content: "" }
    }
    await writeFile(join(out, "static/contentIndex.json"), JSON.stringify(pub))
    const result = await build(root, out)
    assert.equal(result.works.length, 1)
    assert.equal(result.works[0].title, "живий")
    assert.equal(result.works[0].references.length, 3)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
test("built index contains unique works and only published slugs", async () => {
  const data = JSON.parse(await readFile("public/static/bible-search/index.json", "utf8")),
    published = JSON.parse(await readFile("public/static/contentIndex.json", "utf8"))
  assert.ok(data.works.length >= 105)
  assert.equal(
    data.sourceCards,
    data.works.reduce((sum, row) => sum + 1 + row.aliases.length, 0),
  )
  assert.equal(new Set(data.works.map((r) => r.slug)).size, data.works.length)
  for (const row of data.works) {
    assert.ok(published[row.slug])
    for (const slug of row.aliases) assert.ok(published[slug])
    assert.ok(row.references.length)
    assert.ok(row.scripture?.trim(), `Missing scripture: ${row.title}`)
    for (const r of row.references)
      assert.match(r.url, /^https:\/\/www.bible.com\/uk\/bible\/186\//)
  }
})
test("reviewed epigraphs cannot silently disappear from Markdown", async () => {
  const index = JSON.parse(await readFile("public/static/bible-search/index.json", "utf8"))
  const published = JSON.parse(await readFile("public/static/contentIndex.json", "utf8"))
  const slugs = new Set(index.works.flatMap((row) => [row.slug, ...row.aliases]))
  for (const name of [
    "batch-01",
    "batch-02",
    "batch-03",
    "batch-04",
    "batch-05",
    "batch-06",
    "batch-07",
  ]) {
    const reviews = JSON.parse(await readFile(`audits/bible/${name}.json`, "utf8"))
    for (const r of reviews.filter((r) => r.status === "Епіграфи додано")) {
      for (const path of r.paths) {
        const block = epigraphBlock(await readFile(path, "utf8"))
        assert.ok(block, `Lost epigraph: ${path}`)
        assert.ok(references(block).length)
        const slug = slugifyFilePath(path.replace(/^content\//, ""))
        if (Object.hasOwn(published, slug))
          assert.ok(slugs.has(slug), `Missing from index: ${path}`)
      }
    }
  }
})

test("Ohienko accented Psalm 90:4 passes numbering validation", async () => {
  const names = { Псалом: "PSA", Івана: "JHN" }
  const data = {
    books: [
      {
        name: "Psalms",
        chapters: [
          {
            chapter: 90,
            verses: [
              { verse: 4, text: "Він перо́м Своїм вкриє тебе, і під кри́льми Його заховаєшся ти!" },
            ],
          },
        ],
      },
      {
        name: "John",
        chapters: [{ chapter: 11, verses: [{ verse: 35, text: "I заплакав Ісус." }] }],
      },
    ],
  }
  const rows = [{ references: [{ url: "https://www.bible.com/uk/bible/186/PSA.90.4.UBIO" }] }]
  await populateScripture(rows, names, data)
  assert.match(rows[0].scripture, /крильми/)
})

function scriptureFixture() {
  return {
    books: [
      {
        name: "Psalms",
        chapters: [
          { chapter: 90, verses: [{ verse: 4, text: "І під кри́льми Його заховаєшся ти!" }] },
        ],
      },
      {
        name: "John",
        chapters: [{ chapter: 11, verses: [{ verse: 35, text: "I заплакав Ісус." }] }],
      },
    ],
  }
}

test("scripture lookup accepts reordered, partial, and empty alias maps", async () => {
  for (const names of [{ Івана: "JHN", Псалом: "PSA" }, { Івана: "JHN" }, {}]) {
    const rows = [{ references: [{ url: "https://www.bible.com/uk/bible/186/JHN.11.35.UBIO" }] }]
    await populateScripture(rows, names, scriptureFixture())
    assert.equal(rows[0].scripture, "І закапали сльози Ісусові...")
  }
})

test("scripture validation still rejects a missing John 11:35 anchor", async () => {
  const data = scriptureFixture()
  data.books = data.books.filter((book) => book.name !== "John")
  await assert.rejects(populateScripture([], {}, data), /Unexpected John 11:35 source/)
})

test("scripture validation still rejects unknown Psalm numbering", async () => {
  const data = scriptureFixture()
  data.books.find((book) => book.name === "Psalms").chapters = []
  await assert.rejects(populateScripture([], {}, data), /Cannot establish Psalm numbering/)
})
