// Builds shared/projects.json and web-sized photos from the company's own project pages.
import * as cheerio from 'cheerio';import sharp from 'sharp';import fs from 'node:fs';import path from 'node:path';
const src=process.argv[2];const read=f=>cheerio.load(fs.readFileSync(`${src}/pages/${f}`,'utf8'));
const $=read('ProjectIndex.html');
const PLACE={Katharagama:'Kataragama',Trincomalle:'Trincomalee',Mathara:'Matara',Uswatakeiyawa:'Uswetakeiyawa','Bagathale road':'Bagatalle Road, Colombo','Marine Drive':'Marine Drive, Colombo',Keselwaththa:'Keselwatta',either:'Eheliyagoda'};
// People's homes are listed by place only. Businesses keep their name.
const BIZ=/hotel|villa|residenc|garden|beach|caf|golden|steel|enterprise|ad sign/i;
const slug=h=>h.replace('.html','').toLowerCase().replace(/caf.*/,'cafe').replace(/_/g,'-');
const list=[];
$('a.project-link').each((_,a)=>{const e=$(a);const s={};e.find('.spec-row').each((_,r)=>{s[$(r).find('.spec-label').text().replace(':','').trim()]=$(r).find('.spec-value').text().trim().replace(/\s+/g,' ')});
  const href=e.attr('href');const cover=e.find('img').attr('src');const n=+(cover.match(/projects\/(\d+)/)||[0,0])[1];
  let place=s.Location;place=PLACE[place]??place;
  const client=s.Client??'';const name=BIZ.test(client)?client.replace(/ Narahenpita$/,''):'';
  const nums=(s['Pool Size']||'').match(/\d+/g)?.map(Number)??[];
  const types=(s['Pool Type']||'').split(',').map(t=>t.trim().toLowerCase());const has=r=>types.some(t=>r.test(t));
  const kind=has(/infinity/)?'infinity':has(/plunge|plundge|mini jacuzzi/)?'plunge':has(/above/)?'raised':has(/skimmer/)?'skimmer':'overflow';
  const extras=[];if(has(/jacuzzi/))extras.push('jacuzzi');if(has(/blade/))extras.push('blade');if(has(/fib|optic/))extras.push('stars');if(has(/rgb/))extras.push('rgb');if(has(/compet/))extras.push('lanes');if(has(/hot water/))extras.push('heated');
  const files=[];const add=x=>{if(!x)return;const u=decodeURIComponent(x).replace(/^https?:\/\/[^/]+\//,'').replace(/\/\//g,'/');if(/projects\//.test(u)&&!files.includes(u))files.push(u)};add(cover);
  if(fs.existsSync(`${src}/pages/${href}`)){const p=read(href);p('img').each((_,i)=>add(p(i).attr('src')))}
  list.push({n,href,place,name,l:nums[0]??0,w:nums[1]??0,sizeNote:s['Pool Size'],kind,extras,tile:s.Tile??'',architect:s.Architect,files});
});
const fix=JSON.parse(fs.readFileSync('scripts/project-fixes.json'));
const out=[];fs.mkdirSync('public/img/p',{recursive:true});
await Promise.all(list.map(async p=>{Object.assign(p,fix[p.href]);if(p.skip)return;
  const photos=[];let i=0;const seen=new Set();
  for(const f of p.files){const file=path.join(src,'img',f);if(!fs.existsSync(file))continue;
    const h=(await sharp(file).rotate().resize(8,8,{fit:'fill'}).greyscale().raw().toBuffer()).map(v=>v>>3).join();if(seen.has(h))continue;seen.add(h);
    const id=`${slug(p.href)}-${++i}`;const im=sharp(file).rotate();
    const big=await im.clone().resize(1500,1500,{fit:'inside',withoutEnlargement:true}).webp({quality:76}).toFile(`public/img/p/${id}.webp`);
    await im.clone().resize(640,640,{fit:'inside',withoutEnlargement:true}).webp({quality:70}).toFile(`public/img/p/${id}-s.webp`);
    photos.push({id,w:big.width,h:big.height})}
  const drop={kings_garden:[2,3],mawanella:[2],katharagama:[3]}[p.href.replace('.html','').toLowerCase()];if(drop)for(const d of drop){const k=photos.findIndex(x=>x.id.endsWith('-'+d));if(k>=0){fs.rmSync(`public/img/p/${photos[k].id}.webp`);fs.rmSync(`public/img/p/${photos[k].id}-s.webp`);photos.splice(k,1)}}
  const {files,href,skip,cover,...q}=p;if(cover)photos.unshift(...photos.splice(cover,1));out.push({id:slug(href),...q,photos})}));
out.sort((a,b)=>b.n-a.n);fs.writeFileSync('shared/projects.json',JSON.stringify(out,null,1));
for(const p of out)console.log(p.id,'|',p.place,'|',p.name,'|',p.l+'x'+p.w,p.sizeNote,'|',p.kind,p.extras.join('+'),'|',p.tile,'|',p.photos.length);
