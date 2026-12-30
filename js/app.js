const paths={note:'M4 3h16v13l-5 5H4ZM8 8h8M8 12h6M15 21v-5h5',text:'M4 7V4h16v3M12 4v16M8 20h8',link:'M10 14a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2',down:'M6 9l6 6 6-6',list:'M4 5h1m4 0h12M4 12h1m4 0h12M4 19h1m4 0h12',play:'M6 4l14 8-14 8Z',undo:'M9 4L3 10l6 6M4 10h10q7 0 7 9',redo:'M15 4l6 6-6 6M20 10H10q-7 0-7 9',child:'M4 4v11h9m4-4v8m-4-4h8',peer:'M3 6h12M3 17h7m7-4v8m-4-4h8',pen:'M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',music:'M9 17V5l12-2v12M9 17a3 3 0 1 1-3-3h3M21 15a3 3 0 1 1-3-3h3',pin:'M12 22Q-3 5 12 2Q27 5 12 22M15 10a11 11 0 1 1-6 0a3 3 0 1 1 6 0',announce:'M3 10l16-6v16L3 14ZM6 15l2 6h4l-2-5',wallet:'M3 7l15-4v4M3 7h18v13H3zM21 11h-6v5h6',zone:'M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',boundary:'M5 4h2M11 4h2M17 4h2M20 7v2M20 13v2M19 18h-2M13 18h-2M7 18H5M4 15v-2M4 9V7',summary:'M4 4h2a3 3 0 0 1 3 3v2a3 3 0 0 0 3 3 3 3 0 0 0-3 3v2a3 3 0 0 1-3 3H4M14 9h6v6h-6z',filePlus:'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9ZM14 3v6h6M12 12v6M9 15h6',template:'M4 4h7v7H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 13h7v7H4z',upload:'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',download:'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',image:'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M16 8a1 1 0 1 1-2 0a1 1 0 1 1 2 0',person:'M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8M4.5 20.5a7.5 7.5 0 0 1 15 0',sticky:'M5 4h14a1 1 0 0 1 1 1v9l-6 6H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM14 20v-5a1 1 0 0 1 1-1h5',media:'M4 5h16v14H4zM10 9l5 3-5 3Z'}
function icon(k){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.i)))

const palette=['#8256e9','#159e88','#e57c36','#4284db','#da5289','#9c8720']
const CONNECTORS=['curved','straight','orthogonal']
const LAYOUTS=['Mind map','Logic chart','Org chart']
const MAX_TOPIC_TEXT=2000
const MIN_TOPIC_W=72
const MIN_ZONE_W=120
const MIN_ZONE_H=80
const ZONE_DEFAULTS={w:360,h:240,fill:'#ecebf8',border:'#a59dcc',borderStyle:'dashed',opacity:0.82}
const $id=(id)=>document.getElementById(id)

function uid(){try{if(crypto.randomUUID)return crypto.randomUUID()}catch{}return 'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)}
function topic(t,c=[],color=0,symbol=''){return {t,c,color,symbol}}
function branch(t,color,s,...items){return topic(t,items.map(a=>topic(a)),color,s)}
function starterMap(){
 return {layout:'Mind map',connector:'curved',presentNotes:true,root:topic('Central Topic',Array.from({length:4},(_,i)=>topic('Main Topic '+(i+1),Array.from({length:2},(_,j)=>topic('Subtopic '+(i+1)+'.'+(j+1))),i))),links:[],notes:[],floating:[],zones:[]}
}
function blankDoc(){return {layout:'Mind map',connector:'curved',presentNotes:true,root:topic('Central Topic',[],0),links:[],notes:[],floating:[],zones:[]}}
const legacyBackupKey='sprigLegacySampleBackup'

/* ---------- Document normalization and migration ---------- */
function isHex(v){return typeof v==='string'&&/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)}
function normColor(v,fallback='#ffffff'){
 if(!isHex(v))return fallback
 let h=v.slice(1).toLowerCase()
 if(h.length===3)h=h.split('').map(c=>c+c).join('')
 return '#'+h
}
function normConn(v){return typeof v==='string'&&CONNECTORS.includes(v)?v:''}
function normSize(v){
 let w=null,h=null
 if(Array.isArray(v)){w=Number(v[0]);h=Number(v[1])}
 else if(v&&typeof v==='object'){w=Number(v.w);h=Number(v.h)}
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return null
 return {w:Math.round(Math.min(1600,Math.max(MIN_TOPIC_W,w))),h:Math.round(Math.min(1600,Math.max(28,h)))}
}
function normStyle(s){
 if(!s||typeof s!=='object'||Array.isArray(s))return null
 const out={}
 if(isHex(s.fill))out.fill=normColor(s.fill)
 if(isHex(s.color))out.color=normColor(s.color)
 if(isHex(s.border))out.border=normColor(s.border)
 if(Number.isFinite(Number(s.radius))&&s.radius!==''&&s.radius!=null)out.radius=Math.min(999,Math.max(0,Math.round(Number(s.radius))))
 if(Number.isFinite(Number(s.fontSize))&&s.fontSize!==''&&s.fontSize!=null)out.fontSize=Math.min(72,Math.max(10,Math.round(Number(s.fontSize))))
 return Object.keys(out).length?out:null
}
function normZone(z){
 if(!z||typeof z!=='object'||typeof z.id!=='string')return null
 const w=Number.isFinite(Number(z.w))&&z.w!==null&&z.w!==''?Number(z.w):ZONE_DEFAULTS.w
 const h=Number.isFinite(Number(z.h))&&z.h!==null&&z.h!==''?Number(z.h):ZONE_DEFAULTS.h
 const op=Number.isFinite(Number(z.opacity))&&z.opacity!==null&&z.opacity!==''?Number(z.opacity):ZONE_DEFAULTS.opacity
 return {
  id:z.id,
  title:typeof z.title==='string'?z.title.slice(0,90):'',
  x:Number.isFinite(Number(z.x))?Number(z.x):0,
  y:Number.isFinite(Number(z.y))?Number(z.y):0,
  w:Math.round(Math.min(5000,Math.max(MIN_ZONE_W,w))),
  h:Math.round(Math.min(5000,Math.max(MIN_ZONE_H,h))),
  fill:isHex(z.fill)?normColor(z.fill):ZONE_DEFAULTS.fill,
  border:isHex(z.border)?normColor(z.border):ZONE_DEFAULTS.border,
  borderStyle:['solid','dashed','dotted'].includes(z.borderStyle)?z.borderStyle:ZONE_DEFAULTS.borderStyle,
  opacity:Math.min(1,Math.max(.08,op)),
  locked:Boolean(z.locked)
 }
}
function normalizeZonesList(target=doc){
 const ids=new Set()
 target.zones=(Array.isArray(target.zones)?target.zones:[]).map(normZone).filter(a=>a&&!ids.has(a.id)&&ids.add(a.id))
}
function normalizeTopicData(t){
 if(!t||typeof t!=='object')return t
 if(typeof t.t!=='string')t.t=''
 if(typeof t.rt==='string'&&t.rt.trim()){
  const clean=cleanTopicHTML(t.rt)
  if(hasTopicFormatting(clean))t.rt=clean
  else{const txt=topicHTMLToText(clean);if(txt)t.t=txt;delete t.rt}
 }else delete t.rt
 if(t.t.length>MAX_TOPIC_TEXT)t.t=t.t.slice(0,MAX_TOPIC_TEXT)
 if(typeof t.note==='string'){const n=cleanNote(t.note);if(n&&n.replace(/<[^>]*>/g,'').trim()||/<(ul|ol|li|a)\b/i.test(n))t.note=n;else delete t.note}else delete t.note
 if(typeof t.img!=='string'||!/^data:image\//i.test(t.img))delete t.img
 const size=normSize(t.size);if(size)t.size=size;else delete t.size
 const style=normStyle(t.style);if(style)t.style=style;else delete t.style
 const conn=normConn(t.conn);if(conn)t.conn=conn;else delete t.conn
 if(typeof t.symbol!=='string'||!Object.hasOwn(paths,t.symbol))t.symbol=''
 if(!Number.isInteger(t.color)||!palette[t.color])t.color=0
 if(!Array.isArray(t.c))t.c=[]
 for(const child of t.c)normalizeTopicData(child)
 return t
}
function normalizeDoc(d){
 if(!d||typeof d!=='object'||!d.root||typeof d.root!=='object')d=starterMap()
 if(!LAYOUTS.includes(d.layout))d.layout='Mind map'
 d.connector=normConn(d.connector)||'curved'
d.dragMode=d.dragMode==='free'?'free':'auto'
 if(typeof d.presentNotes!=='boolean')d.presentNotes=true
 const mo=d.motion&&typeof d.motion==='object'?d.motion:{}
 d.motion={style:['morph','fade','none'].includes(mo.style)?mo.style:'morph',speed:['fast','normal','slow'].includes(mo.speed)?mo.speed:'normal',reveals:mo.reveals!==false}
 normalizeTopicData(d.root)
 if(typeof d.root.uid!=='string'||!d.root.uid)d.root.uid=uid()
 d.links=Array.isArray(d.links)?d.links:[]
 d.notes=Array.isArray(d.notes)?d.notes:[]
 d.floating=Array.isArray(d.floating)?d.floating:[]
 for(const f of d.floating){
  normalizeTopicData(f)
  delete f.zone
  if(!Array.isArray(f.anchor)||!Number.isFinite(f.anchor[0])||!Number.isFinite(f.anchor[1]))f.anchor=[0,0,1]
  if(![1,-1].includes(f.anchor[2]))f.anchor[2]=1
 }
 normalizeZonesList(d)
 return d
}
function loadInitialDoc(){
 let loaded=null
 try{
  const existing=JSON.parse(localStorage.sprig1)
  if(existing){
   loaded=existing
   // The old starter often contains test notes, positions and relationships.
   // Archive the full document before migrating, only once per browser storage.
   if(existing.root?.t==='Campus Festival'&&!localStorage.getItem(legacyBackupKey)){
    localStorage.setItem(legacyBackupKey,JSON.stringify(existing))
    loaded=starterMap()
    if(LAYOUTS.includes(existing.layout))loaded.layout=existing.layout
   }
  }
 }catch{}
 return loaded||starterMap()
}
let doc=normalizeDoc(loadInitialDoc())

/* ---------- State ---------- */
let sel=doc.root,past=[],future=[],nodes=[],active=null,selectedNode=null,multiNodes=new Set(),z=1,x=0,y=0,slide=-1,slides=[],drag=null
let source=null,relations=[],marks=[],placing=false,zoning=false,zoneDraft=null,moving=null
let zoneViews=[],selZoneId=null,selConn=null,selConnNode=null
let editingNode=null,editingNew=false,editingOriginal=''
let stageSnapshot=null,lines=null
let resume=null,canvasQueue=[],deckQueue=[],rootOverview=0,entry=new Map(),upEntry=new Map(),lastFrame=null,hideTimer
let morphAnims=[],prevCanvasVisible=null,pointIndicator=null,lastNoteHTML=''

/* ---------- DOM references ---------- */
const connectorSel=$id('connector')
const dragModeSel=$id('dragMode')
if(dragModeSel){
 dragModeSel.value=doc.dragMode||'auto'
 dragModeSel.addEventListener('change',()=>{preserve(()=>{doc.dragMode=dragModeSel.value==='free'?'free':'auto'})})
}
const childBtn=document.querySelector('#topicGroup [data-i="child"]')||document.querySelector('[data-i="child"]')
const imgBtn=$id('imgBtn'),imgRemoveBtn=$id('imgRemove'),imgPick=$id('imgPick')
const contextBar=$id('contextBar'),fmtGroup=$id('fmtGroup'),topicGroup=$id('topicGroup'),connGroup=$id('connGroup')
const autoSizeBtn=$id('autoSizeBtn'),styleBtn=$id('styleBtn'),connBranchBtn=$id('connBranchBtn')
const stylePopover=$id('stylePopover'),stFill=$id('stFill'),stColor=$id('stColor'),stBorder=$id('stBorder'),stRadius=$id('stRadius'),stSize=$id('stSize')
const zoneBarEl=$id('zoneBar'),znFill=$id('znFill'),znBorder=$id('znBorder'),znStyle=$id('znStyle'),znOpacity=$id('znOpacity'),znOpacityVal=$id('znOpacityVal'),znLock=$id('znLock')
const stageNote=$id('stageNote'),stageNoteBody=$id('stageNoteBody')
const notesToggleBtn=$id('notesToggle')
const imageViewer=$id('imageViewer'),imageViewerPic=$id('imageViewerPic'),imageViewerClose=$id('imageViewerClose')
const ghosts=$id('morphGhosts'),motionBtn=$id('motionBtn'),motionPanel=$id('motionPanel'),moStyle=$id('moStyle'),moSpeed=$id('moSpeed'),moReveals=$id('moReveals'),moNotes=$id('moNotes')

/* ======================================================================
   ZONES: freeform visual grouping boxes. They never own or move topics.
   ====================================================================== */
function hexToRgba(hex,a){
 const c=normColor(hex,'#ffffff'),n=parseInt(c.slice(1),16)
 return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+Number(a.toFixed(3))+')'
}
function applyZoneFrame(el,zone){
 el.style.left=zone.x+'px';el.style.top=zone.y+'px';el.style.width=zone.w+'px';el.style.height=zone.h+'px'
 el.style.background=hexToRgba(zone.fill,zone.opacity)
 el.style.border='2px '+zone.borderStyle+' '+hexToRgba(zone.border,Math.min(1,.25+zone.opacity*.75))
 el.classList.toggle('locked',Boolean(zone.locked))
}
function drawZones(){
 zoneViews=[];normalizeZonesList()
 for(const zone of doc.zones){
  const el=document.createElement('section');el.className='zone-frame';el.tabIndex=0;el.dataset.zoneId=zone.id
  el.setAttribute('role','group');el.setAttribute('aria-label','Zone: '+(zone.title||'Untitled'))
  applyZoneFrame(el,zone)
  const title=document.createElement('div');title.className='zone-title';title.textContent=zone.title||'';title.title='Double-click to rename zone'
  el.append(title)
  for(const dir of ['nw','n','ne','e','se','s','sw','w']){
   const h=document.createElement('span');h.className='zh '+dir;h.dataset.dir=dir;h.setAttribute('aria-hidden','true');el.append(h)
  }
  world.append(el)
  const view={zone,el,title};zoneViews.push(view)
  bindZone(view)
 }
}
function bindZone(view){
 const {zone,el}=view
 el.onpointerdown=e=>{
  if(slide>=0||!el.isConnected||e.button!==0||e.target.closest('.zh')||e.target.closest('input'))return
  if(zone.locked&&!e.target.closest('.zone-title'))return
  e.stopPropagation()
  if(editingNode)commitInline()
  selectZone(zone.id)
  if(zone.locked||e.target.closest('.zone-title'))return
  el.setPointerCapture(e.pointerId)
  const ox=zone.x,oy=zone.y
  let dx=0,dy=0
  zoneBarEl.hidden=true
  el.onpointermove=m=>{
   dx=(m.clientX-e.clientX)/z;dy=(m.clientY-e.clientY)/z
   el.style.transform='translate('+dx+'px,'+dy+'px)'
  }
  el.onlostpointercapture=()=>{
   el.onpointermove=null;el.onlostpointercapture=null;el.style.transform=''
   if(Math.hypot(dx,dy)*z<4){if(selZoneId===zone.id){zoneBarEl.hidden=false;syncZoneBar(zone);positionBars()}return}
   preserve(()=>{const zz=doc.zones.find(a=>a.id===zone.id);if(zz){zz.x=Math.round(ox+dx);zz.y=Math.round(oy+dy)}})
  }
 }
 el.ondblclick=e=>{
  if(slide<0&&e.target.closest('.zone-title')){e.stopPropagation();selectZone(zone.id);editZoneTitle(zone.id)}
 }
 el.onkeydown=e=>{
  if(e.target!==el)return
  if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();selectZone(zone.id)}
  else if(e.key==='F2'){e.preventDefault();e.stopPropagation();selectZone(zone.id);editZoneTitle(zone.id)}
  else if((e.key==='Delete'||e.key==='Backspace')&&selZoneId===zone.id){e.preventDefault();e.stopPropagation();removeZone(zone.id)}
 }
 el.onfocus=()=>{if(slide<0&&selZoneId!==zone.id)selectZone(zone.id)}
 el.querySelectorAll('.zh').forEach(h=>{
  h.onpointerdown=e=>{
   if(slide>=0||e.button!==0)return
   e.stopPropagation();e.preventDefault()
   selectZone(zone.id)
   h.setPointerCapture(e.pointerId)
   const dir=h.dataset.dir,s={x:zone.x,y:zone.y,w:zone.w,h:zone.h},sx=e.clientX,sy=e.clientY
   let rect={...s},moved=false
   h.onpointermove=m=>{
    const dx=(m.clientX-sx)/z,dy=(m.clientY-sy)/z
    moved=moved||Math.abs(dx)+Math.abs(dy)>1
    let l=s.x,t=s.y,r=s.x+s.w,b=s.y+s.h
    if(dir.includes('e'))r=Math.max(l+MIN_ZONE_W,s.x+s.w+dx)
    if(dir.includes('w'))l=Math.min(r-MIN_ZONE_W,s.x+dx)
    if(dir.includes('s'))b=Math.max(t+MIN_ZONE_H,s.y+s.h+dy)
    if(dir.includes('n'))t=Math.min(b-MIN_ZONE_H,s.y+dy)
    rect={x:Math.round(l),y:Math.round(t),w:Math.round(r-l),h:Math.round(b-t)}
    Object.assign(el.style,{left:rect.x+'px',top:rect.y+'px',width:rect.w+'px',height:rect.h+'px'})
    zoneBarEl.hidden=true
   }
   h.onlostpointercapture=()=>{
    h.onpointermove=null;h.onlostpointercapture=null
    if(!moved){const zz=zoneById(zone.id);if(selZoneId===zone.id&&zz){zoneBarEl.hidden=false;syncZoneBar(zz);positionBars()}return}
    preserve(()=>{const zz=doc.zones.find(a=>a.id===zone.id);if(zz)Object.assign(zz,rect)})
   }
   h.onpointerup=()=>{try{h.releasePointerCapture(e.pointerId)}catch{}}
  }
 })
}
function selectZone(id){
 const zone=doc.zones.find(a=>a.id===id);if(!zone)return
 cancelLink();hideStylePopover();clearConnSelection(false);clearNodeSelection()
 selZoneId=zone.id
 zoneViews.forEach(v=>v.el.classList.toggle('selected',v.zone.id===zone.id))
 syncZoneBar(zone);syncToolbar();updateContextBar();positionZoneBar()
}
function syncZoneBar(zone){
 if(!zone)return
 znFill.value=zone.fill;znBorder.value=zone.border;znStyle.value=zone.borderStyle
 znOpacity.value=Math.round(zone.opacity*100);znOpacityVal.textContent=Math.round(zone.opacity*100)+'%'
 if(znLock){znLock.setAttribute('aria-pressed',String(Boolean(zone.locked)));znLock.textContent=zone.locked?'Unlock':'Lock'}
 zoneBarEl.hidden=false
}
function zoneById(id){return doc.zones.find(a=>a.id===id)||null}
function updateZoneLive(zone){
 const view=zoneViews.find(v=>v.zone.id===zone.id)
 if(view)applyZoneFrame(view.el,zone)
}
function positionZoneBar(){
 if(zoneBarEl.hidden||slide>=0)return
 const view=zoneViews.find(v=>v.zone.id===selZoneId);if(!view){zoneBarEl.hidden=true;return}
 const r=view.el.getBoundingClientRect(),bw=zoneBarEl.offsetWidth,bh=zoneBarEl.offsetHeight
 let left=Math.max(12,Math.min(innerWidth-bw-12,r.left+r.width/2-bw/2))
 let top=r.top-bh-12
 if(top<74)top=r.top+bh+36<innerHeight-12?r.top+12:Math.min(innerHeight-bh-12,r.bottom+10)
 zoneBarEl.style.left=left+'px';zoneBarEl.style.top=Math.max(74,top)+'px'
}
function removeZone(id){
 if(!doc.zones.some(a=>a.id===id))return
 if(editingNode)commitInline()
 selZoneId=null;zoneBarEl.hidden=true
 preserve(()=>{doc.zones=doc.zones.filter(a=>a.id!==id)})
}
function startZonePlacement(){
 if(slide>=0)return
 if(editingNode)commitInline()
 if(selectedNode){
  const branch=nodes.filter(a=>within(a,selectedNode))
  if(branch.length){
   const pad=22
   const l=Math.min(...branch.map(a=>a.x-a.w/2))-pad
   const t=Math.min(...branch.map(a=>a.y-a.h/2))-pad-18
   const r=Math.max(...branch.map(a=>a.x+a.w/2))+pad
   const b=Math.max(...branch.map(a=>a.y+a.h/2))+pad
   const zone=normZone({id:uid('z'),title:selectedNode.d.t||'Zone',x:Math.round(l),y:Math.round(t),w:Math.round(r-l),h:Math.round(b-t)})
   preserve(()=>{doc.zones.push(zone)})
   selectZone(zone.id)
   return
  }
 }
 if(zoning){cancelLink();return}
 cancelLink();zoning=true
 document.body.classList.add('zoning');zoneTool.setAttribute('aria-pressed','true')
 instruction.textContent='Drag on the canvas to draw a zone. Click to place a default size.';hint.hidden=false
 clearSelection()
}
function endZoning(){
 zoning=false;zoneDraft=null
 document.body.classList.remove('zoning');zoneTool.setAttribute('aria-pressed','false')
 if(!placing&&!source&&!moving)hint.hidden=true
}
function beginZoneDraw(e){
 if(e.button!==0)return
 e.preventDefault();e.stopPropagation()
 const start={x:(e.clientX-x)/z,y:(e.clientY-canvas.offsetTop-y)/z}
 const preview=document.createElement('section');preview.className='zone-frame zone-preview';world.append(preview)
 let moved=false,last=start
 zoneDraft={preview}
 function setRect(a,b){
  const l=Math.min(a.x,b.x),t=Math.min(a.y,b.y),w=Math.max(1,Math.abs(b.x-a.x)),h=Math.max(1,Math.abs(b.y-a.y))
  Object.assign(preview.style,{left:l+'px',top:t+'px',width:w+'px',height:h+'px'})
  return {x:l,y:t,w,h}
 }
 try{canvas.setPointerCapture(e.pointerId)}catch{}
 function move(m){
  last={x:(m.clientX-x)/z,y:(m.clientY-canvas.offsetTop-y)/z}
  if(Math.abs(last.x-start.x)*z>6||Math.abs(last.y-start.y)*z>6)moved=true
  setRect(start,last)
 }
 function finish(){
  canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',finish);canvas.removeEventListener('pointercancel',finish)
  preview.remove();zoneDraft=null
  let rect
  if(moved){
   rect=setRect(start,last)
   if(rect.w<40||rect.h<40)rect=null
  }
  rect=rect||{x:start.x-ZONE_DEFAULTS.w/2,y:start.y-ZONE_DEFAULTS.h/2,w:ZONE_DEFAULTS.w,h:ZONE_DEFAULTS.h}
  const zone={id:uid(),title:'Zone '+(doc.zones.length+1),x:Math.round(rect.x),y:Math.round(rect.y),w:Math.round(rect.w),h:Math.round(rect.h),fill:ZONE_DEFAULTS.fill,border:ZONE_DEFAULTS.border,borderStyle:ZONE_DEFAULTS.borderStyle,opacity:ZONE_DEFAULTS.opacity}
  endZoning()
  preserve(()=>{doc.zones.push(zone)})
  selectZone(zone.id)
 }
 canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',finish);canvas.addEventListener('pointercancel',finish)
}
function editZoneTitle(id){
 const zone=zoneById(id);if(!zone)return
 const view=zoneViews.find(v=>v.zone.id===id);if(!view)return
 if(view.el.querySelector('.zone-title-input'))return
 const title=view.title
 const input=document.createElement('input');input.className='zone-title-input';input.type='text';input.maxLength=90
 input.value=zone.title||'';input.placeholder='Zone title';input.setAttribute('aria-label','Zone title')
 title.hidden=true;view.el.append(input);input.focus();input.select()
 let finished=false
 const finish=(saveIt)=>{
  if(finished)return;finished=true
  const val=input.value.trim();input.remove();title.hidden=false
  if(saveIt&&val!==zone.title){
   preserve(()=>{const zz=zoneById(id);if(zz)zz.title=val})
  }else positionBars()
 }
 input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();finish(true)}else if(e.key==='Escape'){e.preventDefault();finish(false)}}
 input.onblur=()=>finish(true)
 input.onpointerdown=e=>e.stopPropagation()
 input.ondblclick=e=>e.stopPropagation()
}
znFill.addEventListener('input',()=>{const zone=zoneById(selZoneId);if(!zone)return;beginStage();zone.fill=znFill.value;updateZoneLive(zone)})
znFill.addEventListener('change',commitStage);znFill.addEventListener('blur',commitStage)
znBorder.addEventListener('input',()=>{const zone=zoneById(selZoneId);if(!zone)return;beginStage();zone.border=znBorder.value;updateZoneLive(zone)})
znBorder.addEventListener('change',commitStage);znBorder.addEventListener('blur',commitStage)
znStyle.addEventListener('change',()=>{const zone=zoneById(selZoneId);if(!zone)return;beginStage();zone.borderStyle=znStyle.value;updateZoneLive(zone);commitStage()})
znOpacity.addEventListener('input',()=>{const zone=zoneById(selZoneId);if(!zone)return;beginStage();zone.opacity=Number(znOpacity.value)/100;znOpacityVal.textContent=znOpacity.value+'%';updateZoneLive(zone)})
znOpacity.addEventListener('change',commitStage);znOpacity.addEventListener('blur',commitStage)
$id('znRename').addEventListener('click',()=>{if(selZoneId)editZoneTitle(selZoneId)})
$id('znDelete').addEventListener('click',()=>{if(selZoneId)removeZone(selZoneId)})

/* ======================================================================
   HISTORY
   ====================================================================== */
function updateHistoryUI(){undo.disabled=!past.length;redo.disabled=!future.length}
function save(){refreshBackupMenu();try{localStorage.sprig1=JSON.stringify(doc);saved.textContent='✓ Saved locally'}catch{saved.textContent='Use Save a copy'}}
function beginStage(){if(stageSnapshot===null)stageSnapshot=JSON.stringify(doc)}
function commitStage(){
 if(stageSnapshot===null)return
 past.push(stageSnapshot);if(past.length>80)past.shift()
 stageSnapshot=null;future=[];updateHistoryUI();save()
}
function change(fn,opts={}){
 if(stageSnapshot!==null)commitStage()
 past.push(JSON.stringify(doc));if(past.length>80)past.shift();future=[]
 fn();render(opts);save()
}
function preserve(fn){change(fn,{fit:false})}
function historyStep(a,b){
 if(!a.length)return
 if(editingNode){cancelInline();return}
 stageSnapshot=null;selZoneId=null;selConn=null;selConnNode=null;selectedNode=null;hideStylePopover();zoneBarEl.hidden=true
 b.push(JSON.stringify(doc));doc=normalizeDoc(JSON.parse(a.pop()));sel=doc.root
 save();render()
}
function refreshBackupMenu(){
 }
function resetTemplate(){
 if(!confirm('Start with the generic template? The current map will be available through Undo and Download previous map.'))return
 try{localStorage.setItem('sprigPreviousMapBackup',JSON.stringify(doc))}catch{alert('Could not save a backup. Please save a copy first.');return}
 files.close();clearTransient();change(()=>{doc=normalizeDoc(starterMap());sel=doc.root})
}
function downloadPrevious(key){
 try{
  const json=localStorage.getItem(key);if(!json)return
  const data=JSON.parse(json),a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));a.download=(data.root?.t||'Previous map')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);files.close()
 }catch{alert('Could not open backup.')}
}

/* ======================================================================
   TOPIC LAYOUT HELPERS
   ====================================================================== */
function clearTransient(){selZoneId=null;selConn=null;selConnNode=null;selectedNode=null;editingNode=null;editingNew=false;stageSnapshot=null;zoneBarEl.hidden=true;contextBar.hidden=true;stylePopover.hidden=true}
function within(n,ancestor){for(let a=n;a;a=a.p)if(a===ancestor)return true;return false}
function validSize(s){return s&&typeof s==='object'&&Number.isFinite(Number(s.w))&&Number.isFinite(Number(s.h))&&Number(s.w)>0&&Number(s.h)>0}
function hasCustomSize(d){return !!normSize(d?.size)}

function applyTopicStyle(n){
 const s=n.d.style||{},st=n.el.style
 st.backgroundColor=isHex(s.fill)?s.fill:''
 st.color=isHex(s.color)?s.color:''
 st.borderRadius=Number.isFinite(s.radius)?s.radius+'px':''
 st.fontSize=Number.isFinite(s.fontSize)?s.fontSize+'px':''
 if(isHex(s.border)){st.borderColor=s.border;st.borderStyle='solid';st.borderWidth='1.5px'}
 else{st.borderColor='';st.borderStyle='';st.borderWidth=''}
}
function rgbToHex(str){
 if(isHex(str))return normColor(str)
 const m=String(str||'').match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i)
 if(!m)return '#ffffff'
 const h=(v)=>Math.max(0,Math.min(255,Math.round(Number(v)))).toString(16).padStart(2,'0')
 return '#'+h(m[1])+h(m[2])+h(m[3])
}

/* ======================================================================
   CONNECTIONS
   ====================================================================== */
function r2(v){return Math.round(v*100)/100}
function connectorPath(parent,child,style){
 const vertical=doc.layout==='Org chart'
 let sx,sy,ex,ey,dir
 if(vertical){
  const dy=child.y-parent.y
  dir=dy>=0?1:-1
  if(Math.abs(dy)<.5)dir=child.side||1
  sx=parent.x;sy=parent.y+dir*parent.h/2;ex=child.x;ey=child.y-dir*child.h/2
 }else{
  const dx=child.x-parent.x,side=child.side||1
  dir=dx*side>=0?side:(dx>=0?1:-1)
  sx=parent.x+dir*parent.w/2;sy=parent.y;ex=child.x-dir*child.w/2;ey=child.y
 }
 if(style==='straight')return 'M'+r2(sx)+' '+r2(sy)+' L'+r2(ex)+' '+r2(ey)
 if(style==='orthogonal'){
  if(vertical){
   if(Math.abs(ex-sx)<.5)return 'M'+r2(sx)+' '+r2(sy)+' L'+r2(ex)+' '+r2(ey)
   const ahead=dir*(ey-sy)
   if(ahead>=8){
    const sign=ex>=sx?1:-1,my=(sy+ey)/2,r=Math.min(8,Math.abs(ex-sx)/2,ahead/2)
    return 'M'+r2(sx)+' '+r2(sy)+' V'+r2(my-dir*r)+' Q'+r2(sx)+' '+r2(my)+' '+r2(sx+sign*r)+' '+r2(my)+' H'+r2(ex-sign*r)+' Q'+r2(ex)+' '+r2(my)+' '+r2(ex)+' '+r2(my+dir*r)+' V'+r2(ey)
   }
   const out=sy+dir*28
   return 'M'+r2(sx)+' '+r2(sy)+' V'+r2(out)+' H'+r2(ex)+' V'+r2(ey)
  }
  if(Math.abs(ey-sy)<.5)return 'M'+r2(sx)+' '+r2(sy)+' L'+r2(ex)+' '+r2(ey)
  const ahead=dir*(ex-sx)
  if(ahead>=8){
   const sign=ey>=sy?1:-1,mx=(sx+ex)/2,r=Math.min(8,Math.abs(ey-sy)/2,ahead/2)
   return 'M'+r2(sx)+' '+r2(sy)+' H'+r2(mx-dir*r)+' Q'+r2(mx)+' '+r2(sy)+' '+r2(mx)+' '+r2(sy+sign*r)+' V'+r2(ey-sign*r)+' Q'+r2(mx)+' '+r2(ey)+' '+r2(mx+dir*r)+' '+r2(ey)+' H'+r2(ex)
  }
  const out=sx+dir*28
  return 'M'+r2(sx)+' '+r2(sy)+' H'+r2(out)+' V'+r2(ey)+' H'+r2(ex)
 }
 if(vertical){
  const my=(sy+ey)/2
  return 'M'+r2(sx)+' '+r2(sy)+' C'+r2(sx)+' '+r2(my)+' '+r2(ex)+' '+r2(my)+' '+r2(ex)+' '+r2(ey)
 }
 const mx=(sx+ex)/2
 return 'M'+r2(sx)+' '+r2(sy)+' C'+r2(mx)+' '+r2(sy)+' '+r2(mx)+' '+r2(ey)+' '+r2(ex)+' '+r2(ey)
}
function connectorStyleFor(n){return normConn(n.d.conn)||normConn(doc.connector)||'curved'}
function setNodePath(n){
 if(!n||!n.p||!n.line)return
 const d=connectorPath(n.p,n,connectorStyleFor(n))
 n.line.setAttribute('d',d);if(n.hit)n.hit.setAttribute('d',d)
}
function relationPath(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1
 let best=Infinity,path=''
 for(const bend of [66,-66,145,-145,255,-255,405,-405,610,-610]){
  const cx=(a.x+b.x)/2-bend*dy/len,cy=(a.y+b.y)/2+bend*dx/len
  let cost=0
  for(let q=1;q<40;q++){
   const t=q/40,u=1-t,px=u*u*a.x+2*t*u*cx+t*t*b.x,py=u*u*a.y+2*t*u*cy+t*t*b.y
   if(nodes.some(n=>n!==a&&n!==b&&Math.abs(px-n.x)<n.w/2+6&&Math.abs(py-n.y)<n.h/2+6))cost++
  }
  if(cost<best){best=cost;path='M'+r2(a.x)+' '+r2(a.y)+' Q'+r2(cx)+' '+r2(cy)+' '+r2(b.x)+' '+r2(b.y)}
  if(!cost)break
 }
 return path
}
function updateConnectionsFor(n){
 if(!n)return
 if(n.p)setNodePath(n)
 for(const k of n.kids)setNodePath(k)
 for(const link of relations)if(link.a===n||link.b===n)link.el.setAttribute('d',relationPath(link.a,link.b))
}
function drawConnections(){
 const ns='http://www.w3.org/2000/svg'
 for(const n of nodes){
  if(!n.p)continue
  const d=connectorPath(n.p,n,connectorStyleFor(n))
  const hit=document.createElementNS(ns,'path');hit.setAttribute('class','conn-hit');hit.setAttribute('d',d)
  const line=document.createElementNS(ns,'path');line.setAttribute('class','conn');line.setAttribute('d',d)
  line.setAttribute('stroke',n.color);line.setAttribute('stroke-width',n.level===1?3.4:n.level===2?2.4:n.level===3?2:1.7)
  hit.onpointerdown=e=>{if(slide<0)e.stopPropagation()}
  hit.onclick=e=>{if(slide<0){e.stopPropagation();selectConnection(n)}}
  lines.append(hit,line);n.hit=hit;n.line=line
  if(selConn===n.d)line.classList.add('conn-selected')
 }
}

/* ======================================================================
   RELATIONSHIPS AND STANDALONE TEXT
   ====================================================================== */
function placeText(){
 if(placing)return cancelLink()
 cancelLink();placing=true;document.body.classList.add('placing');textTool.setAttribute('aria-pressed','true')
 instruction.textContent='Click anywhere to place text.';hint.hidden=false
}
function writeNote(item,link,fresh){
 cancelLink()
 const list=link?doc.links:doc.notes
 noteTitle.textContent=link?'Relationship label':fresh?'Add text':'Edit text'
 noteHelp.textContent=link?'Leave blank for an unlabeled line.':'Drag to move. Double-click to edit.'
 words.value=item[2]||'';words.required=!link;words.rows=link?2:4
 erase.hidden=fresh;erase.textContent=link?'Remove line':'Delete'
 erase.onclick=()=>{noteBox.close();preserve(()=>{const i=list.indexOf(item);if(i>=0)list.splice(i,1)})}
 noteForm.onsubmit=e=>{
  e.preventDefault();const value=words.value.trim();if(!value&&!link)return
  noteBox.close();preserve(()=>{item[2]=value;if(fresh)list.push(item)})
 }
 words.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&(link||e.ctrlKey)){e.preventDefault();noteForm.requestSubmit()}}
 noteBox.showModal();words.select()
}
function mark(item,link=null,bx=0,by=0){
 if(!item[2])return
 const el=document.createElement('button');el.type='button';el.className='annotation'+(link?' named':'');el.textContent=item[2];el.title='Drag to move · Double-click to edit'
 const idx=link?3:0
 world.append(el)
 const left=bx+(item[idx]||0),top=by+(item[idx+1]||0)
 function position(a,b){el.style.left=a+'px';el.style.top=b+'px'}
 position(left,top);marks.push({el,link,x:left,y:top,w:el.offsetWidth,h:el.offsetHeight})
 el.ondblclick=()=>writeNote(item,!!link,false)
 el.onpointerdown=e=>{
  if(slide>=0||!el.isConnected)return
  e.stopPropagation();el.setPointerCapture(e.pointerId)
  let dx=0,dy=0
  el.onpointermove=m=>{dx=(m.clientX-e.clientX)/z;dy=(m.clientY-e.clientY)/z;position(left+dx,top+dy)}
  el.onlostpointercapture=()=>{el.onpointermove=null;el.onlostpointercapture=null
   if(Math.hypot(dx,dy)*z>3)preserve(()=>{item[idx]=left+dx-bx;item[idx+1]=top+dy-by})
   else position(left,top)}
 }
}
function drawLinks(){
 relations=[];marks=[]
 doc.notes=(Array.isArray(doc.notes)?doc.notes:[]).filter(a=>Array.isArray(a)&&Number.isFinite(a[0])&&Number.isFinite(a[1])&&typeof a[2]==='string')
 const ids=new Map()
 for(const n of nodes){
  if(typeof n.d.uid!=='string'||ids.has(n.d.uid))n.d.uid=uid()
  ids.set(n.d.uid,n)
 }
 doc.links=(Array.isArray(doc.links)?doc.links:[]).filter(l=>Array.isArray(l)&&l.length>=2&&ids.has(l[0])&&ids.has(l[1])&&l[0]!==l[1])
 for(const item of doc.links){
  const [i,j]=item,a=ids.get(i),b=ids.get(j)
  if(typeof item[2]!=='string')item[2]=''
  if(!Number.isFinite(item[3])||!Number.isFinite(item[4]))item.length=3
  const el=document.createElementNS(lines.namespaceURI,'path')
  el.setAttribute('d',relationPath(a,b));el.setAttribute('class','rel')
  el.onpointerdown=e=>{if(slide<0)e.stopPropagation()}
  el.onclick=()=>{if(slide<0)toggleLink(a,b)}
  lines.append(el);const link={a,b,el,item};relations.push(link)
  const mid=el.getPointAtLength(el.getTotalLength()/2);mark(item,link,mid.x,mid.y)
 }
}
function cancelLink(){
 zoneDraft?.preview?.remove();zoneDraft=null
 if(zoning)endZoning()
 placing=false;moving=null;document.body.classList.remove('placing');textTool.setAttribute('aria-pressed','false')
 source=null;hint.hidden=true;connect.setAttribute('aria-pressed','false');canvas.classList.remove('linking')
 nodes.forEach(a=>a.el.classList.remove('invalid','target'))
}
function beginLink(){
 if(slide>=0)return
 if(editingNode)commitInline()
 if(source)return cancelLink()
 cancelLink();instruction.textContent='Choose another topic to connect or edit.';source=active;hint.hidden=false;connect.setAttribute('aria-pressed','true');canvas.classList.add('linking')
}
function toggleLink(a,b){
 cancelLink();if(a===b)return
 const pair=[a.d.uid,b.d.uid].sort(),old=doc.links.find(l=>l[0]===pair[0]&&l[1]===pair[1])
 writeNote(old||pair,true,!old)
}
function pickParent(){
 if(!active||!active.p||editingNode)return
 cancelLink();moving=active
 instruction.textContent='Choose a new parent for “'+active.d.t.slice(0,32)+'”.'
 hint.hidden=false;canvas.classList.add('linking')
 nodes.forEach(a=>a.el.classList.toggle('invalid',within(a,active)))
}
function moveBranch(n,parent,opts={}){
 if(!n||n.d===doc.root||(parent&&within(parent,n)))return
 cancelLink()
 if(!opts.index&&opts.index!==0&&n.p===parent&&parent)return
 sel=n.d
 preserve(()=>{
  const list=n.p?n.p.d.c:doc.floating,i=list.indexOf(n.d)
  let adj=opts.index
  if(i>=0){
   list.splice(i,1)
   if(parent&&parent.d===n.p?.d&&typeof adj==='number'&&i<adj)adj--
  }
  for(const a of nodes)if(within(a,n))delete a.d.offsets
  if(parent){
   delete n.d.anchor;delete n.d.zone
   if(typeof adj==='number'){
    const pos=Math.max(0,Math.min(parent.d.c.length,adj))
    parent.d.c.splice(pos,0,n.d)
   }else{
    parent.d.c.push(n.d)
   }
   if(opts.inheritFrom){
    if(opts.inheritFrom.d.style)n.d.style=cloneStyle(opts.inheritFrom.d.style)
    else delete n.d.style
    if(opts.inheritFrom.d.conn)n.d.conn=opts.inheritFrom.d.conn
    else delete n.d.conn
   }
  }else{
   n.d.anchor=[n.x,n.y,n.side];delete n.d.zone
   doc.floating??=[];doc.floating.push(n.d)
  }
 })
}

/* ======================================================================
   RENDERING
   ====================================================================== */
let dropGhostEl=null,dropLineEl=null
function clearDropHint(){
 if(dropGhostEl){dropGhostEl.remove();dropGhostEl=null}
 if(dropLineEl){dropLineEl.remove();dropLineEl=null}
 nodes.forEach(a=>a.el.classList.remove('target'))
}
function showDropHint(info){
 clearDropHint()
 if(!info)return
 const t=info.node
 if(info.mode==='child'){t.el.classList.add('target');return}
 const p=t.p;if(!p)return
 const gw=Math.max(64,Math.min(110,t.w*0.55))
 const gy=info.mode==='before'?t.y-t.h/2-18:t.y+t.h/2+18
 const gx=t.x
 const g=document.createElement('div');g.className='drop-ghost'
 g.style.left=gx+'px';g.style.top=gy+'px';g.style.width=gw+'px'
 world.append(g);dropGhostEl=g
 const svg=$id('lines')
 if(svg){
  const px=p.x+(gx>=p.x?p.w/2:-p.w/2),py=p.y
  const ex=gx+(gx>=p.x?-gw/2:gw/2),ey=gy
  const mx=(px+ex)/2
  const path=document.createElementNS('http://www.w3.org/2000/svg','path')
  path.setAttribute('class','drop-line')
  path.setAttribute('d',`M ${px} ${py} C ${mx} ${py}, ${mx} ${ey}, ${ex} ${ey}`)
  svg.append(path);dropLineEl=path
 }
}
function findDropTarget(n,cx,cy){
 if(n.d===doc.root)return null
 for(const a of nodes){
  if(a===n||within(a,n))continue
  const r=a.el.getBoundingClientRect()
  const padY=a.p?24:0
  if(cx>=r.left&&cx<=r.right&&cy>=r.top-padY&&cy<=r.bottom+padY){
   if(a.p){
    const relY=(cy-r.top)/Math.max(1,r.height)
    if(relY<0.28)return {node:a,mode:'before'}
    if(relY>0.72)return {node:a,mode:'after'}
   }
   return {node:a,mode:'child'}
  }
 }
 return null
}
function movable(n){
 const el=n.el
 el.onpointerdown=e=>{
  if(slide>=0||!el.isConnected||source||moving||placing||zoning||e.button!==0)return
  if(editingNode===n)return
  if(e.target.closest('.resize'))return
  if(editingNode)commitInline()
  if(e.shiftKey){
   e.stopPropagation()
   selectNode(n,true)
   return
  }
  e.stopPropagation();el.setPointerCapture(e.pointerId)
  const isGroup=multiNodes.size>1&&multiNodes.has(n.d)
  const groupItems=isGroup
   ?nodes.filter(m=>multiNodes.has(m.d)).map(m=>({m,ox:m.x,oy:m.y}))
   :[{m:n,ox:n.x,oy:n.y}]
  const originX=n.x,originY=n.y,auto=(doc.dragMode||'auto')==='auto'
  let dx=0,dy=0,drop=null
  el.onpointermove=m=>{
   if(!isGroup){
    drop=findDropTarget(n,m.clientX,m.clientY)
    showDropHint(drop)
   }
   dx=(m.clientX-e.clientX)/z;dy=(m.clientY-e.clientY)/z
   for(const it of groupItems){
    it.m.x=it.ox+dx;it.m.y=it.oy+dy
    it.m.el.style.left=it.m.x-it.m.w/2+'px'
    it.m.el.style.top=it.m.y-it.m.h/2+'px'
    it.m.el.style.zIndex=5
    updateConnectionsFor(it.m)
   }
  }
  el.onlostpointercapture=()=>{
   el.onpointermove=null;el.onlostpointercapture=null
   for(const it of groupItems)it.m.el.style.zIndex=''
   clearDropHint()
   if(Math.hypot(dx,dy)*z<5){
    for(const it of groupItems){
     if(it.m.x!==it.ox||it.m.y!==it.oy){
      it.m.x=it.ox;it.m.y=it.oy
      it.m.el.style.left=it.m.x-it.m.w/2+'px'
      it.m.el.style.top=it.m.y-it.m.h/2+'px'
      updateConnectionsFor(it.m)
     }
    }
    return
   }
   if(isGroup){
    preserve(()=>{
     for(const it of groupItems){
      const m=it.m
      if(m.p||m.d===doc.root){
       let offsets=m.d.offsets
       if(!offsets||typeof offsets!=='object'||Array.isArray(offsets))offsets=m.d.offsets={}
       offsets[doc.layout]=[m.x-m.baseX,m.y-m.baseY]
      }else{
       m.d.anchor=[m.x,m.y,m.side]
      }
     }
    })
    return
   }
   if(drop){
    const t=drop.node
    if(drop.mode==='before'||drop.mode==='after'){
     const idx=t.p.d.c.indexOf(t.d)+(drop.mode==='after'?1:0)
     return moveBranch(n,t.p,{index:idx,inheritFrom:t})
    }
    const sib=t.d.c.length?nodes.find(a=>a.d===t.d.c[0]):null
    return moveBranch(n,t,{inheritFrom:sib||null})
   }
   if(n.d!==doc.root&&(!n.p||auto||e.shiftKey))return moveBranch(n,null)
   sel=n.d
   if(n.p||n.d===doc.root){
    preserve(()=>{
     let offsets=n.d.offsets
     if(!offsets||typeof offsets!=='object'||Array.isArray(offsets))offsets=n.d.offsets={}
     offsets[doc.layout]=[n.x-n.baseX,n.y-n.baseY]
    })
   }else{
    preserve(()=>{n.d.anchor=[n.x,n.y,n.side]})
   }
  }
 }
}
function bindResize(n){
 for(const h of n.el.querySelectorAll('.h')){
  h.onpointerdown=e=>{
   if(slide>=0||!h.isConnected||e.button!==0||editingNode===n)return
   e.stopPropagation();e.preventDefault()
   if(editingNode)commitInline()
   selectNode(n)
   h.setPointerCapture(e.pointerId)
   const dir=h.dataset.dir,startW=n.w,startH=n.h,sx=e.clientX,sy=e.clientY,ox=n.x,oy=n.y
   let finalW=startW,finalH=startH,moved=false
   h.onpointermove=m=>{
    const dx=(m.clientX-sx)/z,dy=(m.clientY-sy)/z
    if(Math.abs(dx)+Math.abs(dy)<.5&&!moved)return
    moved=true
    let reqW=startW,reqH=startH
    if(dir.includes('e'))reqW=startW+dx
    if(dir.includes('w'))reqW=startW-dx
    if(dir.includes('s'))reqH=startH+dy
    if(dir.includes('n'))reqH=startH-dy
    reqW=Math.min(1600,Math.max(MIN_TOPIC_W,reqW))
    reqH=Math.min(1600,Math.max(28,reqH))
    n.el.classList.add('has-size');n.el.style.width=reqW+'px';n.el.style.minHeight=reqH+'px';n.el.style.height='auto'
    const aw=n.el.offsetWidth,ah=n.el.offsetHeight
    // Match auto layout: a parented bubble grows away from its facing edge,
    // and the perpendicular slot centre stays put, so releasing a handle does not jump.
    let nx=ox,ny=oy
    if(n.p&&n.d!==doc.root){
     const s=n.side||1
     if(doc.layout!=='Org chart')nx=ox+s*(aw-startW)/2
     else ny=oy+s*(ah-startH)/2
    }
    n.w=aw;n.h=ah;n.x=nx;n.y=ny
    n.el.style.left=nx-aw/2+'px';n.el.style.top=ny-ah/2+'px'
    finalW=aw;finalH=ah
    updateConnectionsFor(n)
   }
   const done=()=>{
    h.onpointermove=null;h.onlostpointercapture=null;h.onpointerup=null
    if(!moved)return
    const w=Math.round(finalW),hh=Math.round(finalH)
    preserve(()=>{n.d.size={w,h:hh}})
   }
   h.onlostpointercapture=done
   h.onpointerup=()=>{try{h.releasePointerCapture(e.pointerId)}catch{}}
  }
 }
}
function manualLayout(){
 let manual=false
 for(const n of nodes){
  n.baseX=n.x;n.baseY=n.y
  const pos=n.d.offsets?.[doc.layout]
  if(Array.isArray(pos)&&Number.isFinite(pos[0])&&Number.isFinite(pos[1])){
   manual=true;n.x+=pos[0];n.y+=pos[1];n.el.style.left=n.x-n.w/2+'px';n.el.style.top=n.y-n.h/2+'px'
  }
 }
 resetPos.disabled=!manual
}
function render(opts={}){
 closeBubble();layout.blur();cancelLink()
 if(editingNode){editingNode=null;editingNew=false}
 hideStylePopover()
 world.innerHTML='<svg id="lines"></svg>';lines=world.querySelector('#lines')
 nodes=[];relations=[];marks=[];zoneViews=[];selectedNode=null;selConnNode=null
 layout.value=doc.layout;connectorSel.value=normConn(doc.connector)||'curved'
 nameplate.textContent=doc.root.t;updateHistoryUI();syncNotesToggle()
 const vertical=doc.layout==='Org chart',both=doc.layout==='Mind map',layers=[]
 function build(d,p,level,side,color,colorIndex){
  const isRoot=level===0
  let cls='topic '+(isRoot?'root':!p?'branch loose':level===1?'branch':level===2?'sub':level===3?'deep':level>=5?'leaf leaf-deep':'leaf')
  // Topics stay out of the sequential tab order so Tab (add child) and keyboard traversal never fight each other.
  const el=document.createElement('div');el.className=cls;el.setAttribute('role','button');el.tabIndex=-1;el.style.setProperty('--c',color);if(d.uid)el.dataset.uid=d.uid
  if(level===1&&Object.hasOwn(paths,d.symbol))el.insertAdjacentHTML('afterbegin',icon(d.symbol))
  if(typeof d.img==='string'&&/^data:image\//i.test(d.img)){
   el.classList.add('has-img')
   const media=document.createElement('div');media.className='topic-media'
   const im=document.createElement('img');im.src=d.img;im.alt='';im.draggable=false;im.decoding='async'
   media.append(im);el.append(media)
  }
  const content=document.createElement('div');content.className='topic-content';content.innerHTML=topicHTML(d);el.append(content)
  const rz=document.createElement('div');rz.className='resize';rz.setAttribute('aria-hidden','true')
  for(const dir of ['nw','n','ne','e','se','s','sw','w']){const h=document.createElement('span');h.className='h '+dir;h.dataset.dir=dir;rz.append(h)}
  el.append(rz)
  const size=level===0?hasCustomSize(d):validSize(d.size)
  if(size){const s=normSize(d.size);el.classList.add('has-size');el.style.width=s.w+'px';el.style.minHeight=s.h+'px'}
  if(d.note)el.classList.add('hasNote')
  world.append(el)
  const n={el,content,p,d,level,side,color,colorIndex,w:0,h:0}
  applyTopicStyle(n);n.w=el.offsetWidth;n.h=el.offsetHeight
  nodes.push(n)
  el.onclick=e=>{
   if(editingNode)return
   if(slide<0){
    try{el.focus({preventScroll:true})}catch{}
    if(moving)moveBranch(moving,n)
    else if(source)toggleLink(source,n)
    else if(e.shiftKey)return
    else{selectNode(n);if(n.d.note)openBubble(n)}
   }
  }
  el.ondblclick=e=>{
   if(slide<0){if(editingNode===n)return;closeBubble();inlineEdit(n,{point:{x:e.clientX,y:e.clientY}})}
  }
  movable(n);bindResize(n)
  n.size=vertical?n.w:n.h;n.depth=vertical?n.h:n.w;layers[level]=Math.max(layers[level]||0,n.depth)
  n.kids=d.c.map((a,j)=>build(a,n,level+1,level?side:(both&&j%2===0?-1:1),level?color:palette[a.color],level?colorIndex:(Number.isInteger(a.color)?a.color:0)))
  n.gap=level===0?64:level===1?28:22
  n.span=Math.max(n.size,total(n.kids,n.gap));return n
 }
 function total(arr,g){return arr.reduce((s,a)=>s+a.span+g,0)-(arr.length?g:0)}
 const root=build(doc.root,null,0,1,'#7551df',0)
 function place(n,u,v){
  n.x=vertical?v:u;n.y=vertical?u:v;n.el.style.left=n.x-n.w/2+'px';n.el.style.top=n.y-n.h/2+'px'
  for(const sign of [-1,1]){
   const group=n.kids.filter(a=>a.side===sign);let cursor=v-total(group,n.gap)/2
   for(const a of group){
    const end=u+sign*n.depth/2,start=end+sign*(vertical?65:n.level?72:106),b=cursor+a.span/2
    place(a,start+sign*a.depth/2,b);cursor+=a.span+n.gap
   }
  }
 }
 place(root,0,0)
 doc.floating??=[]
 for(const d of doc.floating){
  if(!Array.isArray(d.anchor))continue
  const [fx,fy,side]=d.anchor,prior=nodes.slice()
  const loose=build(d,null,1,vertical||!both?1:side,palette[d.color]||palette[0],Number.isInteger(d.color)?d.color:0)
  place(loose,vertical?fy:fx,vertical?fx:fy)
  const group=nodes.slice(prior.length);let shift=0
  for(const a of group)for(const b of prior){
   if(Math.abs(a.x-b.x)<(a.w+b.w)/2+20&&Math.abs(a.y-b.y)<(a.h+b.h)/2+20){
    shift=Math.max(...prior.map(k=>k.y+k.h/2))+64-Math.min(...group.map(k=>k.y-k.h/2));break
   }
  }
  if(shift)for(const a of group){a.y+=shift;a.el.style.top=a.y-a.h/2+'px'}
 }
 manualLayout()
 drawBoundaries()
 drawSummaries()
 drawConnections()
 drawZones()
 drawLinks()
 doc.notes.forEach(a=>mark(a))
 if(selZoneId&&doc.zones.some(a=>a.id===selZoneId))selectZone(selZoneId)
 else if(selConn&&nodes.some(n=>n.d===selConn))selectConnection(nodes.find(n=>n.d===selConn))
 else selectNode(nodes.find(n=>n.d===sel)||root)
 updateHistoryUI()
 if(opts.fit!==false)fit();else positionBars()
}

/* ======================================================================
   CAMERA AND BARS
   ====================================================================== */
function noteReserve(){
 if(stageNote.hidden||styleMode.value!=='Canvas'||slide<0)return {w:0,h:0}
 if(innerWidth>860)return {w:Math.min(360,innerWidth*.3)+48,h:0}
 const ph=Math.min(innerHeight*.3,stageNote.offsetHeight||180)
 return {w:0,h:ph+74}
}
function camera(){closeBubble();world.style.transform='translate('+x+'px,'+y+'px) scale('+z+')';percent.textContent=Math.round(z*100)+'%';positionBars()}
function fit(group=nodes){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
 for(const n of group.concat(marks.filter(m=>m.link?group.includes(m.link.a)&&group.includes(m.link.b):group.length===nodes.length))){
  l=Math.min(l,n.x-n.w/2);r=Math.max(r,n.x+n.w/2);t=Math.min(t,n.y-n.h/2);b=Math.max(b,n.y+n.h/2)
 }
 if(group.length===nodes.length)for(const v of zoneViews){l=Math.min(l,v.zone.x);r=Math.max(r,v.zone.x+v.zone.w);t=Math.min(t,v.zone.y);b=Math.max(b,v.zone.y+v.zone.h)}
 for(const link of relations)if(group.includes(link.a)&&group.includes(link.b)){
  const rect=link.el.getBBox();l=Math.min(l,rect.x);r=Math.max(r,rect.x+rect.width);t=Math.min(t,rect.y);b=Math.max(b,rect.y+rect.height)
 }
 if(!Number.isFinite(l)||!Number.isFinite(r)){z=1;x=0;y=0;camera();return}
 const res=noteReserve(),w=Math.max(220,canvas.clientWidth-res.w),h=Math.max(160,canvas.clientHeight-res.h)
 z=Math.min(slide>0?1.85:1.12,(w-48)/Math.max(1,r-l),Math.max(80,h-190)/Math.max(1,b-t))
 z=Math.max(.02,z)
 x=w/2-z*(l+r)/2;y=h/2-z*(b+t)/2-(slide>=0?28:0);camera()
}
function scaleBy(f,a=canvas.clientWidth/2,b=canvas.clientHeight/2){const k=Math.min(4,Math.max(.02,z*f))/z;x=a+(x-a)*k;y=b+(y-b)*k;z*=k;camera()}
function positionStylePopover(){
 if(stylePopover.hidden)return
 const r=contextBar.getBoundingClientRect(),pw=stylePopover.offsetWidth,ph=stylePopover.offsetHeight
 let left=Math.min(innerWidth-pw-10,Math.max(10,r.left))
 let top=r.bottom+8
 if(top+ph>innerHeight-10)top=Math.max(10,r.top-ph-8)
 stylePopover.style.left=left+'px';stylePopover.style.top=top+'px'
}
function positionContextBar(){
 if(contextBar.hidden)return
 let rect=null
 if(editingNode)rect=editingNode.el.getBoundingClientRect()
 else if(selConnNode)rect=selConnNode.el.getBoundingClientRect()
 else if(selectedNode)rect=selectedNode.el.getBoundingClientRect()
 if(!rect){contextBar.hidden=true;return}
 const bw=contextBar.offsetWidth,bh=contextBar.offsetHeight
 let left=Math.max(12,Math.min(innerWidth-bw-12,rect.left+rect.width/2-bw/2))
 let top=rect.top-bh-14
 if(top<74)top=rect.bottom+14
 top=Math.max(74,Math.min(innerHeight-bh-12,top))
 contextBar.style.left=left+'px';contextBar.style.top=top+'px'
 positionStylePopover()
}
function positionBars(){
 if(slide>=0){contextBar.hidden=true;zoneBarEl.hidden=true;stylePopover.hidden=true;return}
 if(!zoneBarEl.hidden)positionZoneBar()
 if(!contextBar.hidden)positionContextBar()
}

/* ======================================================================
   SELECTION AND CONTEXTUAL CONTROLS
   ====================================================================== */
function clearNodeSelection(){
 nodes.forEach(m=>m.el.classList.remove('selected'))
 selectedNode=null
}
function clearConnSelection(update=true){
 if(selConnNode?.line)selConnNode.line.classList.remove('conn-selected')
 selConn=null;selConnNode=null
 if(update)updateContextBar()
}
function clearZoneSelection(){
 if(selZoneId){selZoneId=null;zoneViews.forEach(v=>v.el.classList.remove('selected'));zoneBarEl.hidden=true}
}
function clearSelection(){
 clearNodeSelection();clearZoneSelection();clearConnSelection(false);hideStylePopover();contextBar.hidden=true
}
function syncToolbar(){
 const topicMode=!selZoneId&&!selConn&&!!selectedNode
 const n=selectedNode||active
 childBtn.disabled=!topicMode
 peer.disabled=!topicMode||!n||!n.p
 connect.disabled=!topicMode||!n
 addNote.disabled=!topicMode||!n
 imgBtn.disabled=!topicMode||!n
 imgRemoveBtn.disabled=!topicMode||!n||!n.d.img
 editBtn.disabled=!topicMode||!n
 trash.disabled=!topicMode||!n||n.d===doc.root
 const canBranch=!!(topicMode&&n&&n.d!==doc.root)
 branchTools.hidden=!canBranch
 if(canBranch){detach.hidden=!n.p;attach.textContent=n.p?'Change parent…':'Connect to…'}
}
function updateContextBar(){
 let mode=''
 if(editingNode)mode='fmt'
 else if(selConn&&selConnNode)mode='conn'
 else if(selectedNode&&!selZoneId)mode='topic'
 fmtGroup.hidden=mode!=='fmt';topicGroup.hidden=mode!=='topic';connGroup.hidden=mode!=='conn'
 if(mode!=='topic')hideStylePopover(false)
 if(mode==='fmt')updateFormatState()
 if(mode==='topic'){
  const hasImg=!!selectedNode.d.img
  imgRemoveBtn.hidden=!hasImg
  imgBtn.title=hasImg?'Replace image':'Add image'
  imgBtn.setAttribute('aria-label',hasImg?'Replace image':'Add image')
  autoSizeBtn.hidden=!hasCustomSize(selectedNode.d)
  styleBtn.setAttribute('aria-expanded',String(!stylePopover.hidden))
 }
 if(mode==='conn'){
  const conn=normConn(selConn.conn)
  connGroup.querySelectorAll('[data-conn]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.conn==='default'?conn==='':b.dataset.conn===conn)))
  const hasKids=!!(selConnNode?.kids?.length)
  connBranchBtn.hidden=!hasKids
  connBranchBtn.textContent='Apply to branch'
 }
 contextBar.hidden=!mode||slide>=0
 if(!contextBar.hidden)positionContextBar()
}
function selectNode(n,additive=false){
 if(!n)return
 cancelLink()
 clearZoneSelection();clearConnSelection(false);hideStylePopover()
 if(additive){
  if(multiNodes.has(n.d))multiNodes.delete(n.d)
  else multiNodes.add(n.d)
  sel=n.d;active=n;selectedNode=n;selZoneId=null;selConn=null;selConnNode=null
  nodes.forEach(m=>m.el.classList.toggle('selected',multiNodes.has(m.d)&&slide<0))
  syncToolbar();updateContextBar()
  return
 }
 multiNodes=new Set([n.d])
 sel=n.d;active=n;selectedNode=n;selZoneId=null;selConn=null;selConnNode=null
 nodes.forEach(m=>m.el.classList.toggle('selected',m===n&&slide<0))
 syncToolbar();updateContextBar()
}
function selectConnection(n,keepCamera=true){
 if(!n||!n.p||slide>=0)return
 if(editingNode)commitInline()
 cancelLink();clearNodeSelection();clearZoneSelection();hideStylePopover()
 clearConnSelection(false)
 selConn=n.d;selConnNode=n;sel=n.p.d
 if(n.line)n.line.classList.add('conn-selected')
 nodes.forEach(m=>m.el.classList.toggle('selected',m===n&&false))
 syncToolbar();updateContextBar()
 if(!keepCamera)positionContextBar()
}
function resetTopicPositions(){change(()=>nodes.forEach(n=>{if(n.d.offsets)delete n.d.offsets[doc.layout]}))}
function removeTopic(){
 if(selZoneId){removeZone(selZoneId);return}
 if(!selectedNode||selectedNode.d===doc.root)return
 if(editingNode)commitInline()
 const n=nodes.find(a=>a.d===selectedNode.d)||selectedNode
 if(n.d.c.length&&!confirm('Delete this topic and its entire branch?'))return
 change(()=>{
  const list=n.p?n.p.d.c:doc.floating,i=list.indexOf(n.d)
  if(i>=0)list.splice(i,1)
  sel=n.p?n.p.d:doc.root
 })
}
/* ---------- Topic image ---------- */
let imgTarget=null
function loadImageEl(src){
 return new Promise((resolve,reject)=>{
  const img=new Image()
  img.onload=()=>resolve(img)
  img.onerror=()=>reject(Error('Could not read the image.'))
  img.src=src
 })
}
async function prepareTopicImage(file){
 if(!file||!/^image\//i.test(file.type||''))throw Error('Choose an image file.')
 const dataUrl=await new Promise((resolve,reject)=>{
  const fr=new FileReader()
  fr.onload=()=>resolve(fr.result)
  fr.onerror=()=>reject(Error('Could not read the image.'))
  fr.readAsDataURL(file)
 })
 if(typeof dataUrl!=='string'||!/^data:image\//i.test(dataUrl))throw Error('Choose an image file.')
 const img=await loadImageEl(dataUrl)
 const w0=img.naturalWidth||img.width,h0=img.naturalHeight||img.height,maxEdge=Math.max(w0,h0)
 // Keep PNGs and small images byte for byte so transparency and details stay intact.
 if(file.type==='image/png'||!maxEdge||maxEdge<=1600)return dataUrl
 const scale=1600/maxEdge,w=Math.max(1,Math.round(w0*scale)),h=Math.max(1,Math.round(h0*scale))
 const c=document.createElement('canvas');c.width=w;c.height=h
 const ctx=c.getContext('2d')
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
 ctx.drawImage(img,0,0,w,h)
 const type=file.type==='image/webp'?'image/webp':'image/jpeg'
 return c.toDataURL(type,0.9)
}
function importImage(){
 if(slide>=0)return
 if(editingNode)commitInline()
 if(!selectedNode)return
 imgTarget=selectedNode.d
 imgPick.value=''
 imgPick.click()
}
imgPick.onchange=async()=>{
 const file=imgPick.files&&imgPick.files[0],target=imgTarget
 imgPick.value=''
 if(!file||!target)return
 try{
  const dataUrl=await prepareTopicImage(file)
  if(!doc||!target)return
  preserve(()=>{target.img=dataUrl})
 }catch(err){alert(err&&err.message||'Could not add the image.')}
}
function removeImage(){
 if(slide>=0||!selectedNode||!selectedNode.d.img)return
 const d=selectedNode.d
 preserve(()=>{delete d.img})
}
function addFloating(){
 if(slide>=0)return
 if(editingNode)commitInline()
 cancelLink()
 const cx=(canvas.clientWidth/2-x)/z,cy=(canvas.clientHeight/2-y)/z-40
 const d=topic('',[],(doc.floating?.length||0)%palette.length)
 d.anchor=[Math.round(cx),Math.round(cy),1]
 change(()=>{doc.floating??=[];doc.floating.push(d)})
 const node=nodes.find(n=>n.d===d)
 if(node){selectNode(node);inlineEdit(node,{isNew:true})}
}
function newMap(){
 if(!confirm('Replace the local autosave? Save a copy first if you want to keep the current map.'))return
 clearTransient();stageSnapshot=null
 change(()=>{doc=blankDoc();sel=doc.root})
 const rootNode=nodes.find(n=>n.d===doc.root)
 if(rootNode){selectNode(rootNode);inlineEdit(rootNode,{selectAll:true})}
}
function renameMap(){const rootNode=nodes.find(n=>n.d===doc.root);if(rootNode)inlineEdit(rootNode,{selectAll:true})}

/* ======================================================================
   INLINE EDITING AND RICH TEXT
   ====================================================================== */
function updateEditorEmpty(n){
 if(!n||!n.content)return
 const txt=n.content.innerText.replace(/\u200b/g,'').replace(/\u00a0/g,' ').trim()
 const empty=!txt&&!n.content.querySelector('b,i,u')
 if(empty){n.content.dataset.empty='';n.content.dataset.placeholder='Type a topic…'}
 else delete n.content.dataset.empty
}
function selectEditorContents(n){
 const range=document.createRange();range.selectNodeContents(n.content)
 const s=getSelection();s.removeAllRanges();s.addRange(range)
}
function collapseCaretToEnd(n){
 const range=document.createRange();range.selectNodeContents(n.content);range.collapse(false)
 const s=getSelection();s.removeAllRanges();s.addRange(range)
}
function placeCaretAtPoint(n,pt){
 try{
  let range=null
  if(document.caretRangeFromPoint)range=document.caretRangeFromPoint(pt.x,pt.y)
  else if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(pt.x,pt.y);if(p){range=document.createRange();range.setStart(p.offsetNode,p.offset);range.collapse(true)}}
  if(range&&n.content.contains(range.startContainer)){const s=getSelection();s.removeAllRanges();s.addRange(range);return true}
 }catch{}
 return false
}
function resizeEditorLive(n){
 if(!n||editingNode!==n)return
 const el=n.el,w=el.offsetWidth,h=el.offsetHeight
 if(w===n.w&&h===n.h)return
 n.w=w;n.h=h;el.style.left=n.x-w/2+'px';el.style.top=n.y-h/2+'px'
 updateConnectionsFor(n)
}
function inlineEdit(node,opts={}){
 if(slide>=0||!node)return
 const n=node.d?node:nodes.find(m=>m.d===node)
 if(!n)return
 if(editingNode===n)return
 if(editingNode)commitInline()
 closeBubble();cancelLink();selectNode(n)
 editingNode=n;editingNew=!!opts.isNew;editingOriginal=n.content.innerHTML
 n.el.classList.add('editing')
 n.content.contentEditable='true';n.content.spellcheck=false;n.content.setAttribute('role','textbox');n.content.setAttribute('aria-multiline','true')
 n.content.setAttribute('aria-label','Edit topic'+(n.d.t?': '+n.d.t:''))
 n.content.oninput=()=>{if(editingNode!==n)return;updateEditorEmpty(n);resizeEditorLive(n);updateFormatState();positionContextBar()}
 n.content.onblur=()=>{if(editingNode===n)commitInline()}
 n.content.onpaste=e=>{e.preventDefault();const text=(e.clipboardData||window.clipboardData).getData('text/plain');try{document.execCommand('insertText',false,text)}catch{}}
 n.content.ondrop=e=>e.preventDefault()
 updateEditorEmpty(n)
 n.el.scrollIntoView?.({block:'nearest',inline:'nearest'})
 try{n.content.focus({preventScroll:true})}catch{n.content.focus()}
 let placed=false
 if(opts.point)placed=placeCaretAtPoint(n,opts.point)
 if(!placed){
  if(opts.selectAll===false)collapseCaretToEnd(n)
  else selectEditorContents(n)
 }
 updateContextBar();updateFormatState()
}
function updateFormatState(){
 if(!editingNode){fmtGroup.querySelectorAll('[data-fmt]').forEach(b=>b.setAttribute('aria-pressed','false'));return}
 for(const cmd of ['bold','italic','underline']){
  const b=fmtGroup.querySelector('[data-fmt="'+cmd+'"]')
  let on=false
  try{on=document.queryCommandState(cmd)}catch{}
  b.setAttribute('aria-pressed',String(!!on))
 }
}
function applyFormat(cmd){
 if(!editingNode)return
 const n=editingNode,content=n.content
 try{content.focus({preventScroll:true})}catch{}
 try{document.execCommand('styleWithCSS',false,false)}catch{}
 if(cmd==='clear'){
  let sel=getSelection()
  const collapsed=sel.rangeCount&&sel.isCollapsed&&content.contains(sel.anchorNode)
  if(collapsed)selectEditorContents(n)
  try{document.execCommand('removeFormat',false,null)}catch{}
  if(collapsed){
   content.innerHTML=escapeHTML(topicHTMLToText(content.innerHTML)).replace(/\n/g,'<br>')
   collapseCaretToEnd(n)
  }
 }else{
  try{document.execCommand(cmd,false,null)}catch{}
 }
 updateEditorEmpty(n);resizeEditorLive(n);updateFormatState();positionContextBar()
}
function finishEditingDOM(n){
 n.el.classList.remove('editing')
 n.content.removeAttribute('contenteditable');n.content.removeAttribute('spellcheck');n.content.removeAttribute('aria-multiline')
 n.content.oninput=null;n.content.onblur=null
 delete n.content.dataset.empty
}
function focusSelectedTopic(){
 if(selZoneId||selConn)return
 try{selectedNode?.el?.focus({preventScroll:true})}catch{}
}
function commitInline(){
 const n=editingNode;if(!n)return
 const raw=n.content.innerHTML
 const clean=cleanTopicHTML(raw)
 let text=topicHTMLToText(clean).replace(/\u200b/g,'').replace(/\r/g,'').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim()
 let rich=hasTopicFormatting(clean)
 const wasNew=editingNew
 editingNode=null;editingNew=false
 finishEditingDOM(n)
 if(text.length>MAX_TOPIC_TEXT){text=text.slice(0,MAX_TOPIC_TEXT).trimEnd();rich=false;clean=''}
 if(!text){
  if(wasNew){
   const list=n.p?n.p.d.c:doc.floating,i=list.indexOf(n.d)
   if(i>=0)list.splice(i,1)
   sel=n.p?n.p.d:doc.root
   save();render({fit:false});focusSelectedTopic()
   return
  }
  if(n.d.img){if(n.d.t||n.d.rt){preserve(()=>{n.d.t='';delete n.d.rt});focusSelectedTopic()}else{render({fit:false});focusSelectedTopic()}return}
  render({fit:false});focusSelectedTopic();return
 }
 if(wasNew){
  n.d.t=text;if(rich)n.d.rt=clean;else delete n.d.rt
  sel=n.d;save();render({fit:false});focusSelectedTopic();return
 }
 const oldRich=typeof n.d.rt==='string'?cleanTopicHTML(n.d.rt):''
 const newRich=rich?clean:''
 if(n.d.t===text&&oldRich===newRich){render({fit:false});focusSelectedTopic();return}
 preserve(()=>{n.d.t=text;if(rich)n.d.rt=clean;else delete n.d.rt})
 focusSelectedTopic()
}
function cancelInline(){
 const n=editingNode;if(!n)return
 const wasNew=editingNew
 editingNode=null;editingNew=false
 finishEditingDOM(n)
 if(wasNew){
  const snapshot=past.pop();future=[]
  if(snapshot){doc=normalizeDoc(JSON.parse(snapshot));sel=doc.root}
  updateHistoryUI();save();render({fit:false});return
 }
 render({fit:false})
}
function editorKeydown(e){
 const k=e.key.toLowerCase()
 if(k==='escape'){e.preventDefault();e.stopPropagation();cancelInline();return}
 if(k==='enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();e.stopPropagation();commitInline();return}
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&(k==='b'||k==='i'||k==='u')){
  e.preventDefault();e.stopPropagation();applyFormat(k==='b'?'bold':k==='i'?'italic':'underline');return
 }
}
function addTopic(mode){
 if(slide>=0)return
 if(editingNode)commitInline()
 cancelLink()
 const from=selectedNode||active||nodes[0];if(!from)return
 let parentNode,index,colorIndex
 if(mode==='child'){
  parentNode=from;index=parentNode.d.c.length
  colorIndex=parentNode.level===0?index%palette.length:parentNode.colorIndex
 }else{
  if(!from.p)return
  parentNode=from.p;index=parentNode.d.c.indexOf(from.d)+1
  colorIndex=parentNode.level===0?index%palette.length:from.colorIndex
 }
 const fresh=topic('',[],colorIndex);fresh.color=colorIndex
 clearTransient();selZoneId=null;selConn=null
 change(()=>{parentNode.d.c.splice(index,0,fresh);sel=fresh})
 const node=nodes.find(n=>n.d===fresh)
 if(node){selectNode(node);inlineEdit(node,{isNew:true})}
}

/* Style popover */
function ensureSelectOption(select,value,label){
 if(![...select.options].some(o=>o.value===value)){const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o)}
}
function syncStylePopover(){
 if(!selectedNode)return
 const n=selectedNode,s=n.d.style||{},cs=getComputedStyle(n.el)
 stFill.value=isHex(s.fill)?s.fill:rgbToHex(cs.backgroundColor)
 stColor.value=isHex(s.color)?s.color:rgbToHex(cs.color)
 stBorder.value=isHex(s.border)?s.border:rgbToHex(cs.borderTopColor)
 if(Number.isFinite(s.radius)){ensureSelectOption(stRadius,String(s.radius),s.radius+' px');stRadius.value=String(s.radius)}else stRadius.value=''
 if(Number.isFinite(s.fontSize)){ensureSelectOption(stSize,String(s.fontSize),'Custom, '+s.fontSize);stSize.value=String(s.fontSize)}else stSize.value=''
}
function hideStylePopover(update=true){
 if(stylePopover.hidden)return
 stylePopover.hidden=true
 if(typeof styleBtn!=='undefined'&&styleBtn)styleBtn.setAttribute('aria-expanded','false')
}
function closeStylePopover(){hideStylePopover();positionBars()}
function toggleStylePopover(){
 if(!selectedNode||selZoneId||selConn||editingNode)return
 if(stylePopover.hidden){syncStylePopover();stylePopover.hidden=false;styleBtn.setAttribute('aria-expanded','true');positionStylePopover()}
 else hideStylePopover()
}
function cleanStyleObject(){
 const n=selectedNode;if(!n||!n.d.style)return
 for(const k of Object.keys(n.d.style))if(n.d.style[k]===undefined||n.d.style[k]===null||n.d.style[k]==='')delete n.d.style[k]
 if(!Object.keys(n.d.style).length)delete n.d.style
}
function applyTopicStyleLive(){
 if(!selectedNode)return
 applyTopicStyle(selectedNode)
}
function syncColorControls(){if(selectedNode)syncStylePopover()}
;[
 ['input',stFill,()=>{if(!selectedNode)return;beginStage();(selectedNode.d.style??={}).fill=stFill.value;applyTopicStyleLive()}],
 ['change',stFill,commitStage],['blur',stFill,commitStage],
 ['input',stColor,()=>{if(!selectedNode)return;beginStage();(selectedNode.d.style??={}).color=stColor.value;applyTopicStyleLive()}],
 ['change',stColor,commitStage],['blur',stColor,commitStage],
 ['input',stBorder,()=>{if(!selectedNode)return;beginStage();(selectedNode.d.style??={}).border=stBorder.value;applyTopicStyleLive()}],
 ['change',stBorder,commitStage],['blur',stBorder,commitStage]
].forEach(([ev,el,fn])=>el.addEventListener(ev,fn))
stRadius.addEventListener('change',()=>{
 if(!selectedNode)return
 const v=stRadius.value
 if(v===''){beginStage();if(selectedNode.d.style){delete selectedNode.d.style.radius;cleanStyleObject()}applyTopicStyleLive();commitStage()}
 else{beginStage();(selectedNode.d.style??={}).radius=Number(v);applyTopicStyleLive();commitStage()}
})
stSize.addEventListener('change',()=>{
 if(!selectedNode)return
 const d=selectedNode.d,v=stSize.value
 hideStylePopover()
 if(v==='')change(()=>{if(d.style){delete d.style.fontSize;if(!Object.keys(d.style).length)delete d.style}})
 else preserve(()=>{(d.style??={}).fontSize=Number(v)})
})
stylePopover.querySelectorAll('[data-auto]').forEach(b=>{
 b.addEventListener('click',()=>{
  if(!selectedNode||!selectedNode.d.style)return
  beginStage();delete selectedNode.d.style[b.dataset.auto];cleanStyleObject();applyTopicStyleLive();syncStylePopover();commitStage()
 })
})
$id('stReset').addEventListener('click',()=>{
 if(!selectedNode||!selectedNode.d.style)return
 hideStylePopover();const d=selectedNode.d;preserve(()=>{delete d.style})
})
function cloneStyle(s){return s?JSON.parse(JSON.stringify(s)):null}
$id('stApplyLevel').addEventListener('click',()=>{
 if(!selectedNode)return
 const lvl=selectedNode.level,src=cloneStyle(selectedNode.d.style)
 hideStylePopover()
 preserve(()=>{
  for(const a of nodes)if(a.level===lvl){if(src)a.d.style=cloneStyle(src);else delete a.d.style}
 })
})
$id('stApplyBranch').addEventListener('click',()=>{
 if(!selectedNode)return
 const parent=selectedNode.p,src=cloneStyle(selectedNode.d.style)
 hideStylePopover()
 preserve(()=>{
  for(const a of nodes)if(a.p===parent){if(src)a.d.style=cloneStyle(src);else delete a.d.style}
 })
})
if(znLock)znLock.addEventListener('click',()=>{
 if(!selZoneId)return
 preserve(()=>{const zz=zoneById(selZoneId);if(zz)zz.locked=!zz.locked})
})
$id('stDone').addEventListener('click',()=>{closeStylePopover()})
styleBtn.addEventListener('click',e=>{e.stopPropagation();toggleStylePopover()})
autoSizeBtn.addEventListener('click',()=>{
 if(!selectedNode||!hasCustomSize(selectedNode.d))return
 const d=selectedNode.d;preserve(()=>{delete d.size})
})
/* Formatting toolbar: keep focus and selection inside the bubble. */
fmtGroup.querySelectorAll('[data-fmt]').forEach(b=>{
 b.addEventListener('mousedown',e=>e.preventDefault())
 b.addEventListener('click',()=>{if(editingNode)applyFormat(b.dataset.fmt)})
})
connGroup.querySelectorAll('[data-conn]').forEach(b=>{
 b.addEventListener('click',()=>{
  if(!selConn)return
  const v=b.dataset.conn,d=selConn
  if(v==='default')preserve(()=>{delete d.conn})
  else preserve(()=>{d.conn=v})
 })
})
connBranchBtn.addEventListener('click',()=>{
 if(!selConn||!selConnNode)return
 const style=connectorStyleFor(selConnNode),targets=[]
 ;(function collect(n){for(const k of n.kids){targets.push(k.d);collect(k)}})(selConnNode)
 if(!targets.length)return
 preserve(()=>{for(const d of targets)d.conn=style})
})

/* ======================================================================
   OUTLINE, SAVE, IMPORT, EXPORT
   ====================================================================== */
function showList(){
 outline.replaceChildren()
 nodes.forEach(n=>{
  const a=document.createElement('button');a.type='button';a.textContent=n.d.t||'(untitled)';a.style.paddingLeft=10+n.level*16+'px'
  a.onclick=()=>{tree.close();selectNode(n);fit([n])}
  outline.append(a)
 })
 tree.showModal()
}
function downloadMap(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(doc)],{type:'application/json'}));a.download=(doc.root.t||'Sprig map')+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),2000);files.close()
}
function validImportTopic(t,l=0,count={n:0}){
 if(++count.n>2000||l>=80||!t||typeof t!=='object'||Array.isArray(t))return false
 if(typeof t.t!=='string'||t.t.length>MAX_TOPIC_TEXT||!Array.isArray(t.c))return false
 if(!Number.isInteger(t.color)||!palette[t.color])return false
 if(t.symbol!=null&&typeof t.symbol!=='string')return false
 if(t.uid!=null&&typeof t.uid!=='string')return false
 if(t.rt!=null&&typeof t.rt!=='string')return false
 if(t.note!=null&&typeof t.note!=='string')return false
 if(t.img!=null&&(typeof t.img!=='string'||!/^data:image\//i.test(t.img)))return false
 if(t.conn!=null&&!CONNECTORS.includes(t.conn))return false
 if(t.size!=null){
  if(typeof t.size!=='object'||Array.isArray(t.size))return false
  if(!Number.isFinite(Number(t.size.w))||!Number.isFinite(Number(t.size.h)))return false
 }
 if(t.style!=null){
  const s=t.style
  if(typeof s!=='object'||Array.isArray(s))return false
  for(const k of ['fill','color','border'])if(s[k]!=null&&!isHex(s[k]))return false
  if(s.radius!=null&&(!Number.isFinite(Number(s.radius))||Number(s.radius)<0||Number(s.radius)>999))return false
  if(s.fontSize!=null&&(!Number.isFinite(Number(s.fontSize))||Number(s.fontSize)<10||Number(s.fontSize)>72))return false
 }
 return t.c.every(k=>validImportTopic(k,l+1,count))
}
pick.onchange=async()=>{
 try{
  const d=JSON.parse(await pick.files[0].text()),count={n:0}
  if(!validImportTopic(d.root,0,count))throw Error()
  const fl=d.floating??[]
  if(!Array.isArray(fl)||!fl.every(a=>validImportTopic(a,1,count)&&Array.isArray(a.anchor)&&Number.isFinite(a.anchor[0])&&Number.isFinite(a.anchor[1])&&[1,-1].includes(a.anchor[2])))throw Error()
  if(d.zones!=null&&(!Array.isArray(d.zones)||!d.zones.every(z=>z&&typeof z==='object'&&typeof z.id==='string'&&typeof z.title==='string'&&Number.isFinite(z.x)&&Number.isFinite(z.y))))throw Error()
  if(d.links!=null&&!Array.isArray(d.links))throw Error()
  if(d.notes!=null&&!Array.isArray(d.notes))throw Error()
  if(d.layout!=null&&!LAYOUTS.includes(d.layout))throw Error()
  if(d.connector!=null&&!CONNECTORS.includes(d.connector))throw Error()
  if(d.presentNotes!=null&&typeof d.presentNotes!=='boolean')throw Error()
  if(!confirm('Replace the current autosave with this map?'))return
  files.close();clearTransient();stageSnapshot=null
  const imported=normalizeDoc(d)
  change(()=>{doc=imported;sel=doc.root})
 }catch{alert('Choose a valid Sprig JSON map (up to 2,000 topics, 80 levels, 2,000 characters per topic).')}
 pick.value=''
}

/* ======================================================================
   PRESENTATION ENGINE
   ====================================================================== */
function mediaHTML(d){
 if(!d||typeof d.img!=='string'||!/^data:image\//i.test(d.img))return ''
 return '<span class="topic-media"><img src="'+escapeHTML(d.img)+'" alt=""></span>'
}
function buildSlides(root,loose){
 const queue=[]
 entry=new Map();upEntry=new Map()
 function visit(n,depth,parent){
  const children=n.kids
  const rows=children.map(child=>({id:child.d.uid,title:child.d.t,rich:mediaHTML(child.d)+topicHTML(child.d)}))
  entry.set(n.d.uid,queue.length)
  function emit(template,index=-1){
   queue.push({stepIndex:queue.length,template,n,depth,parentTitle:n.d.t,parent,
    breadcrumb:depth>=2?parent.d.t:null,focus:index<0?n:children[index],index,
    get items(){return index<0?[]:rows.map((row,i)=>({...row,state:i===index?'ACTIVE':'DIMMED'}))}
   })
  }
  if(depth<2)emit('COVER')
  else if(!children.length)emit('DETAIL_LIST')
  const template=depth<2?'BRACE_OVERVIEW':'DETAIL_LIST'
  children.forEach((child,i)=>{
   if(n===root&&!i)rootOverview=queue.length
   upEntry.set(child.d.uid,queue.length)
   emit(template,i)
   visit(child,depth+1,n)
  })
 }
 rootOverview=0
 visit(root,0,null)
 for(const n of loose)visit(n,0,null)
 return queue
}
function revealControls(){
 nav.classList.remove('quiet');clearTimeout(hideTimer)
 if(document.body.classList.contains('slides'))hideTimer=setTimeout(()=>nav.classList.add('quiet'),1900)
}
function syncNotesToggle(){
 const on=doc.presentNotes!==false
 notesToggleBtn.setAttribute('aria-pressed',String(on))
 notesToggleBtn.title=on?'Hide topic notes (N)':'Show topic notes (N)'
 if(moNotes)moNotes.checked=on
}
function togglePresentNotes(){
 doc.presentNotes=!(doc.presentNotes!==false)
 save();syncNotesToggle()
 if(slide>=0)step(0)
}

/* ======================================================================
   MOTION SYSTEM: shared element morphs, branch reveals, camera motion
   ====================================================================== */
const MOTION_SPEED={fast:.78,normal:1,slow:1.45}
const MOTION_EASE='cubic-bezier(.25,.55,.3,1)'
const MOTION_STYLES=['morph','fade','none']
function motionPrefs(){
 const m=doc.motion||{}
 return {style:MOTION_STYLES.includes(m.style)?m.style:'morph',speed:MOTION_SPEED[m.speed]?m.speed:'normal',reveals:m.reveals!==false}
}
function motionAnimate(){
 return !matchMedia('(prefers-reduced-motion: reduce)').matches&&motionPrefs().style!=='none'
}
function mdur(ms){return Math.round(ms*(MOTION_SPEED[motionPrefs().speed]||1))}
function motionStagger(){return motionPrefs().reveals?65:0}
function stopMorph(){
 for(const a of morphAnims){
  try{a.cancel()}catch{}
  if(a.__cleanup)try{a.__cleanup()}catch{}
 }
 morphAnims=[]
 ghosts.replaceChildren()
}
function trackAnim(a,cleanup){
 if(cleanup){a.__cleanup=cleanup;a.onfinish=()=>{cleanup();a.__cleanup=null}}
 morphAnims.push(a)
 return a
}
function deckParts(){return [titleSlide,crumb,...points.querySelectorAll('button')].filter(el=>el.dataset.uid)}
function snapshotDeck(){
 const map=new Map()
 for(const el of deckParts()){
  const uid=el.dataset.uid
  if(map.has(uid))continue
  const r=el.getBoundingClientRect(),cs=getComputedStyle(el)
  map.set(uid,{el:el.cloneNode(true),r,cs})
 }
 return map
}
function addGhost(snap,fadeOnly){
 const g=snap.el
 if(!g)return
 g.removeAttribute('id');g.classList.add('morph-ghost')
 Object.assign(g.style,{position:'fixed',left:snap.r.left+'px',top:snap.r.top+'px',width:snap.r.width+'px',height:snap.r.height+'px',margin:'0',padding:snap.cs.padding,transform:'none',opacity:snap.cs.opacity,color:snap.cs.color,fontSize:snap.cs.fontSize,fontWeight:snap.cs.fontWeight,textAlign:snap.cs.textAlign,background:'none',border:'0',lineHeight:snap.cs.lineHeight,letterSpacing:snap.cs.letterSpacing})
 ghosts.append(g)
 const to={opacity:0,transform:fadeOnly?'none':'translate(0,-8px)'}
 const a=g.animate([{opacity:snap.cs.opacity,transform:'none'},to],{duration:mdur(fadeOnly?380:300),easing:MOTION_EASE,fill:'forwards'})
 a.onfinish=()=>g.remove()
 morphAnims.push(a)
}
function sameBranch(a,b){
 if(!a||!b)return false
 if(a===b)return true
 for(let x=a;x;x=x.p)if(x===b)return true
 for(let x=b;x;x=x.p)if(x===a)return true
 return false
}
function morphElement(el,snap){
 const nr=el.getBoundingClientRect(),cs=getComputedStyle(el)
 if(!nr.width||!nr.height||!snap.r.width||!snap.r.height)return false
 // Only slide elements whose box is about the same. Text that changes font size or wrap is cross-faded instead.
 const sx=snap.r.width/nr.width,sy=snap.r.height/nr.height
 if(Math.abs(sx-1)>.18||Math.abs(sy-1)>.18)return false
 const dx=snap.r.left-nr.left,dy=snap.r.top-nr.top
 if(Math.abs(dx)<1&&Math.abs(dy)<1)return false
 const a=el.animate([
  {transform:'translate('+dx+'px,'+dy+'px)',opacity:snap.cs.opacity,color:snap.cs.color,backgroundColor:snap.cs.backgroundColor,borderColor:snap.cs.borderColor},
  {transform:'none',opacity:cs.opacity,color:cs.color,backgroundColor:cs.backgroundColor,borderColor:cs.borderColor}
 ],{duration:mdur(560),easing:MOTION_EASE})
 morphAnims.push(a)
 return true
}
function enterElement(el,from,delay,duration=420){
 const target=parseFloat(getComputedStyle(el).opacity)||1
 const a=el.animate([{opacity:0,transform:'translate('+from[0]+'px,'+from[1]+'px)'},{opacity:target,transform:'none'}],{duration:mdur(duration),delay,easing:MOTION_EASE,fill:'backwards'})
 morphAnims.push(a)
}
function drawBrace(delay=0){
 const path=brace&&brace.querySelector('path')
 if(!path)return
 let len=0
 try{len=path.getTotalLength()}catch{}
 if(!len)return
 path.style.strokeDasharray=len+'px';path.style.strokeDashoffset=len+'px'
 const a=path.animate([{strokeDashoffset:len+'px'},{strokeDashoffset:'0px'}],{duration:mdur(760),delay,easing:MOTION_EASE,fill:'forwards'})
 trackAnim(a,()=>{path.style.strokeDasharray='';path.style.strokeDashoffset=''})
}
function placeIndicator(index,animate){
 if(sheet.className!=='DETAIL_LIST'){
  if(pointIndicator){pointIndicator.remove();pointIndicator=null}
  return
 }
 const rows=[...points.querySelectorAll('button')],cur=rows[index]
 if(!cur){
  if(pointIndicator){pointIndicator.remove();pointIndicator=null}
  return
 }
 const move='translateY('+(cur.offsetTop+cur.offsetHeight/2)+'px) translateY(-50%)'
 if(!pointIndicator||!pointIndicator.isConnected){
  pointIndicator=document.createElement('span')
  pointIndicator.className='point-indicator';pointIndicator.setAttribute('aria-hidden','true');pointIndicator.textContent='▶'
  points.append(pointIndicator)
  pointIndicator.style.transition='none';pointIndicator.style.transform=move
  void pointIndicator.offsetWidth
  pointIndicator.style.transition=''
  return
 }
 if(!animate){
  pointIndicator.style.transition='none';pointIndicator.style.transform=move
  void pointIndicator.offsetWidth
  pointIndicator.style.transition=''
  return
 }
 pointIndicator.style.transform=move
}
function setStageNote(n,opts={}){
 const body=n&&typeof n.d.note==='string'?cleanNote(n.d.note):''
 if(doc.presentNotes===false||!n||!body||!body.trim()){
  stageNote.hidden=true;stageNoteBody.replaceChildren();lastNoteHTML='';return
 }
 const changed=stageNoteBody.innerHTML!==body
 stageNoteBody.innerHTML=body
 stageNote.hidden=false
 stageNote.setAttribute('aria-label','Note for '+(n.d.t||'topic'))
 lastNoteHTML=body
 if(changed&&opts.animate){
  const a=stageNote.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:mdur(420),delay:opts.delay||mdur(340),easing:MOTION_EASE,fill:'backwards'})
  morphAnims.push(a)
 }
}
function slideTo(index){
 if(slide<0||index==null||index===slide)return
 slide=index;step(0)
}
function showFrame(frame){
 const {template,n,items,breadcrumb}=frame
 const fresh=lastFrame?.n!==n||lastFrame.template!==template
 const prefs=motionPrefs(),animate=motionAnimate(),morph=animate&&prefs.style==='morph'
 const related=!!lastFrame&&sameBranch(lastFrame.n,n)
 let snap=null
 if(fresh){
  if(morph&&related&&document.body.classList.contains('slides'))snap=snapshotDeck()
  stopMorph()
 }
 if(fresh){
  sheet.className=template
  crumb.textContent=breadcrumb||''
  if(breadcrumb&&frame.parent)crumb.dataset.uid=frame.parent.d.uid;else delete crumb.dataset.uid
  titleSlide.innerHTML=mediaHTML(n.d)+topicHTML(n.d)
  titleSlide.dataset.uid=n.d.uid
  points.replaceChildren()
  pointIndicator=null
  items.forEach((item,i)=>{
   const row=document.createElement('button');row.type='button';row.innerHTML=item.rich
   row.dataset.uid=item.id;row.dataset.index=String(i)
   row.onclick=()=>{slide=entry.get(item.id);step(0)}
   points.append(row)
  })
  deck.scrollTop=0
 }
 const back=upEntry.get(n.d.uid)
 titleSlide.classList.toggle('clickable',back!=null)
 titleSlide.onclick=back!=null?()=>slideTo(back):null
 if(back!=null){titleSlide.tabIndex=0;titleSlide.setAttribute('role','button');titleSlide.title='Back to '+(n.p?.d.t||'parent branch')}
 else{titleSlide.removeAttribute('tabindex');titleSlide.removeAttribute('role');titleSlide.removeAttribute('title')}
 const crumbBack=back!=null&&breadcrumb?back:null
 crumb.classList.toggle('clickable',crumbBack!=null)
 crumb.onclick=crumbBack!=null?()=>slideTo(crumbBack):null
 if(crumbBack!=null){crumb.tabIndex=0;crumb.setAttribute('role','button');crumb.title='Back to '+breadcrumb}
 else{crumb.removeAttribute('tabindex');crumb.removeAttribute('role');crumb.removeAttribute('title')}
 if(stageNote.parentElement!==sheet)sheet.append(stageNote)
 setStageNote(frame.focus,{animate:animate,delay:mdur(420)})
 const rows=[...points.querySelectorAll('button')]
 rows.forEach((row,i)=>{
  const state=items[i]?.state||'DIMMED'
  row.disabled=state==='HIDDEN'
  row.dataset.state=state
  row.setAttribute('aria-hidden',String(row.disabled))
 })
 placeIndicator(frame.index,!fresh?animate:false)
 const current=rows[frame.index]
 if(current)current.scrollIntoView({block:'nearest'})
 if(fresh&&animate){
  if(template==='BRACE_OVERVIEW')drawBrace(mdur(120))
  const parts=deckParts(),seen=new Set(),kept=new Set(),faded=new Set()
  for(const el of parts){
   const uid=el.dataset.uid
   if(seen.has(uid))continue
   seen.add(uid)
   const isRow=el.tagName==='BUTTON'
   if(snap&&snap.has(uid)&&morphElement(el,snap.get(uid))){kept.add(uid);continue}
   if(snap&&snap.has(uid)){
    // Same topic in the same branch, but the text box changed: cross-fade in place.
    faded.add(uid)
    enterElement(el,[0,0],0,isRow?440:460)
    continue
   }
   let from=[-16,0],delay=0
   if(isRow){
    const idx=Number(el.dataset.index)||0
    delay=Math.min(idx,14)*mdur(motionStagger())
    from=[-20,0]
   }else if(el===titleSlide)from=[0,-12]
   enterElement(el,from,delay,isRow?440:460)
  }
  if(snap)for(const [uid,s] of snap)if(!kept.has(uid))addGhost(s,faded.has(uid))
  placeIndicator(frame.index,false)
 }
 lastFrame=frame
 caption.textContent=frame.focus.d.t
}
let deckScrollHandler=null
function startPresent(){
 if(document.body.classList.contains('board-mode')&&typeof startBoardPresentation==='function'){startBoardPresentation();return}
 present()
}
function present(){
 if(document.body.classList.contains('board-mode')&&typeof startBoardPresentation==='function'){startBoardPresentation();return}
 closeBubble();cancelLink();lastFrame=null;resume=null
 canvasQueue=[]
 function visit(n){
  canvasQueue.push({n,group:[n],title:n.d.t})
  const group=[n]
  for(const child of n.kids)group.push(...visit(child))
  if(n.kids.length)canvasQueue.push({n,group,title:n.p?'Recap · '+n.d.t:'Full map'})
  return group
 }
 visit(nodes[0])
 if(doc.floating.length){
  if(canvasQueue.length>1)canvasQueue.at(-1).title='Recap · '+doc.root.t
  for(const n of nodes)if(!n.p&&n.d!==doc.root){visit(n);if(n.kids.length)canvasQueue.at(-1).title='Recap · '+n.d.t}
  canvasQueue.push({n:nodes[0],group:nodes,title:'Full map'})
 }
 deckQueue=buildSlides(nodes[0],nodes.filter(n=>!n.p&&n!==nodes[0]))
 slides=styleMode.value==='Slides'?deckQueue:canvasQueue
 document.body.classList.add('play');world.style.transition=''
 // Canvas objects are not interactive while presenting, so keep them out of the tab order.
 nodes.forEach(a=>a.el.tabIndex=-1);zoneViews.forEach(v=>v.el.tabIndex=-1);marks.forEach(m=>m.el.tabIndex=-1)
 stopMorph();prevCanvasVisible=null;lastNoteHTML=''
 syncNotesToggle();syncMotionUI();clearSelection()
 slide=0;step(0);revealControls()
}
function step(delta){
 const target=styleMode.value==='Slides'?deckQueue:canvasQueue
 if(slides!==target){
  const current=slides[slide]
  if(target===deckQueue)slide=resume?.canvas===slide?resume.deck:entry.get(current.n.d.uid)
  else{
   const deck=slide
   slide=canvasQueue.findIndex(a=>a.n===current.focus)
   resume={deck,canvas:slide}
  }
  slides=target;revealControls();prevCanvasVisible=null;lastFrame=null;stopMorph()
  if(pointIndicator){pointIndicator.remove();pointIndicator=null}
 }
 slide=Math.max(0,Math.min(slides.length-1,slide+delta))
 const frame=slides[slide],isDeck=styleMode.value==='Slides'
 document.body.classList.toggle('slides',isDeck)
 count.textContent=(slide+1)+' / '+slides.length
 prev.disabled=!slide;next.disabled=slide===slides.length-1
 if(isDeck){
  document.body.classList.toggle('motion-none',!motionAnimate())
  showFrame(frame);return
 }
 document.body.classList.toggle('motion-none',!motionAnimate())
 nav.classList.remove('quiet');clearTimeout(hideTimer);lastFrame=null
 const {n,title,group}=frame,visible=new Set(group)
 const prefs=motionPrefs(),animate=motionAnimate(),morph=animate&&prefs.style==='morph'
 const prior=prevCanvasVisible,first=!prior
 if(!isDeck)stopMorph()
 world.style.transition=animate?'transform '+mdur(900)+'ms '+MOTION_EASE:'none'
 if(stageNote.parentElement!==document.body)document.body.append(stageNote)
 setStageNote(n,{animate:animate&&prefs.style!=='none',delay:mdur(420)})
 zoneViews.forEach(v=>v.el.style.opacity=group.length===nodes.length?1:0)
 let enterIndex=0
 for(const a of nodes){
  const wasVisible=prior?prior.has(a):false,isVisible=visible.has(a)
  a.el.classList.toggle('selected',a===n)
  a.el.style.opacity=isVisible?1:0
  if(a.line)a.line.style.opacity=isVisible&&visible.has(a.p)?1:0
     if(a.hit)a.hit.style.opacity=isVisible&&visible.has(a.p)?1:0
   if(a.hit&&!isVisible)a.hit.style.strokeDasharray=''
  if(morph&&!first&&isVisible&&!wasVisible){
   const delay=Math.min(enterIndex,14)*mdur(motionStagger())
   if(a.p&&visible.has(a.p)&&a.line){
    let len=0
    try{len=a.line.getTotalLength()}catch{}
    if(len){
     a.line.style.strokeDasharray=len+'px';a.line.style.strokeDashoffset=len+'px'
     const line=a.line
     const la=line.animate([{strokeDashoffset:len+'px'},{strokeDashoffset:'0px'}],{duration:mdur(620),delay:delay+mdur(160),easing:MOTION_EASE,fill:'forwards'})
     trackAnim(la,()=>{line.style.strokeDasharray='';line.style.strokeDashoffset=''})
    }
   }
   let fromX=0,fromY=0
   if(a.p){fromX=(a.p.x-a.x)*.55;fromY=(a.p.y-a.y)*.55}
   const anim=a.el.animate([{opacity:0,transform:'translate('+fromX+'px,'+fromY+'px) scale(.96)'},{opacity:1,transform:'none'}],{duration:mdur(640),delay:delay+mdur(120),easing:MOTION_EASE,fill:'backwards'})
   morphAnims.push(anim)
   enterIndex++
  }
 }
 prevCanvasVisible=visible
 for(const link of relations)link.el.style.opacity=visible.has(link.a)&&visible.has(link.b)?1:0
 for(const m of marks)m.el.style.opacity=(m.link?visible.has(m.link.a)&&visible.has(m.link.b):group.length===nodes.length)?1:0
 caption.textContent=title;count.textContent=(slide+1)+' / '+slides.length
 prev.disabled=!slide;next.disabled=slide===slides.length-1
 fit(group)
}
function exitShow(){
 closeImageViewer();stopMorph();toggleMotionPanel(false)
 if(document.fullscreenElement)document.exitFullscreen()
 slide=-1;document.body.classList.remove('play','slides','motion-none');world.style.transition=''
 prevCanvasVisible=null;lastFrame=null;lastNoteHTML='';pointIndicator=null
 stageNote.hidden=true;stageNoteBody.replaceChildren()
 clearTimeout(hideTimer)
 render()
}

/* ======================================================================
   GLOBAL EVENTS
   ====================================================================== */
canvas.addEventListener('contextmenu',e=>e.preventDefault())
canvas.onwheel=e=>{e.preventDefault();if(slide<0)scaleBy(e.deltaY>0?.89:1/.89,e.clientX,e.clientY-canvas.offsetTop)}
canvas.onpointerdown=e=>{
 if(slide>=0)return
 if(zoning){beginZoneDraw(e);return}
 if(placing){writeNote([(e.clientX-x)/z,(e.clientY-canvas.offsetTop-y)/z,''],false,true);return}
 if(e.target.closest('button')||e.target.closest('.topic')||e.target.closest('.annotation'))return
 const zf=e.target.closest('.zone-frame')
 if(zf&&!zf.classList.contains('locked')&&e.button===0)return
 if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur()
 clearSelection()
 // Focus the canvas so Tab keeps its "add child" meaning after working on the map,
 // while a fresh keyboard visit (body focused) still uses Tab to reach the controls.
 canvas.focus({preventScroll:true})
 canvas.setPointerCapture(e.pointerId);drag=[e.clientX-x,e.clientY-y]
}
canvas.onpointermove=e=>{if(drag){x=e.clientX-drag[0];y=e.clientY-drag[1];camera()}}
canvas.onlostpointercapture=()=>drag=null

document.addEventListener('pointerdown',e=>{
 if(editingNode&&!editingNode.el.contains(e.target)&&!contextBar.contains(e.target))commitInline()
 if(!stylePopover.hidden&&!stylePopover.contains(e.target)&&!styleBtn.contains(e.target))closeStylePopover()
 if(!motionPanel.hidden&&!motionPanel.contains(e.target)&&!motionBtn.contains(e.target))toggleMotionPanel(false)
},true)
document.addEventListener('selectionchange',()=>{if(editingNode)updateFormatState()})
document.addEventListener('pointermove',()=>{if(slide>=0)revealControls()})
deck.addEventListener('click',revealControls)
stageNote.addEventListener('pointerdown',e=>e.stopPropagation())

/* ---------- Presentation motion settings ---------- */
function syncMotionUI(){
 const p=motionPrefs()
 moStyle.value=p.style;moSpeed.value=p.speed;moReveals.checked=p.reveals;moNotes.checked=doc.presentNotes!==false
}
function toggleMotionPanel(open){
 const show=open===undefined?motionPanel.hidden:open
 motionPanel.hidden=!show
 motionBtn.setAttribute('aria-expanded',String(show))
 if(show)syncMotionUI()
}
function setMotion(key,val){
 const p=motionPrefs();p[key]=val
 doc.motion={style:p.style,speed:p.speed,reveals:p.reveals}
 save()
}
motionBtn.addEventListener('click',e=>{e.stopPropagation();toggleMotionPanel()})
moStyle.addEventListener('change',()=>{setMotion('style',moStyle.value)})
moSpeed.addEventListener('change',()=>{setMotion('speed',moSpeed.value)})
moReveals.addEventListener('change',()=>{setMotion('reveals',moReveals.checked)})
moNotes.addEventListener('change',()=>{doc.presentNotes=moNotes.checked;save();syncNotesToggle();if(slide>=0)step(0)})
function openImageViewer(src){
 if(!src)return
 imageViewerPic.src=src
 imageViewer.hidden=false
 imageViewerClose.focus({preventScroll:true})
}
function closeImageViewer(){
 if(!imageViewer||imageViewer.hidden)return
 imageViewer.hidden=true
 imageViewerPic.removeAttribute('src')
}
imageViewer.addEventListener('click',closeImageViewer)
/* During a presentation, clicking a topic image enlarges it to fill the screen. */
document.addEventListener('click',e=>{
 if(slide<0||!imageViewer.hidden)return
 const img=e.target.closest?.('.topic-media img')
 if(!img)return
 e.preventDefault();e.stopPropagation()
 openImageViewer(img.src)
},true)
for(const el of [titleSlide,crumb])el.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.key===' ')&&el.onclick){e.preventDefault();e.stopPropagation();el.click()}
})

onresize=()=>{if(document.body.classList.contains('board-mode'))return;slide<0?fit():step(0)}
onkeydown=e=>{
 if(document.body.classList.contains('board-mode'))return
 if(editingNode){editorKeydown(e);return}
 if(writing){if(e.key==='Escape'){closeBubble();return}if(bubblePanel.contains(e.target))return;closeBubble()}
 if(document.querySelector('dialog[open]'))return
 const t=e.target
 if(t&&t.closest&&t.closest('input,textarea,select,[contenteditable="true"]'))return
 if(!imageViewer.hidden){
  if(e.key==='Escape'||e.key==='Enter'||e.key===' ')closeImageViewer()
  e.preventDefault();return
 }
 const onControl=!!(t&&t.closest&&t.closest('button,a,.zone-frame,.annotation'))
 const k=e.key
 if(slide>=0){
  if(!motionPanel.hidden&&k==='Escape'){toggleMotionPanel(false);e.preventDefault();return}
  if(onControl&&(k==='Enter'||k===' '))return
  if(k==='Enter'&&t.closest('#points button,#nav button'))return
  if(k.toLowerCase()==='s'){styleMode.selectedIndex=1-styleMode.selectedIndex;step(0)}
  else if(k==='n'||k==='N'){togglePresentNotes()}
  else if(['ArrowRight',' ','Enter','ArrowDown'].includes(k))step(1)
  else if(['ArrowLeft','ArrowUp'].includes(k))step(-1)
  else if(k==='Escape'){slide=slides===deckQueue?rootOverview:0;step(0);revealControls()}
  else return
  e.preventDefault();return
 }
 if(e.ctrlKey||e.metaKey){
  const kl=k.toLowerCase()
  if(kl==='s'){e.preventDefault();downloadMap()}
  else if(kl==='z'&&!e.shiftKey){e.preventDefault();undo.click()}
  else if(kl==='y'||(kl==='z'&&e.shiftKey)){e.preventDefault();redo.click()}
  return
 }
 if(k==='Escape'){if(selZoneId||selConn||selectedNode){clearSelection();}cancelLink();return}
 if(onControl)return
 if(k.toLowerCase()==='n'){e.preventDefault();if(selectedNode)openBubble(active,true)}
 else if(k.toLowerCase()==='t'){e.preventDefault();placeText()}
 else if(k.toLowerCase()==='r'){e.preventDefault();beginLink()}
 else if(k==='Tab'){if(t===document.body||t===document.documentElement)return;e.preventDefault();addTopic('child')}
 else if(k==='Enter'){e.preventDefault();addTopic(active?.p?'peer':'child')}
 else if(k==='F2'){e.preventDefault();inlineEdit(selectedNode||active)}
 else if(k==='Delete'||k==='Backspace'){e.preventDefault();if(selZoneId)removeZone(selZoneId);else removeTopic()}
 else if(k==='F5'){e.preventDefault();startPresent()}
 else return
}

render();
try{syncNotesToggle();refreshBackupMenu();updateFormatState()}catch{}
save()

function toggleBoundary(){
 if(slide>=0||!selectedNode)return
 const d=selectedNode.d
 preserve(()=>{d.boundary=!d.boundary;if(!d.boundary)delete d.boundary})
}
function drawBoundaries(){
 for(const n of nodes){
  if(!n.d.boundary)continue
  const branch=nodes.filter(a=>within(a,n))
  if(!branch.length)continue
  const pad=16
  const l=Math.min(...branch.map(a=>a.x-a.w/2))-pad
  const t=Math.min(...branch.map(a=>a.y-a.h/2))-pad
  const r=Math.max(...branch.map(a=>a.x+a.w/2))+pad
  const b=Math.max(...branch.map(a=>a.y+a.h/2))+pad
  const box=document.createElement('div');box.className='boundary-box'
  Object.assign(box.style,{left:l+'px',top:t+'px',width:(r-l)+'px',height:(b-t)+'px'})
  world.append(box)
 }
}
function toggleSummary(){
 if(slide>=0||!selectedNode)return
 const d=selectedNode.d
 if(d.summary){
  preserve(()=>{delete d.summary;delete d.summarySize})
 }else{
  preserve(()=>{d.summary='Summary'})
  const lbl=world.querySelector(`.summary-label[data-id="${d.id}"]`)
  if(lbl){lbl.focus();const r=document.createRange();r.selectNodeContents(lbl);const s=getSelection();s.removeAllRanges();s.addRange(r)}
 }
}
function drawSummaries(){
 for(const n of nodes){
  if(!n.d.summary)continue
  const branch=nodes.filter(a=>within(a,n))
  if(!branch.length)continue
  const l=Math.min(...branch.map(a=>a.x-a.w/2))
  const t=Math.min(...branch.map(a=>a.y-a.h/2))
  const r=Math.max(...branch.map(a=>a.x+a.w/2))
  const b=Math.max(...branch.map(a=>a.y+a.h/2))
  const h=Math.max(28,b-t),my=t+h/2,leftSide=(n.side||1)<0
  const x0=leftSide?l-16:r+16,dir=leftSide?-1:1
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('class','summary-brace')
  svg.style.left=x0+'px';svg.style.top=t+'px';svg.style.width='1px';svg.style.height=h+'px'
  const path=document.createElementNS('http://www.w3.org/2000/svg','path')
  path.setAttribute('d',`M 0 0 Q ${12*dir} 0 ${12*dir} ${Math.min(18,h/4)} V ${h/2-Math.min(10,h/6)} Q ${12*dir} ${h/2} ${22*dir} ${h/2} Q ${12*dir} ${h/2} ${12*dir} ${h/2+Math.min(10,h/6)} V ${h-Math.min(18,h/4)} Q ${12*dir} ${h} 0 ${h}`)
  svg.append(path);world.append(svg)
  const lbl=document.createElement('div');lbl.className='summary-label';lbl.contentEditable='true'
  lbl.dataset.id=n.d.id||'';lbl.textContent=n.d.summary;lbl.title='Click to edit · Drag corner to resize'
  lbl.style.top=my+'px'
  if(n.d.summarySize?.w)lbl.style.width=n.d.summarySize.w+'px'
  if(n.d.summarySize?.h)lbl.style.height=n.d.summarySize.h+'px'
  if(leftSide){lbl.style.left=(x0-28)+'px';lbl.style.transform='translate(-100%,-50%)'}
  else{lbl.style.left=(x0+28)+'px'}
  lbl.addEventListener('pointerdown',e=>e.stopPropagation())
  lbl.addEventListener('click',e=>e.stopPropagation())
  lbl.addEventListener('keydown',e=>{
   e.stopPropagation()
   if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();lbl.blur()}
  })
  lbl.addEventListener('blur',()=>{
   const next=lbl.innerText.trim()
   if(next!==n.d.summary)preserve(()=>{if(next)n.d.summary=next;else{delete n.d.summary;delete n.d.summarySize}})
  })
  lbl.addEventListener('pointerup',()=>{
   const w=Math.round(lbl.offsetWidth),hh=Math.round(lbl.offsetHeight)
   if(w!==n.d.summarySize?.w||hh!==n.d.summarySize?.h){n.d.summarySize={w,h:hh};save()}
  })
  world.append(lbl)
 }
}
