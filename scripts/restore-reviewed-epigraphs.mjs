import { readFile, appendFile } from "node:fs/promises"
import { posix } from "node:path"
import { parse } from "yaml"
import { epigraphBlock, references } from "./build-bible-index.mjs"

let restored = 0
for (let batch = 1; batch <= 7; batch++) {
  const reviewed = JSON.parse(await readFile(`audits/bible/batch-0${batch}.json`, "utf8"))
  for (const entry of reviewed) {
    if (entry.status !== "Епіграфи додано" || !entry.readFullText) continue
    const block = [entry.primary, ...(entry.related ?? [])]
      .map(([label, address]) => {
        if (!/^[A-Z0-9]+\.\d+\.\d+(?:-\d+)?$/.test(address))
          throw Error("Invalid reviewed Bible reference: " + address)
        return `> [${label}](https://www.bible.com/uk/bible/186/${address}.UBIO)`
      })
      .join("\n")
    if (!references(block).length) throw Error("Missing reviewed references")
    for (const path of entry.paths) {
      if (!posix.normalize(path).startsWith("content/") || !path.endsWith(".md"))
        throw Error("Invalid reviewed content path")
      const md = await readFile(path, "utf8")
      const front = md.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
      const meta = front ? parse(front[1]) || {} : {}
      if (meta.draft || meta.private || meta.publish === false || meta.unlisted || meta.password)
        continue
      if (epigraphBlock(md) || /^>\s*\*\*Біблійний епіграф\*\*/im.test(md)) continue
      await appendFile(path, "\n\n> **Біблійний епіграф**\n" + block + "\n")
      restored++
    }
  }
}
console.log("Reviewed epigraphs restored in the build checkout:", restored)
