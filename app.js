"use strict";
const $=id=>document.getElementById(id);
const fields=[["name","姓名"],["role","身分／職位"],["story","所屬篇章"],["city","城市"],["family","家族"],["faction","勢力"],["author","創作者"],["age","年齡"],["image","圖片網址"],["description","人物介紹"],["relationships","人物關係"]];
const categories=["city","family","faction","author"];
let characters=[],source="",base=location.href,currentId=null;
const KEYS={data:"two-cities-local-v1",source:"two-cities-source-v1"};
const get=(k)=>{try{return localStorage.getItem(k)}catch{return null}};
const put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const remove=k=>{try{localStorage.removeItem(k)}catch{}};
function node(tag,cls,txt){const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a}
function normalize(data){const arr=Array.isArray(data)?data:data?.characters;if(!Array.isArray(arr))throw Error("JSON 必須包含 characters 陣列。");const ids=new Set();return arr.map((p,i)=>{if(!p||typeof p!=="object"||!String(p.name??"").trim())throw Error("第 "+(i+1)+" 筆人物缺少姓名。");let id=String(p.id||"person-"+(i+1));while(ids.has(id))id+="-copy";ids.add(id);let out={id};for(const [k] of fields)out[k]=Array.isArray(p[k])?p[k].join("、"):String(p[k]??"").trim();return out})}
function sourceURL(raw){if(!raw)return "";const u=new URL(raw,location.href);if(!["https:","http:"].includes(u.protocol))throw Error("請使用有效的 HTTP 或 HTTPS 網址。");if(u.hostname==="github.com"){const a=u.pathname.split("/").filter(Boolean);if(a[2]==="blob"&&a.length>4)return "https://raw.githubusercontent.com/"+[a[0],a[1],...a.slice(3)].join("/")}return u.href}
function imageURL(raw){if(!raw)return "";try{const u=new URL(raw,base);if(!["http:","https:"].includes(u.protocol))return "";return sourceURL(u.href)}catch{return ""}}
function portrait(p){let el=node("div","portrait");const empty=node("div","placeholder");empty.append(node("span","silhouette"),node("span","","尚未設定照片"));el.append(empty);let url=imageURL(p.image);if(url){const im=node("img");im.alt=p.name+" 的人物照片";im.loading="lazy";im.referrerPolicy="no-referrer";im.addEventListener("error",()=>im.remove());im.src=url;el.append(im)}return el}
function unique(k){return [...new Set(characters.map(p=>p[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"zh-Hant"))}
function fillFilters(){for(const k of categories){const s=$(k),old=s.value;s.replaceChildren(new Option("全部",""));for(const v of unique(k))s.append(new Option(v,v));if(characters.some(p=>!p[k]))s.append(new Option("未設定","__empty__"));s.value=[...s.options].some(o=>o.value===old)?old:""}$("countAll").textContent=characters.length;$("countFamily").textContent=unique("family").length;$("countFaction").textContent=unique("faction").length}
function card(p){const b=node("button","person");b.type="button";b.setAttribute("aria-label","查看 "+p.name+" 的人物檔案");const body=node("div","cardbody");body.append(node("div","role",p.role||"身分未設定"),node("div","name",p.name),node("div","meta",[p.city,p.family,p.faction].filter(Boolean).join(" · ")||"所屬未設定"),node("div","authorline","作者："+(p.author||"未設定")));b.append(portrait(p),body);b.addEventListener("click",()=>detail(p.id));return b}
function render(){const q=$("search").value.trim().toLocaleLowerCase();const visible=characters.filter(p=>{if(q&&!Object.values(p).join(" ").toLocaleLowerCase().includes(q))return false;return categories.every(k=>!$(k).value||($(k).value==="__empty__"?!p[k]:p[k]===$(k).value))});$("resultCount").textContent="共 "+visible.length+" 位人物"+(visible.length!==characters.length?"（全部 "+characters.length+" 位）":"");const dest=$("groups");dest.replaceChildren();if(!visible.length){dest.append(node("div","empty","沒有符合條件的人物。"));return}const key=$("group").value,m=new Map();for(const p of visible){const g=key==="all"?"全部人物":p[key]||"未分類";if(!m.has(g))m.set(g,[]);m.get(g).push(p)}for(const [g,list] of m){const section=node("section","group"+(m.size===1||list.length>2?" wide":""));const head=node("div","groupheader");head.append(node("h3","",g),node("span","",list.length+" 位人物"));const content=node("div","cards");for(const p of list)content.append(card(p));section.append(head,content);dest.append(section)}}
function refresh(){fillFilters();render()}
function status(s,err=false){$("settingsStatus").textContent=s;$("settingsStatus").classList.toggle("error",err)}
function localSave(){put(KEYS.data,JSON.stringify({characters}));$("sourceState").textContent="本機編輯版 · 尚未同步 GitHub";refresh()}
function detail(id){const p=characters.find(x=>x.id===id);if(!p)return;const wrap=node("div","dialogbody"),layout=node("div","detail-layout"),info=node("div");info.append(node("div","role",p.role||"身分未設定"),node("h2","",p.name));const facts=node("div","facts");for(const k of ["age","story","city","family","faction","author"]){const item=node("div");item.append(node("span","",fields.find(x=>x[0]===k)[1]),node("b","",p[k]||"未設定"));facts.append(item)}info.append(facts);layout.append(portrait(p),info);wrap.append(layout);for(const [k,label] of [["description","人物介紹"],["relationships","人物關係"]]){wrap.append(node("h3","",label),node("div","detail-text",p[k]||"尚未設定"))}const buttons=node("div","actionrow"),edit=node("button","ghost","編輯人物資料");edit.type="button";edit.onclick=()=>{$("detail").close();editPerson(id)};buttons.append(edit);wrap.append(buttons);$("detailContent").replaceChildren(wrap);$("detail").showModal()}
function editPerson(id){currentId=id;const p=characters.find(x=>x.id===id)||{};$("editHeading").textContent=id?"編輯人物":"新增人物";$("deletePerson").hidden=!id;const root=$("editFields");root.replaceChildren();for(const [k,label] of fields){const isText=k==="description"||k==="relationships";const field=node("label",isText||k==="image"?"full":"",label+(k==="name"?" *":""));const input=node(isText?"textarea":"input");input.name=k;input.value=p[k]||"";if(k==="name")input.required=true;if(k==="image")input.placeholder="https://… 或 images/name.webp";field.append(input);root.append(field)}$("editor").showModal()}
async function load(raw,keepLocal=true){const target=sourceURL(raw||"");const url=target||new URL("./characters.json",location.href).href;let data;
if(!target&&location.protocol==="file:"){data=DEFAULT_DATA}else{const res=await fetch(url,{cache:"no-store"});if(!res.ok)throw Error("資料讀取失敗（HTTP "+res.status+"）");data=await res.json()}
const normalized=normalize(data);source=target;base=url;characters=normalized;if(keepLocal&&get(KEYS.data)){try{characters=normalize(JSON.parse(get(KEYS.data)));$("sourceState").textContent="本機編輯版 · 尚未同步 GitHub"}catch{remove(KEYS.data)}}else $("sourceState").textContent=target?"外接 JSON · 已載入":"characters.json · 已載入";$("sourceUrl").value=source;refresh()}
async function init(){try{await load(new URLSearchParams(location.search).get("source")||get(KEYS.source)||"")}catch(e){characters=normalize(DEFAULT_DATA);refresh();$("sourceState").textContent="備用資料 · 外接來源無法讀取";status(e.message,true)}}
for(const k of categories)$(k).addEventListener("change",render);
$("group").addEventListener("change",render);$("search").addEventListener("input",render);
$("reset").onclick=()=>{$("search").value="";for(const k of categories)$(k).value="";render()};
for(const b of document.querySelectorAll("[data-close]"))b.onclick=()=>$(b.dataset.close).close();
for(const d of document.querySelectorAll("dialog"))d.addEventListener("click",e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
$("manage").onclick=()=>{$("sourceUrl").value=source;$("settings").showModal()};
$("newPerson").onclick=()=>{$("settings").close();editPerson(null)};
$("editForm").onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));if(!String(data.name).trim())return;const item=normalize([{id:currentId||"person-"+(globalThis.crypto?.randomUUID?.()||Date.now()),...data}])[0];if(currentId)characters=characters.map(p=>p.id===currentId?item:p);else characters.push(item);localSave();$("editor").close();detail(item.id)};
$("deletePerson").onclick=()=>{if(currentId&&confirm("確定刪除此人物？")){characters=characters.filter(p=>p.id!==currentId);localSave();$("editor").close()}};
$("export").onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({characters},null,2)+"\n"],{type:"application/json"}));const a=node("a");a.href=url;a.download="characters.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status("已準備匯出 characters.json，請將它上傳 GitHub。")};
$("import").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const items=normalize(JSON.parse(await f.text()));if(!confirm("匯入將取代目前瀏覽器中的 "+characters.length+" 筆人物資料，確定繼續？"))return;characters=items;localSave();status("已匯入 "+items.length+" 筆人物。")}catch(err){status("匯入失敗："+err.message,true)}finally{e.target.value=""}};
$("connect").onclick=async()=>{if(get(KEYS.data)&&!confirm("載入外接資料將取代目前本機編輯。請先匯出備份。確定繼續？"))return;status("載入中…");try{await load($("sourceUrl").value.trim(),false);remove(KEYS.data);put(KEYS.source,source);status("已連接並載入 "+characters.length+" 筆人物。")}catch(e){status("連接失敗："+e.message,true)}};
$("restore").onclick=async()=>{if(!confirm("清除本機編輯並重新載入原始資料？"))return;try{await load(source,false);remove(KEYS.data);status("已重新載入原始資料。")}catch(e){status(e.message,true)}};

const DEFAULT_DATA={
  "characters": [
    {
      "id": "fu-jingnian",
      "name": "傅敬年",
      "role": "盛方會創立者",
      "story": "暮色經年",
      "city": "臨港市",
      "family": "傅家",
      "faction": "盛方會",
      "author": "",
      "age": "35",
      "image": "",
      "description": "出身京川傅家，後赴臨港創立盛方會，並建立旗下合法商業體系盛方集團。",
      "relationships": "傅承揚：小叔"
    },
    {
      "id": "xu-yanxi",
      "name": "徐晏兮",
      "role": "女主角",
      "story": "暮色經年",
      "city": "",
      "family": "",
      "faction": "",
      "author": "",
      "age": "",
      "image": "",
      "description": "",
      "relationships": ""
    },
    {
      "id": "fu-chengyang",
      "name": "傅承揚",
      "role": "傅敬年的小叔",
      "story": "暮色經年",
      "city": "京川市",
      "family": "傅家",
      "faction": "",
      "author": "",
      "age": "",
      "image": "",
      "description": "與傅敬年關係甚好，兩人想法相近，曾與霍景曜一同往來。",
      "relationships": "傅敬年：姪子\n霍景曜：舊識"
    },
    {
      "id": "huo-jingyao",
      "name": "霍景曜",
      "role": "霍家三叔",
      "story": "",
      "city": "臨港市",
      "family": "霍家",
      "faction": "",
      "author": "",
      "age": "40",
      "image": "",
      "description": "後因家中之事前往臨港。",
      "relationships": "傅承揚、傅敬年：舊識"
    }
  ]
}
;
init();
