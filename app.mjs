import {$,save} from './ui.mjs'
import {defaults,kernels,validate} from './engine.mjs'
const looks={
  Natural:['#8aabba,#e4cbad',{}],
  Ember:['#b93320,#f2c173',{warmth:50,contrast:18,saturation:25}],
  Glacier:['#23416d,#a6e1ec',{warmth:-52,contrast:10,saturation:-14}],
  Silver:['#24252a,#dfdfdf',{saturation:-100,contrast:24}],
  Paper:['#835641,#ffebbf',{filter:'Emboss',mix:42,saturation:-50,warmth:15}],
  Ink:['#31272e,#947eb6',{filter:'Outline',saturation:-100,contrast:-20}]
}
const worker=new Worker('./worker.mjs',{type:'module'})
const before=$('before'),result=$('result'),ctx=before.getContext('2d',{willReadFrequently:true})
let state={...defaults,...looks.Ember[1]},history=[state],position=0
let generation=0,busy=false,queued,opening=0
function dispatch(){
  if(busy||!queued)return
  busy=true
  worker.postMessage(queued)
  queued=null
}
// Keep at most one waiting render. A newer slider value supersedes stale jobs.
function render(source){
  $('download').disabled=true
  $('state').textContent='Processing…'
  queued={id:++generation,width:before.width,height:before.height,settings:state,source:source||queued?.source}
  dispatch()
}
worker.onerror=()=>{$('error').textContent='Worker unavailable. Serve the project over HTTP.'}
worker.onmessage=({data})=>{
  busy=false
  if(data.id===generation){
    if(data.error){$('error').textContent=data.error;return}
    result.getContext('2d').putImageData(new ImageData(data.out,before.width,before.height),0,0)
    histogram(data.hist)
    $('state').textContent='Ready · '+state.filter
    $('download').disabled=false
  }
  dispatch()
}
function histogram(hist){
  const c=$('hist').getContext('2d')
  c.clearRect(0,0,768,98)
  const peak=Math.log1p(Math.max(1,...hist.flatMap(a=>Array.from(a))))
  hist.forEach((arr,i)=>{
    c.fillStyle=['#da443d88','#0c986988','#3065d588'][i]
    arr.forEach((value,x)=>c.fillRect(x*3,98,3,-96*Math.log1p(value)/peak))
  })
}
function sync(){
  for(const key of sliders){
    $(key).value=state[key]
    $(key+'Val').textContent=state[key]
  }
  $('filter').value=state.filter
  $('kernel').textContent=[0,3,6].map(i=>kernels[state.filter].slice(i,i+3).map(n=>String(n).padStart(7)).join(' ')).join('\n')
  $('undo').disabled=position===0
  $('redo').disabled=position===history.length-1
  for(const btn of $('looks').children){
    const sample={...defaults,...looks[btn.textContent][1]}
    btn.setAttribute('aria-pressed',Object.keys(sample).every(k=>sample[k]===state[k]))
  }
}
function commit(next){
  state=validate(next)
  if(JSON.stringify(history[position])!==JSON.stringify(state)){
    history=history.slice(0,position+1)
    history.push(state)
    if(history.length>60)history.shift()
    position=history.length-1
  }
  sync();render()
}
const sliders=['exposure','contrast','saturation','warmth','mix']
for(const key of sliders){
  const field=document.createElement('div')
  field.innerHTML='<label class="row" for="'+key+'">'+key[0].toUpperCase()+key.slice(1)+'<output id="'+key+'Val"></output></label><input type="range" min="'+(key==='mix'?0:-100)+'" max="100" id="'+key+'">'
  $('controls').append(field)
  $(key).oninput=e=>{state={...state,[key]:+e.target.value};sync();render()}
  $(key).onchange=()=>commit(state)
}
for(const [name,[colors,settings]] of Object.entries(looks)){
  const b=document.createElement('button')
  b.innerHTML='<i style="background:linear-gradient(125deg,'+colors+')"></i>'+name
  b.onclick=()=>commit({...defaults,...settings})
  $('looks').append(b)
}
for(const key of Object.keys(kernels))$('filter').add(new Option(key,key))
$('filter').onchange=e=>commit({...state,filter:e.target.value})
$('reset').onclick=()=>commit(defaults)
$('undo').onclick=()=>{if(position>0){state=history[--position];sync();render()}}
$('redo').onclick=()=>{if(position<history.length-1){state=history[++position];sync();render()}}
$('split').oninput=e=>{
  const x=+e.target.value
  before.style.clipPath='inset(0 '+(100-x)+'% 0 0)'
  $('divider').style.left=x+'%'
}
function init(w,h,title){
  before.width=result.width=w
  before.height=result.height=h
  $('stage').style.width=Math.min(w,560*w/h)+'px'
  $('size').textContent=w+' × '+h+' px'
  $('name').textContent=title
  $('error').textContent=''
}
function submit(){
  history=[state];position=0;sync()
  render(ctx.getImageData(0,0,before.width,before.height).data)
}
function sample(){
  opening++
  init(1200,750,'Alpine dusk')
  const gradient=ctx.createLinearGradient(0,0,0,620)
  gradient.addColorStop(0,'#516ea5');gradient.addColorStop(.48,'#feb786');gradient.addColorStop(1,'#f8e2ab')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1200,750)
  ctx.fillStyle='#fff2ca';ctx.beginPath();ctx.arc(775,253,97,0,2*Math.PI);ctx.fill()
  const ridge=(y,amp,color,phase)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,750)
    for(let x=0;x<=1200;x+=3){
      const height=Math.sin(x/142+phase)+.4*Math.cos(x/61+phase)+.19*Math.sin(x/19)+.07*Math.sin(x/5)
      ctx.lineTo(x,y+amp*height)
    }
    ctx.lineTo(1200,750);ctx.fill()
  }
  ridge(331,70,'#aa7981',2)
  ridge(395,59,'#735b79',4)
  ridge(438,44,'#3d4464',1)
  ctx.fillStyle=gradient;ctx.fillRect(0,488,1200,262)
  for(let y=488;y<750;y+=2){
    ctx.globalAlpha=.78
    ctx.drawImage(before,0,Math.floor(487-(y-488)*1.25),1200,2,Math.sin(y*1.91)*10,y,1200,2)
  }
  ctx.globalAlpha=1;ridge(721,95,'#182d3a',-1)
  for(let x=0;x<220;x+=11){
    const y=635+Math.sin(x)*19
    ctx.fillStyle='#182d3a';ctx.beginPath();ctx.moveTo(x,y-180+x*.68);ctx.lineTo(x-25,735);ctx.lineTo(x+25,735);ctx.fill()
  }
  submit()
}
async function open(file){
  if(!file)return
  const token=++opening
  try{
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024**2)throw Error('Choose a JPEG, WebP or PNG up to 20 MB.')
    const image=await createImageBitmap(file)
    try{
      if(token!==opening)return
      const k=Math.min(1,2048/Math.max(image.width,image.height))
      init(Math.max(1,Math.round(k*image.width)),Math.max(1,Math.round(k*image.height)),file.name)
      ctx.drawImage(image,0,0,before.width,before.height)
      submit()
    }finally{image.close()}
  }catch(e){$('error').textContent=e.message}
}
$('sample').onclick=sample
$('open').onclick=()=>$('file').click()
$('file').onchange=e=>{open(e.target.files[0]);e.target.value=''}
window.ondragover=e=>e.preventDefault()
window.ondrop=e=>{e.preventDefault();open(e.dataTransfer.files[0])}
const format=document.createElement('select')
format.setAttribute('aria-label','Export format')
for(const [key,name] of [['png','PNG'],['webp','WebP · 90%']]){
  format.add(new Option(name,key))
}
$('download').before(format)
format.onchange=()=>{$('download').textContent='Export '+(format.value==='png'?'PNG':'WebP')}
window.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey||e.key.toLowerCase()!=='z')return
  if(e.target.closest('input,textarea,select,[contenteditable]'))return
  e.preventDefault()
  $(e.shiftKey?'redo':'undo').click()
})
$('download').onclick=()=>result.toBlob(blob=>{
  if(!blob){$('error').textContent='Export failed. Try PNG.';return}
  const ext=blob.type==='image/webp'?'webp':'png'
  if(ext!==format.value)$('error').textContent='WebP unavailable. Saved a PNG instead.'
  save('pixelmill.'+ext,blob.type,blob)
},'image/'+format.value,0.9)
$('recipe').onclick=()=>save('look.json','application/json',JSON.stringify(state,null,2))
$('read').onclick=()=>$('json').click()
$('json').onchange=async e=>{
  try{
    const f=e.target.files[0]
    if(!f||f.size>2048)throw Error()
    commit(JSON.parse(await f.text()))
    $('error').textContent=''
  }catch{$('error').textContent='Choose a valid PixelMill JSON recipe.'}
  e.target.value=''
}
sample()
