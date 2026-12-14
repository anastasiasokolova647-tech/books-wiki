;(() => {
  if (window.__teaFolderListReady) return
  window.__teaFolderListReady = true
  const chunk = 10

  const semanticHeading =
    /^(?:запит(?:и)?|емоці(?:я|ї)|що я відчуваю|тіло|як моє тіло|як я реагую|дія|дії|екстракт(?:и)?)$/iu
  const proseFolder = "коли-шукаєш-відповідь-(проза))/"

  function formatSemanticLinks() {
    for (const article of document.querySelectorAll("article")) {
      let semantic = false
      for (const element of article.querySelectorAll("h1, h2, h3, h4, h5, h6, p")) {
        if (element.tagName !== "P") {
          semantic = semanticHeading.test(element.textContent.trim())
          continue
        }
        if (!semantic) continue
        const links = [...element.querySelectorAll("a.internal")]
        if (links.length < 2) continue
        const remainingText = element.cloneNode(true)
        remainingText.querySelectorAll("a.internal").forEach((link) => link.remove())
        if (remainingText.textContent.trim()) continue
        element.classList.add("tea-semantic-links")
        links.forEach((link) => {
          if (link.parentElement === element || link.parentElement?.matches("strong, em")) {
            link.classList.add("tea-semantic-link")
          }
        })
      }
    }
  }

  function chapterNumber(row) {
    const title = row.querySelector(".desc h3 a")?.textContent.trim() ?? ""
    const match = title.match(/^(?:(?:частина|розділ)\s+)?(\d+(?:\.\d+)*)(?!\d)/iu)
    return match ? match[1].split(".").map(Number) : []
  }

  function compareChapters(a, b) {
    if (!a.length || !b.length) return Number(!a.length) - Number(!b.length)
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      if (a[i] !== b[i]) return a[i] - b[i]
    }
    return a.length - b.length
  }

  function setup() {
    formatSemanticLinks()
    const prose = document.body.dataset.slug?.startsWith(proseFolder) ?? false
    for (const list of document.querySelectorAll(".page-listing > div > ul.section-ul")) {
      if (list.closest(".popover") || list.dataset.teaShortList) continue
      const rows = [...list.children].filter((row) => row.matches("li.section-li"))
      if (prose) {
        rows.sort((a, b) => compareChapters(chapterNumber(a), chapterNumber(b)))
        list.append(...rows)
      }
      if (rows.length <= chunk) continue
      list.dataset.teaShortList = "true"
      let visible = chunk
      const controls = document.createElement("div")
      controls.className = "tea-folder-list-controls"
      const status = document.createElement("span")
      status.setAttribute("role", "status")
      const more = document.createElement("button")
      const less = document.createElement("button")
      more.type = less.type = "button"
      less.textContent = "Згорнути список"

      function render() {
        rows.forEach((row, index) => {
          row.hidden = index >= visible
        })
        status.textContent = `Показано ${visible} із ${rows.length}`
        more.hidden = visible >= rows.length
        more.textContent = `Показати ще ${Math.min(chunk, rows.length - visible)}`
        less.hidden = visible <= chunk
      }
      more.addEventListener("click", () => {
        const firstNew = rows[visible]
        visible = Math.min(visible + chunk, rows.length)
        render()
        firstNew.querySelector("a")?.focus()
      })
      less.addEventListener("click", () => {
        visible = chunk
        render()
        more.focus()
      })
      controls.append(status, more, less)
      list.after(controls)
      render()
    }
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", setup, { once: true })
  else setup()
  document.addEventListener("nav", setup)
})()
