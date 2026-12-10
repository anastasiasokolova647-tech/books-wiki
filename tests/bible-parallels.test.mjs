import assert from "node:assert/strict"
import test from "node:test"
import { authorText, match, scriptureIndex } from "../scripts/detect-bible-parallels.mjs"

const verse = "Блаженні засмучені бо вони будуть утішені та заспокоєні сьогодні"
const scripture = scriptureIndex({
  books: [{ name: "Matthew", chapters: [{ chapter: 5, verses: [{ verse: 4, text: verse }] }] }],
})

test("prose includes verbatim scripture and excludes psychological metadata", () => {
  const prose =
    "# Проза\n\nВона сказала тихим голосом біля вікна: " +
    verse +
    ". І тоді друзі мовчки посідали поруч.\n\n# Емоції\n\nсамотність"
  const body = authorText(prose)
  assert(!body.includes("самотність"))
  assert.deepEqual(
    match(body, scripture).confirmed.map((r) => r.label),
    ["Матвія 5:4"],
  )
})

test("poetry after the metadata is read and an altered verse is not an exact citation", () => {
  const poem =
    "# Запит\n[[Відчай]]\n# Текст\n" +
    verse.replace("сьогодні", "завтра") +
    "\nІ я побачив тишу в небі над світанком та повернувся додому"
  assert(authorText(poem).startsWith("Блаженні"))
  assert.equal(match(authorText(poem), scripture).confirmed.length, 0)
})

test("private, video-only and metadata-only cards are skipped", () => {
  assert.equal(authorText("---\nprivate: true\n---\n" + verse.repeat(4)), "")
  assert.equal(
    authorText("![](https://www.youtube.com/watch?v=example)\n# Запит\n" + verse.repeat(4)),
    "",
  )
})
