export const kernels={
  Original:[0,0,0,0,1,0,0,0,0],
  Sharpen:[0,-1,0,-1,5,-1,0,-1,0],
  Gaussian:[1,2,1,2,4,2,1,2,1].map(v=>v/16),
  Outline:[-1,-1,-1,-1,8,-1,-1,-1,-1],
  Emboss:[-2,-1,0,-1,1,1,0,1,2]
}
export const defaults={filter:'Original',exposure:0,contrast:0,saturation:0,warmth:0,mix:100}
export function validate(settings){
  if(typeof settings?.filter!=='string'||!Object.hasOwn(kernels,settings.filter))throw Error('Unknown filter')
  for(const key of ['exposure','contrast','saturation','warmth','mix']){
    const v=settings[key]
    if(!Number.isInteger(v)||v>100||v<(key==='mix'?0:-100))throw Error('Invalid '+key)
  }
  return Object.fromEntries(Object.keys(defaults).map(k=>[k,settings[k]]))
}
export function processPixels(src,w,h,settings){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||src.length!==4*w*h)throw Error('Invalid pixel dimensions')
  const s=validate(settings)
  const out=new Uint8ClampedArray(src.length)
  const hist=Array.from({length:3},()=>new Uint32Array(256))
  const contrast=2**(s.contrast/65), gain=2**(s.exposure/50)
  const k=kernels[s.filter], bias=s.filter==='Emboss'?96:0
  const blend=s.mix/100,temp=s.warmth*.58,sat=1+s.saturation/100
  const rgb=new Float64Array(3)
  // Replicate the nearest border pixel, including at corners.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const offset=4*(y*w+x)
    if(s.filter==='Original'){
      for(let c=0;c<3;c++)rgb[c]=src[offset+c]
    }else{
      rgb.fill(bias)
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        const weight=k[(j+1)*3+i+1]
        if(!weight)continue
        const pos=4*(Math.max(0,Math.min(w-1,x+i))+w*Math.max(0,Math.min(h-1,y+j)))
        for(let c=0;c<3;c++)rgb[c]+=weight*src[pos+c]
      }
    }
    const luma=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]
    for(let c=0;c<3;c++){
      const value=luma+(rgb[c]-luma)*sat
      const toned=(value*gain-128)*contrast+128+(1-c)*temp
      out[offset+c]=src[offset+c]*(1-blend)+toned*blend
      if(src[offset+3])hist[c][out[offset+c]]++
    }
    out[offset+3]=src[offset+3]
  }
  return {out,hist}
}
