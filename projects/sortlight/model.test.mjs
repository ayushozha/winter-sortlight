import test from 'node:test'
import assert from 'node:assert/strict'
import {fit, inventoryCsv, segment, distance, validName} from './model.mjs'

function scene(w=100,h=80){
  const data=new Uint8ClampedArray(w*h*4).fill(255)
  return {width:w,height:h,data,mark(x,y,width,height,color){
    for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)data.set(color,(j*w+i)*4)
  }}
}
const hot=[229,87,20,255],cool=[26,183,200,255]
test('framing rejects edge, low chroma, thin region, small spot and low opacity',()=>{
  const frame=scene()
  frame.mark(0,3,10,10,hot)
  frame.mark(20,5,10,10,[109,120,116,255])
  frame.mark(33,7,1,36,cool)
  frame.mark(47,40,4,4,hot)
  frame.mark(66,40,11,11,[...hot.slice(0,3),20])
  assert.deepEqual(segment(frame),[])
  assert.throws(()=>segment(scene(1281,1)),/bounded/)
})
test('separate regions with a hole, near-row alignment, exact colored means',()=>{
  const frame=scene()
  frame.mark(50,4,20,20,cool)
  frame.mark(10,6,20,20,hot)
  frame.mark(18,14,4,4,[255,255,255,255])
  frame.mark(10,43,20,20,cool)
  assert.deepEqual(segment(frame).map(o=>[o.id,o.x,o.y,o.area,o.rgb]),
    [[1,20,16,384,hot.slice(0,3)],[2,60,14,400,cool.slice(0,3)],[3,20,53,400,cool.slice(0,3)]])
})
test('over 160 candidate regions are refused',()=>{
  const frame=scene(160,160)
  for(let i=0;i<161;i++)frame.mark(2+(i%15)*10,2+Math.floor(i/15)*10,6,6,cool)
  assert.throws(()=>segment(frame),/Too many/)
})
const objects=[[200,50,20],[160,50,20],[180,51,20],[30,160,85],[180,50,20]]
  .map((rgb,i)=>({id:i+1,rgb,x:23,y:45}))
const run=(examples=[],limit=18,ignored=[])=>fit(objects,new Map(examples),new Set(ignored),limit)
test('no labels, known class with outlier, zero tolerance',()=>{
  assert.equal(run().unsure.length,5)
  const single=run([[1,'Copper']])
  assert.equal(single.count,4)
  assert.deepEqual(single.unsure.map(o=>o.id),[4])
  assert.equal(run([[1,'Copper']],0).count,1)
  assert.equal(distance([0,0,0],[255,255,255]),100)
})
test('ambiguous midpoint goes to review even at high tolerance',()=>{
  const mixed=run([[1,'Fire'],[2,'Brick']],100)
  assert.equal(mixed.items[2].status,'review')
  assert.equal(mixed.items[4].gap,0)
  assert.equal(mixed.items[0].status,'example')
})
test('multiple exemplars update a centroid and ignoring removes training effects',()=>{
  const trained=run([[1,'Fire'],[2,'fire']],0)
  assert.equal(trained.groups.length,1)
  assert.deepEqual(trained.groups[0].rgb,[180,50,20])
  assert.equal(trained.items[4].status,'predicted')
  const ignored=run([[1,'Fire'],[2,'Fire']],0,[2])
  assert.equal(ignored.items[1].status,'ignored')
  assert.equal(ignored.total,4)
  assert.equal(ignored.items[4].status,'review')
})
test('CSV preserves uncertainty and ignores, rejects formula labels',()=>{
  const rows=inventoryCsv(run([[1,'Ochre']],18,[2]),18).trim().split('\r\n')
  assert.equal(rows.length,6)
  assert.match(rows[1],/^1,example,Ochre,3,Ochre,0.00,18,/)
  assert.match(rows[2],/^2,ignored,,,Ochre/)
  assert.match(rows[4],/^4,review,,,Ochre/)
  assert.equal(rows.every(s=>s.split(',').length===12),true)
  for(const s of ['', '=1', '#bad','-1', 'Ink, Blue','a\nb','A'.repeat(23)])assert.equal(validName(s),false)
  assert.throws(()=>run([[1,'+1']]),/Invalid label/)
  assert.throws(()=>run([],NaN),/Invalid tolerance/)
})
