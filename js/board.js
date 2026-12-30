/* ======================================================================
   BOARD MODE — FigJam-style freeform canvas
   Visual and interaction design follows the LoreThread reference:
   dot-grid canvas, full-bleed character cards, amber theory notes,
   curved labeled strings, Spotlight dimming, chapter spoiler filter,
   section frames, an edge editor popover, and a card edit modal.

   A board is its own document (LocalStorage key sprigBoard1) so board
   edits never touch the mind map.
   ====================================================================== */
const BOARD_KEY='sprigBoard1'
const EDGE_PRESETS=[
 {value:'#ef4444',label:'Conflict'},
 {value:'#0ea5e9',label:'Ally'},
 {value:'#f59e0b',label:'Theory'},
 {value:'#64748b',label:'Neutral'}
]
const B_NODE_TYPES=['character','note','media','todo','text','section','stamp']
const B_MIN_ZOOM=.25,B_MAX_ZOOM=2.2
const B_DEFAULT_CHAPTERS=['Ch. 1','Ch. 2','Ending']
const B_PENCIL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>'
const B_PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7Z"/></svg>'

/* ---------- Small helpers ---------- */
function bEl(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el}
function bR2(v){return Math.round(v*100)/100}
function bStr(v,max){return typeof v==='string'?v.slice(0,max):''}
function bId(prefix){return prefix+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function bEsc(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function bSanitizeHtml(html){
 const tpl=document.createElement('template')
 tpl.innerHTML=String(html==null?'':html)
 const allow=new Set(['B','STRONG','I','EM','U','BR','MARK','UL','OL','LI'])
 const walk=node=>{
  for(const ch of [...node.childNodes]){
   if(ch.nodeType===3)continue
   if(ch.nodeType!==1){ch.remove();continue}
   if(allow.has(ch.tagName)){
    for(const a of [...ch.attributes])ch.removeAttribute(a.name)
    walk(ch)
   }else{
    while(ch.firstChild)node.insertBefore(ch.firstChild,ch)
    ch.remove()
   }
  }
 }
 walk(tpl.content)
 return tpl.innerHTML
}
function bSafeUrl(v){
 if(typeof v!=='string')return ''
 const s=v.trim()
 if(/^data:image\//i.test(s))return s.length<=4e6?s:''
 if(/^https?:\/\//i.test(s))return s.length<=2000?s:''
 return ''
}
function ytInfo(url){
 if(typeof url!=='string')return null
 const s=url.trim()
 let id=null
 const m=s.match(/(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/i)
 if(m)id=m[1]
 else if(/^[\w-]{11}$/.test(s))id=s
 if(!id)return null
 let start=0
 const t=s.match(/[?&#](?:t|start)=(\d+)/i)
 if(t)start=parseInt(t[1],10)||0
 return {id,start}
}

/* ---------- Illustrated avatar fallback (offline-safe data URI) ---------- */
const B_AVATAR_THEMES=[
 ['#dbeafe','#bfdbfe','#2563eb'],
 ['#fee2e2','#fecaca','#dc2626'],
 ['#fef3c7','#fde68a','#d97706'],
 ['#dcfce7','#bbf7d0','#16a34a'],
 ['#ede9fe','#ddd6fe','#7c3aed'],
 ['#cffafe','#a5f3fc','#0891b2']
]
function bInitials(name){
 const parts=String(name||'').trim().split(/\s+/).filter(Boolean)
 if(!parts.length)return '?'
 if(parts.length===1)return parts[0].slice(0,2).toUpperCase()
 return (parts[0][0]+parts[parts.length-1][0]).toUpperCase()
}
function bAvatarSvg(name,seed){
 const t=B_AVATAR_THEMES[Math.abs(seed|0)%B_AVATAR_THEMES.length]
 const initials=bEsc(bInitials(name))
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="'+t[0]+'"/><stop offset="100%" stop-color="'+t[1]+'"/></linearGradient></defs><rect width="320" height="140" fill="url(#g)"/><circle cx="270" cy="30" r="60" fill="'+t[2]+'" fill-opacity="0.18"/><circle cx="60" cy="120" r="50" fill="#ffffff" fill-opacity="0.35"/><circle cx="160" cy="54" r="24" fill="#ffffff" fill-opacity="0.9"/><path d="M112 126c0-26 22-44 48-44s48 18 48 44" fill="#ffffff" fill-opacity="0.9"/><text x="160" y="61" text-anchor="middle" font-family="Inter, Segoe UI, sans-serif" font-size="18" font-weight="700" fill="'+t[2]+'">'+initials+'</text></svg>'
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}
function bAvatarForName(name){
 let h=0
 for(const ch of String(name||''))h=(h*31+ch.codePointAt(0))>>>0
 return bAvatarSvg(name,h)
}

/* ---------- Sample board ("Echoes of Glasshaven") ---------- */
function starterBoard(){
 return {
  boardId:'glasshaven-recap',
  title:'Echoes of Glasshaven — Lore Recap',
  spotlightEnabled:true,
  chapterFilter:'All',
  view:null,
  nodes:[
   {id:'sec-act1',type:'section',position:{x:30,y:25},data:{title:'Act 1: The Glasshaven Incident',width:820,height:520,chapter:'Ch. 1'}},
   {id:'char-elena',type:'character',position:{x:70,y:95},data:{name:'Elena Vance',badge:'Lead Archivist',imageUrl:bAvatarSvg('Elena Vance',0),notes:'Discovered the missing lighthouse logs the night before the storm. Claims the clock stopped at 11:42 PM.',chapter:'Ch. 1',expanded:true}},
   {id:'char-kane',type:'character',position:{x:410,y:80},data:{name:'Captain Kane',badge:'Suspect',imageUrl:bAvatarSvg('Captain Kane',1),notes:'Last person seen entering the harbor vault. His ledger contains three torn pages matching the cipher key.',chapter:'Ch. 1',expanded:true}},
   {id:'note-cipher',type:'note',position:{x:410,y:350},data:{title:'Torn Ledger Clue',badge:'Key Item',text:'"When the twin bells ring twice, the glass door opens from the inside." — Found tucked inside the sunken mailbag.',chapter:'Ch. 1'}},
   {id:'video-cutscene',type:'media',position:{x:70,y:340},data:{kind:'youtube',url:'',title:'Cutscene: Harbor Vault Breach',notes:'Notice the blue lantern reflecting in the window at 0:14 — proving a third person was inside.',chapter:'Ch. 2'}},
   {id:'char-mira',type:'character',position:{x:760,y:190},data:{name:'Mira Solis',badge:'Mastermind',imageUrl:bAvatarSvg('Mira Solis',2),notes:'The true architect behind the Glasshaven blackout. Forged the vault transfer to hide the stolen astrolabe.',chapter:'Ending',expanded:true}}
  ],
  edges:[
   {id:'e1',source:'char-elena',target:'char-kane',data:{label:'suspects',color:'#ef4444',style:'solid',chapter:'Ch. 1'}},
   {id:'e2',source:'char-kane',target:'note-cipher',data:{label:'dropped at dock',color:'#f59e0b',style:'dashed',chapter:'Ch. 1'}},
   {id:'e3',source:'char-elena',target:'video-cutscene',data:{label:'recorded clue',color:'#0ea5e9',style:'solid',chapter:'Ch. 2'}},
   {id:'e4',source:'char-kane',target:'char-mira',data:{label:'secretly funded by',color:'#ef4444',style:'dashed',chapter:'Ending'}},
   {id:'e5',source:'note-cipher',target:'char-mira',data:{label:'points to',color:'#f59e0b',style:'solid',chapter:'Ending'}}
  ]
 }
}

/* ---------- Loading and normalization ---------- */
function normBoardNode(n){
 if(!n||typeof n!=='object'||typeof n.id!=='string'||!n.id||!B_NODE_TYPES.includes(n.type))return null
 const p=n.position&&typeof n.position==='object'?n.position:{}
 const x=Number(p.x),y=Number(p.y)
 const d=n.data&&typeof n.data==='object'?n.data:{}
 const chapter=bStr(d.chapter,40).trim()
 const tags=Array.isArray(d.tags)?bParseTags(d.tags):bParseTags(chapter)
 const data={chapter:tags[0]||'',tags,revealOnPresent:d.revealOnPresent===true}
 if(n.type!=='section'&&Number.isFinite(Number(d.width)))data.width=Math.round(Math.min(1200,Math.max(80,Number(d.width))))
 if(n.type==='character'){
  data.name=bStr(d.name,120).trim()||'Untitled'
  data.badge=bStr(d.badge,24).trim()
  data.imageUrl=bSafeUrl(d.imageUrl)
  data.imageFit=d.imageFit==='square'?'square':'fit'
  data.notes=bStr(d.notes,4000)
  data.expanded=d.expanded!==false
 }else if(n.type==='note'){
  data.title=bStr(d.title,120).trim()
  data.badge=bStr(d.badge,24).trim()||'Note'
  data.text=bStr(d.text,2000)
  data.color=['amber','blue','green','rose','purple','slate'].includes(d.color)?d.color:'amber'
 }else if(n.type==='todo'){
  data.title=bStr(d.title,120).trim()||'Checklist'
  data.items=(Array.isArray(d.items)?d.items:[]).slice(0,100).map(it=>({
   id:typeof it?.id==='string'&&it.id?it.id:bId('t'),
   text:bStr(it?.text,200).trim(),
   done:it?.done===true
  })).filter(it=>it.text)
 }else if(n.type==='text'){
  data.text=bStr(d.text,2000)||'Text'
 }else if(n.type==='stamp'){
  data.kind=typeof d.kind==='string'&&d.kind?d.kind:'star'
  data.color=typeof d.color==='string'&&d.color?d.color:''
 }else if(n.type==='media'){
  const url=bSafeUrl(d.url)
  data.title=bStr(d.title,120).trim()||bStr(d.caption,120).trim()
  data.url=url
  data.kind=d.kind==='image'?'image':d.kind==='youtube'?'youtube':(ytInfo(url)?'youtube':'image')
  data.imageFit=d.imageFit==='square'?'square':'fit'
  data.notes=bStr(d.notes,4000)
 }else{
  const w=Number(d.width),h=Number(d.height)
  data.title=bStr(d.title,120).trim()||'Section'
  data.width=Number.isFinite(w)?Math.round(Math.min(4000,Math.max(180,w))):600
  data.height=Number.isFinite(h)?Math.round(Math.min(4000,Math.max(140,h))):400
  data.locked=d.locked===true
 }
 return {id:n.id,type:n.type,position:{x:Number.isFinite(x)?x:0,y:Number.isFinite(y)?y:0},data}
}
function normBoardEdge(e,ids){
 if(!e||typeof e!=='object'||typeof e.id!=='string'||!e.id)return null
 if(typeof e.source!=='string'||typeof e.target!=='string'||e.source===e.target)return null
 if(!ids.has(e.source)||!ids.has(e.target))return null
 const d=e.data&&typeof e.data==='object'?e.data:{}
 return {id:e.id,source:e.source,target:e.target,data:{
  label:bStr(d.label,120).trim(),
  color:isHex(d.color)?normColor(d.color):'#ef4444',
  style:d.style==='dashed'||d.dashed===true?'dashed':'solid',
  route:['curved','straight','orthogonal'].includes(d.route)?d.route:'curved',
  chapter:bStr(d.chapter,40).trim()
 }}
}
function bParseTags(v){
 const arr=Array.isArray(v)?v:String(v||'').split(',')
 const seen=new Set(),out=[]
 for(const item of arr){
  const t=bStr(String(item||'').trim(),40)
  if(t&&!seen.has(t)){seen.add(t);out.push(t)}
 }
 return out.slice(0,12)
}
function bTagsOf(d){
 if(!d)return []
 if(Array.isArray(d.tags))return d.tags.filter(Boolean)
 return bParseTags(d.chapter)
}
function boardChaptersOf(b){
 const set=new Set()
 for(const n of b.nodes)for(const t of bTagsOf(n.data))set.add(t)
 for(const e of b.edges)for(const t of bTagsOf(e.data))set.add(t)
 return [...set].sort(cmpChapter)
}
function normalizeBoard(raw){
 const out=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}
 const seen=new Set()
 const nodes=(Array.isArray(out.nodes)?out.nodes:[]).map(normBoardNode).filter(n=>n&&!seen.has(n.id)&&seen.add(n.id))
 const ids=new Set(nodes.map(n=>n.id))
 const edgeSeen=new Set()
 const edges=(Array.isArray(out.edges)?out.edges:[]).map(e=>normBoardEdge(e,ids)).filter(e=>e&&!edgeSeen.has(e.id)&&edgeSeen.add(e.id))
 const v=out.view&&typeof out.view==='object'?out.view:null
 const view=v&&Number.isFinite(Number(v.x))&&Number.isFinite(Number(v.y))&&Number.isFinite(Number(v.zoom))&&Number(v.zoom)>=B_MIN_ZOOM&&Number(v.zoom)<=B_MAX_ZOOM
  ?{x:Number(v.x),y:Number(v.y),zoom:Number(v.zoom)}:null
 const slides=Array.isArray(out.slides)?out.slides.map(s=>s&&typeof s==='object'?{
  id:typeof s.id==='string'&&s.id?s.id:bId('slide'),
  nodeIds:Array.isArray(s.nodeIds)?s.nodeIds.filter(id=>typeof id==='string'&&ids.has(id)):[],
  slideNote:typeof s.slideNote==='string'?s.slideNote:'',
  presenterNote:typeof s.presenterNote==='string'?s.presenterNote:''
 }:null).filter(Boolean):[]
 const b={
  boardId:typeof out.boardId==='string'&&out.boardId?out.boardId:bId('board'),
  title:bStr(out.title,80).trim()||'Untitled board',
  spotlightEnabled:out.spotlightEnabled!==false,
  chapterFilter:bStr(out.chapterFilter,40).trim()||'All',
  view,nodes,edges,slides
 }
 if(Array.isArray(out.order))b.order=out.order
 if(b.chapterFilter!=='All'&&!boardChaptersOf(b).includes(b.chapterFilter))b.chapterFilter='All'
 return b
}
function loadBoard(){
 try{
  const raw=JSON.parse(localStorage.getItem(BOARD_KEY))
  if(raw&&typeof raw==='object'&&Array.isArray(raw.nodes))return normalizeBoard(raw)
 }catch{}
 return starterBoard()
}

/* ---------- State and DOM ---------- */
let board=loadBoard()
let bReady=false,bSelectedNode=null,bSelectedEdge=null
let bSelectedNodes=new Set(),bSelectedEdges=new Set(),bMarquee=null,bSnap=false
let bDrawSectionMode=false,bDrawSection=null,bStudioPickMode=false
let bPast=[],bFuture=[]
let bConnectMode=false,bConnectSource=null
let bEditingNodeId=null,bEditDraftKind='image'
let bViews=new Map(),bEdgeViews=new Map(),bMiniMap=null
let bz=1,bx=0,by=0,bPan=null,bToastTimer=null

const bCanvas=$id('boardCanvas'),bWorld=$id('boardWorld'),bEdgePaths=$id('boardEdgePaths'),bLabels=$id('boardLabels'),bNodesLayer=$id('boardNodes'),bEmpty=$id('bEmpty')
const bSpotlight=$id('bSpotlight'),bConnectBar=$id('bConnectBar'),bConnectBtn=$id('bConnectBtn'),bZoomPct=$id('bZoomPct'),bMini=$id('bMini'),bMiniSvg=$id('bMiniSvg')
const bEdgeEditor=$id('bEdgeEditor'),bEeLabel=$id('bEeLabel'),bEeDashed=$id('bEeDashed'),bEeChapter=$id('bEeChapter')
const bModal=$id('bModal'),bModalTitle=$id('bModalTitle'),bEditTitle=$id('bEditTitle'),bEditBadge=$id('bEditBadge'),bEditChapter=$id('bEditChapter')
const bEditMedia=$id('bEditMedia'),bEditNotes=$id('bEditNotes'),bEditExpanded=$id('bEditExpanded'),bTitleInput=$id('boardTitle'),bPick=$id('boardPick')

function bNode(id){return board.nodes.find(n=>n.id===id)||null}
function bEdge(id){return board.edges.find(e=>e.id===id)||null}
function boardSave(){
 try{localStorage.setItem(BOARD_KEY,JSON.stringify(board));$id('saved').textContent='✓ Saved locally'}
 catch{$id('saved').textContent='Use Save a copy'}
}
function boardCommit(){
 try{
  bPast.push(JSON.stringify(board))
  if(bPast.length>40)bPast.shift()
  bFuture=[]
 }catch{}
}
function boardUndo(){
 if(!bPast.length){toast('Nothing to undo');return}
 bFuture.push(JSON.stringify(board))
 board=normalizeBoard(JSON.parse(bPast.pop()))
 bSelectedNode=null;bSelectedNodes.clear();bSelectedEdge=null
 hideBoardEdgeEditor();closeQuickPop()
 boardSave();renderAll();toast('Undid')
}
function boardRedo(){
 if(!bFuture.length){toast('Nothing to redo');return}
 bPast.push(JSON.stringify(board))
 board=normalizeBoard(JSON.parse(bFuture.pop()))
 bSelectedNode=null;bSelectedNodes.clear();bSelectedEdge=null
 hideBoardEdgeEditor();closeQuickPop()
 boardSave();renderAll();toast('Redid')
}
function toggleBoardSnap(){
 bSnap=!bSnap
 const btn=$id('bSnapBtn');if(btn)btn.setAttribute('aria-pressed',String(bSnap))
 toast(bSnap?'Snap to grid: On':'Snap to grid: Off')
}
function bSnapVal(v){return bSnap?Math.round(v/22)*22:v}
function boardMoveZ(dir){
 if(!bSelectedNode)return
 const idx=board.nodes.findIndex(n=>n.id===bSelectedNode)
 if(idx<0)return
 boardCommit()
 const [n]=board.nodes.splice(idx,1)
 if(dir==='front')board.nodes.push(n)
 else board.nodes.unshift(n)
 boardSave();renderAll()
}
function boardDuplicateSelected(){
 const ids=bSelectedNodes.size?[...bSelectedNodes]:(bSelectedNode?[bSelectedNode]:[])
 if(!ids.length)return
 boardCommit()
 const newIds=[]
 for(const id of ids){
  const src=bNode(id);if(!src)continue
  const clone=JSON.parse(JSON.stringify(src))
  clone.id=bId('node')
  clone.position.x+=28;clone.position.y+=28
  board.nodes.push(clone)
  newIds.push(clone.id)
 }
 bSelectedNodes=new Set(newIds)
 bSelectedNode=newIds[0]||null
 boardSave();renderAll()
 toast(newIds.length>1?('Duplicated '+newIds.length+' cards'):'Card duplicated')
}
function openBoardSearch(){
 const pop=$id('bSearchPop'),inp=$id('bSearchInput')
 if(!pop||!inp)return
 pop.hidden=false
 renderBoardSearch(inp.value)
 inp.focus();inp.select()
}
function closeBoardSearch(){
 const pop=$id('bSearchPop')
 if(pop)pop.hidden=true
}
function renderBoardSearch(q){
 const wrap=$id('bSearchResults')
 if(!wrap)return
 wrap.replaceChildren()
 const s=String(q||'').trim().toLowerCase()
 const matches=board.nodes.filter(n=>{
  if(!s)return true
  const d=n.data||{}
  const hay=[d.name,d.title,d.badge,d.notes,d.text,...(Array.isArray(d.items)?d.items.map(i=>i.text):[]),...bTagsOf(d)].filter(Boolean).join(' ').toLowerCase()
  return hay.includes(s)
 })
 if(!matches.length){wrap.append(bEl('div','b-search-empty','No matching cards'));return}
 for(const n of matches.slice(0,25)){
  const label=n.type==='character'?(n.data.name||'Untitled'):(n.data.title||'Untitled')
  const btn=bEl('button','b-search-item')
  btn.type='button'
  btn.append(bEl('span','',label),bEl('small','',n.type))
  btn.addEventListener('click',()=>{
   bSelectedNode=n.id;bSelectedNodes=new Set([n.id]);bSelectedEdge=null
   const v=bViews.get(n.id)
   const cw=v?v.w:240,ch=v?v.h:120
   bx=bCanvas.clientWidth/2-(n.position.x+cw/2)*bz
   by=bCanvas.clientHeight/2-(n.position.y+ch/2)*bz
   closeBoardSearch();saveBoardView();renderAll()
  })
  wrap.append(btn)
 }
}
function toast(msg){
 const el=$id('bToast')
 el.textContent=msg;el.hidden=false
 clearTimeout(bToastTimer);bToastTimer=setTimeout(()=>{el.hidden=true},2200)
}

/* ---------- Chapters and spoiler filter ---------- */
function chapterRank(c){
 const m=/^ch(?:apter)?\.?\s*(\d+)/i.exec(c)
 if(m)return [0,parseInt(m[1],10),c.toLowerCase()]
 if(/^end(?:ing)?$/i.test(c))return [2,0,c.toLowerCase()]
 return [1,0,c.toLowerCase()]
}
function cmpChapter(a,b){
 const x=chapterRank(a),y=chapterRank(b)
 return x[0]-y[0]||x[1]-y[1]||(x[2]<y[2]?-1:x[2]>y[2]?1:0)
}
function boardChapters(){return boardChaptersOf(board)}
function chapterVisible(d){
 const f=board.chapterFilter
 if(f==='All')return true
 const tags=typeof d==='string'?bParseTags(d):bTagsOf(d)
 if(!tags.length)return true
 return tags.includes(f)
}
function syncChapterFilter(){
 const list=['All',...boardChapters()]
 if(board.chapterFilter!=='All'&&!list.includes(board.chapterFilter))board.chapterFilter='All'
 const wrap=$id('bFilterBtns')
 wrap.replaceChildren()
 for(const ch of list){
  const btn=bEl('button','b-filter-btn',ch)
  btn.type='button';btn.setAttribute('aria-pressed',String(board.chapterFilter===ch))
  if(ch!=='All'&&Array.isArray(board.blurredTags)&&board.blurredTags.includes(ch))btn.classList.add('b-blurred')
  if(ch!=='All')btn.title='Click to filter · Right-click to blur/unblur spoilers'
  btn.addEventListener('click',()=>{
   if(board.chapterFilter===ch)return
   board.chapterFilter=ch;boardSave();renderAll()
  })
  if(ch!=='All')btn.addEventListener('contextmenu',ev=>{
   ev.preventDefault()
   if(!Array.isArray(board.blurredTags))board.blurredTags=[]
   const i=board.blurredTags.indexOf(ch)
   if(i>=0)board.blurredTags.splice(i,1)
   else board.blurredTags.push(ch)
   boardSave();renderAll()
   toast(i>=0?('Unblurred tag: '+ch):('Blurred tag: '+ch+' (click card to peek)'))
  })
  wrap.append(btn)
 }
 const dl=$id('bChapterList')
 dl.replaceChildren()
 for(const ch of [...new Set([...B_DEFAULT_CHAPTERS,...boardChapters()])].sort(cmpChapter)){
  const o=document.createElement('option');o.value=ch;dl.append(o)
 }
}

/* ---------- Spotlight ---------- */
function updateSpotlightUI(){
 const on=board.spotlightEnabled!==false
 bSpotlight.setAttribute('aria-pressed',String(on))
 $id('bSpotlightText').textContent=on?'Spotlight: On':'Spotlight: Off'
}
function toggleBoardSpotlight(){
 board.spotlightEnabled=board.spotlightEnabled===false
 boardSave();renderAll()
}
function getConnectedSets(nodeId){
 const nodes=new Set([nodeId]),edges=new Set()
 for(const e of board.edges){
  if(e.source===nodeId||e.target===nodeId){edges.add(e.id);nodes.add(e.source);nodes.add(e.target)}
 }
 return {nodes,edges}
}

/* ---------- Card markup ---------- */
function badgeClass(badge){
 const b=String(badge||'').toLowerCase()
 if(b.includes('suspect')||b.includes('traitor')||b.includes('boss')||b.includes('enemy')||b.includes('villain'))return 'red'
 if(b.includes('mastermind')||b.includes('unknown')||b.includes('theory'))return 'amber'
 if(b.includes('alive')||b.includes('ally'))return 'green'
 if(b.includes('deceased')||b.includes('dead')||b.includes('neutral'))return 'slate'
 return ''
}
function cardHTML(node){
 const d=node.data
 if(node.type==='character'){
  const img=d.imageUrl||bAvatarForName(d.name)
  const expanded=d.expanded!==false
  const fitCls=d.imageFit==='square'?' b-fit-square':' b-fit-fit'
  return '<div class="b-card">'
   +'<div class="b-char-media'+fitCls+'"><img src="'+bEsc(img)+'" alt="" draggable="false">'
   +(d.chapter?'<span class="b-chip-top">'+bEsc(d.chapter)+'</span>':'')
   +'<button type="button" class="b-edit-btn" data-action="edit" title="Edit media & tag" aria-label="Edit card">'+B_PENCIL+'</button></div>'
   +'<div class="b-char-body">'
   +'<div class="b-title-row"><h4 class="b-title" data-inline="name" title="Double-click to edit">'+bEsc(d.name)+'</h4>'
   +(d.badge?'<span class="b-badge '+badgeClass(d.badge)+'" data-inline="badge" title="Double-click to edit">'+bEsc(d.badge)+'</span>':'')
   +'</div>'
   +(expanded?'<div class="b-notes" data-inline="notes" title="Double-click to edit (Ctrl+B/I/U/H)">'+bSanitizeHtml(d.notes||'Double-click to add notes…')+'</div>':'')
   +'<button type="button" class="b-toggle" data-action="toggle-expand" aria-expanded="'+expanded+'">'+(expanded?'Hide notes ▴':'Show lore notes ▾')+'</button>'
   +'</div></div>'
   +'<div class="b-connect-handle" data-action="start-connect" title="Connect to another card">+</div>'
 }
 if(node.type==='media'){
  const info=d.kind==='youtube'?ytInfo(d.url):null
  const fitCls=d.imageFit==='square'?' b-fit-square':' b-fit-fit'
  let box
  if(d.kind==='youtube'&&info){
   if(location.protocol==='file:'){
    const watch='https://www.youtube.com/watch?v='+encodeURIComponent(info.id)+(info.start?'&t='+info.start:'')
    const thumb='https://img.youtube.com/vi/'+encodeURIComponent(info.id)+'/hqdefault.jpg'
    box='<a href="'+bEsc(watch)+'" target="_blank" rel="noopener noreferrer" title="Open on YouTube (embeds require http://)" style="position:relative;display:block;width:100%;height:100%">'
     +'<img src="'+bEsc(thumb)+'" alt="" style="width:100%;height:100%;object-fit:cover;display:block">'
     +'<span class="b-playcircle" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);margin:0;background:rgba(15,23,42,.72)">'+B_PLAY+'</span>'
     +'</a>'
   }else{
    const src='https://www.youtube.com/embed/'+encodeURIComponent(info.id)+(info.start?'?start='+info.start:'')
    box='<iframe src="'+bEsc(src)+'" title="YouTube video" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>'
   }
  }else if(d.kind==='image'&&d.url){
   box='<img src="'+bEsc(d.url)+'" alt="" draggable="false">'
  }else{
   box='<div class="b-media-placeholder"><div class="b-playcircle">'+B_PLAY+'</div><span>'+(d.kind==='youtube'?'Click Media in toolbar to link video':'Click Media in toolbar to add image')+'</span></div>'
  }
  return '<div class="b-card">'
   +'<div class="b-media-head">'
   +'<div class="b-media-tag"><span class="b-dot '+(d.kind==='image'?'sky':'rose')+'"></span>'+(d.kind==='image'?'Image':'Media clip')+'</div>'
   +'<div class="b-media-head-right">'
   +(d.chapter?'<span class="b-media-chapter">'+bEsc(d.chapter)+'</span>':'')
   +'<button type="button" class="b-edit-btn" data-action="edit" title="Edit media & tag" aria-label="Edit card">'+B_PENCIL+'</button>'
   +'</div></div>'
   +'<div class="b-media-box'+fitCls+'">'+box+'</div>'
   +'<div class="b-media-body">'
   +'<h4 class="b-title" data-inline="title" title="Double-click to edit">'+bEsc(d.title||'Untitled media')+'</h4>'
   +'<div class="b-media-notes" data-inline="notes" title="Double-click to add details (Ctrl+B/I/U/H)">'+bSanitizeHtml(d.notes||'Double-click to add details…')+'</div>'
   +'</div></div>'
   +'<div class="b-connect-handle" data-action="start-connect" title="Connect to another card">+</div>'
 }
 if(node.type==='note'){
  return '<div class="b-card">'
   +'<div class="b-note-head"><span class="b-note-badge" data-inline="badge" title="Double-click to edit">'+bEsc(d.badge||'Note')+'</span>'
   +'<div class="b-note-head-right">'
   +(d.chapter?'<span class="b-note-chapter">'+bEsc(d.chapter)+'</span>':'')
   +'<button type="button" class="b-edit-btn" data-action="edit" title="Edit tag" aria-label="Edit card">'+B_PENCIL+'</button>'
   +'</div></div>'
   +'<h4 class="b-note-title" data-inline="title" title="Double-click to edit">'+bEsc(d.title||'New Note')+'</h4>'
   +'<div class="b-note-text" data-inline="text" title="Double-click to edit (Ctrl+B/I/U)">'+bSanitizeHtml(d.text||'Double-click to write…')+'</div>'
   +'</div>'
   +'<div class="b-connect-handle" data-action="start-connect" title="Connect to another card">+</div>'
 }
 if(node.type==='todo'){
  const items=Array.isArray(d.items)?d.items:[]
  const doneCount=items.filter(i=>i.done).length
  const listHtml=items.map(it=>
   '<li class="b-todo-item'+(it.done?' done':'')+'" data-item-id="'+bEsc(it.id)+'">'
   +'<input type="checkbox"'+(it.done?' checked':'')+' data-action="todo-toggle" aria-label="Toggle item">'
   +'<span class="b-todo-text" data-action="todo-edit" title="Double-click to edit">'+bEsc(it.text)+'</span>'
   +'<button type="button" class="b-todo-del" data-action="todo-del" title="Remove item" aria-label="Remove item">×</button>'
   +'</li>'
  ).join('')
  return '<div class="b-card">'
   +'<div class="b-todo-head">'
   +'<h4 class="b-todo-title" data-inline="title" title="Double-click to edit">'+bEsc(d.title||'Checklist')+'</h4>'
   +'<span class="b-todo-prog">'+doneCount+'/'+items.length+'</span>'
   +'</div>'
   +'<ul class="b-todo-list">'+listHtml+'</ul>'
   +'<input type="text" class="b-todo-add" data-action="todo-add" placeholder="+ Add item (Enter)" maxlength="200" autocomplete="off">'
   +'</div>'
   +'<div class="b-connect-handle" data-action="start-connect" title="Connect to another card">+</div>'
 }
 if(node.type==='text'){
  return '<div class="b-card"><div class="b-free-text" data-inline="text" title="Double-click to edit (Ctrl+B/I/U/H)">'+bSanitizeHtml(d.text||'Text')+'</div></div>'
   +'<div class="b-connect-handle" data-action="start-connect" title="Connect to another card">+</div>'
 }
 if(node.type==='stamp'){
  const k=d.kind||'star'
  if(k==='tape')return '<div class="b-stamp-tape"></div>'
  const map={
   star:'<svg class="b-stamp-svg" viewBox="0 0 24 24" fill="'+(d.color||'#fbbf24')+'"><path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"/></svg>',
   heart:'<svg class="b-stamp-svg" viewBox="0 0 24 24" fill="'+(d.color||'#fb7185')+'"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
   sparkle:'<svg class="b-stamp-svg" viewBox="0 0 24 24" fill="'+(d.color||'#a78bfa')+'"><path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z"/></svg>',
   pin:'<svg class="b-stamp-svg" viewBox="0 0 24 24" fill="'+(d.color||'#ef4444')+'"><circle cx="12" cy="8" r="5"/><path d="M12 13v9" stroke="#475569" stroke-width="2.5" stroke-linecap="round"/></svg>',
   alert:'<svg class="b-stamp-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="'+(d.color||'#f59e0b')+'"/><path d="M12 7v6m0 4h.01" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>',
   check:'<svg class="b-stamp-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="'+(d.color||'#10b981')+'"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
   crown:'<svg class="b-stamp-svg" viewBox="0 0 24 24" fill="'+(d.color||'#f59e0b')+'"><path d="M3 18h18l-1.5-10-4.5 4L12 5l-3 7-4.5-4L3 18z"/></svg>'
  }
  return map[k]||map.star
 }
 return '<div class="b-section"><div class="b-section-label"><span class="b-dot"></span><span data-inline="title" title="Double-click to rename">'+bEsc(d.title||'Section')+'</span></div>'
  +'<div class="b-section-resize b-sec-r-n" data-action="resize-section" data-dir="n" title="Drag to resize top"></div>'
  +'<div class="b-section-resize b-sec-r-e" data-action="resize-section" data-dir="e" title="Drag to resize right"></div>'
  +'<div class="b-section-resize b-sec-r-s" data-action="resize-section" data-dir="s" title="Drag to resize bottom"></div>'
  +'<div class="b-section-resize b-sec-r-w" data-action="resize-section" data-dir="w" title="Drag to resize left"></div>'
  +'<div class="b-section-resize b-sec-r-nw" data-action="resize-section" data-dir="nw" title="Drag to resize corner"></div>'
  +'<div class="b-section-resize b-sec-r-ne" data-action="resize-section" data-dir="ne" title="Drag to resize corner"></div>'
  +'<div class="b-section-resize b-sec-r-se" data-action="resize-section" data-dir="se" title="Drag to resize corner"></div>'
  +'<div class="b-section-resize b-sec-r-sw" data-action="resize-section" data-dir="sw" title="Drag to resize corner"></div></div>'
}

/* ---------- Drawing cards ---------- */
function renderNodes(){
 bNodesLayer.replaceChildren();bViews.clear()
 const connected=(board.spotlightEnabled!==false&&bSelectedNode)?getConnectedSets(bSelectedNode):null
 for(const node of board.nodes){
  const el=bEl('div','bnode bnode-'+node.type+(node.type==='note'&&node.data.color?' b-color-'+node.data.color:'')+(node.type==='section'&&node.data.locked?' b-locked':'')+(node.data.revealOnPresent?' b-reveal-on-present':''))
  el.dataset.id=node.id
  el.style.left=node.position.x+'px';el.style.top=node.position.y+'px'
  if(node.type==='section'){el.style.width=node.data.width+'px';el.style.height=node.data.height+'px'}
 else if(node.data.width){const card=el.querySelector('.b-card');if(card)card.style.width=node.data.width+'px'}
  const hidden=!chapterVisible(node.data)
  const blurred=node.type!=='section'&&Array.isArray(board.blurredTags)&&bTagsOf(node.data).some(t=>board.blurredTags.includes(t))
  const dimmed=!!connected&&node.type!=='section'&&!connected.nodes.has(node.id)
  const selected=node.id===bSelectedNode||bSelectedNodes.has(node.id)
  if(selected)el.classList.add('selected')
  if(dimmed)el.classList.add('dimmed')
  if(hidden)el.classList.add('spoiler-hidden')
  if(blurred){
   el.classList.add('b-spoiler-blur')
   el.addEventListener('click',()=>{if(el.classList.contains('b-spoiler-blur'))el.classList.toggle('b-revealed')})
  }
  el.innerHTML=cardHTML(node)
  if(node.type==='character'){
   const img=el.querySelector('.b-char-media img')
   if(img)img.addEventListener('error',()=>{img.src=bAvatarForName(node.data.name)},{once:true})
  }else if(node.type==='media'&&node.data.kind==='image'&&node.data.url){
   const img=el.querySelector('.b-media-box>img')
   if(img)img.addEventListener('error',()=>{
    const box=el.querySelector('.b-media-box')
    if(box)box.innerHTML='<div class="b-media-placeholder"><span>Image could not load</span></div>'
   },{once:true})
  }
  attachBoardNodeEvents(el,node)
  if(node.type==='todo'){
  for(const cb of el.querySelectorAll('input[data-action="todo-toggle"]')){
   cb.addEventListener('change',()=>{
    const iid=cb.closest('.b-todo-item')?.dataset.itemId
    const item=(node.data.items||[]).find(i=>i.id===iid)
    if(!item)return
    boardCommit();item.done=cb.checked;boardSave();renderAll()
   })
  }
  for(const del of el.querySelectorAll('button[data-action="todo-del"]')){
   del.addEventListener('click',ev=>{
    ev.stopPropagation()
    const iid=del.closest('.b-todo-item')?.dataset.itemId
    boardCommit()
    node.data.items=(node.data.items||[]).filter(i=>i.id!==iid)
    boardSave();renderAll()
   })
  }
  const addInp=el.querySelector('input[data-action="todo-add"]')
  if(addInp){
   addInp.addEventListener('keydown',ev=>{
    ev.stopPropagation()
    if(ev.key==='Enter'){
     ev.preventDefault()
     const txt=addInp.value.trim();if(!txt)return
     boardCommit()
     if(!Array.isArray(node.data.items))node.data.items=[]
     node.data.items.push({id:bId('t'),text:txt,done:false})
     boardSave();renderAll()
     const fresh=bViews.get(node.id)?.el?.querySelector('input[data-action="todo-add"]')
     if(fresh)fresh.focus()
    }
   })
  }
 }
 if(node.type!=='section'){
  const rx=bEl('div','b-card-resize-x')
  rx.dataset.action='resize-width';rx.title='Drag to resize width'
  el.append(rx)
 }
 bNodesLayer.append(el)
  bViews.set(node.id,{el,w:0,h:0})
 }
 for(const node of board.nodes){
  const v=bViews.get(node.id)
  v.w=v.el.offsetWidth;v.h=v.el.offsetHeight
 }
 bEmpty.hidden=board.nodes.length>0
}

function attachBoardNodeEvents(el,node){
 el.addEventListener('pointerdown',e=>{
  if(!bReady||bPresIdx>=0||e.button>1)return
  if(e.target.closest&&e.target.closest('[contenteditable="true"]'))return
  const actionEl=e.target.closest?e.target.closest('[data-action]'):null
  const action=actionEl?actionEl.dataset.action:null
  if(action==='edit'){
   e.stopPropagation()
   bSelectedNode=node.id;bSelectedEdge=null
   renderAll()
   const fresh=bViews.get(node.id)?.el
   if(node.type==='note'){
    const noteEl=fresh?.querySelector('[data-inline="text"]')
    if(noteEl)startInlineEdit(noteEl,node,'text')
   }else if(node.type==='section'){
    const titleEl=fresh?.querySelector('[data-inline="title"]')
    if(titleEl)startInlineEdit(titleEl,node,'title')
   }else{
    openQuickPop('media')
   }
   return
  }
  if(action==='toggle-expand'){
   e.stopPropagation()
   node.data.expanded=node.data.expanded===false
   boardSave();renderAll();return
  }
  if(action==='todo-toggle'||action==='todo-add'||action==='todo-del'){e.stopPropagation();return}
  if(action==='start-connect'){e.stopPropagation();startBoardConnect(node.id);return}
  if(action==='resize-width'){
   e.stopPropagation()
   bSelectedNode=node.id;bSelectedNodes=new Set([node.id]);bSelectedEdge=null
   const card=el.querySelector('.b-card')
   const startX=e.clientX,origW=(card?card.offsetWidth:250)
   try{actionEl.setPointerCapture(e.pointerId)}catch{}
   const minW=node.type==='text'?80:190,maxW=node.type==='text'?1200:720
   const onMove=ev=>{
    const nw=Math.max(minW,Math.min(maxW,Math.round(origW+(ev.clientX-startX)/bz)))
    node.data.width=nw
    if(card)card.style.width=nw+'px'
    const v=bViews.get(node.id);if(v)v.w=el.offsetWidth
    renderBoardEdges();updateMini();positionNodeTools()
   }
   const onUp=()=>{
    actionEl.removeEventListener('pointermove',onMove);actionEl.removeEventListener('pointerup',onUp);actionEl.removeEventListener('pointercancel',onUp);actionEl.removeEventListener('lostpointercapture',onUp)
    try{actionEl.releasePointerCapture(e.pointerId)}catch{}
    boardCommit();boardSave();renderAll()
   }
   actionEl.addEventListener('pointermove',onMove);actionEl.addEventListener('pointerup',onUp);actionEl.addEventListener('pointercancel',onUp);actionEl.addEventListener('lostpointercapture',onUp)
   return
  }
  if(action==='resize-section'){
   if(node.data.locked)return
   e.stopPropagation()
   bSelectedNode=node.id;bSelectedNodes=new Set([node.id]);bSelectedEdge=null
   const dir=actionEl.dataset.dir||'se'
   const startX=e.clientX,startY=e.clientY
   const origX=node.position.x,origY=node.position.y
   const origW=node.data.width||600,origH=node.data.height||400
   el.classList.add('dragging')
   try{actionEl.setPointerCapture(e.pointerId)}catch{}
   const onMove=ev=>{
    const dx=(ev.clientX-startX)/bz,dy=(ev.clientY-startY)/bz
    let nx=origX,ny=origY,nw=origW,nh=origH
    if(dir.includes('e'))nw=Math.max(180,Math.min(4000,Math.round(origW+dx)))
    if(dir.includes('s'))nh=Math.max(140,Math.min(4000,Math.round(origH+dy)))
    if(dir.includes('w')){
     nw=Math.max(180,Math.min(4000,Math.round(origW-dx)))
     nx=Math.round(origX+(origW-nw))
    }
    if(dir.includes('n')){
     nh=Math.max(140,Math.min(4000,Math.round(origH-dy)))
     ny=Math.round(origY+(origH-nh))
    }
    node.position.x=nx;node.position.y=ny
    node.data.width=nw;node.data.height=nh
    el.style.left=nx+'px';el.style.top=ny+'px'
    el.style.width=nw+'px';el.style.height=nh+'px'
    const v=bViews.get(node.id);if(v){v.w=nw;v.h=nh}
    updateMini();positionNodeTools()
   }
   const onUp=()=>{
    actionEl.removeEventListener('pointermove',onMove);actionEl.removeEventListener('pointerup',onUp);actionEl.removeEventListener('pointercancel',onUp)
    el.classList.remove('dragging')
    boardCommit();boardSave();renderAll()
   }
   actionEl.addEventListener('pointermove',onMove);actionEl.addEventListener('pointerup',onUp);actionEl.addEventListener('pointercancel',onUp)
   return
  }
  if(bStudioPickMode&&!$id('bStudio').hidden&&node.type!=='section'){
   e.stopPropagation();e.preventDefault()
   const slides=bEnsureSlides()
   if(!slides.length){slides.push({id:bId('slide'),nodeIds:[],slideNote:'',presenterNote:''});bStudioIdx=0}
   const cur=slides[bStudioIdx]||(slides[0])
   if(!Array.isArray(cur.nodeIds))cur.nodeIds=[]
   const i=cur.nodeIds.indexOf(node.id)
   if(i>=0)cur.nodeIds.splice(i,1)
   else cur.nodeIds.push(node.id)
   boardSave();renderBoardStudio()
   return
  }
  if(bConnectMode&&node.type!=='section'){
   e.stopPropagation()
   if(!bConnectSource){bConnectSource=node.id;updateConnectBanner()}
   else if(bConnectSource!==node.id){createBoardEdge(bConnectSource,node.id);stopBoardConnect()}
   return
  }
  e.stopPropagation()
  hideBoardEdgeEditor();closeQuickPop()
  if(e.shiftKey){
   if(bSelectedNodes.has(node.id))bSelectedNodes.delete(node.id)
   else bSelectedNodes.add(node.id)
   bSelectedNode=bSelectedNodes.size?[...bSelectedNodes][bSelectedNodes.size-1]:null
   bSelectedEdge=null
   for(const v of bViews.values())v.el.classList.toggle('selected',bSelectedNodes.has(v.el.dataset.id))
   syncNodeTools();renderBoardEdges()
   return
  }
  if(!bSelectedNodes.has(node.id)){bSelectedNodes=new Set([node.id])}
  bSelectedNode=node.id;bSelectedEdge=null
  if(node.type==='section'&&node.data.locked){
   for(const v of bViews.values())v.el.classList.toggle('selected',bSelectedNodes.has(v.el.dataset.id))
   syncNodeTools();renderBoardEdges()
   bPan={x:e.clientX-bx,y:e.clientY-by}
   bCanvas.classList.add('panning')
   try{bCanvas.setPointerCapture(e.pointerId)}catch{}
   return
  }
  // Collect all nodes to move: selected nodes + any nodes inside dragged sections
  const dragIds=new Set(bSelectedNodes)
  for(const id of [...dragIds]){
   const sn=bNode(id)
   if(sn&&sn.type==='section'&&!sn.data.locked){
    const sx=sn.position.x,sy=sn.position.y,sw=sn.data.width||600,sh=sn.data.height||400
    for(const other of board.nodes){
     if(other.id===sn.id||other.type==='section')continue
     const ov=bViews.get(other.id)
     const ox=other.position.x+(ov?ov.w:240)/2
     const oy=other.position.y+(ov?ov.h:120)/2
     if(ox>=sx&&ox<=sx+sw&&oy>=sy&&oy<=sy+sh)dragIds.add(other.id)
    }
   }
  }
  const origPositions=[]
  for(const id of dragIds){
   const n=bNode(id)
   if(n&&!(n.type==='section'&&n.data.locked))origPositions.push({n,x:n.position.x,y:n.position.y,el:bViews.get(id)?.el})
  }
  const startX=e.clientX,startY=e.clientY
  let moved=false,captured=false
  el.classList.add('dragging')
  const onMove=ev=>{
   const dx=(ev.clientX-startX)/bz,dy=(ev.clientY-startY)/bz
   if(Math.abs(dx)>2||Math.abs(dy)>2){
    if(!moved)boardCommit()
    moved=true
    if(!captured){captured=true;try{el.setPointerCapture(ev.pointerId)}catch{}}
   }
   if(!moved)return
   for(const item of origPositions){
    item.n.position.x=bSnapVal(item.x+dx);item.n.position.y=bSnapVal(item.y+dy)
    if(item.el){item.el.style.left=item.n.position.x+'px';item.el.style.top=item.n.position.y+'px'}
   }
   renderBoardEdges();updateMini();positionNodeTools()
  }
  const onUp=()=>{
   el.removeEventListener('pointermove',onMove);el.removeEventListener('pointerup',onUp);el.removeEventListener('pointercancel',onUp)
   el.classList.remove('dragging')
   if(moved){boardSave();renderAll()}
   else{
    for(const v of bViews.values())v.el.classList.toggle('selected',bSelectedNodes.has(v.el.dataset.id))
    syncNodeTools()
    renderBoardEdges()
   }
  }
  el.addEventListener('pointermove',onMove);el.addEventListener('pointerup',onUp);el.addEventListener('pointercancel',onUp)
 })
 el.addEventListener('dblclick',e=>{
  if(bPresIdx>=0||bConnectMode)return
  const todoEl=e.target.closest?e.target.closest('[data-action="todo-edit"]'):null
  if(todoEl&&node.type==='todo'){
   e.stopPropagation()
   const li=todoEl.closest('.b-todo-item'),iid=li?.dataset.itemId
   const item=(node.data.items||[]).find(i=>i.id===iid)
   if(!item)return
   todoEl.setAttribute('contenteditable','true')
   todoEl.classList.add('b-inline-editing')
   todoEl.focus()
   const finish=save=>{
    todoEl.removeAttribute('contenteditable')
    todoEl.classList.remove('b-inline-editing')
    todoEl.onblur=null;todoEl.onkeydown=null
    if(save){
     const txt=todoEl.textContent.replace(/\s+/g,' ').trim()
     if(txt){boardCommit();item.text=txt;boardSave()}
    }
    renderAll()
   }
   todoEl.onblur=()=>finish(true)
   todoEl.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();finish(true)}else if(ev.key==='Escape'){ev.preventDefault();finish(false)}}
   return
  }
  const inlineEl=e.target.closest?e.target.closest('[data-inline]'):null
  if(inlineEl){
   e.stopPropagation()
   startInlineEdit(inlineEl,node,inlineEl.dataset.inline)
   return
  }
  e.stopPropagation()
  bSelectedNode=node.id;bSelectedEdge=null
  renderAll()
 })
}

function startInlineEdit(target,node,field){
 if(target.isContentEditable)return
 const orig=String(node.data[field]||'')
 const single=field==='name'||field==='title'||field==='badge'
 const rich=field==='text'||field==='notes'
 if(rich)target.innerHTML=bSanitizeHtml(orig)
 else target.textContent=orig
 target.setAttribute('contenteditable','true')
 target.classList.add('b-inline-editing')
 if(rich){
  const fmt=$id('bNtFmt')
  if(fmt){fmt.hidden=false;positionNodeTools()}
 }
 target.focus()
 try{
  const range=document.createRange();range.selectNodeContents(target)
  const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range)
 }catch{}
 let done=false
 const finish=save=>{
  if(done)return;done=true
  if(rich){const fmt=$id('bNtFmt');if(fmt)fmt.hidden=true}
  target.removeAttribute('contenteditable')
  target.classList.remove('b-inline-editing')
  target.removeEventListener('blur',onBlur)
  target.removeEventListener('keydown',onKey)
  if(save){
   const val=single?target.textContent.replace(/\s+/g,' ').trim():rich?bSanitizeHtml(target.innerHTML):target.innerText.replace(/\r/g,'')
   node.data[field]=field==='name'?(val||'Untitled'):field==='title'?(val||(node.type==='section'?'Section':'Untitled')):val
   boardSave()
  }
  renderAll()
 }
 const onBlur=()=>finish(true)
 const onKey=ev=>{
  if(ev.key==='Escape'){ev.preventDefault();finish(false)}
  else if(single&&ev.key==='Enter'){ev.preventDefault();finish(true)}
  else if(rich&&(ev.ctrlKey||ev.metaKey)){
   const lk=ev.key.toLowerCase()
   if(lk==='b'){ev.preventDefault();document.execCommand('bold')}
   else if(lk==='i'){ev.preventDefault();document.execCommand('italic')}
   else if(lk==='u'){ev.preventDefault();document.execCommand('underline')}
   else if(lk==='h'){
    ev.preventDefault()
    const sel=window.getSelection()
    if(!sel||!sel.rangeCount||sel.isCollapsed)return
    const parent=sel.anchorNode?.parentElement?.closest?.('mark')
    if(parent){
     const txt=document.createTextNode(parent.textContent)
     parent.replaceWith(txt)
    }else{
     const r=sel.getRangeAt(0)
     const mark=document.createElement('mark')
     try{r.surroundContents(mark)}catch{document.execCommand('hiliteColor',false,'#fef08a')}
    }
   }
  }
 }
 target.addEventListener('blur',onBlur)
 target.addEventListener('keydown',onKey)
}

/* ---------- Curved Bezier strings ---------- */
function svgNode(tag){return document.createElementNS('http://www.w3.org/2000/svg',tag)}
function nodeBox(nodeId){
 const v=bViews.get(nodeId),node=bNode(nodeId)
 if(!v||!node)return null
 const w=v.w||240,h=v.h||120
 return {x:node.position.x,y:node.position.y,w,h,cx:node.position.x+w/2,cy:node.position.y+h/2}
}
function computeEdgeGeometry(src,tgt,route='curved'){
 const adx=tgt.cx-src.cx,ady=tgt.cy-src.cy
 const vertical=Math.abs(ady)>Math.abs(adx)
 let x1,y1,x2,y2
 if(vertical){
  const down=ady>=0
  x1=src.cx;y1=down?src.y+src.h:src.y
  x2=tgt.cx;y2=down?tgt.y:tgt.y+tgt.h
  if(route==='straight')return {d:'M '+bR2(x1)+' '+bR2(y1)+' L '+bR2(x2)+' '+bR2(y2),mx:(x1+x2)/2,my:(y1+y2)/2}
  if(route==='orthogonal'){
   const midY=(y1+y2)/2
   return {d:'M '+bR2(x1)+' '+bR2(y1)+' L '+bR2(x1)+' '+bR2(midY)+' L '+bR2(x2)+' '+bR2(midY)+' L '+bR2(x2)+' '+bR2(y2),mx:(x1+x2)/2,my:midY}
  }
  const dy=Math.max(50,Math.abs(y2-y1)*.5)
  const cx1=x1,cy1=down?y1+dy:y1-dy
  const cx2=x2,cy2=down?y2-dy:y2+dy
  const mx=.125*x1+.375*cx1+.375*cx2+.125*x2
  const my=.125*y1+.375*cy1+.375*cy2+.125*y2
  return {d:'M '+bR2(x1)+' '+bR2(y1)+' C '+bR2(cx1)+' '+bR2(cy1)+', '+bR2(cx2)+' '+bR2(cy2)+', '+bR2(x2)+' '+bR2(y2),mx,my}
 }
 const right=adx>=0
 x1=right?src.x+src.w:src.x;y1=src.cy
 x2=right?tgt.x:tgt.x+tgt.w;y2=tgt.cy
 if(route==='straight')return {d:'M '+bR2(x1)+' '+bR2(y1)+' L '+bR2(x2)+' '+bR2(y2),mx:(x1+x2)/2,my:(y1+y2)/2}
 if(route==='orthogonal'){
  const midX=(x1+x2)/2
  return {d:'M '+bR2(x1)+' '+bR2(y1)+' L '+bR2(midX)+' '+bR2(y1)+' L '+bR2(midX)+' '+bR2(y2)+' L '+bR2(x2)+' '+bR2(y2),mx:midX,my:(y1+y2)/2}
 }
 const dx=Math.max(60,Math.abs(x2-x1)*.5)
 const cx1=right?x1+dx:x1-dx,cy1=y1
 const cx2=right?x2-dx:x2+dx,cy2=y2
 const mx=.125*x1+.375*cx1+.375*cx2+.125*x2
 const my=.125*y1+.375*cy1+.375*cy2+.125*y2
 return {d:'M '+bR2(x1)+' '+bR2(y1)+' C '+bR2(cx1)+' '+bR2(cy1)+', '+bR2(cx2)+' '+bR2(cy2)+', '+bR2(x2)+' '+bR2(y2),mx,my}
}
function renderBoardEdges(){
 bEdgePaths.replaceChildren();bLabels.replaceChildren();bEdgeViews.clear()
 const connected=(board.spotlightEnabled!==false&&bSelectedNode)?getConnectedSets(bSelectedNode):null
 const nodeHidden=new Set()
 for(const n of board.nodes)if(!chapterVisible(n.data))nodeHidden.add(n.id)
 for(const edge of board.edges){
  const src=nodeBox(edge.source),tgt=nodeBox(edge.target)
  if(!src||!tgt)continue
  const geo=computeEdgeGeometry(src,tgt,edge.data.route||'curved')
  const selected=edge.id===bSelectedEdge||bSelectedEdges.has(edge.id)
  const hidden=!chapterVisible(edge.data)||nodeHidden.has(edge.source)||nodeHidden.has(edge.target)
  const dimmed=!!connected&&!connected.edges.has(edge.id)
  const g=svgNode('g')
  g.setAttribute('class','b-edge-group'+(selected?' selected':'')+(dimmed?' dimmed':'')+(hidden?' spoiler-hidden':''))
  const path=svgNode('path')
  path.setAttribute('d',geo.d);path.setAttribute('class','b-edge-path')
  path.setAttribute('stroke',edge.data.color||'#ef4444')
  if(edge.data.style==='dashed')path.setAttribute('stroke-dasharray','7 6')
  const hit=svgNode('path')
  hit.setAttribute('d',geo.d);hit.setAttribute('class','b-edge-hit')
  hit.addEventListener('pointerdown',ev=>ev.stopPropagation())
  hit.addEventListener('click',ev=>{ev.stopPropagation();openBoardEdgeEditor(edge.id,ev.clientX,ev.clientY,ev.shiftKey||ev.ctrlKey||ev.metaKey)})
  g.append(path,hit)
  bEdgePaths.append(g)
  let pill=null
  if(edge.data.label||selected){
   pill=bEl('button','b-edge-label',edge.data.label||'Edit label')
   pill.type='button'
   pill.style.left=geo.mx+'px';pill.style.top=geo.my+'px'
   pill.style.color=edge.data.color||'#ef4444'
   pill.style.borderColor=selected?(edge.data.color||'#ef4444'):'#e2e8f0'
   if(dimmed)pill.classList.add('dimmed')
   if(hidden)pill.classList.add('spoiler-hidden')
   pill.title='Click to edit connection'
   pill.addEventListener('pointerdown',ev=>ev.stopPropagation())
   pill.addEventListener('click',ev=>{ev.stopPropagation();openBoardEdgeEditor(edge.id,ev.clientX,ev.clientY,ev.shiftKey||ev.ctrlKey||ev.metaKey)})
   bLabels.append(pill)
  }
  bEdgeViews.set(edge.id,{g,path,hit,pill})
 }
}

/* ---------- Camera, minimap and render ---------- */
function screenToWorld(clientX,clientY){
 const r=bCanvas.getBoundingClientRect()
 return {x:(clientX-r.left-bx)/bz,y:(clientY-r.top-by)/bz}
}
function positionNodeTools(){
 const bar=$id('bNodeTools')
 if(!bar||!bSelectedNode)return
 const v=bViews.get(bSelectedNode)
 if(!v||!v.el)return
 bar.hidden=false
 bar.style.transform='none'
 const nr=v.el.getBoundingClientRect()
 const br=bar.getBoundingClientRect()
 const left=Math.max(12,Math.min(innerWidth-br.width-12,nr.left+nr.width/2-br.width/2))
 let top=nr.top-br.height-8
 if(top<74){
  const below=nr.bottom+8
  top=below+br.height<=innerHeight-12?below:Math.max(74,Math.min(innerHeight-br.height-12,nr.top+8))
 }
 bar.style.left=Math.round(left)+'px'
 bar.style.top=Math.round(top)+'px'
}
function applyBCamera(){
 bWorld.style.transform='translate('+bx+'px,'+by+'px) scale('+bz+')'
 const a=Math.max(0,Math.min(1,(bz-.32)/.35))
 bCanvas.style.backgroundImage=a>0.02?'radial-gradient(rgba(221,221,232,'+bR2(a)+') .85px,transparent 1px)':'none'
 bZoomPct.textContent=Math.round(bz*100)+'%'
 updateMiniViewport()
 positionNodeTools()
}
function saveBoardView(){
 board.view={x:bR2(bx),y:bR2(by),zoom:bR2(bz)}
 boardSave()
}
function boardZoomBy(f,px,py){
 if(px==null){px=bCanvas.clientWidth/2;py=bCanvas.clientHeight/2}
 const k=Math.min(B_MAX_ZOOM,Math.max(B_MIN_ZOOM,bz*f))/bz
 if(k===1)return
 bx=px+(bx-px)*k;by=py+(by-py)*k;bz*=k
 applyBCamera();saveBoardView()
}
function boardZoomReset(){
 const px=bCanvas.clientWidth/2,py=bCanvas.clientHeight/2,k=1/bz
 bx=px+(bx-px)*k;by=py+(by-py)*k;bz=1
 applyBCamera();saveBoardView()
}
function boardBounds(pad=0){
 let l=Infinity,t=Infinity,r=-Infinity,bm=-Infinity
 for(const n of board.nodes){
  const v=bViews.get(n.id)
  if(!v)continue
  l=Math.min(l,n.position.x);t=Math.min(t,n.position.y)
  r=Math.max(r,n.position.x+v.w);bm=Math.max(bm,n.position.y+v.h)
 }
 if(!Number.isFinite(l))return null
 return {l:l-pad,t:t-pad,r:r+pad,b:bm+pad}
}
function boardFit(){
 const b=boardBounds(60),W=bCanvas.clientWidth,H=bCanvas.clientHeight
 if(!b){bz=1;bx=0;by=0;applyBCamera();return}
 const z=Math.max(B_MIN_ZOOM,Math.min(1,(W-140)/Math.max(1,b.r-b.l),(H-220)/Math.max(1,b.b-b.t)))
 bz=z;bx=W/2-z*(b.l+b.r)/2;by=H/2-z*(b.t+b.b)/2
 applyBCamera();saveBoardView()
}
function drawMini(){
 bMiniSvg.replaceChildren();bMiniMap=null
 const bounds=boardBounds(240)
 if(!bounds)return
 const W=bMiniSvg.clientWidth||162,H=bMiniSvg.clientHeight||98
 if(W<10||H<10)return
 const sw=Math.max(1,bounds.r-bounds.l),sh=Math.max(1,bounds.b-bounds.t)
 const s=Math.min(W/sw,H/sh)
 const ox=(W-sw*s)/2-bounds.l*s,oy=(H-sh*s)/2-bounds.t*s
 bMiniMap={s,ox,oy,W,H}
 for(const n of board.nodes){
  const v=bViews.get(n.id)
  if(!v)continue
  const rect=svgNode('rect')
  rect.setAttribute('class',n.type==='section'?'b-mini-section':'b-mini-node')
  rect.setAttribute('x',bR2(ox+n.position.x*s));rect.setAttribute('y',bR2(oy+n.position.y*s))
  rect.setAttribute('width',Math.max(3,bR2(v.w*s)));rect.setAttribute('height',Math.max(3,bR2(v.h*s)))
  rect.setAttribute('rx',2)
  bMiniSvg.append(rect)
 }
 const view=svgNode('rect')
 view.setAttribute('class','b-mini-view');view.id='bMiniView';view.setAttribute('rx',3)
 bMiniSvg.append(view)
 updateMiniViewport()
}
function updateMini(){
 if(!bReady)return
 drawMini()
}
function updateMiniViewport(){
 const view=$id('bMiniView')
 if(!view||!bMiniMap)return
 const vw=bCanvas.clientWidth/bz,vh=bCanvas.clientHeight/bz
 const wx=-bx/bz,wy=-by/bz
 view.setAttribute('x',bR2(bMiniMap.ox+wx*bMiniMap.s));view.setAttribute('y',bR2(bMiniMap.oy+wy*bMiniMap.s))
 view.setAttribute('width',Math.max(2,bR2(vw*bMiniMap.s)));view.setAttribute('height',Math.max(2,bR2(vh*bMiniMap.s)))
}
function onMiniClick(e){
 if(!bMiniMap)return
 const rect=bMiniSvg.getBoundingClientRect()
 if(!rect.width||!rect.height)return
 const ux=(e.clientX-rect.left)/rect.width*bMiniMap.W,uy=(e.clientY-rect.top)/rect.height*bMiniMap.H
 const wx=(ux-bMiniMap.ox)/bMiniMap.s,wy=(uy-bMiniMap.oy)/bMiniMap.s
 bx=bCanvas.clientWidth/2-wx*bz;by=bCanvas.clientHeight/2-wy*bz
 applyBCamera();saveBoardView()
}
function syncStudioOrderPills(){
 for(const old of bNodesLayer.querySelectorAll('.b-order-pill'))old.remove()
 const studio=$id('bStudio')
 if(!studio||studio.hidden)return
 const cur=bEnsureSlides()[bStudioIdx]
 if(!cur||!Array.isArray(cur.nodeIds))return
 cur.nodeIds.forEach((id,i)=>{
  const v=bViews.get(id)
  if(v&&v.el)v.el.append(bEl('span','b-order-pill',String(i+1)))
 })
}
function renderAll(){
 syncChapterFilter()
 updateSpotlightUI()
 syncNodeTools()
 applyBCamera()
 renderNodes()
 renderBoardEdges()
 positionNodeTools()
 syncStudioOrderPills()
 drawMini()
 updateMiniViewport()
}

/* ---------- Floating node toolbox & quick popover ---------- */
let bQpMode=null,bQpKind='image'
function syncNodeTools(){
 const bar=$id('bNodeTools')
 if(!bar)return
 const node=bSelectedNode?bNode(bSelectedNode):null
 if(!node||!bReady||!document.body.classList.contains('board-mode')){
  bar.hidden=true;closeQuickPop();return
 }
 bar.hidden=false
 const hasMedia=node.type==='character'||node.type==='media'
 $id('bNtMedia').hidden=!hasMedia
 $id('bNtFit').hidden=!hasMedia
 if(hasMedia){
  const sq=node.data.imageFit==='square'
  $id('bNtFit').setAttribute('aria-pressed',String(sq))
  $id('bNtFit').title=sq?'Switch image view to Fit':'Switch image view to 1:1 square'
 }
 const isChar=node.type==='character'
 $id('bNtNotes').hidden=!isChar
 if(isChar)$id('bNtNotes').setAttribute('aria-pressed',String(node.data.expanded!==false))
 const isSec=node.type==='section'
 const selectedMedia=bSelectedNodes.size
  ?[...bSelectedNodes].map(id=>bNode(id)).filter(n=>n&&(n.type==='media'||n.type==='character'))
  :(hasMedia?[node]:[])
 const revBtn=$id('bNtReveal')
 if(revBtn){
  revBtn.hidden=!selectedMedia.length
  if(selectedMedia.length)revBtn.setAttribute('aria-pressed',String(selectedMedia.every(n=>n.data.revealOnPresent===true)))
 }
 const typeSel=$id('bNtType')
 if(typeSel){typeSel.hidden=isSec;if(!isSec)typeSel.value=node.type}
 const lockBtn=$id('bNtLock')
 lockBtn.hidden=!isSec
 if(isSec){
  const locked=node.data.locked===true
  lockBtn.title=locked?'Unlock section':'Lock section'
  lockBtn.setAttribute('aria-label',locked?'Unlock section':'Lock section')
  lockBtn.setAttribute('aria-pressed',String(locked))
 }
 const selectedNotes=bSelectedNodes.size
  ?[...bSelectedNodes].map(id=>bNode(id)).filter(n=>n&&n.type==='note')
  :(node.type==='note'?[node]:[])
 const isNote=selectedNotes.length>0
 const colorsWrap=$id('bNtColors')
 colorsWrap.hidden=!isNote
 if(isNote){
  const firstColor=selectedNotes[0].data.color||'amber'
  const allSame=selectedNotes.every(n=>(n.data.color||'amber')===firstColor)
  for(const btn of colorsWrap.querySelectorAll('button')){
   btn.setAttribute('aria-pressed',String(allSame&&btn.dataset.color===firstColor))
  }
 }
 positionNodeTools()
}
function openQuickPop(mode){
 const node=bSelectedNode?bNode(bSelectedNode):null
 if(!node)return
 bQpMode=mode
 const pop=$id('bQuickPop'),inp=$id('bQpInput'),mediaRow=$id('bQpMediaActions')
 if(mode==='media'){
  $id('bQpTitle').textContent=node.type==='character'?'Portrait image URL':'Image / YouTube URL'
  mediaRow.hidden=node.type!=='media'
  bQpKind=node.data.kind==='youtube'?'youtube':'image'
  $id('bQpKindImage').setAttribute('aria-pressed',String(bQpKind==='image'))
  $id('bQpKindYoutube').setAttribute('aria-pressed',String(bQpKind==='youtube'))
  inp.value=node.type==='character'?(node.data.imageUrl||''):(node.data.url||'')
  inp.placeholder=bQpKind==='youtube'?'https://youtube.com/watch?v=…':'https://…/image.png'
 }else{
  $id('bQpTitle').textContent='Card tags (comma-separated)'
  mediaRow.hidden=true
  inp.setAttribute('list','bChapterList')
  inp.value=bTagsOf(node.data).join(', ')
  inp.placeholder='e.g., Act 1, Clue, Theory'
 }
 pop.hidden=false
 positionQuickPopBeside(node.id)
 inp.focus();inp.select()
}
function positionQuickPopBeside(nodeId){
 const pop=$id('bQuickPop'),v=bViews.get(nodeId)
 if(!pop||!v||!v.el)return
 const nr=v.el.getBoundingClientRect(),pr=pop.getBoundingClientRect()
 const gap=14,pad=16
 let left=nr.right+gap
 if(left+pr.width>innerWidth-pad)left=nr.left-pr.width-gap
 if(left<pad)left=Math.max(pad,Math.min(innerWidth-pr.width-pad,nr.left))
 let top=Math.max(76,Math.min(innerHeight-pr.height-pad,nr.top))
 pop.style.left=Math.round(left)+'px'
 pop.style.top=Math.round(top)+'px'
}
function closeQuickPop(){
 const pop=$id('bQuickPop')
 if(pop)pop.hidden=true
 bQpMode=null
}
function applyQuickPop(){
 const node=bSelectedNode?bNode(bSelectedNode):null
 if(!node||!bQpMode){closeQuickPop();return}
 const val=$id('bQpInput').value.trim()
 if(bQpMode==='media'){
  if(node.type==='character')node.data.imageUrl=bSafeUrl(val)
  else if(node.type==='media'){node.data.kind=bQpKind;node.data.url=bSafeUrl(val)}
 }else if(bQpMode==='tag'){
  const tags=bParseTags(val)
  node.data.tags=tags
  node.data.chapter=tags.join(', ')
 }
 closeQuickPop();boardSave();renderAll()
}

/* ---------- Connect mode ---------- */
function startBoardConnect(sourceId=null){
 bConnectMode=true;bConnectSource=sourceId||null
 document.body.classList.add('connect-mode-active')
 bConnectBtn.setAttribute('aria-pressed','true')
 bConnectBar.hidden=false
 updateConnectBanner()
}
function stopBoardConnect(){
 if(!bConnectMode&&!bConnectSource){bConnectBar.hidden=true;return}
 bConnectMode=false;bConnectSource=null
 document.body.classList.remove('connect-mode-active')
 bConnectBtn.setAttribute('aria-pressed','false')
 bConnectBar.hidden=true
}
function updateConnectBanner(){
 bConnectBar.hidden=false
 $id('bConnectText').textContent=bConnectSource?'Now click the target card to connect…':'Click a source card to start connecting…'
}
function toggleBoardConnect(){
 if(bConnectMode)stopBoardConnect()
 else{stopBoardDrawSection();startBoardConnect()}
}
function stopBoardDrawSection(){
 if(!bDrawSectionMode)return
 bDrawSectionMode=false;bDrawSection=null
 const btn=$id('bSectionBtn');if(btn)btn.setAttribute('aria-pressed','false')
 bCanvas.classList.remove('draw-section')
 const mq=$id('bMarquee');if(mq){mq.hidden=true;mq.classList.remove('draw-section')}
}
function toggleBoardStamps(){
 const pop=$id('bStampPop'),btn=$id('bStampBtn')
 if(!pop||!btn)return
 const show=pop.hidden
 pop.hidden=!show
 btn.setAttribute('aria-pressed',String(show))
}
function addBoardStamp(kind){
 const pop=$id('bStampPop'),btn=$id('bStampBtn')
 if(pop)pop.hidden=true
 if(btn)btn.setAttribute('aria-pressed','false')
 if(!bReady)return
 const c=screenToWorld(bCanvas.clientWidth/2+bCanvas.getBoundingClientRect().left,bCanvas.clientHeight/2+bCanvas.getBoundingClientRect().top)
 const chapter=board.chapterFilter!=='All'?board.chapterFilter:''
 const node={id:bId('stamp'),type:'stamp',position:{x:Math.round(c.x-32),y:Math.round(c.y-32)},data:{kind,chapter,tags:chapter?[chapter]:[]}}
 board.nodes.push(node)
 bSelectedNode=node.id;bSelectedNodes=new Set([node.id]);bSelectedEdge=null
 boardCommit();boardSave();renderAll()
}
function toggleBoardDrawSection(){
 if(bDrawSectionMode){stopBoardDrawSection();return}
 if(bConnectMode)stopBoardConnect()
 bDrawSectionMode=true
 const btn=$id('bSectionBtn');if(btn)btn.setAttribute('aria-pressed','true')
 bCanvas.classList.add('draw-section')
 toast('Drag on canvas to draw a section (Esc to cancel)')
}
function createBoardEdge(sourceId,targetId){
 const exists=board.edges.find(e=>e.source===sourceId&&e.target===targetId)
 if(exists){toast('Those cards are already connected');return}
 const chapter=board.chapterFilter!=='All'?board.chapterFilter:(boardChapters()[0]||'Ch. 1')
 board.edges.push({id:bId('edge'),source:sourceId,target:targetId,data:{label:'connected to',color:'#ef4444',style:'solid',chapter}})
 boardSave();renderAll();toast('Connection added')
}

/* ---------- Edge editor popover ---------- */
function syncEdgeEditor(edge){
 const dashed=edge.data.style==='dashed'
 bEeDashed.setAttribute('aria-pressed',String(dashed))
 for(const btn of bEdgeEditor.querySelectorAll('.b-ee-colors button')){
  btn.setAttribute('aria-pressed',String(btn.dataset.color===edge.data.color))
 }
 const rt=edge.data.route||'curved'
 for(const btn of bEdgeEditor.querySelectorAll('.b-ee-route')){
  btn.setAttribute('aria-pressed',String(btn.dataset.route===rt))
 }
}
function openBoardEdgeEditor(edgeId,clientX,clientY,additive){
 const edge=bEdge(edgeId)
 if(!edge)return
 bSelectedNode=null;bSelectedNodes.clear()
 if(additive){
  if(bSelectedEdge&&!bSelectedEdges.has(bSelectedEdge))bSelectedEdges.add(bSelectedEdge)
  if(bSelectedEdges.has(edgeId))bSelectedEdges.delete(edgeId)
  else bSelectedEdges.add(edgeId)
  bSelectedEdge=bSelectedEdges.size?[...bSelectedEdges][bSelectedEdges.size-1]:null
  if(!bSelectedEdge){hideBoardEdgeEditor();renderBoardEdges();return}
 }else{
  bSelectedEdges=new Set([edgeId])
  bSelectedEdge=edgeId
 }
 bEeLabel.value=edge.data.label||''
 if(bEeChapter)bEeChapter.value=edge.data.chapter||''
 syncEdgeEditor(edge)
 bEdgeEditor.hidden=false
 renderAll()
 const r=bEdgeEditor.getBoundingClientRect(),W=innerWidth,H=innerHeight
 let left=Math.min(W-r.width-16,Math.max(16,clientX-120))
 let top=clientY+12
 if(top+r.height>H-16)top=Math.max(16,clientY-r.height-12)
 bEdgeEditor.style.left=Math.round(left)+'px';bEdgeEditor.style.top=Math.round(top)+'px'
}
function hideBoardEdgeEditor(){bEdgeEditor.hidden=true}
function closeBoardEdgeEditor(){
 bEdgeEditor.hidden=true
 if(bSelectedEdge||bSelectedEdges.size){bSelectedEdge=null;bSelectedEdges.clear();renderBoardEdges()}
}
function deleteSelectedEdge(){
 const ids=bSelectedEdges.size?bSelectedEdges:(bSelectedEdge?new Set([bSelectedEdge]):null)
 if(!ids||!ids.size)return
 board.edges=board.edges.filter(e=>!ids.has(e.id))
 bSelectedEdge=null;bSelectedEdges.clear();hideBoardEdgeEditor()
 boardSave();renderAll();toast(ids.size>1?'Connections deleted':'Connection deleted')
}

/* ---------- Card edit modal ---------- */
function setBoardMediaKind(kind){
 bEditDraftKind=kind==='youtube'?'youtube':'image'
 const isYt=bEditDraftKind==='youtube'
 $id('bEditKindYoutube').setAttribute('aria-pressed',String(isYt))
 $id('bEditKindImage').setAttribute('aria-pressed',String(!isYt))
 bEditMedia.placeholder=isYt?'https://www.youtube.com/watch?v=…':'https://…/image.png'
}
function openBoardModal(nodeId,opts={}){
 const node=bNode(nodeId)
 if(!node)return
 bSelectedNode=nodeId;bSelectedEdge=null
 bEdgeEditor.hidden=true
 bEditingNodeId=nodeId
 const d=node.data
 const isChar=node.type==='character',isNote=node.type==='note',isMedia=node.type==='media',isSection=node.type==='section'
 bModalTitle.textContent='Edit '+node.type+' card'
 if(isSection)bModalTitle.textContent='Edit section frame'
 $id('bEditTitleLabel').textContent=isChar?'Name':isSection?'Section title':'Title'
 bEditTitle.value=isChar?(d.name||''):(d.title||'')
 const showBadge=isChar||isNote
 $id('bEditBadgeField').hidden=!showBadge
 $id('bEditBadgeRow').style.gridTemplateColumns=showBadge?'':'1fr'
 bEditBadge.value=d.badge||''
 bEditChapter.value=d.chapter||''
 const showMedia=isChar||isMedia
 $id('bEditMediaRow').hidden=!showMedia
 if(isChar){
  $id('bEditMediaLabel').textContent='Portrait image URL (optional)'
  bEditMedia.value=d.imageUrl||''
  bEditMedia.placeholder='https://…/portrait.png'
  $id('bEditKindRow').hidden=true
  $id('bEditUpload').hidden=false
 }else if(isMedia){
  $id('bEditMediaLabel').textContent='Image or YouTube URL'
  bEditMedia.value=d.url||''
  $id('bEditKindRow').hidden=false
  $id('bEditUpload').hidden=false
  setBoardMediaKind(d.kind)
 }
 $id('bEditNotesRow').hidden=isSection
 $id('bEditNotesLabel').textContent=isChar?'Lore notes':isNote?'Theory / Notes':'Caption / Notes'
 bEditNotes.value=isChar?(d.notes||''):isNote?(d.text||''):isMedia?(d.notes||''):''
 $id('bEditExpandRow').hidden=!isChar
 bEditExpanded.checked=d.expanded!==false
 bModal.hidden=false
 renderAll()
 bEditTitle.focus()
 if(opts.selectTitle)bEditTitle.select()
}
function closeBoardModal(){
 bModal.hidden=true
 bEditingNodeId=null
}
function saveBoardModal(){
 const node=bNode(bEditingNodeId)
 if(!node){closeBoardModal();return}
 const title=bEditTitle.value.trim()
 const badge=bEditBadge.value.trim()
 const chapter=bEditChapter.value.trim()
 const media=bEditMedia.value.trim()
 const notes=bEditNotes.value.replace(/\r/g,'')
 const d=node.data
 if(node.type==='character'){
  d.name=title||'Untitled';d.badge=badge;d.chapter=chapter
  d.imageUrl=bSafeUrl(media);d.notes=notes;d.expanded=bEditExpanded.checked
 }else if(node.type==='note'){
  d.title=title||'Untitled';d.badge=badge||'Note';d.chapter=chapter;d.text=notes
 }else if(node.type==='media'){
  d.title=title||'Untitled';d.chapter=chapter
  d.kind=bEditDraftKind==='image'?'image':'youtube'
  d.url=bSafeUrl(media);d.notes=notes
 }else{
  d.title=title||'Section';d.chapter=chapter
 }
 closeBoardModal()
 boardSave();renderAll();toast('Card updated')
}
function deleteEditingNode(){
 const id=bEditingNodeId
 if(!id)return
 board.nodes=board.nodes.filter(n=>n.id!==id)
 board.edges=board.edges.filter(e=>e.source!==id&&e.target!==id)
 if(bSelectedNode===id)bSelectedNode=null
 if(bSelectedEdge&&!bEdge(bSelectedEdge))bSelectedEdge=null
 closeBoardModal()
 boardSave();renderAll();toast('Card deleted')
}
function uploadBoardImage(){
 const input=document.createElement('input')
 input.type='file';input.accept='image/*'
 input.addEventListener('change',()=>{
  const file=input.files&&input.files[0]
  if(!file)return
  if(file.size>3*1024*1024){toast('Choose an image under 3 MB');return}
  const r=new FileReader()
  r.onload=()=>{
   if(typeof r.result==='string'&&/^data:image\//i.test(r.result)){
    bEditMedia.value=r.result
    if(bEditingNodeId&&bNode(bEditingNodeId)?.type==='media')setBoardMediaKind('image')
    toast('Image ready. Save changes to apply it.')
   }
  }
  r.onerror=()=>toast('Could not read that image')
  r.readAsDataURL(file)
 })
 input.click()
}

/* ---------- Adding cards ---------- */
function addBoardNode(type){
 if(!B_NODE_TYPES.includes(type)||!bReady)return
 const rect=bCanvas.getBoundingClientRect()
 const centre=screenToWorld(rect.left+rect.width/2,rect.top+rect.height/2)
 const jx=(Math.random()-.5)*60,jy=(Math.random()-.5)*60
 const id=bId('node')
 const chapter=board.chapterFilter!=='All'?board.chapterFilter:(boardChapters()[0]||'Ch. 1')
 let node
 if(type==='character'){
  node={id,type,position:{x:Math.round(centre.x-125+jx),y:Math.round(centre.y-80+jy)},data:{name:'New Character',badge:'Unknown',imageUrl:'',notes:'Double-click or press edit to add lore details.',chapter,expanded:true}}
 }else if(type==='media'){
  node={id,type,position:{x:Math.round(centre.x-135+jx),y:Math.round(centre.y-90+jy)},data:{kind:'youtube',url:'',title:'New Video Clip',notes:'Paste a YouTube link in Edit.',chapter}}
 }else if(type==='note'){
  node={id,type,position:{x:Math.round(centre.x-117+jx),y:Math.round(centre.y-60+jy)},data:{title:'New Note',badge:'Note',text:'Double-click to write…',chapter}}
 }else if(type==='todo'){
  node={id,type,position:{x:Math.round(centre.x-130+jx),y:Math.round(centre.y-80+jy)},data:{title:'Checklist',items:[{id:bId('t'),text:'First task',done:false}],chapter,tags:chapter?[chapter]:[]}}
 }else if(type==='text'){
  node={id,type,position:{x:Math.round(centre.x-40+jx),y:Math.round(centre.y-16+jy)},data:{text:'Text',chapter,tags:chapter?[chapter]:[]}}
 }else{
  node={id,type,position:{x:Math.round(centre.x-300),y:Math.round(centre.y-200)},data:{title:'New Section',width:600,height:400,chapter}}
 }
 board.nodes.push(node)
 bSelectedNode=id;bSelectedEdge=null
 stopBoardConnect()
 boardSave();renderAll()
}

/* ---------- Canvas events ---------- */
function onBoardCanvasDown(e){
 if(bPresIdx>=0)return
 if(e.button!==0&&e.button!==1)return
 if(e.target.closest&&e.target.closest('.bnode,.b-edge-label,.b-edge-hit,button,a,input,textarea,select,iframe,#bMini'))return
 if(!bModal.hidden)return
 if(bConnectMode){stopBoardConnect();return}
 hideBoardEdgeEditor();closeQuickPop()
 if(bDrawSectionMode){
  bDrawSection={sx:e.clientX,sy:e.clientY}
  const mq=$id('bMarquee')
  mq.classList.add('draw-section')
  mq.style.left=e.clientX+'px';mq.style.top=e.clientY+'px';mq.style.width='0px';mq.style.height='0px';mq.hidden=false
  try{bCanvas.setPointerCapture(e.pointerId)}catch{}
  return
 }
 if(e.shiftKey){
  bMarquee={sx:e.clientX,sy:e.clientY}
  const mq=$id('bMarquee')
  mq.style.left=e.clientX+'px';mq.style.top=e.clientY+'px';mq.style.width='0px';mq.style.height='0px';mq.hidden=false
  try{bCanvas.setPointerCapture(e.pointerId)}catch{}
  return
 }
 if(bSelectedNode||bSelectedNodes.size||bSelectedEdge||bSelectedEdges.size){
  bSelectedNode=null;bSelectedNodes.clear();bSelectedEdge=null;bSelectedEdges.clear();renderAll()
 }
 if(document.activeElement&&document.activeElement!==document.body&&document.activeElement.blur)document.activeElement.blur()
 bCanvas.focus({preventScroll:true})
 bPan={x:e.clientX-bx,y:e.clientY-by}
 bCanvas.classList.add('panning')
 try{bCanvas.setPointerCapture(e.pointerId)}catch{}
}
function endBoardPan(){
 if(bDrawSection){
  const mq=$id('bMarquee')
  const r=mq.getBoundingClientRect()
  mq.hidden=true;mq.classList.remove('draw-section')
  const sx=bDrawSection.sx,sy=bDrawSection.sy
  bDrawSection=null;stopBoardDrawSection()
  const rect=bCanvas.getBoundingClientRect()
  let wx,wy,ww,wh
  if(r.width>20&&r.height>20){
   wx=Math.round((r.left-rect.left-bx)/bz)
   wy=Math.round((r.top-rect.top-by)/bz)
   ww=Math.round(Math.max(180,Math.min(4000,r.width/bz)))
   wh=Math.round(Math.max(140,Math.min(4000,r.height/bz)))
  }else{
   ww=360;wh=260
   wx=Math.round((sx-rect.left-bx)/bz-ww/2)
   wy=Math.round((sy-rect.top-by)/bz-wh/2)
  }
  const chapter=board.chapterFilter!=='All'?board.chapterFilter:(boardChapters()[0]||'Ch. 1')
  const sec={id:bId('sec'),type:'section',position:{x:wx,y:wy},data:{title:'New Section',width:ww,height:wh,chapter,tags:[chapter]}}
  board.nodes.unshift(sec)
  bSelectedNode=sec.id;bSelectedNodes=new Set([sec.id]);bSelectedEdge=null
  boardCommit();boardSave();renderAll()
  toast('Section created')
  return
 }
 if(bMarquee){
  const mq=$id('bMarquee')
  const r=mq.getBoundingClientRect()
  mq.hidden=true;bMarquee=null
  if(r.width>4||r.height>4){
   const next=new Set()
   for(const n of board.nodes){
    const v=bViews.get(n.id);if(!v||!v.el)continue
    const nr=v.el.getBoundingClientRect()
    if(nr.right>=r.left&&nr.left<=r.right&&nr.bottom>=r.top&&nr.top<=r.bottom)next.add(n.id)
   }
   bSelectedNodes=next
   bSelectedNode=next.size?[...next][next.size-1]:null
   renderAll()
  }
  return
 }
 if(!bPan)return
 bPan=null;bCanvas.classList.remove('panning')
 saveBoardView()
}
function onBoardWheel(e){
 if(bPresIdx>=0)return
 e.preventDefault()
 const r=bCanvas.getBoundingClientRect()
 const mx=e.clientX-r.left,my=e.clientY-r.top
 const factor=e.deltaY<0?1.09:.91
 const old=bz
 const newZoom=Math.min(B_MAX_ZOOM,Math.max(B_MIN_ZOOM,old*factor))
 if(newZoom===old)return
 const k=newZoom/old
 bx=mx-(mx-bx)*k
 by=my-(my-by)*k
 bz=newZoom
 applyBCamera();saveBoardView()
}
function onBoardKey(e){
 if(!document.body.classList.contains('board-mode'))return
 if(document.querySelector('dialog[open]'))return
 const k=e.key
 const modalOpen=!bModal.hidden
 const t=e.target
 if(bPresIdx>=0){
  const onPresControl=!!(t&&t.closest&&t.closest('#bPresentBar'))
  if(onPresControl&&(k==='Enter'||k===' '))return
  if(k==='ArrowRight'||k===' '||k==='Enter'){e.preventDefault();bBoardPresStep(1);return}
  if(k==='ArrowLeft'){e.preventDefault();bBoardPresStep(-1);return}
  if(k==='Escape'){e.preventDefault();exitBoardPresent();return}
  if(k==='n'||k==='N'){e.preventDefault();$id('bPresNotesBtn').click();return}
  if(k==='F5'){e.preventDefault();return}
  return
 }
 if(k==='F5'){e.preventDefault();startBoardPresentation();return}
 if(k==='Escape'){
  if(!$id('bSearchPop').hidden){e.preventDefault();closeBoardSearch();return}
  if(modalOpen){e.preventDefault();closeBoardModal();return}
  if(!bEdgeEditor.hidden){e.preventDefault();closeBoardEdgeEditor();return}
  if(bConnectMode){e.preventDefault();stopBoardConnect();return}
  if(bSelectedNode||bSelectedNodes.size||bSelectedEdge){e.preventDefault();bSelectedNode=null;bSelectedNodes.clear();bSelectedEdge=null;renderAll()}
  return
 }
 if(modalOpen)return
 if(t&&t.closest&&t.closest('input,textarea,select,[contenteditable="true"]'))return
 if((e.ctrlKey||e.metaKey)&&k.toLowerCase()==='z'&&!e.shiftKey){e.preventDefault();boardUndo();return}
 if((e.ctrlKey||e.metaKey)&&(k.toLowerCase()==='y'||(k.toLowerCase()==='z'&&e.shiftKey))){e.preventDefault();boardRedo();return}
 if((e.ctrlKey||e.metaKey)&&k.toLowerCase()==='d'){e.preventDefault();boardDuplicateSelected();return}
 if((e.ctrlKey||e.metaKey)&&k.toLowerCase()==='f'){e.preventDefault();openBoardSearch();return}
 if(k==='/'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();openBoardSearch();return}
 if((e.ctrlKey||e.metaKey)&&k.toLowerCase()==='s'){e.preventDefault();boardExport();return}
 if(k==='Delete'||k==='Backspace'){
  if(bSelectedEdge){e.preventDefault();boardCommit();deleteSelectedEdge();return}
  const delIds=bSelectedNodes.size?bSelectedNodes:(bSelectedNode?new Set([bSelectedNode]):new Set())
  if(delIds.size){
   e.preventDefault()
   boardCommit()
   board.nodes=board.nodes.filter(n=>!delIds.has(n.id))
   board.edges=board.edges.filter(edge=>!delIds.has(edge.source)&&!delIds.has(edge.target))
   bSelectedNode=null;bSelectedNodes.clear()
   boardSave();renderAll();toast(delIds.size>1?('Deleted '+delIds.size+' cards'):'Card deleted')
  }
 }
}

/* ---------- Files ---------- */
function boardFileName(){
 return (board.title||'Sprig board').replace(/[\\/:*?"<>|]+/g,' ').trim().slice(0,60)||'Sprig board'
}
let bPresIdx=-1,bStudioIdx=-1,bPresMode=null,bPrePresent=null,bPresStudioWasOpen=false
function bEnsureSlides(){if(!Array.isArray(board.slides))board.slides=[];return board.slides}
function bUsedCounts(){
 const m=new Map()
 for(const s of bEnsureSlides())for(const id of (s.nodeIds||[]))m.set(id,(m.get(id)||0)+1)
 return m
}
function bStudioSlideList(){
 return bEnsureSlides()
  .map(s=>({s,ids:(s.nodeIds||[]).filter(id=>{const n=bNode(id);return n&&n.type!=='section'})}))
  .filter(x=>x.ids.length)
}
function bSyncStudioNotesHeight(){
 const bar=$id('bStNotesBar')
 document.documentElement.style.setProperty('--b-notes-h',(bar&&!bar.hidden?bar.offsetHeight:0)+'px')
}
function bSetStudioOpen(open){
 const el=$id('bStudio'),bar=$id('bStNotesBar');if(!el)return
 el.hidden=!open;bar.hidden=!open
 document.body.classList.toggle('b-studio-open',open)
 if(open){
  const slides=bEnsureSlides()
  if(bStudioIdx<0&&slides.length)bStudioIdx=0
  if(bStudioIdx>=slides.length)bStudioIdx=slides.length-1
  renderBoardStudio()
 }else{
  closeQuickPop()
  renderAll()
 }
 bSyncStudioNotesHeight()
}
function toggleBoardStudio(){
 const el=$id('bStudio');if(!el)return
 bSetStudioOpen(el.hidden)
}
function renderBoardStudio(){
 const slides=bEnsureSlides()
 const list=$id('bStSlides');list.replaceChildren()
 if(!slides.length){
  list.append(bEl('div','b-search-empty','Blank deck. Click "+ Slide" to start.'))
 }else{
  slides.forEach((s,idx)=>{
   const row=bEl('div','b-st-row')
   const label=s.nodeIds?.length?bSlideLabel(s.nodeIds):'Empty slide'
   const btn=bEl('button','b-st-slide-btn');btn.type='button'
   btn.setAttribute('aria-pressed',String(idx===bStudioIdx))
   btn.append(bEl('span','',(idx+1)+'. '+label),bEl('small','',s.nodeIds?.length?s.nodeIds.length+'x':''))
   btn.addEventListener('click',()=>{bStudioIdx=idx;previewStudioSlide(s);renderBoardStudio()})
   const up=bEl('button','b-tl-move','↑');up.type='button';up.disabled=idx===0
   up.addEventListener('click',()=>{[slides[idx-1],slides[idx]]=[slides[idx],slides[idx-1]];bStudioIdx=idx-1;boardSave();renderBoardStudio()})
   const dn=bEl('button','b-tl-move','↓');dn.type='button';dn.disabled=idx===slides.length-1
   dn.addEventListener('click',()=>{[slides[idx+1],slides[idx]]=[slides[idx],slides[idx+1]];bStudioIdx=idx+1;boardSave();renderBoardStudio()})
   const del=bEl('button','b-tl-move','×');del.type='button';del.title='Delete slide'
   del.addEventListener('click',()=>{slides.splice(idx,1);bStudioIdx=Math.min(bStudioIdx,slides.length-1);boardSave();renderBoardStudio()})
   row.append(btn,up,dn,del);list.append(row)
  })
 }
 const detail=$id('bStDetail')
 const cur=slides[bStudioIdx]
 detail.hidden=!cur
 if(!cur){syncStudioOrderPills();return}
 const counts=bUsedCounts()
 const picker=$id('bStPicker');picker.replaceChildren()
 for(const n of board.nodes.filter(x=>x.type!=='section')){
  const inSlide=(cur.nodeIds||[]).includes(n.id)
  const used=counts.get(n.id)||0
  const name=n.type==='character'?(n.data.name||'Untitled'):(n.data.title||bStr(String(n.data.text||''),20)||'Untitled')
  const chip=bEl('button','b-st-chip');chip.type='button'
  chip.setAttribute('aria-pressed',String(inSlide))
  chip.append(document.createTextNode(name))
  if(used>0)chip.append(bEl('em','','Used '+used))
  chip.addEventListener('click',()=>{
   if(!Array.isArray(cur.nodeIds))cur.nodeIds=[]
   const i=cur.nodeIds.indexOf(n.id)
   if(i>=0)cur.nodeIds.splice(i,1)
   else cur.nodeIds.push(n.id)
   boardSave();previewStudioSlide(cur);renderBoardStudio()
  })
  picker.append(chip)
 }
 $id('bStSlideNote').value=cur.slideNote||''
 $id('bStPresNote').value=cur.presenterNote||''
 syncStudioOrderPills()
}
function bPresBarReserve(){
 const bar=$id('bPresentBar')
 const h=bar&&!bar.hidden?bar.offsetHeight:0
 return 18+(h||44)+14
}
function bFrameRectForNodes(ids,inset,opts){
 let l=Infinity,t=Infinity,r=-Infinity,bm=-Infinity
 for(const id of ids){
  const n=bNode(id);if(!n)continue
  const v=bViews.get(id)
  const w=v&&v.w?v.w:(n.type==='section'?(n.data.width||600):240)
  const h=v&&v.h?v.h:(n.type==='section'?(n.data.height||400):120)
  l=Math.min(l,n.position.x);t=Math.min(t,n.position.y)
  r=Math.max(r,n.position.x+w);bm=Math.max(bm,n.position.y+h)
 }
 if(!Number.isFinite(l))return false
 const cw=bCanvas.clientWidth,ch=bCanvas.clientHeight
 const left=inset.left||0,right=inset.right||0,top=inset.top||0,bottom=inset.bottom||0
 const aw=Math.max(80,cw-left-right),ah=Math.max(80,ch-top-bottom)
 const bw=Math.max(40,r-l),bh=Math.max(40,bm-t)
 const maxZ=(opts&&opts.maxZoom)||1.25
 const minZ=(opts&&opts.minZoom)||.35
 bz=Math.max(minZ,Math.min(maxZ,Math.min(aw/(bw+120),ah/(bh+120))))
 bx=left+aw/2-bz*(l+r)/2
 by=top+ah/2-bz*(t+bm)/2
 return true
}
function bFitAllForPresent(){
 const b=boardBounds(40),cw=bCanvas.clientWidth,ch=bCanvas.clientHeight
 const left=20,right=20,top=16,bottom=bPresBarReserve()+8
 if(!b){bz=1;bx=cw/2;by=(ch-bottom+top)/2;return}
 const aw=Math.max(80,cw-left-right),ah=Math.max(80,ch-top-bottom)
 bz=Math.max(.25,Math.min(1,aw/Math.max(1,b.r-b.l),ah/Math.max(1,b.b-b.t)))
 bx=left+aw/2-bz*(b.l+b.r)/2
 by=top+ah/2-bz*(b.t+b.b)/2
}
function bDimPresFocus(ids){
 const set=ids&&ids.length?new Set(ids):null
 for(const [id,v] of bViews){
  const n=bNode(id)
  v.el.classList.toggle('b-pres-dim',!!set&&!set.has(id)&&n&&n.type!=='section')
 }
 for(const [id,ev] of bEdgeViews){
  const e=bEdge(id)
  const dim=!!set&&!(e&&set.has(e.source)&&set.has(e.target))
  ev.g.classList.toggle('b-pres-dim',dim)
  if(ev.pill)ev.pill.classList.toggle('b-pres-dim',dim)
 }
}
function bApplyPresFocus(ids){
 renderAll()
 bDimPresFocus(ids)
}
function previewStudioSlide(s){
 if(!s||!s.nodeIds?.length)return
 const ids=s.nodeIds.filter(id=>bNode(id))
 if(!ids.length)return
 const studio=$id('bStudio'),bar=$id('bStNotesBar')
 const left=studio&&!studio.hidden?studio.offsetWidth:0
 const bottom=bar&&!bar.hidden?bar.offsetHeight:0
 if(!bFrameRectForNodes(ids,{left:left+12,right:16,top:10,bottom:bottom+14}))return
 bSelectedNode=ids[0];bSelectedNodes=new Set(ids);bSelectedEdge=null
 renderAll()
}
function bEnterBoardPresent(mode,idx){
 const active=document.activeElement
 if(active&&active.blur&&active!==document.body)active.blur()
 if(typeof slide!=='undefined'&&slide>=0&&typeof exitShow==='function')exitShow()
 closeBoardModal();hideBoardEdgeEditor();closeQuickPop();closeBoardSearch();stopBoardConnect()
 $id('bTimeline').hidden=true
 bPresStudioWasOpen=!$id('bStudio').hidden
 bPrePresent={node:bSelectedNode,nodes:new Set(bSelectedNodes),edge:bSelectedEdge,view:{bx,by,bz}}
 bSelectedNode=null;bSelectedNodes=new Set();bSelectedEdge=null
 $id('bStudio').hidden=true;$id('bStNotesBar').hidden=true
 document.body.classList.remove('b-studio-open')
 document.body.classList.add('b-presenting')
 bPresMode=mode
 $id('bPresentBar').hidden=false
 $id('bPresNotesPop').hidden=true
 $id('bPresNotesBtn').setAttribute('aria-pressed','false')
 bCanvas.focus({preventScroll:true})
 if(mode==='studio')goBoardStudioSlide(idx)
 else goBoardPresent(idx)
}
function startBoardPresentation(){
 if(bStudioSlideList().length){startBoardStudioPresent();return}
 bSetStudioOpen(true)
 toast('Set up slides in Presentation Studio first')
}
function startBoardStudioPresent(){
 const slides=bStudioSlideList()
 if(!slides.length){toast('Add a slide and pick at least one item');return}
 bEnterBoardPresent('studio',0)
}
function goBoardStudioSlide(idx){
 const slides=bStudioSlideList()
 if(!slides.length){exitBoardPresent();return}
 bPresIdx=(idx+slides.length)%slides.length
 const item=slides[bPresIdx],s=item.s,ids=item.ids
 bFrameRectForNodes(ids,{left:20,right:20,top:16,bottom:bPresBarReserve()+8})
 $id('bPresCount').textContent=(bPresIdx+1)+' / '+slides.length
 $id('bPresTitle').textContent=bSlideLabel(ids)
 $id('bPresNote').textContent=s.slideNote||''
 $id('bPresNotesPop').textContent=s.presenterNote||'No presenter notes for this slide.'
 applyBCamera()
 bDimPresFocus(ids)
}
function bBoardPresStep(delta){
 if(bPresIdx<0)return
 if(bPresMode==='studio')goBoardStudioSlide(bPresIdx+delta)
 else goBoardPresent(bPresIdx+delta)
}
function bOrderedSlides(){
 const valid=new Set(board.nodes.filter(n=>n.type!=='section').map(n=>n.id))
 const seen=new Set(),slides=[]
 for(const entry of (Array.isArray(board.order)?board.order:[])){
  const ids=(Array.isArray(entry)?entry:[entry]).filter(id=>valid.has(id)&&!seen.has(id))
  if(ids.length){ids.forEach(id=>seen.add(id));slides.push(ids)}
 }
 const rest=board.nodes.filter(n=>n.type!=='section'&&!seen.has(n.id)).sort((a,b)=>{
  const ta=bTagsOf(a.data)[0]||'~',tb=bTagsOf(b.data)[0]||'~'
  return cmpChapter(ta,tb)||(a.position.y-b.position.y)
 })
 for(const n of rest)slides.push([n.id])
 return slides
}
function bSlideLabel(ids){
 return ids.map(id=>{
  const n=bNode(id)
  if(!n)return ''
  return n.type==='character'?(n.data.name||'Untitled'):(n.data.title||bStr(String(n.data.text||''),28)||'Untitled')
 }).filter(Boolean).join(' + ')
}
function toggleBoardTimeline(){
 const pop=$id('bTimeline')
 if(!pop)return
 pop.hidden=!pop.hidden
 if(!pop.hidden)renderBoardTimeline()
}
function renderBoardTimeline(){
 const wrap=$id('bTlList');if(!wrap)return
 wrap.replaceChildren()
 const slides=bOrderedSlides()
 if(!slides.length){wrap.append(bEl('div','b-search-empty','No cards on this board'));return}
 board.order=slides.map(s=>s.length===1?s[0]:s)
 slides.forEach((ids,idx)=>{
  const row=bEl('div','b-tl-row')
  const first=bNode(ids[0])
  const tag=ids.length>1?(ids.length+' cards'):(first?(bTagsOf(first.data)[0]||'Untagged'):'')
  const btn=bEl('button','b-search-item')
  btn.type='button'
  btn.append(bEl('span','',(idx+1)+'. '+bSlideLabel(ids)),bEl('small','',tag))
  btn.addEventListener('click',()=>startBoardPresent(idx))
  if(idx>0){
   const grp=bEl('button','b-tl-move','⊕');grp.type='button';grp.title='Group with previous slide'
   grp.addEventListener('click',()=>{
    const prev=slides[idx-1]
    slides[idx-1]=[...prev,...ids]
    slides.splice(idx,1)
    board.order=slides.map(s=>s.length===1?s[0]:s)
    boardSave();renderBoardTimeline()
   })
   row.append(btn,grp)
  }else row.append(btn)
  if(ids.length>1){
   const spl=bEl('button','b-tl-move','÷');spl.type='button';spl.title='Split into separate slides'
   spl.addEventListener('click',()=>{
    const expanded=ids.map(id=>[id])
    slides.splice(idx,1,...expanded)
    board.order=slides.map(s=>s.length===1?s[0]:s)
    boardSave();renderBoardTimeline()
   })
   row.append(spl)
  }
  const up=bEl('button','b-tl-move','↑');up.type='button';up.title='Move up';up.disabled=idx===0
  up.addEventListener('click',()=>{
   if(idx<=0)return
   const a=board.order;[a[idx-1],a[idx]]=[a[idx],a[idx-1]]
   boardSave();renderBoardTimeline()
  })
  const dn=bEl('button','b-tl-move','↓');dn.type='button';dn.title='Move down';dn.disabled=idx===slides.length-1
  dn.addEventListener('click',()=>{
   if(idx>=slides.length-1)return
   const a=board.order;[a[idx+1],a[idx]]=[a[idx],a[idx+1]]
   boardSave();renderBoardTimeline()
  })
  row.append(up,dn);wrap.append(row)
 })
}
function startBoardPresent(idx=0){
 const slides=bOrderedSlides()
 if(!slides.length){toast('Add a card to present');return}
 $id('bTimeline').hidden=true
 bEnterBoardPresent('order',Math.max(0,Math.min(slides.length-1,idx)))
}
function goBoardPresent(idx){
 const slides=bOrderedSlides()
 if(!slides.length){exitBoardPresent();return}
 const total=slides.length+1
 bPresIdx=(idx+total)%total
 if(bPresIdx===slides.length){
  $id('bPresCount').textContent=total+' / '+total
  $id('bPresTitle').textContent='Board overview'
  $id('bPresNote').textContent='All cards and connections'
  $id('bPresNotesPop').textContent='No presenter notes for the overview.'
  bFitAllForPresent()
  bApplyPresFocus(null)
  return
 }
 const ids=slides[bPresIdx],first=bNode(ids[0])
 bFrameRectForNodes(ids,{left:20,right:20,top:16,bottom:bPresBarReserve()+8})
 $id('bPresCount').textContent=(bPresIdx+1)+' / '+total
 $id('bPresTitle').textContent=bSlideLabel(ids)
 const rawNote=ids.length>1?(ids.length+' items focused together'):String(first?.data?.notes||first?.data?.text||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
 $id('bPresNote').textContent=rawNote.slice(0,64)
 $id('bPresNotesPop').textContent='No presenter notes for this slide.'
 bApplyPresFocus(ids)
}
function exitBoardPresent(){
 if(bPresIdx<0&&!document.body.classList.contains('b-presenting'))return
 bPresIdx=-1;bPresMode=null
 document.body.classList.remove('b-presenting','b-pres-hide-others')
 const hb=$id('bPresHideBtn');if(hb)hb.setAttribute('aria-pressed','false')
 $id('bPresentBar').hidden=true
 $id('bPresNotesPop').hidden=true
 $id('bPresNotesBtn').setAttribute('aria-pressed','false')
 for(const view of bViews.values())view.el.classList.remove('b-pres-dim')
 for(const ev of bEdgeViews.values()){ev.g.classList.remove('b-pres-dim');if(ev.pill)ev.pill.classList.remove('b-pres-dim')}
 const prev=bPrePresent;bPrePresent=null
 if(prev){
  bSelectedNode=prev.node;bSelectedNodes=new Set(prev.nodes);bSelectedEdge=prev.edge
  bx=prev.view.bx;by=prev.view.by;bz=prev.view.bz
 }
 const reopen=bPresStudioWasOpen;bPresStudioWasOpen=false
 renderAll()
 if(reopen&&document.body.classList.contains('board-mode'))bSetStudioOpen(true)
}
function boardSvgMarkup(){
 const bounds=boardBounds(60)
 if(!bounds)return ''
 const W=Math.max(200,Math.ceil(bounds.r-bounds.l)),H=Math.max(200,Math.ceil(bounds.b-bounds.t))
 const tx=-bounds.l,ty=-bounds.t
 for(const n of board.nodes){
  const v=bViews.get(n.id)
  if(!v||!v.el)continue
  const w=v.el.offsetWidth,h=v.el.offsetHeight
  if(w)v.w=w
  if(h)v.h=h
 }
 const defs=[];let clipSeq=0
 const addClip=(x,y,w,h,r=0)=>{const id='bc'+(++clipSeq);defs.push('<clipPath id="'+id+'"><rect x="'+bR2(x)+'" y="'+bR2(y)+'" width="'+bR2(Math.max(0,w))+'" height="'+bR2(Math.max(0,h))+'"'+(r?' rx="'+bR2(r)+'"':'')+'/></clipPath>');return id}
 const paint=v=>{
  const m=String(v||'').match(/^rgba?\(([^)]+)\)$/i)
  if(m){
   const p=m[1].split(/[\s,\/]+/).filter(Boolean).map(Number)
   if(p.length>=3)return {c:'#'+p.slice(0,3).map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join(''),o:Math.max(0,Math.min(1,p.length>3?p[3]:1))}
  }
  if(isHex(v))return {c:v,o:1}
  return {c:'#000000',o:0}
 }
 const mc=document.createElement('canvas').getContext('2d'),mm=new Map()
 const metrics=cs=>{
  const key=cs.fontStyle+'|'+cs.fontWeight+'|'+cs.fontSize+'|'+cs.fontFamily
  let m=mm.get(key)
  if(!m){
   mc.font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily
   const t=mc.measureText('Hxg'),size=parseFloat(cs.fontSize)||12
   const fa=t.fontBoundingBoxAscent||size*.8,fd=t.fontBoundingBoxDescent||size*.2
   m={fa,fd,ratio:fa/(fa+fd||1)}
   mm.set(key,m)
  }
  return m
 }
 const UI_SKIP='.b-edit-btn,.b-toggle,.b-connect-handle,.b-card-resize-x,.b-section-resize,.b-todo-add,.b-todo-del'
 const textRuns=(root,ctx,exclude='')=>{
  if(!root)return []
  const out=[],rootRect=ctx.rootRect,scale=ctx.scale
  const skip=UI_SKIP+(exclude?','+exclude:'')
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
  let cur
  while((cur=walker.nextNode())){
   const val=cur.nodeValue
   if(!val||!/\S/.test(val))continue
   const parent=cur.parentElement
   if(!parent||!root.contains(parent)||parent.closest(skip))continue
   const cs=getComputedStyle(parent)
   if(cs.display==='none'||cs.visibility==='hidden')continue
   const mk=parent.closest('mark'),mark=(mk&&root.contains(mk))?paint(getComputedStyle(mk).backgroundColor):null
   let dec=''
   for(let el=parent;el&&el!==root.parentElement;el=el.parentElement){
    const d=getComputedStyle(el).textDecorationLine
    if(d&&d!=='none'){
     if(d.includes('underline'))dec='underline'
     if(d.includes('line-through'))dec=dec?dec+' line-through':'line-through'
    }
   }
   const color=paint(cs.color),met=metrics(cs),li=parent.closest('li'),tt=cs.textTransform
   const shift=t=>tt==='uppercase'?t.toUpperCase():tt==='lowercase'?t.toLowerCase():tt==='capitalize'?t.replace(/\b\w/g,c=>c.toUpperCase()):t
   const emit=(text,rect)=>{
    if(!text||!rect||rect.width<=.1)return
    const x=(rect.left-rootRect.left)/scale,y=(rect.top-rootRect.top)/scale,w=rect.width/scale,h=rect.height/scale
    out.push({x,gy:y,w,h,y:y+h*met.ratio,text:shift(text),size:parseFloat(cs.fontSize)||12,weight:cs.fontWeight,style:cs.fontStyle,family:cs.fontFamily,color:color.c,opacity:color.o,dec,ls:parseFloat(cs.letterSpacing)||0,mark:mark&&mark.o>.01?mark:null,li})
   }
   const re=/\S+/g;let m
   while((m=re.exec(val))){
    const st=m.index,len=m[0].length
    const range=document.createRange();range.setStart(cur,st);range.setEnd(cur,st+len)
    const rects=Array.from(range.getClientRects()).filter(r=>r.width>.1&&r.height>.1)
    if(!rects.length)continue
    if(rects.length===1){emit(m[0],rects[0]);continue}
    let chunk='',chunkStart=0,lineTop=null
    const flush=()=>{
     if(!chunk)return
     const rg=document.createRange();rg.setStart(cur,st+chunkStart);rg.setEnd(cur,st+chunkStart+chunk.length)
     const rr=Array.from(rg.getClientRects()).filter(r=>r.width>.1).sort((a,b)=>b.width-a.width)[0]
     if(rr)emit(chunk,rr)
     chunk=''
    }
    for(let i=0;i<len;i++){
     const cr=document.createRange();cr.setStart(cur,st+i);cr.setEnd(cur,st+i+1)
     const r=Array.from(cr.getClientRects()).find(q=>q.width>.05)
     if(!r)continue
     if(lineTop!=null&&Math.abs(r.top-lineTop)>1.5){flush();chunkStart=i;lineTop=r.top}
     if(!chunk)chunkStart=i
     if(lineTop==null)lineTop=r.top
     chunk+=m[0][i]
    }
    flush()
   }
  }
  for(const li of root.querySelectorAll('li')){
   const own=out.filter(r=>r.li===li).sort((a,b)=>a.y-b.y)
   if(!own.length)continue
   const f=own[0],lr=li.getBoundingClientRect(),ol=li.parentElement&&li.parentElement.tagName==='OL'
   const idx=ol?Array.from(li.parentElement.children).indexOf(li)+1:0,marker=ol?idx+'.':'•'
   mc.font=f.style+' '+f.weight+' '+f.size+'px '+f.family
   out.push({...f,x:(lr.left-rootRect.left)/scale-mc.measureText(marker).width-6,y:f.y,gy:f.gy,w:0,text:marker,mark:null,dec:'',li:null})
  }
  return out
 }
 const runsSVG=runs=>runs.map(r=>{
  let s=''
  if(r.mark)s+='<rect x="'+bR2(r.x-2)+'" y="'+bR2(r.gy-1)+'" width="'+bR2(Math.max(0,r.w)+4)+'" height="'+bR2(r.h+2)+'" rx="3" fill="'+r.mark.c+'"'+(r.mark.o<1?' fill-opacity="'+bR2(r.mark.o)+'"':'')+'/>'
  s+='<text x="'+bR2(r.x)+'" y="'+bR2(r.y)+'" font-family="'+bEsc(r.family)+'" font-size="'+bR2(r.size)+'" font-style="'+r.style+'" font-weight="'+r.weight+'"'+(r.ls?' letter-spacing="'+bR2(r.ls)+'"':'')+' fill="'+r.color+'"'+(r.opacity<1?' fill-opacity="'+bR2(r.opacity)+'"':'')+(r.dec?' text-decoration="'+r.dec+'"':'')+'>'+bEsc(r.text)+'</text>'
  return s
 }).join('')
 const pillEl=(el,ctx,opt={})=>{
  if(!el)return ''
  const cs=getComputedStyle(el),q=el.getBoundingClientRect(),rootRect=ctx.rootRect,scale=ctx.scale
  const r={x:(q.left-rootRect.left)/scale,y:(q.top-rootRect.top)/scale,w:q.width/scale,h:q.height/scale}
  const bg=paint(cs.backgroundColor),bd=paint(cs.borderTopColor),bw=parseFloat(cs.borderTopWidth)||0
  const hasBg=bg.o>.01,hasBd=bd.o>.01&&bw>0
  let rad=parseFloat(cs.borderTopLeftRadius)||0;rad=Math.min(rad,r.w/2,r.h/2)
  let s=''
  if(hasBg||hasBd){
   s+='<rect x="'+bR2(r.x)+'" y="'+bR2(r.y)+'" width="'+bR2(r.w)+'" height="'+bR2(r.h)+'"'+(rad?' rx="'+bR2(rad)+'"':'')+' fill="'+(hasBg?bg.c:'none')+'"'
   if(hasBg&&bg.o<1)s+=' fill-opacity="'+bR2(bg.o)+'"'
   if(hasBd)s+=' stroke="'+bd.c+'"'+(bd.o<1?' stroke-opacity="'+bR2(bd.o)+'"':'')+' stroke-width="'+bR2(bw)+'"'
   s+='/>'
  }
  if(opt.noText)return s
  const rr=textRuns(el,ctx)
  if(rr.length){
   if(opt.clip){const id=addClip(r.x,r.y,r.w,r.h,rad);s+='<g clip-path="url(#'+id+')">'+runsSVG(rr)+'</g>'}
   else s+=runsSVG(rr)
  }
  return s
 }
 const imgTag=(img,box,fit)=>{
  const src=img&&(img.currentSrc||img.src||img.getAttribute('src'))
  if(!src||!box)return ''
  return '<image x="'+bR2(box.x)+'" y="'+bR2(box.y)+'" width="'+bR2(box.w)+'" height="'+bR2(box.h)+'" preserveAspectRatio="'+fit+'" href="'+bEsc(src)+'"/>'
 }
 const playCircle=(cx,cy,dark)=>'<circle cx="'+bR2(cx)+'" cy="'+bR2(cy)+'" r="20" fill="'+(dark?'rgba(15,23,42,.72)':'rgba(255,255,255,.15)')+'"'+(dark?'':' stroke="rgba(255,255,255,.25)" stroke-width="1"')+'/>'
  +'<path d="M'+bR2(cx-5)+' '+bR2(cy-8)+' L'+bR2(cx+8)+' '+bR2(cy)+' L'+bR2(cx-5)+' '+bR2(cy+8)+' Z" fill="#fff"/>'
 const placeholderArt=(r,kind)=>{
  const cx=r.x+r.w/2,cy=r.y+r.h/2
  if(kind==='youtube')return playCircle(cx,cy,false)
  const w=44,h=34
  return '<g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="'+bR2(cx-w/2)+'" y="'+bR2(cy-h/2)+'" width="'+w+'" height="'+h+'" rx="5"/><circle cx="'+bR2(cx-w/2+12)+'" cy="'+bR2(cy-h/2+11)+'" r="3" fill="#fff" fill-opacity=".55" stroke="none"/><path d="M'+bR2(cx-w/2+5)+' '+bR2(cy+h/2-6)+' l11 -10 l8 7 l7 -5 l11 8"/></g>'
 }
 const stampPaths=(d,k)=>{
  const map={
   star:'<path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" fill="'+(d.color||'#fbbf24')+'"/>',
   heart:'<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="'+(d.color||'#fb7185')+'"/>',
   sparkle:'<path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z" fill="'+(d.color||'#a78bfa')+'"/>',
   pin:'<circle cx="12" cy="8" r="5" fill="'+(d.color||'#ef4444')+'"/><path d="M12 13v9" stroke="#475569" stroke-width="2.5" stroke-linecap="round"/>',
   alert:'<circle cx="12" cy="12" r="10" fill="'+(d.color||'#f59e0b')+'"/><path d="M12 7v6m0 4h.01" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
   check:'<circle cx="12" cy="12" r="10" fill="'+(d.color||'#10b981')+'"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
   crown:'<path d="M3 18h18l-1.5-10-4.5 4L12 5l-3 7-4.5-4L3 18z" fill="'+(d.color||'#f59e0b')+'"/>'
  }
  return map[k]||map.star
 }
 const renderNode=node=>{
  const v=bViews.get(node.id)
  if(!v||!v.el||!v.w||!v.h)return ''
  const nw=v.w,nh=v.h,root=v.el,rootRect=root.getBoundingClientRect(),scale=rootRect.width/nw||bz||1
  if(!(rootRect.width>0))return ''
  const ctx={rootRect,scale},sub=sel=>root.querySelector(sel)
  const at=el=>{const q=el.getBoundingClientRect();return {x:(q.left-rootRect.left)/scale,y:(q.top-rootRect.top)/scale,w:q.width/scale,h:q.height/scale}}
  const d=node.data||{}
  if(node.type==='stamp'){
   const k=d.kind||'star'
   if(k==='tape')return '<g transform="translate('+bR2(nw/2)+' '+bR2(nh/2)+') rotate(-8)"><rect x="-55" y="-15" width="110" height="30" rx="2" fill="#fde68a" fill-opacity=".78"/><line x1="-55" y1="-15" x2="-55" y2="15" stroke="#d97706" stroke-opacity=".3" stroke-width="2" stroke-dasharray="5 4"/><line x1="55" y1="-15" x2="55" y2="15" stroke="#d97706" stroke-opacity=".3" stroke-width="2" stroke-dasharray="5 4"/></g>'
   return '<g transform="translate('+bR2((nw-64)/2)+' '+bR2((nh-64)/2)+') scale('+bR2(64/24)+')">'+stampPaths(d,k)+'</g>'
  }
  if(node.type==='section'){
   const sec=sub('.b-section');if(!sec)return ''
   const cs=getComputedStyle(sec),bg=paint(cs.backgroundColor),bd=paint(cs.borderTopColor),bw=parseFloat(cs.borderTopWidth)||2
   const rad=Math.min(parseFloat(cs.borderTopLeftRadius)||24,nw/2,nh/2)
   let s='<rect x="0" y="0" width="'+bR2(nw)+'" height="'+bR2(nh)+'" rx="'+bR2(rad)+'" fill="'+bg.c+'"'+(bg.o<1?' fill-opacity="'+bR2(bg.o)+'"':'')+' stroke="'+bd.c+'"'+(bd.o<1?' stroke-opacity="'+bR2(bd.o)+'"':'')+' stroke-width="'+bR2(bw)+'" stroke-dasharray="6 5"/>'
   const label=sub('.b-section-label')
   if(label){
    s+=pillEl(label,ctx,{clip:true})
    const dot=label.querySelector('.b-dot')
    if(dot){const r=at(dot),p=paint(getComputedStyle(dot).backgroundColor);s+='<circle cx="'+bR2(r.x+r.w/2)+'" cy="'+bR2(r.y+r.h/2)+'" r="'+bR2(Math.min(r.w,r.h)/2)+'" fill="'+p.c+'"/>'}
   }
   return s
  }
  if(node.type==='text'){
   const ft=sub('.b-free-text');return ft?runsSVG(textRuns(ft,ctx)):''
  }
  const card=sub('.b-card');if(!card)return ''
  const ccs=getComputedStyle(card),cbg=paint(ccs.backgroundColor),cbd=paint(ccs.borderTopColor),cbw=parseFloat(ccs.borderTopWidth)||0
  const crad=Math.min(parseFloat(ccs.borderTopLeftRadius)||16,nw/2,nh/2)
  const hasBox=cbg.o>.01||(cbd.o>.01&&cbw>0)
  let out='',body=''
  if(hasBox){
   out='<rect x="0" y="0" width="'+bR2(nw)+'" height="'+bR2(nh)+'" rx="'+bR2(crad)+'" fill="'+(cbg.o>.01?cbg.c:'none')+'"'
    +(cbg.o>.01&&cbg.o<1?' fill-opacity="'+bR2(cbg.o)+'"':'')
    +(cbd.o>.01&&cbw>0?' stroke="'+cbd.c+'"'+(cbd.o<1?' stroke-opacity="'+bR2(cbd.o)+'"':'')+' stroke-width="'+bR2(cbw)+'"':'')
    +' filter="url(#bsh)"/>'
  }
  if(node.type==='character'){
   const media=sub('.b-char-media')
   if(media){
    const r=at(media)
    body+='<rect x="'+bR2(r.x)+'" y="'+bR2(r.y)+'" width="'+bR2(r.w)+'" height="'+bR2(r.h)+'" fill="#f1f5f9"/>'
    const img=media.querySelector('img');if(img)body+=imgTag(img,r,'xMidYMid slice')
   }
   body+=pillEl(sub('.b-chip-top'),ctx,{clip:true})
   body+=pillEl(sub('.b-badge'),ctx)
   const b=sub('.b-char-body')
   if(b)body+=runsSVG(textRuns(b,ctx,'.b-toggle,.b-badge'+(!d.notes?',.b-notes':'')))
  }else if(node.type==='media'){
   const head=sub('.b-media-head')
   if(head){
    const cs=getComputedStyle(head),r=at(head),p=paint(cs.backgroundColor)
    body+='<rect x="'+bR2(r.x)+'" y="'+bR2(r.y)+'" width="'+bR2(r.w)+'" height="'+bR2(r.h)+'" fill="'+(p.o>.01?p.c:'#f8fafc')+'"'+(p.o>.01&&p.o<1?' fill-opacity="'+bR2(p.o)+'"':'')+'/>'
    body+='<line x1="'+bR2(r.x)+'" y1="'+bR2(r.y+r.h)+'" x2="'+bR2(r.x+r.w)+'" y2="'+bR2(r.y+r.h)+'" stroke="#f1f5f9" stroke-width="1"/>'
   }
   const dot=sub('.b-media-tag .b-dot')
   if(dot){const r=at(dot),p=paint(getComputedStyle(dot).backgroundColor);body+='<circle cx="'+bR2(r.x+r.w/2)+'" cy="'+bR2(r.y+r.h/2)+'" r="'+bR2(Math.min(r.w,r.h)/2)+'" fill="'+p.c+'"/>'}
   body+=pillEl(sub('.b-media-chapter'),ctx)
   if(head)body+=runsSVG(textRuns(head,ctx,'.b-media-chapter'))
   const box=sub('.b-media-box')
   if(box){
    const r=at(box)
    body+='<rect x="'+bR2(r.x)+'" y="'+bR2(r.y)+'" width="'+bR2(r.w)+'" height="'+bR2(r.h)+'" fill="#0f172a"/>'
    const info=d.kind==='youtube'?ytInfo(d.url):null
    if(info){
     const th='https://img.youtube.com/vi/'+encodeURIComponent(info.id)+'/hqdefault.jpg'
     body+='<image x="'+bR2(r.x)+'" y="'+bR2(r.y)+'" width="'+bR2(r.w)+'" height="'+bR2(r.h)+'" preserveAspectRatio="xMidYMid slice" href="'+bEsc(th)+'"/>'
     body+=playCircle(r.x+r.w/2,r.y+r.h/2,true)
    }else if(d.kind==='image'&&d.url){
     const img=box.querySelector('img')
     if(img)body+=imgTag(img,r,d.imageFit==='square'?'xMidYMid slice':'xMidYMid meet')
     else body+=placeholderArt(r,'image')
    }else body+=placeholderArt(r,d.kind==='youtube'?'youtube':'image')
   }
   const b=sub('.b-media-body')
   if(b)body+=runsSVG(textRuns(b,ctx,!d.notes?'.b-media-notes':''))
  }else if(node.type==='note'){
   body+=pillEl(sub('.b-note-badge'),ctx,{clip:true})
   body+=runsSVG(textRuns(card,ctx,'.b-note-badge'+(!d.text?',.b-note-text':'')))
  }else if(node.type==='todo'){
   body+=pillEl(sub('.b-todo-prog'),ctx,{clip:true})
   body+=runsSVG(textRuns(card,ctx,'.b-todo-prog,.b-todo-add,input,button'))
   for(const cb of root.querySelectorAll('.b-todo-item input[type=checkbox]')){
    const r=at(cb),done=cb.checked
    body+='<rect x="'+bR2(r.x)+'" y="'+bR2(r.y)+'" width="'+bR2(r.w)+'" height="'+bR2(r.h)+'" rx="3" fill="'+(done?'#2563eb':'#ffffff')+'" stroke="'+(done?'#2563eb':'#cbd5e1')+'" stroke-width="1.2"/>'
    if(done)body+='<path d="M'+bR2(r.x+3)+' '+bR2(r.y+r.h*.52)+' l'+bR2(r.w*.22)+' '+bR2(r.w*.22)+' l'+bR2(r.w*.36)+' -'+bR2(r.w*.38)+'" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
   }
   const add=sub('.b-todo-add')
   if(add){
    const r=at(add)
    body+='<rect x="'+bR2(r.x)+'" y="'+bR2(r.y)+'" width="'+bR2(r.w)+'" height="'+bR2(r.h)+'" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="4 3"/>'
    body+='<text x="'+bR2(r.x+9)+'" y="'+bR2(r.y+r.h/2+4.2)+'" font-family="Inter, \'Segoe UI\', sans-serif" font-size="12" font-weight="500" fill="#94a3b8">+ Add item</text>'
   }
  }
  if(body){
   if(hasBox){const id=addClip(0,0,nw,nh,crad);out+='<g clip-path="url(#'+id+')">'+body+'</g>'}
   else out+=body
  }
  return out
 }
 const sections=[],cards=[]
 for(const n of board.nodes){
  const svg=renderNode(n)
  if(!svg)continue
  const item='<g transform="translate('+bR2(n.position.x)+' '+bR2(n.position.y)+')">'+svg+'</g>'
  if(n.type==='section')sections.push(item);else cards.push(item)
 }
 const edgeOut=[],labelOut=[],lf='Inter, "Segoe UI", sans-serif'
 for(const edge of board.edges){
  const s=nodeBox(edge.source),t=nodeBox(edge.target);if(!s||!t)continue
  const g=computeEdgeGeometry(s,t,edge.data.route||'curved'),col=edge.data.color||'#ef4444'
  edgeOut.push('<path d="'+g.d+'" fill="none" stroke="'+bEsc(col)+'" stroke-width="2.4" stroke-linecap="round"'+(edge.data.style==='dashed'?' stroke-dasharray="7 6"':'')+'/>')
  const label=edge.data.label
  if(label){
   mc.font='600 11px '+lf
   let txt=String(label);const maxW=198
   if(mc.measureText(txt).width>maxW){while(txt.length>1&&mc.measureText(txt+'…').width>maxW)txt=txt.slice(0,-1);txt+='…'}
   const pw=Math.min(220,mc.measureText(txt).width+22)
   labelOut.push('<rect x="'+bR2(g.mx-pw/2)+'" y="'+bR2(g.my-12)+'" width="'+bR2(pw)+'" height="24" rx="12" fill="#fff" stroke="#e2e8f0" stroke-width="1"/>'
    +'<text x="'+bR2(g.mx)+'" y="'+bR2(g.my+4)+'" text-anchor="middle" font-family="'+bEsc(lf)+'" font-size="11" font-weight="600" fill="'+bEsc(col)+'">'+bEsc(txt)+'</text>')
  }
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">'
  +'<title>'+bEsc(board.title||'Sprig board')+'</title>'
  +'<defs><pattern id="bdots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r=".9" fill="#dddde8"/></pattern>'
  +'<filter id="bsh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0f172a" flood-opacity=".10"/></filter>'
  +defs.join('')+'</defs>'
  +'<rect width="'+W+'" height="'+H+'" fill="#f8fafc"/>'
  +'<rect width="'+W+'" height="'+H+'" fill="url(#bdots)"/>'
  +'<g transform="translate('+bR2(tx)+' '+bR2(ty)+')">'
  +sections.join('')+edgeOut.join('')+cards.join('')+labelOut.join('')
  +'</g></svg>'
}
function boardExportSvg(){
 files.close()
 const markup=boardSvgMarkup()
 if(!markup){toast('Add a card before exporting');return}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([markup],{type:'image/svg+xml'}))
 a.download=boardFileName()+'.svg';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 toast('Exported SVG')
}
function boardExport(){
 files.close()
 const payload={boardId:board.boardId,title:board.title,spotlightEnabled:board.spotlightEnabled!==false,chapterFilter:board.chapterFilter,view:board.view||{x:bR2(bx),y:bR2(by),zoom:bR2(bz)},nodes:board.nodes,edges:board.edges,slides:bEnsureSlides()}
 if(Array.isArray(board.order))payload.order=board.order
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}))
 a.download=boardFileName()+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 toast('Exported JSON board')
}
function boardNew(){
 if(!confirm('Start a blank board? The current board will be replaced.'))return
 files.close()
 board={boardId:bId('board'),title:'Untitled board',spotlightEnabled:true,chapterFilter:'All',view:null,nodes:[],edges:[]}
 bSelectedNode=null;bSelectedEdge=null;bEditingNodeId=null
 hideBoardEdgeEditor();bModal.hidden=true;stopBoardConnect()
 bTitleInput.value=board.title
 boardSave()
 if(bReady){renderAll();boardFit()}
}
function boardRename(){
 files.close()
 if(!bReady)return
 bTitleInput.focus();bTitleInput.select()
}
function boardImportPick(){files.close();bPick.click()}
function validBoardFile(d){
 if(!d||typeof d!=='object'||Array.isArray(d))return false
 if(!Array.isArray(d.nodes)||d.nodes.length>500)return false
 if(d.edges!=null&&(!Array.isArray(d.edges)||d.edges.length>1000))return false
 if(d.title!=null&&typeof d.title!=='string')return false
 const ids=new Set()
 for(const n of d.nodes){
  if(!n||typeof n!=='object'||typeof n.id!=='string'||!n.id||ids.has(n.id)||!B_NODE_TYPES.includes(n.type))return false
  if(n.data!=null&&typeof n.data!=='object')return false
  if(!n.position||typeof n.position!=='object'||!Number.isFinite(Number(n.position.x))||!Number.isFinite(Number(n.position.y)))return false
  ids.add(n.id)
 }
 for(const e of d.edges||[]){
  if(!e||typeof e!=='object'||typeof e.id!=='string'||!e.id)return false
  if(typeof e.source!=='string'||typeof e.target!=='string'||e.source===e.target)return false
  if(!ids.has(e.source)||!ids.has(e.target))return false
  if(e.data!=null&&typeof e.data!=='object')return false
 }
 return true
}
async function importBoardFile(){
 const file=bPick.files&&bPick.files[0]
 if(!file)return
 try{
  const raw=JSON.parse(await file.text())
  if(!validBoardFile(raw))throw Error('invalid')
  if(!confirm('Replace the current board with this file?'))return
  board=normalizeBoard(raw)
  bSelectedNode=null;bSelectedEdge=null;bEditingNodeId=null
  hideBoardEdgeEditor();bModal.hidden=true;stopBoardConnect()
  bTitleInput.value=board.title
  boardSave();renderAll()
  if(applyStoredView())applyBCamera();else boardFit()
  toast('Board imported')
 }catch{alert('Choose a valid Sprig board JSON file (nodes with positions, and edges).')}
 bPick.value=''
}

/* ---------- Initialization and mode switching ---------- */
function applyStoredView(){
 const v=board.view
 if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.y)||!Number.isFinite(v.zoom))return false
 if(v.zoom<B_MIN_ZOOM||v.zoom>B_MAX_ZOOM)return false
 bx=v.x;by=v.y;bz=v.zoom
 return true
}
function initBoard(){
 if(bReady)return
 bReady=true
 bTitleInput.value=board.title
 bTitleInput.addEventListener('input',()=>{board.title=bTitleInput.value.trim()||'Untitled board';boardSave()})
 bTitleInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();bTitleInput.blur()}})
 bTitleInput.addEventListener('blur',()=>{if(!bTitleInput.value.trim()){board.title='Untitled board';bTitleInput.value=board.title;boardSave()}})

 bCanvas.addEventListener('pointerdown',onBoardCanvasDown)
 bCanvas.addEventListener('pointermove',e=>{
  if(bDrawSection){
   const mq=$id('bMarquee')
   const l=Math.min(bDrawSection.sx,e.clientX),t=Math.min(bDrawSection.sy,e.clientY)
   mq.style.left=l+'px';mq.style.top=t+'px'
   mq.style.width=Math.abs(e.clientX-bDrawSection.sx)+'px';mq.style.height=Math.abs(e.clientY-bDrawSection.sy)+'px'
   return
  }
  if(bMarquee){
   const mq=$id('bMarquee')
   const l=Math.min(bMarquee.sx,e.clientX),t=Math.min(bMarquee.sy,e.clientY)
   mq.style.left=l+'px';mq.style.top=t+'px'
   mq.style.width=Math.abs(e.clientX-bMarquee.sx)+'px';mq.style.height=Math.abs(e.clientY-bMarquee.sy)+'px'
   return
  }
  if(bPan){bx=e.clientX-bPan.x;by=e.clientY-bPan.y;applyBCamera()}
 })
 bCanvas.addEventListener('pointerup',endBoardPan)
 bCanvas.addEventListener('pointercancel',endBoardPan)
 bCanvas.addEventListener('lostpointercapture',endBoardPan)
 bCanvas.addEventListener('wheel',onBoardWheel,{passive:false})
 bCanvas.addEventListener('contextmenu',e=>e.preventDefault())
 bMini.addEventListener('click',onMiniClick)

 // Edge editor
 $id('bEeClose').addEventListener('click',closeBoardEdgeEditor)
 bEeLabel.addEventListener('input',()=>{
  const edge=bEdge(bSelectedEdge);if(!edge)return
  edge.data.label=bEeLabel.value.replace(/\s+/g,' ').trimStart()
  boardSave();renderBoardEdges()
 })
 for(const btn of bEdgeEditor.querySelectorAll('.b-ee-colors button')){
  btn.addEventListener('click',()=>{
   const edges=bSelectedEdges.size?[...bSelectedEdges].map(id=>bEdge(id)).filter(Boolean):(bSelectedEdge&&bEdge(bSelectedEdge)?[bEdge(bSelectedEdge)]:[])
   if(!edges.length)return
   for(const e of edges)e.data.color=btn.dataset.color
   syncEdgeEditor(edges[edges.length-1]);boardCommit();boardSave();renderBoardEdges()
  })
 }
 bEeDashed.addEventListener('click',()=>{
  const edge=bEdge(bSelectedEdge);if(!edge)return
  edge.data.style=edge.data.style==='dashed'?'solid':'dashed'
  syncEdgeEditor(edge);boardSave();renderBoardEdges()
 })
 for(const btn of bEdgeEditor.querySelectorAll('.b-ee-route')){
  btn.addEventListener('click',()=>{
   const edge=bEdge(bSelectedEdge);if(!edge)return
   edge.data.route=btn.dataset.route
   syncEdgeEditor(edge);boardSave();renderBoardEdges()
  })
 }
 if(bEeChapter)bEeChapter.addEventListener('change',()=>{
  const edge=bEdge(bSelectedEdge);if(!edge)return
  edge.data.chapter=bEeChapter.value.trim()
  boardSave();renderAll()
 })
 $id('bEeDelete').addEventListener('click',deleteSelectedEdge)

 // Card modal
 $id('bModalClose').addEventListener('click',closeBoardModal)
 $id('bModalCancel').addEventListener('click',closeBoardModal)
 $id('bModalSave').addEventListener('click',saveBoardModal)
 $id('bEditDelete').addEventListener('click',deleteEditingNode)
 $id('bEditUpload').addEventListener('click',uploadBoardImage)
 bModal.addEventListener('pointerdown',e=>{if(e.target===bModal)closeBoardModal()})

 bPick.addEventListener('change',importBoardFile)
 $id('bSearchInput').addEventListener('input',e=>renderBoardSearch(e.target.value))
 $id('bSearchInput').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeBoardSearch()}})
 $id('bSearchClose').addEventListener('click',closeBoardSearch)
 $id('bTlClose').addEventListener('click',()=>{$id('bTimeline').hidden=true})
 $id('bStClose').addEventListener('click',()=>{bStudioPickMode=false;$id('bStPickBtn').setAttribute('aria-pressed','false');bCanvas.classList.remove('studio-pick');bSetStudioOpen(false)})
 $id('bStPickBtn').addEventListener('click',()=>{
  bStudioPickMode=!bStudioPickMode
  $id('bStPickBtn').setAttribute('aria-pressed',String(bStudioPickMode))
  bCanvas.classList.toggle('studio-pick',bStudioPickMode)
  if(bStudioPickMode)toast('Click cards on the board to add/remove from slide')
 })
 $id('bPresNotesBtn').addEventListener('click',()=>{
  const pop=$id('bPresNotesPop'),btn=$id('bPresNotesBtn')
  const show=pop.hidden
  pop.hidden=!show
  btn.setAttribute('aria-pressed',String(show))
 })
 $id('bPresCardNotesBtn').addEventListener('click',()=>{
  const ids=bPresMode==='studio'?(bStudioSlideList()[bPresIdx]?.ids||[]):(bOrderedSlides()[bPresIdx]||[])
  const chars=ids.map(id=>bNode(id)).filter(n=>n&&n.type==='character')
  if(!chars.length){toast('No character card on this slide');return}
  const anyHidden=chars.some(n=>n.data.expanded===false)
  for(const n of chars){
   n.data.expanded=anyHidden
   const v=bViews.get(n.id);if(!v||!v.el)continue
   const body=v.el.querySelector('.b-char-body')||v.el.querySelector('.b-card')
   const existing=v.el.querySelector('.b-notes')
   if(anyHidden&&!existing&&body){
    const div=bEl('div','b-notes')
    div.dataset.inline='notes'
    div.title='Double-click to edit (Ctrl+B/I/U/H)'
    div.innerHTML=bSanitizeHtml(n.data.notes||'Add notes…')
    body.append(div)
   }else if(!anyHidden&&existing){
    existing.remove()
   }
   v.w=v.el.offsetWidth;v.h=v.el.offsetHeight
  }
  $id('bPresCardNotesBtn').setAttribute('aria-pressed',String(anyHidden))
  boardSave();renderBoardEdges()
  bDimPresFocus(ids)
 })
 $id('bStAdd').addEventListener('click',()=>{
  const slides=bEnsureSlides()
  slides.push({id:bId('slide'),nodeIds:[],slideNote:'',presenterNote:''})
  bStudioIdx=slides.length-1
  boardSave();renderBoardStudio()
 })
 $id('bStPlay').addEventListener('click',startBoardStudioPresent)
 $id('bStSlideNote').addEventListener('input',e=>{
  const cur=bEnsureSlides()[bStudioIdx];if(!cur)return
  cur.slideNote=e.target.value;boardSave()
 })
 $id('bStPresNote').addEventListener('input',e=>{
  const cur=bEnsureSlides()[bStudioIdx];if(!cur)return
  cur.presenterNote=e.target.value;boardSave()
 })
 $id('bTlPresent').addEventListener('click',()=>startBoardPresent(0))
 $id('bPresPrev').addEventListener('click',()=>bBoardPresStep(-1))
 $id('bPresNext').addEventListener('click',()=>bBoardPresStep(1))
 $id('bPresHideBtn').addEventListener('click',()=>{
  const on=document.body.classList.toggle('b-pres-hide-others')
  $id('bPresHideBtn').setAttribute('aria-pressed',String(on))
 })
 $id('bPresExit').addEventListener('click',exitBoardPresent)
 for(const btn of $id('bNtFmt').querySelectorAll('button[data-fmt]')){
  btn.addEventListener('mousedown',ev=>{
   ev.preventDefault()
   const cmd=btn.dataset.fmt
   if(cmd==='bold')document.execCommand('bold')
   else if(cmd==='italic')document.execCommand('italic')
   else if(cmd==='underline')document.execCommand('underline')
   else if(cmd==='ul')document.execCommand('insertUnorderedList')
   else if(cmd==='ol')document.execCommand('insertOrderedList')
   else if(cmd==='mark'){
    const sel=window.getSelection()
    if(!sel||!sel.rangeCount||sel.isCollapsed)return
    const parent=sel.anchorNode?.parentElement?.closest?.('mark')
    if(parent){parent.replaceWith(document.createTextNode(parent.textContent))}
    else{
     const r=sel.getRangeAt(0),mark=document.createElement('mark')
     try{r.surroundContents(mark)}catch{document.execCommand('hiliteColor',false,'#fef08a')}
    }
   }
  })
 }
 window.addEventListener('resize',()=>{
  if(!document.body.classList.contains('board-mode'))return
  bSyncStudioNotesHeight();drawMini();updateMiniViewport()
  if(bPresIdx>=0){if(bPresMode==='studio')goBoardStudioSlide(bPresIdx);else goBoardPresent(bPresIdx)}
 })
 document.addEventListener('keydown',onBoardKey)

 // Floating node toolbox & quick popover
 $id('bNtMedia').addEventListener('click',()=>openQuickPop('media'))
 $id('bNtTag').addEventListener('click',()=>openQuickPop('tag'))
 $id('bNtFit').addEventListener('click',()=>{
  const node=bSelectedNode?bNode(bSelectedNode):null;if(!node)return
  node.data.imageFit=node.data.imageFit==='square'?'fit':'square'
  boardSave();renderAll()
 })
 $id('bNtNotes').addEventListener('click',()=>{
  const node=bSelectedNode?bNode(bSelectedNode):null;if(!node||node.type!=='character')return
  node.data.expanded=node.data.expanded===false
  boardSave();renderAll()
 })
 $id('bNtLock').addEventListener('click',()=>{
  const node=bSelectedNode?bNode(bSelectedNode):null;if(!node||node.type!=='section')return
  node.data.locked=node.data.locked!==true
  boardSave();renderAll()
  toast(node.data.locked?'Section locked':'Section unlocked')
 })
 $id('bNtReveal').addEventListener('click',()=>{
  const targets=bSelectedNodes.size
   ?[...bSelectedNodes].map(id=>bNode(id)).filter(n=>n&&(n.type==='media'||n.type==='character'))
   :(bSelectedNode&&(bNode(bSelectedNode)?.type==='media'||bNode(bSelectedNode)?.type==='character')?[bNode(bSelectedNode)]:[])
  if(!targets.length)return
  const next=!targets.every(n=>n.data.revealOnPresent===true)
  for(const n of targets)n.data.revealOnPresent=next
  boardCommit();boardSave();renderAll()
  toast(next?'Image(s) hidden until presented':'Image(s) always visible')
 })
 $id('bNtFront').addEventListener('click',()=>boardMoveZ('front'))
 $id('bNtBack').addEventListener('click',()=>boardMoveZ('back'))
 const bNtType=$id('bNtType')
 if(bNtType)bNtType.addEventListener('change',()=>{
  const node=bSelectedNode?bNode(bSelectedNode):null
  const nt=bNtType.value
  if(!node||node.type==='section'||node.type===nt||!B_NODE_TYPES.includes(nt))return
  const d=node.data||{}
  const title=d.title||d.name||''
  const body=d.text||d.notes||(Array.isArray(d.items)?d.items.map(i=>i.text).join('\n'):'')
  const img=d.imageUrl||d.url||''
  const next={chapter:d.chapter||'',tags:Array.isArray(d.tags)?d.tags:bParseTags(d.chapter),width:d.width}
  if(nt==='character'){
   next.name=title||'Untitled';next.badge=d.badge||'';next.imageUrl=img;next.imageFit=d.imageFit||'fit';next.notes=body;next.expanded=true
  }else if(nt==='note'){
   next.title=title;next.badge=d.badge||'Note';next.text=body;next.color=d.color||'amber'
  }else if(nt==='media'){
   next.title=title;next.url=img;next.kind=ytInfo(img)?'youtube':'image';next.imageFit=d.imageFit||'fit';next.notes=body
  }else if(nt==='todo'){
   next.title=title||'Checklist'
   next.items=Array.isArray(d.items)&&d.items.length?d.items:body.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).slice(0,100).map(text=>({id:bId('t'),text,done:false}))
  }else if(nt==='text'){
   next.text=body||title||'Text'
  }
  node.type=nt;node.data=normBoardNode({id:node.id,type:nt,position:node.position,data:next}).data
  boardCommit();boardSave();renderAll()
  toast('Switched to '+nt)
 })
 for(const btn of $id('bNtColors').querySelectorAll('button')){
  btn.addEventListener('click',()=>{
   const notes=bSelectedNodes.size
    ?[...bSelectedNodes].map(id=>bNode(id)).filter(n=>n&&n.type==='note')
    :(bSelectedNode&&bNode(bSelectedNode)?.type==='note'?[bNode(bSelectedNode)]:[])
   if(!notes.length)return
   for(const n of notes)n.data.color=btn.dataset.color
   boardCommit();boardSave();renderAll()
  })
 }
 $id('bNtDup').addEventListener('click',boardDuplicateSelected)
 $id('bNtDelete').addEventListener('click',()=>{
  if(!bSelectedNode)return
  const id=bSelectedNode
  board.nodes=board.nodes.filter(n=>n.id!==id)
  board.edges=board.edges.filter(edge=>edge.source!==id&&edge.target!==id)
  bSelectedNode=null;closeQuickPop();boardSave();renderAll();toast('Card deleted')
 })
 $id('bQpClose').addEventListener('click',closeQuickPop)
 $id('bQpSave').addEventListener('click',applyQuickPop)
 $id('bQpClear').addEventListener('click',()=>{$id('bQpInput').value='';applyQuickPop()})
 $id('bQpInput').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();applyQuickPop()}else if(e.key==='Escape'){e.preventDefault();closeQuickPop()}})
 $id('bQpKindImage').addEventListener('click',()=>{
  bQpKind='image'
  $id('bQpKindImage').setAttribute('aria-pressed','true')
  $id('bQpKindYoutube').setAttribute('aria-pressed','false')
  $id('bQpInput').placeholder='https://…/image.png'
 })
 $id('bQpKindYoutube').addEventListener('click',()=>{
  bQpKind='youtube'
  $id('bQpKindYoutube').setAttribute('aria-pressed','true')
  $id('bQpKindImage').setAttribute('aria-pressed','false')
  $id('bQpInput').placeholder='https://youtube.com/watch?v=…'
 })
 $id('bQpUpload').addEventListener('click',()=>{
  const input=document.createElement('input')
  input.type='file';input.accept='image/*'
  input.addEventListener('change',()=>{
   const file=input.files&&input.files[0];if(!file)return
   if(file.size>3*1024*1024){toast('Choose an image under 3 MB');return}
   const r=new FileReader()
   r.onload=()=>{
    if(typeof r.result==='string'&&/^data:image\//i.test(r.result)){
     bQpKind='image';$id('bQpInput').value=r.result;applyQuickPop()
    }
   }
   r.readAsDataURL(file)
  })
  input.click()
 })

 // Clicking outside the edge editor closes it (canvas and cards handle their own clicks).
 document.addEventListener('pointerdown',e=>{
  if(!bReady||!document.body.classList.contains('board-mode'))return
  if(bEdgeEditor.hidden)return
  if(e.target.closest&&e.target.closest('#bEdgeEditor,.b-edge-label,.b-edge-hit'))return
  closeBoardEdgeEditor()
 },true)

 renderAll()
}
function switchBoardMode(mode){
 const isBoard=mode==='board'
 const active=document.body.classList.contains('board-mode')
 if(isBoard===active)return
 if(isBoard){
  if(typeof slide!=='undefined'&&slide>=0&&typeof exitShow==='function')exitShow()
  document.body.classList.add('board-mode')
  $id('modeMap').setAttribute('aria-pressed','false')
  $id('modeBoard').setAttribute('aria-pressed','true')
  const first=!bReady
  initBoard()
  bTitleInput.value=board.title
  if(first){
   if(applyStoredView())applyBCamera()
   else if(board.nodes.length)requestAnimationFrame(()=>{if(document.body.classList.contains('board-mode'))boardFit()})
  }else applyBCamera()
 }else{
  if(bPresIdx>=0||document.body.classList.contains('b-presenting'))exitBoardPresent()
  if(!$id('bStudio').hidden)bSetStudioOpen(false)
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()
  closeBoardModal();hideBoardEdgeEditor();stopBoardConnect()
  bSelectedNode=null;bSelectedEdge=null
  document.body.classList.remove('board-mode')
  $id('modeMap').setAttribute('aria-pressed','true')
  $id('modeBoard').setAttribute('aria-pressed','false')
  try{camera();positionBars()}catch{}
 }
}
