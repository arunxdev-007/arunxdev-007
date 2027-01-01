import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { icon } from './icons.mjs'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const read = path => readFileSync('profile/'+path, 'utf8')
const cfg = JSON.parse(read('config.json'))
const data = JSON.parse(read('github.json'))
if (data.log) cfg.log = data.log
if (data.projects) cfg.projects = data.projects
const face = read('portrait.txt').trim().split(/\r?\n/)
assert(face.length === 120 && face.every(row=>/^[a-f0-9]{240}$/.test(row)))
mkdirSync('profile/cards', {recursive:true})
for (const name of readdirSync('profile/cards')) { const m = /^project-(\d+)-(dark|light)\.svg$/.exec(name); if (m && Number(m[1]) >= cfg.projects.length) unlinkSync('profile/cards/' + name) }
const range = n => Array.from({length:n},(_,i)=>i)
const join = (n,fn) => range(n).map(fn).join('')
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const fmt = (d,year=true) => new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:year?'numeric':undefined,timeZone:'UTC'})
const date = fmt(data.through)
const github = 'https://github.com/'+data.user
const days = range(1+(Date.parse(data.through)-Date.parse(data.from))/86400000).map(i=>{
  const iso = new Date(Date.parse(data.from)+i*86400000).toISOString().slice(0,10)
  const [number,level] = data.activity[iso] ?? [0,0]
  return {iso,number,level}
})
assert.equal(days.reduce((s,d)=>s+d.number,0),data.total)
let current=0, longest=0, end=-1
days.forEach(({number},i)=>{
  current = number ? current+1 : 0
  if(current>longest) {longest=current;end=i}
})
const active = days.filter(d=>d.number).length
const bestDates = longest ? fmt(days[end-longest+1].iso,false)+' – '+fmt(days[end].iso) : ''
const duration = n => n+' day'+(n===1?'':'s')

// Round by largest remainder so the legend always accounts for exactly 100 cells.
const bytes = {}
for(const repo of Object.values(data.languages)) {
  for(const [lang,n] of Object.entries(repo)) bytes[lang]=(bytes[lang]||0)+n
}
const sorted = Object.entries(bytes).sort((a,b)=>b[1]-a[1])
const totalBytes = sorted.reduce((s,[,b])=>s+b,0)
assert(totalBytes>0)
const groups = sorted.slice(0,4)
groups.push(['Other',sorted.slice(4).reduce((s,[,b])=>s+b,0)])
const languages = groups.map(([name,n])=>{
  const percent=100*n/totalBytes
  return {name,count:Math.floor(percent),fraction:percent%1}
})
const remainder = 100-languages.reduce((s,l)=>s+l.count,0)
languages.slice().sort((a,b)=>b.fraction-a.fraction).slice(0,remainder).forEach(l=>l.count++)
const pixels = languages.flatMap((l,i)=>Array(l.count).fill(i))
assert.equal(pixels.length,100)

const themes = {
  dark:{
    bg:'#160c0f',line:'#392126',fg:'#fff2ec',muted:'#c7aaa9',tile:'#261417',
    red:['#301619','#80212b','#c52b36','#f43944','#ff6468'],
    portrait:['#211116','#4b2028','#88343c','#b9474e','#e96263','#ff9084','#ffc5af','#ffefe0'],
    lang:['#ff5159','#ff9a81','#ffc87a','#ffe6d1','#a87b95']
  },
  light:{
    bg:'#fff6f0',line:'#ebd4cd',fg:'#2b1015',muted:'#785052',tile:'#fae9e3',
    red:['#f3deda','#f3b2aa','#ec7772','#db2730','#ae1020'],
    portrait:['#250e14','#59212d','#90323c','#c84b53','#f36c6b','#ff9b83','#ffd0b6','#fff5e9'],
    lang:['#bd1429','#e85746','#b6670a','#693044','#926584']
  }
}
const css = `
text{font-family:Consolas,"Liberation Mono",monospace}
.sans{font-family:"Segoe UI",Arial,sans-serif}
@media (prefers-reduced-motion:no-preference){
  .pop,.drop,.flip,.draw,.pulse,.noise,.scan{transform-box:fill-box;transform-origin:center;animation:pop 12s ease-in-out infinite;animation-delay:var(--d,0s);animation-fill-mode:backwards}
  .scan{animation-name:scan}
  @keyframes scan{0%,99%,100%{opacity:.44}5%,94%{opacity:1}}
  .drop{animation-name:drop}
  .flip{animation-name:flip}
  .draw{animation-name:draw;transform-origin:top}
  .pulse{animation-name:pulse}
  .noise{animation-name:noise}
  @keyframes pop{0%,98%,100%{opacity:0;transform:scale(.35)}4%,94%{opacity:1;transform:scale(1)}}
  @keyframes flip{0%,98%,100%{opacity:.1;transform:scaleX(0)}5%,94%{opacity:1;transform:scaleX(1)}}
  @keyframes drop{0%,98%,100%{opacity:0;transform:translateY(-24px)}4%,94%{opacity:1;transform:none}}
  @keyframes draw{0%,99%,100%{transform:scaleY(0)}11%,92%{transform:scaleY(1)}}
  @keyframes pulse{0%,98%,100%{opacity:.12}5%,92%{opacity:1}16%{filter:brightness(1.55)}22%{filter:none}}
  @keyframes noise{0%,99%,100%{opacity:.72}5%,95%{opacity:0}}
}`
let theme,t
const alts = {}
function save(id,w,h,alt,content,frame=true){
  alts[id]=escape(alt)
  const box = frame ? `<rect x="1" y="1" width="${w-2}" height="${h-2}" rx="22" fill="${t.bg}" stroke="${t.line}" stroke-width="2"/>` : ''
  writeFileSync(`profile/cards/${id}-${theme}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>${alts[id]}</title>
<style>${css}</style>
${box}
${content}
</svg>\n`)
}
const txt = (x,y,s,size=26,fill=t.fg,bold=400,anchor='start',cls='')=>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${bold}" text-anchor="${anchor}" class="${cls}">${escape(s)}</text>`
const sq=(x,y,w,c,r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="${r}" fill="${c}"/>`
const anim=(kind,delay,body)=>`<g class="${kind}" style="--d:${Math.round(delay)}ms">${body}</g>`
const heading=(s,x=40,y=56)=>sq(x,y-20,18,t.red[3],4)+txt(x+34,y,s,30,t.fg,700)
const right=(x,y,s,size=23)=>txt(x,y,s,size,t.muted,400,'end')
const glyphs = {
  A:['01110','10001','10001','11111','10001','10001','10001'],
  R:['11110','10001','10001','11110','10100','10010','10001'],
  U:['10001','10001','10001','10001','10001','10001','01110'],
  N:['10001','11001','11001','10101','10011','10011','10001']
}
function header(){
  const name=cfg.name.split(' ')[0].toUpperCase()
  const rows=range(7).map(y=>[...name].map(l=>glyphs[l][y]).join('0'))
  // Retain the photograph's dark backdrop on cream. Reversing the shadows
  // loses the eye and hair detail. Only the tint changes between themes.
  const palette = range(64).map(i=>{
    const position = (i/63)**0.73*(t.portrait.length-1)
    const left = Math.min(Math.floor(position),t.portrait.length-2)
    const mix = position-left
    const rgb = j=>t.portrait[j].slice(1).match(/../g).map(hex=>parseInt(hex,16))
    return '#'+rgb(left).map((v,k)=>Math.round(v*(1-mix)+rgb(left+1)[k]*mix).toString(16).padStart(2,'0')).join('')
  })
  // Combine equal shades within diagonal bands to animate 14,400 cells cheaply.
  const bands=range(40).map(()=>new Map())
  face.forEach((row,y)=>row.match(/../g).forEach((v,x)=>{
    const band=bands[Math.floor((x+y)/6)]
    const shade=palette[Math.round(parseInt(v,16)*63/255)]
    band.set(shade,(band.get(shade)||'')+`M${x*3} ${y*3}h2.79v2.79h-2.79z`)
  }))
  let body='<clipPath id="crop"><rect x="30" y="30" width="360" height="360" rx="12"/></clipPath>'
  body+='<g clip-path="url(#crop)"><g transform="translate(30 30)">'+sq(0,0,360,'#10080c',0)
  body+=bands.map((band,i)=>anim('scan',i*24,[...band].map(([color,d])=>`<path fill="${color}" d="${d}"/>`).join(''))).join('\n')
  body+='</g></g>'
  for(let x=0;x<25;x++){
    let base='',noise='',letters=''
    for(let y=0;y<9;y++){
      const tile = c=>sq(453+x*31,31+y*31,26,c,4)
      const seed=(x*331+y*137+x*y*31)%113
      base+=tile(t.red[0])
      if(seed%5<2) noise+=tile(t.red[1+seed%3])
      if(rows[y-1]?.[x-1]==='1') letters+=tile(t.red[y<4?4:3])
    }
    body+=base+anim('noise',x*45,`<g opacity="1">${noise}</g>`).replace('class="noise"','class="noise" opacity="0"')+anim('pulse',x*52,letters)+'\n'
  }
  body+=txt(452,351,cfg.role,34,t.fg,700)+txt(452,390,'@'+data.user,26,t.red[4],600)+right(1224,390,cfg.name,26)
  save('header',1280,420,`${cfg.name} (@${data.user}) · ${cfg.role}. Pixel portrait and ARUN in contribution squares.`,body)
}
function log(){
  let body=heading('Recent work')+right(1236,56,'git log --oneline')
  body+=anim('draw',100,`<path stroke="${t.red[2]}" stroke-width="4" d="M50 109v107"/>`)
  cfg.log.forEach(([sha,msg,when],i)=>{
    const y=120+i*52
    body+=anim('pop',180+i*310,sq(40,y-19,20,t.red[i?2:4],4)+txt(82,y,sha,25,t.red[4],700)+txt(224,y,msg,28,t.fg,500,'start','sans')+right(1236,y,when,24))
  })
  save('log',1280,260,'Recent work. '+cfg.log.map(([sha,msg,when])=>when+', '+sha+' '+msg).join('. '),body)
}
function stack(){
  const colors=theme==='dark'?['#cca2fa','#f5cc56','#64d7ec','#65bafa','#fff2ec','#84bdec','#ff8358','#7cbfff']:['#75419a','#ecb61b','#086e8a','#1267b0','#361520','#296397','#c53f13','#155ba6']
  let body=heading('Tools & languages')
  cfg.stack.forEach((name,i)=>{
    const x=36+152*i
    body+=anim('flip',i*120,sq(x,85,140,t.tile,14)+icon(name,x+40,106,60,colors[i])+txt(x+70,201,name,21,t.fg,600,'middle','sans'))
  })
  save('stack',1280,258,cfg.stack.join(', '),body)
}

function stats(){
  const values=[['Contribs',data.total],['Commits',data.commits],['Repos',data.repos],[data.followers===1?'Follower':'Followers',data.followers]]
  const other=`${data.prs} PRs  ·  ${data.issues} issues  ·  ${data.stars} stars`
  let body=heading('GitHub')+right(590,56,date)
  const max=Math.max(...values.map(([,n])=>n),1)
  values.forEach(([label,n],i)=>{
    const x=103+i*141
    const rows=Math.round(8*Math.log1p(n)/Math.log1p(max))
    body+=txt(x,300,label,23,t.fg,600,'middle','sans')
    body+=txt(x,246-rows*18,n,35,t.fg,700,'middle')
    body+=join(rows,r=>anim('drop',r*90+i*94,join(5,c=>sq(x-44+c*18,251-r*18,15,t.red[Math.min(4,2+Math.floor(3*r/rows))]))))
  })
  body+=txt(315,355,other,23,t.muted,400,'middle')
  save('stats',630,390,`${date}. ${values.map(([label,n])=>n+' '+label).join(', ')}. ${other}.`,body)
  body=heading('Languages')
  pixels.forEach((k,i)=>{body+=anim('pop',i*11,sq(42+i%10*24,86+Math.floor(i/10)*24,20,t.lang[k],4))})
  languages.forEach(({name,count},i)=>{
    const y=119+i*46
    body+=sq(315,y-18,17,t.lang[i])+txt(346,y,name,24,t.fg,500,'start','sans')+txt(589,y,count+'%',24,t.fg,700,'end')
  })
  body+=txt(42,360,'Public repos by bytes, excluding forks',22,t.muted)
  save('languages',630,390,'Language share by bytes in public non-forks. '+languages.map(l=>l.name+' '+l.count+'%').join(', '),body)
}
function calendar(){
  const cols=Math.ceil(days.length/7)
  const step=Math.floor(1198/cols)
  const offset=(1280-cols*step+4)/2
  let body=heading('Contribution calendar')+right(1238,56,fmt(data.from)+' – '+date)
  let lastMonth=-4
  days.forEach(({iso,level},i)=>{
    const col=Math.floor(i/7),x=offset+col*step,y=117+i%7*step
    if(iso.endsWith('-01')&&col-lastMonth>=4&&col<=cols-3){
      body+=txt(x,101,new Date(iso).toLocaleDateString('en-GB',{month:'short',timeZone:'UTC'}),21,t.muted)
      lastMonth=col
    }
    const best=i<=end&&i>end-longest
    const cell=sq(x,y,step-4,t.red[level],4)
    body+=best?anim('pulse',1150+(i-end+longest)*200,cell+`<rect x="${x-0.5}" y="${y-0.5}" rx="4" width="${step-3}" height="${step-3}" fill="none" stroke="${t.red[4]}" stroke-width="2"/>`):cell
  })
  const items=[
    [data.total+' contributions',active+' active days'],
    ['Current streak · '+duration(current),'As of '+date],
    ['Best streak · '+duration(longest),bestDates]
  ]
  items.forEach(([label,sub],i)=>{
    const x=225+i*412
    body+=txt(x,326,label,30,t.fg,700,'middle','sans')+txt(x,363,sub,23,t.muted,400,'middle')
  })
  save('calendar',1280,400,`${fmt(data.from)} – ${date}. ${data.total} contributions on ${active} days. Current streak ${duration(current)}. Longest ${duration(longest)}, ${bestDates}.`,body)
}
const symbols=[
  ['0001000','0101010','0101110','1101111','1101111','0101010','0001000'],
  ['0111110','1100000','1111110','1000001','1000111','1000001','0111110'],
  ['0011111','0011001','0010001','0010001','0010011','1110011','1100000'],
  ['0001000','0001000','0101010','1111111','0101010','0001000','0001000']
]
const mosaic=(rows,x,y,pitch,delay)=>rows.map((row,r)=>anim('pop',delay+r*65,[...row].map((v,c)=>v==='1'?sq(x+c*pitch,y+r*pitch,pitch-1,t.red[r<3?4:3],1.4):'').join(''))).join('')
function projects(){
  save('projects',1280,78,'Selected projects',heading('Selected projects',10,49),false)
  cfg.projects.forEach(([name,a,b,lang,...tags],i)=>{

    let body=mosaic(symbols[i%symbols.length],36,30,7,i*160)+txt(106,67,Array.from(name).slice(0,25).join(''),33,t.fg,700)
    body+=`<path d="M563 65l25-25m-22 0h22v22" fill="none" stroke="${t.muted}" stroke-width="3.5" stroke-linecap="round"/>`
    body+=txt(36,120,a,28,t.fg,400,'start','sans')+txt(36,156,b,28,t.fg,400,'start','sans')
    body+=`<circle cx="45" cy="205" r="9" fill="${t.lang[languages.findIndex(l=>l.name===lang)]||t.red[2]}"/>`+txt(66,213,lang,23,t.muted,700)+right(594,213,tags.join(' · '),22)
    save('project-'+i,630,247,`${name}. ${a} ${b} ${lang}, ${tags.join(', ')}`,body)
  })
  cfg.links.forEach(([label],i)=>{
    save('link-'+i,300,92,label,anim('flip',i*150,icon(label,38,28,36,t.red[4]))+txt(95,56,label,29,t.fg,600,'start','sans'))
  })
  const heart=['0110110','1111111','1111111','0111110','0011100','0001000']
  save('footer',1280,94,'Thanks for stopping by.',txt(8,55,'Thanks for stopping by.',27,t.muted)+join(38,i=>anim('pop',i*36,sq(409+21*i,38,16,t.red[Math.floor(i/9.5)+1])))+mosaic(heart,1221,26,7,1490),false)
}
for(theme of ['dark','light']){
  t=themes[theme]
  header()
  log()
  stack()
  stats()
  calendar()
  projects()
}

function picture(id,width=100,href=''){
  const base='./profile/cards/'+id
  const image=`<picture><source media="(prefers-color-scheme: dark)" srcset="${base}-dark.svg"><img width="${width}%" src="${base}-light.svg" alt="${alts[id]}"></picture>`
  return href ? `<a href="${escape(href)}">${image}</a>` : image
}
const pair=(a,b)=>`<p align="center">${a} ${b}</p>`
const project=i=>picture('project-'+i,49,github+'/'+cfg.projects[i][0])
const parts=[
  picture('header'),
  `<p>Hi, I’m <strong>${escape(cfg.name)}</strong>. ${escape(cfg.intro)}</p>`,
  picture('log'),picture('stack'),
  pair(picture('stats',49),picture('languages',49)),picture('calendar'),
  `<details>
<summary>Text version and data sources</summary>
<p><strong>Projects</strong></p>
<ul>
${cfg.projects.map(([name,a,b])=>`<li><a href="${github}/${name}">${escape(name)}</a> - ${escape(a)} ${escape(b)}</li>`).join('\n')}}
</ul>
<p><strong>Stack</strong> · ${cfg.stack.join(', ')}</p>
<p>${alts.calendar} ${data.commits} indexed commits, ${data.prs} pull requests, ${data.issues} issues, ${data.repos} public repos, ${data.stars} stars and ${data.followers} follower${data.followers===1?'':'s'}.</p>
<p>${alts.languages}</p>
<p>Snapshot from <a href="${github}">GitHub</a> on ${date}. Contributions and streaks use the <a href="https://github.com/users/${data.user}/contributions?to=${data.through}">public calendar</a>. Outlined squares mark the longest streak. The current streak ends on the snapshot date.</p>
<p>Bar heights use a logarithmic scale. GitHub search counts publicly indexed commits, pull requests and issues I authored. The repository count includes forks. Stars and language shares exclude forks. Each language square represents one percentage point, rounded across all languages.</p>
<p>Selected commits</p>
<ul>
${cfg.log.map(([sha,msg,when,repo])=>`<li>${when} · <a href="${github}/${repo}/commit/${sha}">${sha}</a> · ${escape(msg)}</li>`).join('\n')}
</ul>
<p>${cfg.links.map(([label,url])=>`<a href="${url}">${label}</a>`).join(' · ')}</p>
</details>`,
  picture('projects'),...range(Math.ceil(cfg.projects.length/2)).map(i=>pair(project(i*2),cfg.projects[i*2+1]?project(i*2+1):'')),
  `<p align="center">${cfg.links.map(([,url],i)=>picture('link-'+i,24,url)).join(' ')}</p>`,
  `<p align="center"><a href="${github}">GitHub</a> · <a href="${cfg.discord}">Discord</a></p>`,
  picture('footer')
]
const markdown=parts.map(p=>p.startsWith('<picture>')?'<p>'+p+'</p>':p).join('\n\n')+'\n'
writeFileSync('README.md',markdown)
const preview=read('preview.template.html').replace('<!-- README -->',markdown.replaceAll('./profile/cards/','./cards/'))
writeFileSync('profile/preview.html',preview)
console.log(Object.keys(alts).length*2,'SVGs, README and preview generated.',languages.map(l=>l.name+' '+l.count+'%'))
