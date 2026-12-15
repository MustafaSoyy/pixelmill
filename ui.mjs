export const $=id=>document.getElementById(id)
export function save(name,type,body){
  const a=document.createElement('a')
  a.download=name
  a.href=URL.createObjectURL(new Blob([body],{type}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
