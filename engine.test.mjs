import test from 'node:test'
import assert from 'node:assert/strict'
import {processPixels,defaults,validate,kernels} from './engine.mjs'
const src=new Uint8ClampedArray([55,25,95,130,12,99,87,0])
const run=s=>processPixels(src,2,1,{...defaults,...s})
test('identity',()=>assert.deepEqual(run({}).out,src))
test('zero blend bypasses adjustments',()=>assert.deepEqual(run({mix:0,filter:'Outline',exposure:80}).out,src))
test('alpha preserved for every kernel',()=>{
  for(const filter in kernels)assert.deepEqual([...run({filter}).out].filter((_,i)=>i%4===3),[130,0])
})
test('transparent pixels excluded from histogram',()=>{
  for(const h of run({}).hist)assert.equal(h.reduce((a,b)=>a+b),1)
})
test('constant field has no edges',()=>assert.deepEqual([...processPixels(src.slice(0,4),1,1,{...defaults,filter:'Outline'}).out],[0,0,0,130]))
test('replicated edges preserve constant blur',()=>assert.deepEqual(processPixels(src.slice(0,4),1,1,{...defaults,filter:'Gaussian'}).out,src.slice(0,4)))
test('invalid recipes fail',()=>{
  for(const patch of [{filter:'constructor'},{warmth:'0'},{mix:-1},{contrast:101}])assert.throws(()=>validate({...defaults,...patch}))
})
test('desaturation yields equal channels',()=>assert.equal(new Set(run({saturation:-100}).out.slice(0,3)).size,1))

test('filter must be a string, even in imported presets', () => {
  assert.throws(() => validate({...defaults,filter:['Original']}))
})
