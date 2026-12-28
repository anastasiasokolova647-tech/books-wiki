;(() => {
  if (window.__teaTourLoaded) return
  window.__teaTourLoaded = true
  const root = "/books-wiki/"
  const key = "tea-onboarding-v2"
  const onHome = () => location.pathname.replace(/index\.html$/, "") === root
  const read = (k) => {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  }
  const save = (k, v) => {
    try {
      localStorage.setItem(k, v)
    } catch {}
  }
  const visible = (e) =>
    e &&
    e.getBoundingClientRect().width > 0 &&
    e.getBoundingClientRect().height > 0 &&
    getComputedStyle(e).visibility !== "hidden"
  const find = (selector) => Array.from(document.querySelectorAll(selector)).find(visible)
  const link = (part) =>
    Array.from(document.querySelectorAll(".center a,.left.sidebar a")).find(
      (a) => visible(a) && a.getAttribute("href")?.includes(part),
    )
  const sidebar = () =>
    find(".mobile-explorer,.explorer-toggle,.left.sidebar .explorer") || find(".left.sidebar")
  const norm = (s) =>
    s
      .trim()
      .replace(/^\d+\s*/, "")
      .replace(/\)+$/, "")
      .replace(/\s+/g, " ")
      .toLowerCase()
  const folder = (name) => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    let node
    while ((node = walker.nextNode())) {
      if (norm(node.nodeValue) !== norm(name)) continue
      const el = node.parentElement
      if (el.closest(".tea-tour-panel,.tea-info") || !visible(el)) continue
      if (el.closest(".left,.sidebar,.explorer,[class*=explorer]")) return el
    }
    return null
  }
  const steps = [
    [
      "Що я відчуваю",
      "У цій папці зібрані різноманітні стани та запити, з яких ви можете вибрати найбільш відповідний до вашого.",
      () => folder("Що я відчуваю"),
    ],
    ["Як я реагую", "У цій папці зібрані можливі реакції на події.", () => folder("Як я реагую")],
    [
      "Як моє тіло",
      "Тут описані різноманітні тілесні симптоми, за якими можна підібрати уривок, що підтримає вас.",
      () => folder("Як моє тіло"),
    ],
    [
      "Мої відносини зі світом",
      "У цій папці ви можете обрати бажаний спосіб підтримки, а також місце, де ваше серце відновиться.",
      () => folder("Мої відносини зі світом"),
    ],
    [
      "Фраза, що триматиме",
      "Влучний афоризм, який ви можете взяти із собою і який вас підтримає.",
      () => folder("Фраза, що триматиме"),
    ],
    [
      "Коли шукаєш відповідь (проза)",
      "Тут зібрані всі прозові збірки авторки.",
      () => folder("Коли шукаєш відповідь (проза)"),
    ],
    [
      "Музичні плейлисти",
      "Тут зібрані музичні композиції авторки, що допомагають зануритися в атмосферу.",
      () => folder("Музичні плейлисти"),
    ],
    [
      "Поезія присутності",
      "Тут зібрані всі поетичні збірки авторки.",
      () => folder("Поезія присутності"),
    ],
    [
      "Чинні книги",
      "Тут ви можете придбати вже видані книги авторки.",
      () => folder("Чинні книги"),
    ],
    [
      "Пошук",
      "Пошук дозволяє швидше знайти улюблений уривок.",
      () => find(".search-button,.search"),
    ],
    [
      "Граф зв’язків",
      "Граф дає візуалізацію зв’язків між розділами.",
      () => find(".graph,.graph-container"),
    ],
    ["Зворотні посилання", "Це посилання на твір за вашим запитом.", () => find(".backlinks")],
    [
      "Кімната без маски",
      "Кімната без маски дає можливість анонімно виговоритися і зберегти власний інсайт.",
      () => link("/static/no-mask/"),
    ],
    [
      "Стабілізатор",
      "Якщо в процесі прослуховування накривають емоції, стабілізатор допомагає виразити емоції та повернутися в тіло.",
      () => link("/stabilizer/"),
    ],
    [
      "Біблійний покажчик",
      "Біблійний покажчик зберігає уривки, що посилаються на цитату з Біблії.",
      () => link("/static/bible-search/"),
    ],
    [
      "Прогулянка",
      "Спокійна віртуальна прогулянка, що включає три фони: море, поле і ліс, та знайомить із методом СТБ.",
      () => link("/static/welcome/"),
    ],
    [
      "Книгарня",
      "Тут можна ознайомитися з книгами авторки і замовити будь-яку в Telegram-боті.",
      () => find("#tea-bookshop"),
    ],
    [
      "Фони",
      "Набір денних і нічних фонів дозволяє підлаштувати атмосферу під свій настрій.",
      () => find("#chai-gallery-panel summary"),
    ],
    [
      "Встановлення додатка",
      "Ця кнопка допоможе встановити додаток «Чай опівночі» на ваш телефон чи комп’ютер.",
      () => find("#install-app,#tea-install-button"),
    ],
    [
      "Про додаток",
      "Тут можна переглянути відео про історію створення проєкту «Чай опівночі».",
      () => link("prezentatsiia"),
    ],
  ]

  const bookshop = steps.find((step) => step[0] === "Книгарня")
  const tourSteps = [
    bookshop,
    ...steps.filter((step) => step !== bookshop),
    [
      "YouTube",
      "На каналі можна послухати історії та подивитися відео Чаю.",
      () => find("#tea-youtube"),
    ],
    ["Бічне меню", "У провіднику можна переходити між розділами й творами.", sidebar],
  ]
  const mobileTopics = new Set(["Що я відчуваю", "Музичні плейлисти", "Поезія присутності"])
  const targetFor = (step) => step[2]() || (mobileTopics.has(step[0]) ? sidebar() : null)
  const welcomeLinks = [
    ["Обрати й купити книжку", "static/walk/bookshop.html"],
    ["🌿 Прогулятися світом Чаю опівночі", "static/welcome/"],
    ["🤍 Знайти розраду", "stabilizer/"],
  ]
  let welcome
  let panel
  let trigger
  let highlighted
  let active = []
  let index = 0
  let offered = false

  function closeTour(restoreFocus = false) {
    panel?.remove()
    panel = null
    highlighted?.classList.remove("tea-tour-target")
    highlighted = null
    if (restoreFocus) trigger?.focus()
  }

  function show(step, touring = false) {
    closeTour()
    panel = document.createElement("section")
    panel.className = "tea-tour-panel"
    panel.setAttribute("role", "dialog")
    panel.setAttribute("aria-label", step[0])
    panel.innerHTML =
      '<small></small><h2></h2><p></p><div><button type="button" data-back>Назад</button><button type="button" data-next>Далі</button><button type="button" data-done>Пропустити</button></div>'
    document.body.append(panel)
    panel.querySelector("h2").textContent = step[0]
    panel.querySelector("p").textContent = step[1]
    panel.querySelector("small").textContent = touring ? index + 1 + " / " + active.length : "ⓘ"
    const back = panel.querySelector("[data-back]")
    const next = panel.querySelector("[data-next]")
    const done = panel.querySelector("[data-done]")
    back.hidden = !touring
    next.hidden = !touring
    back.disabled = index === 0
    back.onclick = () => show(active[--index], true)
    const last = index === active.length - 1
    next.textContent = last ? "Завершити" : "Далі"
    next.onclick = () => (last ? finishTour() : show(active[++index], true))
    done.textContent = touring ? "Пропустити" : "Закрити"
    done.onclick = touring ? finishTour : () => closeTour()
    if (touring) {
      highlighted = targetFor(step)
      highlighted?.classList.add("tea-tour-target")
      next.focus({ preventScroll: true })
      highlighted?.scrollIntoView({ block: "center", inline: "nearest" })
    } else done.focus({ preventScroll: true })
  }

  function finishTour() {
    save(key, "1")
    active = []
    closeTour(true)
  }

  function start() {
    if (welcome?.open) welcome.close()
    active = tourSteps.filter((step) => targetFor(step))
    index = 0
    if (active.length) show(active[0], true)
  }

  function showWelcome() {
    offered = true
    welcome = document.createElement("dialog")
    welcome.className = "tea-welcome"
    welcome.setAttribute("aria-labelledby", "tea-welcome-title")
    welcome.innerHTML =
      '<h2 id="tea-welcome-title">Добре, що ти прийшов. ☕</h2><p>«Чай опівночі» — це маленький світ книжок, музики, природи й тихої присутності. Обери, з чого хочеш почати.</p><div class="tea-welcome-actions"></div>'
    const actions = welcome.querySelector(".tea-welcome-actions")
    const remember = () => save(key, "1")
    for (const [label, path] of welcomeLinks) {
      const action = document.createElement("a")
      action.href = root + path
      action.setAttribute("data-router-ignore", "")
      action.textContent = label
      action.addEventListener("click", () => welcome.close())
      actions.append(action)
    }
    const addButton = (label, handler) => {
      const button = document.createElement("button")
      button.type = "button"
      button.textContent = label
      button.onclick = handler
      actions.append(button)
    }
    addButton("📱 Встановити додаток", () => {
      remember()
      welcome.close()
      const install = find("#install-app,#tea-install-button")
      install?.scrollIntoView({ block: "center" })
      if (install) install.click()
      else window.teaRequestInstall?.()
    })
    addButton("🫖 Познайомитися з усіма можливостями", start)
    addButton("Просто побути тут", () => {
      welcome.close()
      find("#tea-presence-enter")?.click()
    })
    welcome.addEventListener("close", remember, { once: true })
    document.body.append(welcome)
    welcome.showModal()
  }

  function mount(auto = false) {
    const button = document.querySelector("#tea-tour-start")
    if (button && trigger !== button) {
      trigger = button
      trigger.addEventListener("click", start)
    }
    for (const step of tourSteps) {
      const target = step[2]()
      if (!target || target.dataset.teaInfo) continue
      const anchor = target.closest("button,a") || target
      if (anchor.matches(".explorer,.graph,.search,.left.sidebar")) continue
      const button = document.createElement("button")
      button.type = "button"
      button.className = "tea-info"
      button.textContent = "ⓘ"
      button.setAttribute("aria-label", "Пояснення: " + step[0])
      button.onclick = (event) => {
        event.preventDefault()
        event.stopPropagation()
        active = []
        show(step)
      }
      target.dataset.teaInfo = "1"
      anchor.insertAdjacentElement("afterend", button)
    }
    if (auto && button && onHome() && !offered && !read(key)) {
      showWelcome()
    }
  }

  let pending = false
  function scheduleMount() {
    if (pending) return
    pending = true
    requestAnimationFrame(() => {
      pending = false
      mount(true)
    })
  }
  const init = () => {
    new MutationObserver(scheduleMount).observe(document.body, { childList: true, subtree: true })
    scheduleMount()
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && panel) {
      if (active.length) finishTour()
      else closeTour()
    }
  })
  document.addEventListener("nav", () => {
    closeTour()
    if (welcome?.open && !onHome()) welcome.close()
    scheduleMount()
  })
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true })
  else init()
})()
