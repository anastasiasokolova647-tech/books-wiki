const { test } = require("node:test")
const assert = require("node:assert/strict")
const vm = require("node:vm")
const fs = require("node:fs")
const code = fs.readFileSync("quartz/static/tea-install.js", "utf8")
function setup({
  ua = "Chrome",
  platform = "",
  touch = 0,
  standalone = false,
  preview = false,
} = {}) {
  const listeners = {}
  const nodes = {}
  for (const id of [
    "tea-install-style",
    "tea-install-wrap",
    "tea-install-button",
    "tea-install-note",
  ])
    nodes[id] = { style: {}, dataset: {}, textContent: "", innerHTML: "", setAttribute() {} }
  const document = {
    readyState: "complete",
    getElementById: (id) => nodes[id],
    addEventListener: (n, fn) => (listeners["doc:" + n] = fn),
    querySelector: () => null,
  }
  const window = {
    TEA_PREVIEW: preview,
    matchMedia: () => ({ matches: standalone }),
    addEventListener: (n, fn) => (listeners[n] = fn),
  }
  const navigator = { userAgent: ua, platform, maxTouchPoints: touch }
  window.navigator = navigator
  const context = { window, document, navigator, console, Element: class {} }
  vm.runInNewContext(code, context)
  return { window, nodes, listeners, context }
}
test("native prompt is consumed once; cancellation leaves the button usable", async () => {
  const x = setup()
  let count = 0
  x.listeners.beforeinstallprompt({
    preventDefault() {},
    prompt: async () => count++,
    userChoice: Promise.resolve({ outcome: "dismissed" }),
  })
  await x.window.teaRequestInstall()
  assert.equal(count, 1)
  assert.equal(x.window.__teaInstallPrompt, null)
  assert.equal(x.nodes["tea-install-button"].disabled, false)
  await x.window.teaRequestInstall()
  assert.equal(count, 1)
  assert.match(x.nodes["tea-install-note"].innerHTML, /меню/)
})
test("iPad desktop user agent gets iOS instructions", async () => {
  const x = setup({ ua: "Macintosh Safari", platform: "MacIntel", touch: 5 })
  await x.window.teaRequestInstall()
  assert.match(x.nodes["tea-install-note"].innerHTML, /початковий екран/)
})
test("desktop Firefox does not claim native installation support", async () => {
  const x = setup({ ua: "Firefox" })
  await x.window.teaRequestInstall()
  assert.match(x.nodes["tea-install-note"].textContent, /Chrome або Edge/)
})
test("installed state hides the existing control", () => {
  const x = setup()
  x.listeners.appinstalled()
  assert.equal(x.nodes["tea-install-wrap"].style.display, "none")
  assert.equal(x.window.__teaInstalled, true)
})
test("preview never consumes a real install prompt", async () => {
  const x = setup({ preview: true })
  let count = 0
  x.window.__teaInstallPrompt = { prompt: async () => count++ }
  await x.window.teaRequestInstall()
  assert.equal(count, 0)
  assert.match(x.nodes["tea-install-note"].textContent, /попередній перегляд/)
})
test("loading shared script again does not attach duplicate listeners", () => {
  const x = setup()
  const original = x.listeners.beforeinstallprompt
  vm.runInNewContext(code, x.context)
  assert.equal(original, x.listeners.beforeinstallprompt)
})
test("prompt rejection is recoverable", async () => {
  const x = setup()
  x.window.__teaInstallPrompt = {
    prompt: async () => {
      throw Error("no")
    },
  }
  await x.window.teaRequestInstall()
  assert.match(x.nodes["tea-install-note"].textContent, /Не вдалося/)
})

test("Meta in-app browsers prefer external browser instructions even if a prompt exists", async () => {
  for (const ua of ["Android FBAN/FB4A", "iPhone Instagram"]) {
    const x = setup({ ua })
    x.window.__teaInstallPrompt = { prompt: async () => assert.fail("Unexpected prompt") }
    await x.window.teaRequestInstall()
    assert.match(x.nodes["tea-install-note"].textContent, /Відкрити в браузері/)
    assert.match(x.nodes["tea-install-note"].textContent, /без встановлення/)
  }
})

test("Android and Windows Edge receive browser-specific fallback instructions", async () => {
  for (const [ua, expected] of [
    ["Android Chrome/123", /Додати на головний екран/],
    ["Windows Chrome/123 Edg/123", /Встановити цей сайт як програму/],
  ]) {
    const x = setup({ ua })
    await x.window.teaRequestInstall()
    assert.match(x.nodes["tea-install-note"].innerHTML, expected)
  }
})
