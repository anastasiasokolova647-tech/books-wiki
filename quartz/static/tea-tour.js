;(() => {
if(window.__teaTourLoaded)return;
window.__teaTourLoaded=true;
const root="/books-wiki/", key="tea-interface-tour-v1", sample="https://anastasiasokolova647-tech.github.io/books-wiki/%D0%BA%D0%BE%D0%BB%D0%B8-%D1%88%D1%83%D0%BA%D0%B0%D1%94%D1%88-%D0%B2%D1%96%D0%B4%D0%BF%D0%BE%D0%B2%D1%96%D0%B4%D1%8C-(%D0%BF%D1%80%D0%BE%D0%B7%D0%B0))/%D0%B4%D1%96%D0%B2%D1%87%D0%B8%D0%BD%D0%BA%D0%B0-%D0%B2%D0%B5%D1%81%D0%B5%D0%BB%D0%BA%D0%B0/1-%D0%B3%D0%BE%D1%82%D0%BE%D0%B2%D1%96/13.-%D0%BD%D1%96%D1%87-%D0%BF%D1%96%D0%B4-%D0%BC%D1%96%D1%81%D1%8F%D1%86%D0%B5%D0%BC";
const read=(k)=>{try{return localStorage.getItem(k)}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const visible=e=>e&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&getComputedStyle(e).visibility!=="hidden";
const find=(selector)=>Array.from(document.querySelectorAll(selector)).find(visible);
const link=(part)=>Array.from(document.querySelectorAll(".center a,.left.sidebar a")).find(a=>visible(a)&&a.getAttribute("href")?.includes(part));
const sidebar=()=>find(".left.sidebar .explorer")||find(".left.sidebar");
const folder=(name)=>Array.from(document.querySelectorAll(".left.sidebar .folder-title,.left.sidebar .folder-button,.left.sidebar a,.left.sidebar button,.left.sidebar .folder-container")).filter(visible).find(e=>e.textContent.trim().replace(/^\d+\s*/,"").replace(/\)+$/,"")===name.replace(/\)+$/,""));
const steps=[
["Що я відчуваю","У цій папці зібрані різноманітні стани та запити, з яких ви можете вибрати найбільш відповідний до вашого.",()=>folder("Що я відчуваю")],
["Як я реагую","У цій папці зібрані можливі реакції на події.",()=>folder("Як я реагую")],
["Як моє тіло","Тут описані різноманітні тілесні симптоми, за якими можна підібрати уривок, що підтримає вас.",()=>folder("Як моє тіло")],
["Мої відносини зі світом","У цій папці ви можете обрати бажаний спосіб підтримки, а також місце, де ваше серце відновиться.",()=>folder("Мої відносини зі світом")],
["Фраза, що триматиме","Влучний афоризм, який ви можете взяти із собою і який вас підтримає.",()=>folder("Фраза, що триматиме")],
["Коли шукаєш відповідь (проза)","Тут зібрані всі прозові збірки авторки.",()=>folder("Коли шукаєш відповідь (проза)")],
["Музичні плейлисти","Тут зібрані музичні композиції авторки, що допомагають зануритися в атмосферу.",()=>folder("Музичні плейлисти")],
["Поезія присутності","Тут зібрані всі поетичні збірки авторки.",()=>folder("Поезія присутності")],
["Чинні книги","Тут ви можете придбати вже видані книги авторки.",()=>folder("Чинні книги")],
["Пошук","Пошук дозволяє швидше знайти улюблений уривок.",()=>find(".search-button,.search")],
["Граф зв’язків","Граф дає візуалізацію зв’язків між розділами.",()=>find(".graph,.graph-container")],
["Зворотні посилання","Це посилання на твір за вашим запитом.",()=>find(".backlinks")],
["Кімната без маски","Кімната без маски дає можливість анонімно виговоритися і зберегти власний інсайт.",()=>link("/static/no-mask/")],
["Стабілізатор","Якщо в процесі прослуховування накривають емоції, стабілізатор допомагає виразити емоції та повернутися в тіло.",()=>link("/stabilizer/")],
["Біблійний покажчик","Біблійний покажчик зберігає уривки, що посилаються на цитату з Біблії.",()=>link("/static/bible-search/")],
["Прогулянка","Спокійна віртуальна прогулянка, що включає три фони: море, поле і ліс, та знайомить із методом СТБ.",()=>link("/static/welcome/")],
["Книгарня","Тут можна ознайомитися з книгами авторки і замовити будь-яку в Telegram-боті.",()=>find("#tea-bookshop")],
["Фони","Набір денних і нічних фонів дозволяє підлаштувати атмосферу під свій настрій.",()=>find("#chai-gallery-panel summary")],
["Встановлення додатка","Ця кнопка допоможе встановити додаток «Чай опівночі» на ваш телефон чи комп’ютер.",()=>find("#install-app,#tea-install-button")],
["Про додаток","Тут можна переглянути відео про історію створення проєкту «Чай опівночі».",()=>link("prezentatsiia")],
["Перший уривок","Тепер можна прочитати перший уривок.",()=>find("#tea-first-reading")]
];
let panel,shade,highlight,index=0,active=[],previousFocus;
function close(done=true){panel?.remove();shade?.remove();highlight?.remove();panel=shade=highlight=null;if(done)save(key,"1");previousFocus?.focus?.()}
function position(){if(!panel)return;const target=active[index]?.[2]();if(!visible(target)){highlight.hidden=true;return}const r=target.getBoundingClientRect();highlight.hidden=false;Object.assign(highlight.style,{left:Math.max(0,r.left-5)+"px",top:Math.max(0,r.top-5)+"px",width:Math.max(0,Math.min(innerWidth,r.right+5)-Math.max(0,r.left-5))+"px",height:Math.max(0,Math.min(innerHeight,r.bottom+5)-Math.max(0,r.top-5))+"px"})}
function render(){const step=active[index];if(!step)return close();const target=step[2]();target?.scrollIntoView({block:"center",behavior:"instant"});panel.querySelector("small").textContent=(index+1)+" / "+active.length;panel.querySelector("h2").textContent=step[0];panel.querySelector("p").textContent=step[1];panel.querySelector("[data-back]").disabled=index===0;panel.querySelector("[data-next]").textContent=index===active.length-1?"Відкрити уривок":"Наступний";requestAnimationFrame(position)}
function start(){if(panel)return;previousFocus=document.activeElement;active=steps.filter(s=>visible(s[2]()));if(!active.length)return;save(key,"1");index=0;shade=document.createElement("div");shade.className="tea-tour-shade";highlight=document.createElement("div");highlight.className="tea-tour-highlight";panel=document.createElement("section");panel.className="tea-tour-panel";panel.setAttribute("role","dialog");panel.setAttribute("aria-label","Знайомство з чайною");panel.innerHTML='<small></small><h2></h2><p></p><div><button data-back>Назад</button><button data-next>Наступний</button><button data-done>Зрозуміло</button></div>';document.body.append(shade,highlight,panel);panel.querySelector("[data-back]").onclick=()=>{if(index>0){index--;render()}};panel.querySelector("[data-next]").onclick=()=>{if(index===active.length-1){close();location.href=sample}else{index++;render()}};panel.querySelector("[data-done]").onclick=()=>close();render();panel.querySelector("[data-next]").focus()}
function support(){document.querySelector("#tea-support")?.remove()}
function mount(){document.querySelectorAll(".left.sidebar a,.left.sidebar button").forEach(a=>{if(a.textContent.trim()==="Книгарня"){a.style.setProperty("display","none","important")}});const trigger=document.querySelector("#tea-tour-start");if(trigger)trigger.onclick=start;support();if(trigger&&!read(key)&&!panel)setTimeout(()=>{if(document.contains(trigger)&&!read(key))start()},700)}
window.addEventListener("resize",position);window.addEventListener("scroll",position,true);document.addEventListener("keydown",e=>{if(e.key==="Escape"&&panel)close()});document.addEventListener("nav",()=>{if(panel)close(false);mount()});if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
})()
