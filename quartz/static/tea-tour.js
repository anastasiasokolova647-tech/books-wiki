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
const norm=s=>s.trim().replace(/^\d+\s*/,"").replace(/\)+$/,"").replace(/\s+/g," ").toLowerCase();
const folder=name=>{const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let node;while(node=walker.nextNode()){if(norm(node.nodeValue)!==norm(name))continue;const el=node.parentElement;if(el.closest(".tea-tour-panel,.tea-info")||!visible(el))continue;if(el.closest(".left,.sidebar,.explorer,[class*=explorer]"))return el}return null};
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

let panel=null,index=0,active=[],mode="single";
let seen=false;
function close(){panel?.remove();panel=null;document.querySelectorAll(".tea-tour-shade,.tea-tour-highlight").forEach(e=>e.remove())}
function show(step,tour=false){close();panel=document.createElement("section");panel.className="tea-tour-panel";panel.setAttribute("role","dialog");panel.setAttribute("aria-label",step[0]);panel.innerHTML='<small></small><h2></h2><p></p><div><button data-back>Назад</button><button data-next>Наступний</button><button data-done>Зрозуміло ×</button></div>';document.documentElement.append(panel);panel.querySelector("h2").textContent=step[0];panel.querySelector("p").textContent=step[1];panel.querySelector("small").textContent=tour?(index+1)+" / "+active.length:"ⓘ";const back=panel.querySelector("[data-back]"),next=panel.querySelector("[data-next]");back.hidden=!tour;next.hidden=!tour;back.disabled=index===0;back.onclick=()=>{if(index>0)show(active[--index],true)};next.textContent=index===active.length-1?"Відкрити уривок":"Наступний";next.onclick=()=>{if(index===active.length-1){close();location.href=sample}else show(active[++index],true)};panel.querySelector("[data-done]").onclick=close;if(tour){const target=step[2]();target?.scrollIntoView({block:"nearest"});target?.animate?.([{outline:"2px solid #f4c49d"},{outline:"2px solid transparent"}],{duration:1800})}}
function start(){if(panel)return;active=steps.filter(s=>visible(s[2]()));if(!active.length)return;seen=true;save(key,"1");index=0;show(active[0],true)}
function mount(){document.querySelectorAll(".left.sidebar a").forEach(a=>{if(a.textContent.trim()==="Книгарня")a.style.setProperty("display","none","important")});document.querySelectorAll("#tea-support,.tea-tour-shade,.tea-tour-highlight").forEach(e=>e.remove());for(const step of steps){const target=step[2]();if(!target||target.dataset.teaInfo)continue;const btn=document.createElement("button");btn.type="button";btn.className="tea-info";btn.textContent="ⓘ";btn.setAttribute("aria-label","Пояснення: "+step[0]);btn.onclick=e=>{e.preventDefault();e.stopPropagation();show(step)};target.dataset.teaInfo="1";const anchor=target.closest("button,a")||target;anchor.insertAdjacentElement("afterend",btn)}const trigger=document.querySelector("#tea-tour-start");if(trigger){trigger.hidden=true;trigger.style.display="none";if(!seen&&!read(key)){seen=true;save(key,"1");setTimeout(start,500)}}}
let pending=false;const observer=new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;mount()})});observer.observe(document.body||document.documentElement,{childList:true,subtree:true});document.addEventListener("keydown",e=>{if(e.key==="Escape")close()});document.addEventListener("nav",()=>{close();mount()});if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{mount();setTimeout(mount,1000);setTimeout(mount,2500)});else{mount();setTimeout(mount,1000)}
})()
