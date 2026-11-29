// Source: Ivan Ohienko Bible, pre-1991 edition (CC BY-SA).
// https://uk.wikisource.org/wiki/Файл:Ivan_Ohienko_Bible.djvu
// Digital transcription: scrollmapper/bible_databases (UkrOgienko).
const source =
  "https://raw.githubusercontent.com/scrollmapper/bible_databases/59b18c5af5845728c275d5b7178ad0d024172b1f/formats/json/UkrOgienko.json"

export async function populateScripture(rows, names, data) {
  if (!data) {
    const response = await fetch(source, { signal: AbortSignal.timeout(60000) })
    if (!response.ok) throw Error("Scripture source HTTP " + response.status)
    data = await response.json()
  }
  const codes = [...new Set(Object.values(names))]
  if (data.books?.length !== codes.length) throw Error("Unexpected Bible book count")
  const lookup = (code, chapter, verse) =>
    data.books[codes.indexOf(code)]?.chapters
      .find((c) => Number(c.chapter) === chapter)
      ?.verses.find((v) => Number(v.verse) === verse)?.text
  const clean = (s) => s.normalize("NFC").replace(/\u0301/g, "").trim()
  const tears = lookup("JHN", 11, 35)
  if (!tears || !/сльози/i.test(tears)) throw Error("Unexpected John 11:35 source")
  // Detect whether this source numbers Psalm 90 as 90 or 91.
  const wing = (n) => /крил|криль/i.test(lookup("PSA", n, 4) || "")
  const hebrew = !wing(90) && wing(91)
  if (!wing(90) && !hebrew) throw Error("Cannot establish Psalm numbering")
  for (const row of rows) {
    const ref = row.references[0]
    const address = ref.url.match(/\/186\/([A-Z0-9]+)\.(\d+)\.(\d+)(?:-(\d+))?\.UBIO/i)
    if (!address) throw Error("Unsupported primary address: " + ref.url)
    const [, code, ch, start, end] = address
    let chapter = Number(ch)
    if (code === "PSA" && hebrew && chapter >= 10 && chapter <= 146) chapter++
    const verses = []
    for (let verse = Number(start); verse <= Number(end || start); verse++) {
      const text = lookup(code, chapter, verse)
      if (!text?.trim()) throw Error("Missing scripture: " + ref.url + " / " + verse)
      verses.push(clean(text))
    }
    row.scripture = verses.join(" ")
    row.primaryReference = ref
  }
}
