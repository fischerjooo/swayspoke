const fs=require('node:fs')
const path=require('node:path')
module.exports=(folder,views)=>{
  const groups=['Console','Configuration','Race','Gravel']
  const group=v=>v.name.startsWith('console')||v.name==='mobile'?0:/^(settings|tuning)/.test(v.name)?1:v.name.startsWith('gravel')?3:2
  fs.writeFileSync(path.join(folder,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1"><title>SwaySpoke screenshots</title>
  <style>
  *{box-sizing:border-box}body{background:#0a0d10;color:#fff;font:16px system-ui;margin:0 auto;padding:24px 4%;max-width:1600px}
  a{color:#c0fa55;text-decoration:none}nav{display:flex;gap:18px;flex-wrap:wrap}h1{font-size:clamp(28px,5vw,58px);letter-spacing:-.05em;margin-bottom:0}
  h2{margin:2em 0 .7em}span,p{color:#aab2bb}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(345px,100%),1fr));gap:16px}
  section a{display:flex;flex-direction:column;background:#15191e;border-radius:16px;padding:12px;gap:6px;color:white;border:1px solid #293138}
  section a:hover{border-color:#c0fa55}span{font-size:13px}img{background:#090b0d;object-fit:contain;width:100%;height:310px;border-radius:10px;margin-bottom:6px}
  </style><nav><a href="../">← SwaySpoke</a>${groups.map(g=>`<a href="#${g}">${g}</a>`).join('')}</nav>
  <h1>Ride gallery</h1><p>${views.length} Chromium captures · Simulated inputs · Select a view for full resolution.</p>
  ${groups.map((g,i)=>`<h2 id="${g}">${g}</h2><section>${views.filter(v=>group(v)===i).map(({name,title,width,height})=>
    `<a href="${name}.png"><img loading="lazy" alt="${title}" src="${name}.png"><b>${title}</b><span>${width} × ${height}</span></a>`).join('')}</section>`).join('')}</html>`)
}
