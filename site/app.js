(() => {
const I18N={
 pl:{close:"Zamknij",loadFail:"Nie udało się wczytać danych. Odśwież stronę za chwilę.",title:"Mapowe archiwum architektury",map:"Mapa",grid:"Siatka",search:"Szukaj: nazwa, adres, architekt",
  allTypes:"Wszystkie typy",allArch:"Wszyscy architekci",allDec:"Wszystkie dekady",allCity:"Wszystkie miasta",
  count:n=>`${n} ${n===1?"budynek":(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20))?"budynki":"budynków"} w archiwum`,
  shown:(a,b)=>`${a} z ${b} widocznych po filtrach`,
  legend:"© OpenMapTiles © OpenStreetMap",
  architect:"Architekt",year:"Rok",type:"Typ",address:"Adres",history:"Historia",trivia:"Ciekawostki",osm:"Otwórz w OpenStreetMap ↗",
  noPhoto:"Brak zdjęć",fallback:"Brak tłumaczenia, pokazuję wersję polską.",
  foot:"archivia · mapowe archiwum architektury",
  emptyT:"Archiwum jest puste",noMatch:"Żaden budynek nie pasuje do filtrów.",
  t:{residential:"Mieszkalny",office:"Biurowy",culture:"Kultura",education:"Edukacja",sacral:"Sakralny",commercial:"Handel i usługi",transport:"Transport",sport:"Sport",adaptive:"Rewitalizacja",public:"Publiczny",museum:"Muzeum",theatre:"Teatr",library:"Biblioteka",health:"Zdrowie",administration:"Administracja",outdoor:"Przestrzeń otwarta",leisure:"Rekreacja",hotel:"Hotel",studio:"Pracownia",mixed:"Wielofunkcyjny",infrastructure:"Infrastruktura",parking:"Parking",memorial:"Miejsce pamięci",sculpture:"Rzeźba"}},
 en:{close:"Close",loadFail:"The archive could not be loaded. Please refresh in a moment.",title:"A map archive of architecture",map:"Map",grid:"Grid",search:"Search: name, address, architect",
  allTypes:"All types",allArch:"All architects",allDec:"All decades",allCity:"All cities",
  count:n=>`${n} building${n===1?"":"s"} in the archive`,shown:(a,b)=>`${a} of ${b} shown`,
  legend:"© OpenMapTiles © OpenStreetMap",
  architect:"Architect",year:"Year",type:"Type",address:"Address",history:"History",trivia:"Trivia",osm:"Open in OpenStreetMap ↗",
  noPhoto:"No photos yet.",fallback:"No English text yet, showing the Polish version.",
  foot:"archivia · a map archive of architecture",
  emptyT:"The archive is empty",noMatch:"No building matches these filters.",
  t:{residential:"Residential",office:"Office",culture:"Culture",education:"Education",sacral:"Sacred",commercial:"Retail & services",transport:"Transport",sport:"Sport",adaptive:"Adaptive reuse",public:"Public",museum:"Museum",theatre:"Theatre",library:"Library",health:"Health",administration:"Administration",outdoor:"Outdoor",leisure:"Leisure",hotel:"Hotel",studio:"Studio",mixed:"Mixed-use",infrastructure:"Infrastructure",parking:"Parking",memorial:"Memorial",sculpture:"Sculpture"}},
 de:{close:"Schließen",loadFail:"Das Archiv konnte nicht geladen werden. Bitte später neu laden.",title:"Kartenarchiv der Architektur",map:"Karte",grid:"Raster",search:"Suche: Name, Adresse, Architekt",
  allTypes:"Alle Typen",allArch:"Alle Architekten",allDec:"Alle Jahrzehnte",allCity:"Alle Städte",
  count:n=>`${n} Gebäude im Archiv`,shown:(a,b)=>`${a} von ${b} angezeigt`,
  legend:"© OpenMapTiles © OpenStreetMap",
  architect:"Architekt",year:"Jahr",type:"Typ",address:"Adresse",history:"Geschichte",trivia:"Wissenswertes",osm:"In OpenStreetMap öffnen ↗",
  noPhoto:"Noch keine Fotos.",fallback:"Noch keine deutsche Fassung, polnischer Text wird angezeigt.",
  foot:"archivia · Kartenarchiv der Architektur",
  emptyT:"Das Archiv ist leer",noMatch:"Kein Gebäude entspricht den Filtern.",
  t:{residential:"Wohnen",office:"Büro",culture:"Kultur",education:"Bildung",sacral:"Sakral",commercial:"Handel & Dienstleistung",transport:"Verkehr",sport:"Sport",adaptive:"Umnutzung",public:"Öffentlich",museum:"Museum",theatre:"Theater",library:"Bibliothek",health:"Gesundheit",administration:"Verwaltung",outdoor:"Außenraum",leisure:"Freizeit",hotel:"Hotel",studio:"Atelier",mixed:"Mischnutzung",infrastructure:"Infrastruktur",parking:"Parkhaus",memorial:"Gedenkort",sculpture:"Skulptur"}}
};
const $=s=>document.querySelector(s);
const h=(tag,attrs={},kids=[])=>{const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(v==null||v===false)continue;if(k==="text")e.textContent=v;else if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?"":v)}for(const c of[].concat(kids))if(c!=null&&c!==false)e.append(c instanceof Node?c:document.createTextNode(String(c)));return e};
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
let lang=store.get("archivia.lang")||"pl"; if(!I18N[lang])lang="pl";
const T=()=>I18N[lang];

const state={items:[],sel:null,view:"map",loaded:false,photoIdx:0};

/* ---------- theme ---------- */
const savedTheme=store.get("archivia.theme"); if(savedTheme)document.documentElement.setAttribute("data-theme",savedTheme);
$("#themeBtn").addEventListener("click",()=>{const cur=document.documentElement.getAttribute("data-theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");const nx=cur==="dark"?"light":"dark";document.documentElement.setAttribute("data-theme",nx);store.set("archivia.theme",nx);});

/* ---------- map ---------- */
const map=L.map("map",{zoomControl:false,attributionControl:false,minZoom:2,maxZoom:18,zoomSnap:.5,maxBounds:[[-75,-200],[82,200]],maxBoundsViscosity:1}).setView([51.768,19.457],13);
L.control.zoom({position:"topleft",zoomInTitle:"+",zoomOutTitle:"−"}).addTo(map);
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
/* Podkład: kafelki wektorowe OpenFreeMap (dane OpenStreetMap), kolory z style.css */
function mapStyle(){
  const c=n=>css("--"+n), src={source:"omt"};
  // szerokości dróg dla kolejnych poziomów powiększenia od 10 do 17
  const width=w=>["interpolate",["linear"],["zoom"],...w.flatMap((v,i)=>[i+10,v])];
  const label=["coalesce",["get","name:"+lang],["get","name:latin"],["get","name"]];
  const line=(id,filter,color,w,extra={})=>({id,type:"line",...src,"source-layer":"transportation",filter,layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":color,"line-width":w},...extra});
  const cls=(...k)=>["match",["get","class"],k,true,false];
  const text=(id,filter,size,extra={},minzoom=0,maxzoom=24)=>({id,type:"symbol",...src,"source-layer":"place",minzoom,maxzoom,filter,
    layout:{"text-field":label,"text-font":["Noto Sans Regular"],"text-size":size,"text-max-width":8,...extra},paint:{"text-color":c("ink-3"),"text-halo-color":c("map"),"text-halo-width":1.2}});
  return{version:8,glyphs:"https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources:{omt:{type:"vector",url:"https://tiles.openfreemap.org/planet"}},
    layers:[
      {id:"bg",type:"background",paint:{"background-color":c("map")}},
      {id:"green",type:"fill",...src,"source-layer":"landcover",filter:cls("wood","grass"),paint:{"fill-color":c("park")}},
      {id:"park",type:"fill",...src,"source-layer":"park",minzoom:9,filter:["==",["geometry-type"],"Polygon"],paint:{"fill-color":c("park"),"fill-opacity":.6}},
      {id:"cemetery",type:"fill",...src,"source-layer":"landuse",filter:cls("cemetery"),paint:{"fill-color":c("park")}},
      {id:"water",type:"fill",...src,"source-layer":"water",paint:{"fill-color":c("water")}},
      {id:"stream",type:"line",...src,"source-layer":"waterway",minzoom:9,paint:{"line-color":c("water"),"line-width":1.5}},
      {id:"border",type:"line",...src,"source-layer":"boundary",filter:["all",["==",["get","admin_level"],2],["!=",["get","maritime"],1]],paint:{"line-color":c("line-2"),"line-width":1}},
      {id:"building",type:"fill",...src,"source-layer":"building",minzoom:13,paint:{"fill-color":c("bld")}},
      line("rail",cls("rail"),c("rail"),1.2,{minzoom:10}),
      line("tram",cls("transit"),c("rail"),.8,{minzoom:12}),
      line("min",cls("minor","service"),c("road"),width([0,.5,1,2,3.5,6,9,12]),{minzoom:11}),
      line("mid",cls("secondary","tertiary"),c("road"),width([1,1.6,2.6,4.5,7,10,13,16]),{minzoom:9}),
      line("maj",cls("motorway","trunk","primary"),c("road"),width([1.5,2.5,4,7,11,15,18,22]),{minzoom:5}),
      text("suburb",cls("suburb","quarter"),11,{"text-transform":"uppercase","text-letter-spacing":.24},11,14),
      text("town",cls("town"),12,{},8,13),
      text("city",cls("city"),13,{},4,11.5),
      text("country",cls("country"),12,{"text-transform":"uppercase","text-letter-spacing":.2},1,5)
    ]};
}
const base=L.maplibreGL({style:mapStyle(),interactive:false}).addTo(map);
let drawn=JSON.stringify(mapStyle());
function drawBase(){const s=mapStyle(),k=JSON.stringify(s);if(k===drawn)return;drawn=k;base.getMaplibreMap()?.setStyle(s,{diff:false});}
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change",()=>setTimeout(drawBase,50));
new MutationObserver(()=>setTimeout(drawBase,30)).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});

const cluster=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,
  iconCreateFunction:c=>L.divIcon({className:"",html:`<div class="cluster">${c.getChildCount()}</div>`,iconSize:[s(c),s(c)],iconAnchor:[s(c)/2,s(c)/2]})});
function s(c){return Math.min(44,24+Math.round(Math.sqrt(c.getChildCount())*4));}
map.addLayer(cluster);
const markers=new Map();

/* ---------- helpers ---------- */
const L10=(b,f)=>{if(lang!=="pl"){const v=b[f+"_"+lang];if(v&&String(v).trim())return{v,fb:false};}return{v:b[f]||"",fb:lang!=="pl"&&!!b[f]};};
const nameOf=b=>L10(b,"name").v||"—";
const typeLabel=k=>T().t[k]||k||"";
const CITY={
  pl:{"Zurich":"Zurych","Warsaw":"Warszawa","Yerevan":"Erywań","Stockholm":"Sztokholm","Mexico City":"Meksyk","Tokyo":"Tokio","Lisbon":"Lizbona","Basel":"Bazylea","Rome":"Rzym","Mulhouse":"Miluza","Madrid":"Madryt","Ghent":"Gandawa","Prague":"Praga","Bregenz":"Bregencja"},
  de:{"Zurich":"Zürich","Warsaw":"Warschau","Yerevan":"Jerewan","Mexico City":"Mexiko-Stadt","Tokyo":"Tokio","Lisbon":"Lissabon","Rome":"Rom","Mulhouse":"Mülhausen","Ghent":"Gent","Prague":"Prag"}};
const cityLabel=c=>CITY[lang]?.[c]||c||"";
const decadeOf=y=>y?Math.floor(+y/10)*10:null;
// Zdjęcia są zawsze plikami wgranymi razem ze stroną, w dwóch rozmiarach.
const photoUrl=(p,size)=>p&&/^photos\/[\w.-]+$/.test(p[size]||"")?p[size]:"";

// Podpis zdjęcia; sam adres strony staje się linkiem
const credit=c=>/^https?:\/\/\S+$/.test(c)?h("a",{href:c,target:"_blank",rel:"noopener",text:c.replace(/^https?:\/\/(www\.)?/,"").replace(/\/$/,"")}):c;

/* ---------- filters ---------- */
function fillSelect(sel,allLabel,opts){const cur=sel.value;sel.replaceChildren(h("option",{value:"",text:allLabel}),...opts.map(([v,l])=>h("option",{value:v,text:l})));if([...sel.options].some(o=>o.value===cur))sel.value=cur;}
function refreshFilters(){
  const types=[...new Set(state.items.flatMap(b=>b.types))].sort((a,b)=>typeLabel(a).localeCompare(typeLabel(b)));
  const archs=[...new Set(state.items.flatMap(b=>b.architects))].sort((a,b)=>a.localeCompare(b,"pl"));
  const decs=[...new Set(state.items.map(b=>decadeOf(b.year)).filter(Boolean))].sort();
  fillSelect($("#fType"),T().allTypes,types.map(t=>[t,typeLabel(t)]));
  fillSelect($("#fArch"),T().allArch,archs.map(a=>[a,a]));
  const cities=[...new Set(state.items.map(b=>b.city).filter(Boolean))].sort((a,b)=>cityLabel(a).localeCompare(cityLabel(b),lang));
  fillSelect($("#fCity"),T().allCity,cities.map(c=>[c,cityLabel(c)]));
  fillSelect($("#fDec"),T().allDec,decs.map(d=>[String(d),d+"s"]));
}
function filtered(){
  const q=$("#fQ").value.trim().toLowerCase(),ty=$("#fType").value,ar=$("#fArch").value,de=$("#fDec").value,ci=$("#fCity").value;
  return state.items.filter(b=>(!ty||b.types.includes(ty))&&(!ar||b.architects.includes(ar))&&(!ci||b.city===ci)&&(!de||String(decadeOf(b.year))===de)&&
    (!q||[b.name,b.name_en,b.name_de,b.address,b.city,cityLabel(b.city),b.country,...b.architects].some(x=>x&&String(x).toLowerCase().includes(q))));
}
["#fQ","#fType","#fArch","#fDec"].forEach(s=>$(s).addEventListener("input",render));
// Wybór miasta przesuwa mapę na jego budynki
$("#fCity").addEventListener("input",()=>{render();const l=filtered();if($("#fCity").value&&l.length)map.fitBounds(l.map(b=>[b.lat,b.lng]),{padding:[50,50],maxZoom:15});});

/* ---------- render ---------- */
function render(){
  const list=filtered();
  const total=state.items.length;
  $("#count").textContent=!state.loaded?"…":list.length===total?T().count(total):T().shown(list.length,total);
  // markers
  const keep=new Set(list.map(b=>b.id));
  for(const[id,m]of markers){if(!keep.has(id)){cluster.removeLayer(m);markers.delete(id);}}
  for(const b of list){
    const ll=[+b.lat,+b.lng]; if(!isFinite(ll[0])||!isFinite(ll[1]))continue;
    const html=`<div class="dot${state.sel===b.id?" sel":""}"></div>`;
    let m=markers.get(b.id);
    if(!m){m=L.marker(ll,{icon:L.divIcon({className:"",html,iconSize:[14,14],iconAnchor:[7,7]}),keyboard:true,title:nameOf(b)});m.on("click",()=>select(b.id,false));markers.set(b.id,m);cluster.addLayer(m);}
    else{m.setLatLng(ll);m.setIcon(L.divIcon({className:"",html,iconSize:[14,14],iconAnchor:[7,7]}));m.unbindTooltip();}
    m.bindTooltip(h("span",{text:nameOf(b)}),{direction:"top",offset:[0,-6]});
  }
  // grid
  const g=$("#grid");
  if(!total){g.replaceChildren(h("div",{class:"empty",style:"grid-column:1/-1"},h("strong",{text:state.loaded?T().emptyT:"…"})));}
  else if(!list.length){g.replaceChildren(h("div",{class:"empty",style:"grid-column:1/-1",text:T().noMatch}));}
  else g.replaceChildren(...list.map(b=>{
    const p=photoUrl((b.photos||[])[0],"thumb");
    return h("button",{class:"card",onclick:()=>{setView("map");select(b.id,true);}},[
      h("div",{class:"img"},p?h("img",{src:p,alt:"",loading:"lazy"}):h("div",{class:"ph"})),
      h("div",{},[h("h3",{text:nameOf(b)}),h("p",{text:[b.architects.join(", "),b.year,cityLabel(b.city)].filter(Boolean).join(" · ")})])
    ]);}));
  renderSheet();
}

function renderSheet(){
  const s=$("#sheet");const b=state.items.find(x=>x.id===state.sel);
  if(!b){s.classList.remove("open");return;}
  s.classList.add("open");
  const photos=(b.photos||[]).filter(p=>photoUrl(p,"full"));
  let idx=Math.min(state.photoIdx||0,Math.max(0,photos.length-1));
  const hero=h("div",{class:"hero"},photos.length?h("img",{src:photoUrl(photos[idx],"full"),alt:nameOf(b)}):h("div",{class:"ph",text:T().noPhoto}));
  const thumbs=photos.length>1?h("div",{class:"thumbs"},photos.map((p,i)=>h("button",{"aria-current":String(i===idx),"aria-label":String(i+1),onclick:()=>{state.photoIdx=i;renderSheet();}},h("img",{src:photoUrl(p,"thumb"),alt:""})))):null;
  const nm=L10(b,"name"),hi=L10(b,"history"),tr=L10(b,"trivia");
  const meta=h("dl",{class:"meta"},[
    b.architects.length&&[h("dt",{text:T().architect}),h("dd",{text:b.architects.join(", ")})],
    b.time&&[h("dt",{text:T().year}),h("dd",{text:b.time,style:"font-family:var(--f-mono)"})],
    b.types.length&&[h("dt",{text:T().type}),h("dd",{text:b.types.map(typeLabel).join(", ")})],
    (b.address||b.city)&&[h("dt",{text:T().address}),h("dd",{text:[b.address,cityLabel(b.city)].filter(Boolean).join(", ")})]
  ].flat().filter(Boolean));
  const triv=String(tr.v||"").split("\n").map(x=>x.trim()).filter(Boolean);
  const anyFb=hi.fb||tr.fb||nm.fb;
  const osm=`https://www.openstreetmap.org/?mlat=${(+b.lat).toFixed(5)}&mlon=${(+b.lng).toFixed(5)}#map=18/${(+b.lat).toFixed(5)}/${(+b.lng).toFixed(5)}`;
  s.replaceChildren(
    h("div",{class:"sheet-head"},[h("span",{class:"eyebrow",text:[cityLabel(b.city),b.year].filter(Boolean).join(" · ")||"archivia"}),
      h("button",{class:"icon-btn","aria-label":T().close,onclick:()=>select(null)},h("span",{"aria-hidden":"true",style:"font-size:20px;line-height:1",text:"×"}))]),
    h("div",{class:"sheet-scroll"},[hero,thumbs,photos[idx]&&photos[idx].caption?h("div",{class:"caption"},credit(photos[idx].caption)):null,
      h("div",{class:"body"},[
        h("div",{},[h("h2",{text:nm.v||"—"})]),
        meta,
        anyFb?h("div",{class:"fallback-note",text:T().fallback}):null,
        hi.v?h("div",{class:"section"},[h("h3",{text:T().history}),...String(hi.v).split(/\n\s*\n/).map(p=>h("p",{text:p}))]):null,
        triv.length?h("div",{class:"section"},[h("h3",{text:T().trivia}),h("ul",{class:"trivia"},triv.map(t=>h("li",{},h("span",{text:t}))))]):null
      ]),
      h("div",{class:"sheet-foot"},[h("a",{href:osm,target:"_blank",rel:"noopener",text:T().osm})])])
  );
}

function select(id,pan){
  state.sel=id;state.photoIdx=0;
  history.replaceState(null,"",id?"#"+id:location.pathname+location.search);
  const b=state.items.find(x=>x.id===id);
  if(b&&pan){const m=markers.get(id);if(m)cluster.zoomToShowLayer(m,()=>map.panTo([+b.lat,+b.lng],{animate:true}));}
  render();
}

function setView(v){state.view=v;$("#vMap").setAttribute("aria-pressed",String(v==="map"));$("#vGrid").setAttribute("aria-pressed",String(v==="grid"));$("#mapView").hidden=v!=="map";$("#gridView").hidden=v!=="grid";if(v==="map")setTimeout(()=>map.invalidateSize(),30);store.set("archivia.view",v);}
$("#vMap").addEventListener("click",()=>setView("map"));$("#vGrid").addEventListener("click",()=>setView("grid"));
if(store.get("archivia.view")==="grid")setView("grid");

/* ---------- i18n ---------- */
function applyLang(){
  document.documentElement.lang=lang;
  document.querySelectorAll("[data-t]").forEach(e=>{const v=T()[e.dataset.t];if(typeof v==="string")e.textContent=v;});
  $("#fQ").placeholder=T().search;
  document.querySelectorAll(".lang button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lang===lang)));
  refreshFilters();drawBase();render();
}
document.querySelectorAll(".lang button").forEach(b=>b.addEventListener("click",()=>{lang=b.dataset.lang;store.set("archivia.lang",lang);applyLang();}));

/* ---------- boot ---------- */
// Link do budynku: adres-strony/#nazwa-budynku
function openFromHash(){const id=decodeURIComponent(location.hash.slice(1));if(id&&id!==state.sel&&state.items.some(b=>b.id===id)){setView("map");select(id,true);}}
addEventListener("hashchange",openFromHash);
applyLang();
fetch("data.json",{cache:"no-cache"}).then(r=>r.ok?r.json():Promise.reject(new Error(r.status))).then(d=>{
  state.items=d.buildings;state.loaded=true;
  refreshFilters();render();openFromHash();
}).catch(e=>{console.error(e);state.failed=true;$("#count").textContent="";$("#notice").textContent=T().loadFail;$("#notice").hidden=false;});
})();
