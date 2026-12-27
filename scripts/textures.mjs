// Free CC0 textures and skies from Poly Haven, shrunk for the web.
import sharp from 'sharp';import fs from 'node:fs';
fs.mkdirSync('public/tex',{recursive:true});
const get=async u=>{const r=await fetch(u,{headers:{'user-agent':'site-build'}});if(!r.ok)throw Error(r.status+' '+u);return Buffer.from(await r.arrayBuffer())};
const T={grass:['leafy_grass',1024],soil:['red_laterite_soil_stones',768],wood:['weathered_brown_planks',1024],granite:['granite_tile',768],stone:['stacked_stone_wall',768],paving:['mixed_stone_tiles',1024],concrete:['concrete_wall_008',768],roof:["clay_roof_tiles_02",768],slab:['large_grey_tiles',768]};
await Promise.all(Object.entries(T).map(async([k,[id,s]])=>{
  const f=(await (await fetch('https://api.polyhaven.com/files/'+id,{headers:{'user-agent':'site-build'}})).json());
  const d=f.Diffuse??f.diffuse??f.Color,n=f.nor_gl;
  await sharp(await get(d['1k'].jpg.url)).resize(s,s).webp({quality:74}).toFile(`public/tex/${k}.webp`);
  await sharp(await get(n['1k'].jpg.url)).resize(s/2,s/2).webp({quality:80}).toFile(`public/tex/${k}_n.webp`);
}));
await Promise.all([['day','kloofendal_48d_partly_cloudy_puresky'],['dusk','belfast_sunset_puresky']].map(async([k,id])=>{
  const f=await (await fetch('https://api.polyhaven.com/files/'+id,{headers:{'user-agent':'site-build'}})).json();
  const b=await sharp(await get(f.tonemapped.url),{limitInputPixels:false}).resize(4096,2048).extract({left:0,top:0,width:4096,height:1100}).webp({quality:78}).toBuffer();
  fs.writeFileSync(`public/tex/sky_${k}.webp`,b);
}));
for(const f of fs.readdirSync('public/tex'))console.log(f,(fs.statSync('public/tex/'+f).size/1024|0)+'KB');
