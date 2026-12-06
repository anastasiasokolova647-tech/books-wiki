;(() => {
  if (window.__teaFolderListReady) return
  window.__teaFolderListReady = true
  const chunk = 10

  function setup() {
    for (const list of document.querySelectorAll(".page-listing > div > ul.section-ul")) {
      if (list.closest(".popover") || list.dataset.teaShortList) continue
      const rows = [...list.children].filter((row) => row.matches("li.section-li"))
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
