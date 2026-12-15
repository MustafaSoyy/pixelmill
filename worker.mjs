import {processPixels} from './engine.mjs'
let source
self.onmessage=({data})=>{
  try{
    if(data.source)source=data.source
    const {out,hist}=processPixels(source,data.width,data.height,data.settings)
    self.postMessage({id:data.id,out,hist},[out.buffer])
  }catch(e){self.postMessage({id:data.id,error:e.message})}
}
