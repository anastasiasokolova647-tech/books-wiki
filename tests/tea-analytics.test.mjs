import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import test from "node:test"
import worker from "../moderation/worker.mjs"

test("author analytics with production SQL, protected report, duplicate events and no payments", async () => {
  const sqlite = new DatabaseSync(":memory:")
  const db = {
    prepare(sql) {
      let args = []
      return {
        bind(...values) {
          args = values
          return this
        },
        async run() {
          return sqlite.prepare(sql).run(...args)
        },
        async all() {
          return { results: sqlite.prepare(sql).all(...args) }
        },
      }
    },
  }
  const env = { TEA_ADMIN: "test-only", TEA_RATE: db, TEA_SITE_ORIGIN: "https://tea.test" }
  const send = (path, init) =>
    worker.fetch(new Request("https://tea.test/api/tea-moderation/analytics/" + path, init), env)
  const data = {
    id: crypto.randomUUID(),
    visitor: crypto.randomUUID(),
    event: "visit",
    source: "facebook",
    campaign: "test-campaign",
    device: "phone",
    medium: "cpc",
    secret: "private",
  }
  const record = (value) =>
    send("event", {
      method: "POST",
      headers: { Origin: "https://tea.test" },
      body: JSON.stringify(value),
    })
  assert.equal((await send("report")).status, 403)
  assert.equal((await record(data)).status, 200)
  assert.equal((await record(data)).status, 200)
  for (const event of ["shop", "book", "order_click", "telegram_click"]) {
    assert.equal(
      (await record({ ...data, id: crypto.randomUUID(), event, book: "lihtar" })).status,
      200,
    )
  }
  assert.equal((await record({ ...data, event: "paid" })).status, 400)
  const response = await send("report", { headers: { Authorization: "Bearer test-only" } })
  assert.equal(response.status, 200)
  const report = await response.json()
  assert.equal(report.newVisitors, 1)
  assert.equal(report.events.length, 5)
  assert.ok(report.events.every((event) => event.total === 1))
  assert.ok(report.breakdown.some((row) => row.event === "book" && row.book === "lihtar"))
  assert.ok(!JSON.stringify(report).includes(data.visitor))
  assert.ok(!JSON.stringify(report).includes("private"))
  assert.equal(
    (await send("report?from=2026-02-30", { headers: { Authorization: "Bearer test-only" } }))
      .status,
    400,
  )
  sqlite.close()
})
