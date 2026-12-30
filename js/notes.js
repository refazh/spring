
let writing=null,checkpoint=false
function closeBubble(){writing=null;bubblePanel.hidden=true}
function openBubble(n,focus=false){
 cancelLink();writing=n;checkpoint=false
 noteHeading.textContent=n.d.t;noteBody.innerHTML=cleanNote(n.d.note)
 bubblePanel.hidden=false
 let r=n.el.getBoundingClientRect(),w=bubblePanel.offsetWidth,h=bubblePanel.offsetHeight
 bubblePanel.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left+(r.width-w)/2))+'px'
 bubblePanel.style.top=Math.max(6,Math.min(innerHeight-h-6,r.bottom+h+16<innerHeight?r.bottom+14:r.top-h-14))+'px'
 if(focus)noteBody.focus()
}
noteBody.oninput=()=>{
 if(!writing)return
 if(!checkpoint){past.push(JSON.stringify(doc));if(past.length>80)past.shift();checkpoint=true}
 future=[];undo.disabled=false;redo.disabled=true
 if(noteBody.textContent.trim())writing.d.note=cleanNote(noteBody.innerHTML)
 else delete writing.d.note
 writing.el.classList.toggle('hasNote',!!writing.d.note);save()
 noteStatus.textContent=saved.textContent
}
noteBody.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))}
noteBody.ondrop=e=>e.preventDefault()
noteBody.onclick=e=>{let a=e.target.closest('a');if(a&&a.href){e.preventDefault();window.open(a.href,'_blank','noopener,noreferrer')}}
bubblePanel.querySelectorAll('[data-cmd]').forEach(b=>{
 b.onmousedown=e=>e.preventDefault()
 b.onclick=()=>{
 noteBody.focus();let value=null
 if(b.dataset.cmd==='createLink'){
 if(!getSelection().toString()){noteStatus.textContent='Select text first';return}
 value=prompt('Link address','https://');if(!/^https?:\/\//i.test(value||''))return
 }
 document.execCommand(b.dataset.cmd,false,value)
 }
})
document.addEventListener('pointerdown',e=>{if(writing&&!bubblePanel.contains(e.target))closeBubble()},true)
if(typeof document.execCommand==='function'){try{document.execCommand('styleWithCSS',false,false)}catch{}}
