// Device-local color model. Distances use a 0–100 scale within the RGB cube.
export function distance(a,b) {
  return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])*100/(255*Math.sqrt(3))
}
export function validName(name) {
  return typeof name === 'string' && /^[a-z0-9][a-z0-9 -]{0,21}$/i.test(name)
}

export function fit(objects, labels, ignored, tolerance) {
  if (!Number.isFinite(tolerance) || tolerance < 0 || tolerance > 100) throw Error('Invalid tolerance.')
  const classes = new Map()
  for (const o of objects) {
    const name = labels.get(o.id)
    if (!name || ignored.has(o.id)) continue
    if (!validName(name)) throw Error('Invalid label.')
    const key = name.toLowerCase()
    const c = classes.get(key) || {name, sum:[0,0,0], examples:0, count:0}
    c.examples++
    c.sum = c.sum.map((v,i)=>v + o.rgb[i])
    classes.set(key,c)
  }
  const groups = [...classes.values()]
  for (const c of groups) c.rgb = c.sum.map(n=>n/c.examples)
  const items = objects.map(o => {
    const ranked = groups.map(c=>({c,d:distance(o.rgb,c.rgb)})).sort((a,b)=>a.d-b.d)
    const [first,second] = ranked, chosen = labels.get(o.id)
    const gap = second ? second.d - first.d : Infinity
    const match = first && first.d <= tolerance && gap >= 3
    const c = ignored.has(o.id) ? null : chosen ? classes.get(chosen.toLowerCase()) : match ? first.c : null
    const status = ignored.has(o.id) ? 'ignored' : chosen ? 'example' : c ? 'predicted' : 'review'
    if (c) c.count++
    return {...o, label:c?.name || '', status, nearest:first?.c.name, distance:first?.d, gap}
  })
  const unsure = items.filter(o=>o.status==='review')
  const count = groups.reduce((s,c)=>s+c.count,0)
  return {items, groups, unsure, count, total:count + unsure.length}
}

// A colored connected region supplies one candidate. White paper and gray shadows are rejected.
export function segment({width,height,data}) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
      width < 1 || height < 1 || Math.max(width,height)>1280 || width*height*4!==data.length)
    throw Error('Expected a bounded RGBA image.')
  const pixels = width*height, colored = new Uint8Array(pixels), queue = new Uint32Array(pixels)
  for(let i=0;i<pixels;i++) {
    const r=data[4*i],g=data[4*i+1],b=data[4*i+2]
    const hi=Math.max(r,g,b),lo=Math.min(r,g,b)
    colored[i] = Number(hi-lo >= 26 && hi >= 53 && lo < 222 && data[4*i+3]>=192)
  }
  const all=[], minimum=Math.max(20,Math.round(pixels*.00036))
  for(let i=0;i<pixels;i++) {
    if (!colored[i]) continue
    colored[i]=0
    queue[0]=i
    let length=1,l=width,r=-1,t=height,b=-1
    const rgb=[0,0,0]
    for(let q=0;q<length;q++) {
      const p=queue[q], x=p%width, y=Math.floor(p/width)
      if(x<l)l=x
      if(x>r)r=x
      if(y<t)t=y
      if(y>b)b=y
      rgb[0]+=data[4*p]; rgb[1]+=data[4*p+1]; rgb[2]+=data[4*p+2]
      for(let step=0;step<4;step++) {
        if ((step===0 && !x) || (step===1 && x===width-1)) continue
        const j=p+(step===0?-1:step===1?1:step===2?-width:width)
        if(j>=0 && j<pixels && colored[j]) { colored[j]=0; queue[length++]=j }
      }
    }
    const w=r-l+1,h=b-t+1
    if(length<minimum || w/h<.58 || w/h>1.73 || length/(w*h)<.38 ||
      l===0 || r===width-1 || t===0 || b===height-1) continue
    all.push({x:(l+r+1)/2, y:(t+b+1)/2,w,h, area:length, rgb:rgb.map(n=>Math.round(n/length))})
  }
  if(!all.length) return []
  // Reject small detached highlights relative to other objects in this frame.
  const top = all.map(obj=>obj.area).sort((a,b)=>b-a)
  const reference = top[Math.floor((top.length-1)*.15)]
  const sorted = all.filter(o=>o.area>=reference*.22).sort((a,b)=>a.y-b.y)
  if(sorted.length>160) throw Error('Too many objects. Try fewer than 160 separated beads.')
  const rows=[]
  for (const o of sorted) {
    const row=rows.at(-1)
    if(!row || o.y-row[0].y>Math.min(row[0].h,o.h)*.45) rows.push([o])
    else row.push(o)
  }
  return rows.flatMap(row=>row.sort((a,b)=>a.x-b.x)).map((o,i)=>({...o,id:i+1}))
}
export function inventoryCsv(result,tolerance) {
  const lines=['bead,status,label,group_total,nearest,distance,tolerance,R,G,B,x_px,y_px']
  const totals=new Map(result.groups.map(c=>[c.name,c.count]))
  for (const o of result.items) {
    lines.push([o.id,o.status,o.label,totals.get(o.label) || '',o.nearest || '',
      o.distance?.toFixed(2) ?? '',tolerance,...o.rgb,o.x,o.y].join(','))
  }
  return lines.join('\r\n')+'\r\n'
}
