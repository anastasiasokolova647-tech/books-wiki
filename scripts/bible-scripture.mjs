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
  if (!Array.isArray(data.books) || !data.books.length) {
    throw Error("Unexpected Bible books: " + JSON.stringify(data.books?.map((b) => b.name)))
  }
  const english =
    "Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|1 Samuel|2 Samuel|1 Kings|2 Kings|1 Chronicles|2 Chronicles|Ezra|Nehemiah|Esther|Job|Psalms|Proverbs|Ecclesiastes|Song of Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|1 Corinthians|2 Corinthians|Galatians|Ephesians|Philippians|Colossians|1 Thessalonians|2 Thessalonians|1 Timothy|2 Timothy|Titus|Philemon|Hebrews|James|1 Peter|2 Peter|1 John|2 John|3 John|Jude|Revelation".split(
      "|",
    )
  const norm = (s) => String(s)
      .toLowerCase()
      .replace(/^iii\s+/, "3 ")
      .replace(/^ii\s+/, "2 ")
      .replace(/^i\s+/, "1 ")
      .replace(/[^a-z0-9а-яіїєґ]/gu, "")
  const aliases = {
    PSA: ["Psalm", "Psalms", "Псалми", "Псалтир"],
    SNG: ["Song of Songs", "Canticles"],
    REV: ["Revelation of John", "Apocalypse"],
    ACT: ["Acts of the Apostles"],
  }
  const lookup = (code, chapter, verse) => {
    const labels = [
      code,
      english[codes.indexOf(code)],
      ...Object.keys(names).filter((name) => names[name] === code),
      ...(aliases[code] || []),
    ].map(norm)
    const book = data.books.find((b) => labels.includes(norm(b.name)))
    return book?.chapters
      .find((c) => Number(c.chapter) === chapter)
      ?.verses.find((v) => Number(v.verse) === verse)?.text
  }
  const clean = (s) => s.normalize("NFC").replace(/\u0301/g, "").replace(/\bI(?=\s)/g, "І").trim()
  const tears = lookup("JHN", 11, 35)
  if (!tears || !/сльози|заплакав/i.test(tears)) throw Error("Unexpected John 11:35 source: " + JSON.stringify(data.books.map((b) => b.name)))
  // Detect whether this source numbers Psalm 90 as 90 or 91.
  const wing = (n) => /крил|криль/i.test(clean(lookup("PSA", n, 4) || ""))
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
