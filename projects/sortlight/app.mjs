import {fit, segment, inventoryCsv, validName} from './model.mjs'

const $ = id => document.getElementById(id)
const photo = $('photo'), teacher=$('teacher'), markers=$('markers')
const labels = new Map(), ignored = new Set()
let objects=[], result, selected, sample=false, loadId=0
function element(tag,style,text='') {
  const e=document.createElement(tag)
  e.className=style
  e.textContent=text
  return e
}
function swatch(c) {
  const sw=element('span','swatch')
  sw.style.backgroundColor='rgb('+c.rgb.map(Math.round).join(',')+')'
  return sw
}
function draw() {
  const t=Number($('limit').value)
  $('value').textContent=t
  $('limit').style.setProperty('--pct',(100*t/32)+'%')
  result=fit(objects,labels,ignored,t)
  const {count,total,items,groups,unsure}=result
  $('source').textContent=(sample?'Generated example':'Local photo')+' · '+items.length+' detected'
  $('tally').textContent=count+' / '+total
  $('tally').title=count+' assigned, '+unsure.length+' for review, '+ignored.size+' ignored'
  const active=document.activeElement?.dataset.id
  markers.replaceChildren()
  for(const o of items) {
    const button=element('button','bead '+o.status)
    button.id='bead-'+o.id
    button.dataset.id=o.id
    button.title=['Bead '+o.id,o.label,o.status].filter(Boolean).join(' · ')
    button.setAttribute('aria-label',button.title)
    Object.assign(button.style, {
      left:(100*o.x/photo.width)+'%',top:(100*o.y/photo.height)+'%',
      width:(100*o.w/photo.width)+'%',height:(100*o.h/photo.height)+'%'
    })
    const sign = {example:'✓',review:'?',ignored:'×'}[o.status]
    if(sign)button.append(element('span','',sign))
    button.onclick=()=>inspect(o.id)
    markers.append(button)
  }
  if(active) $('bead-'+active)?.focus({preventScroll:true})
  $('groups').replaceChildren()
  if(!groups.length) $('groups').append(element('p','empty',total?
    'Select a bead and name its color to start counting.':
    items.length?'Every bead is ignored. Select one to restore it.':'No separated beads found. Try a brighter background and more space between beads.'))
  for (const c of groups) {
    const row=element('div','row'), meta=element('div','')
    meta.append(element('div','groupName',c.name),element('small','',c.examples+' example'+(c.examples===1?'':'s')))
    row.append(swatch(c),meta,element('div','qty',c.count))
    $('groups').append(row)
  }
  $('review').disabled=!unsure.length
  $('review').textContent=unsure.length?'Review '+unsure.length+' bead'+(unsure.length===1?'':'s')+' →':
    total?'All assigned  ✓':'No beads to review'
  $('clear').disabled=!labels.size
  $('save').disabled=!items.length
}
function inspect(id) {
  const o=result.items.find(e=>e.id===id)
  selected=id
  const size=Math.max(o.w,o.h)*1.22
  const crop=$('crop').getContext('2d')
  crop.fillStyle='#fff'
  crop.fillRect(0,0,240,240)
  crop.drawImage(photo,o.x-size/2,o.y-size/2,size,size,0,0,240,240)
  $('beadTitle').textContent='Bead '+id
  $('match').textContent={example:'Example · '+o.label,review:'Needs review',ignored:'Ignored',predicted:'Predicted · '+o.label}[o.status]
  const rule=o.gap<3?'Top two colors are less than 3 points apart.':
    o.distance > Number($('limit').value)?'Outside tolerance of '+$('limit').value+'.':'Within tolerance of '+$('limit').value+'.'
  $('why').textContent=o.nearest?'Closest to '+o.nearest+' at '+o.distance.toFixed(1)+' points. '+rule:
    'Name this color to teach the first example.'
  $('pick').replaceChildren()
  for(const c of result.groups) {
    const button=element('button','',c.name)
    button.prepend(swatch(c))
    button.setAttribute('aria-label','Teach '+c.name)
    button.onclick=()=>teach(c.name)
    $('pick').append(button)
  }
  $('color').value=''
  $('error').textContent=''
  $('forget').hidden=o.status!=='example'
  $('ignore').textContent=o.status==='ignored'?'Restore bead':'Ignore bead'
  teacher.showModal()
  if(!result.groups.length)$('color').focus()
}
function finish() {
  teacher.close()
  draw()
  if(!result.unsure.length && document.activeElement===document.body)
    $('bead-'+selected)?.focus({preventScroll:true})
}
function teach(name) {
  if(!validName(name)){
    $('error').textContent='Use up to 22 letters, numbers, spaces or dashes. Start with a letter or number.'
    $('color').focus()
    return
  }
  labels.set(selected,name)
  ignored.delete(selected)
  finish()
}
$('teach').onsubmit=e=>{e.preventDefault();teach($('color').value.trim())}
$('forget').onclick=()=>{labels.delete(selected);finish()}
$('ignore').onclick=()=>{
  if(!ignored.delete(selected)) {ignored.add(selected);labels.delete(selected)}
  finish()
}
$('review').onclick=()=>inspect(result.unsure[0].id)
$('clear').onclick=()=>{labels.clear();draw()}
$('limit').oninput=draw
$('open').onclick=()=>$('file').click()
$('file').onchange=e=>{
  if(e.target.files[0]) read(e.target.files[0])
  e.target.value=''
}
$('reset').onclick=()=>read()
$('help').onclick=()=>$('guide').showModal()
for (const button of document.querySelectorAll('.close'))button.onclick=()=>button.closest('dialog').close()
$('save').onclick=()=>{
  const link=document.createElement('a')
  link.download='sortlight-count.csv'
  link.href=URL.createObjectURL(new Blob([inventoryCsv(result,Number($('limit').value))],{type:'text/csv;charset=utf-8'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
async function read(file) {
  const request=++loadId
  $('warning').textContent=''
  let image
  try {
    if(file && (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>10000000))
      throw Error('Choose a JPEG, PNG or WebP image up to 10 MB.')
    const blob=file || await (await fetch('./assets/story.png')).blob()
    image=await createImageBitmap(blob)
    if(request!==loadId)return
    if(image.width*image.height>36000000)throw Error('Use a photo up to 36 megapixels.')
    const scale=Math.min(1,1280/Math.max(image.width,image.height))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(image.width*scale))
    canvas.height=Math.max(1,Math.round(image.height*scale))
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#fff'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    const found=segment(ctx.getImageData(0,0,canvas.width,canvas.height))
    teacher.close()
    photo.width=canvas.width
    photo.height=canvas.height
    photo.getContext('2d').drawImage(canvas,0,0)
    sample=!file
    labels.clear()
    ignored.clear()
    objects=found
    $('limit').value='18'
    if(sample && found.length===24) {
      labels.set(1,'Tangerine')
      labels.set(2,'Teal')
      labels.set(3,'Plum')
    }
    draw()
  }catch(e){
    if(request===loadId) $('warning').textContent=e instanceof DOMException?
      'Could not read that image. Try a different photo.':e.message
  }finally{image?.close()}
}
read()
