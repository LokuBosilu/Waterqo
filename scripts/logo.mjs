import {createRequire} from 'module';import fs from 'fs';
const rq=createRequire(process.cwd()+'/package.json');const sharp=rq('sharp'),potrace=rq('potrace');
const src=process.argv[2];const {data,info}=await sharp(src).blur(3).removeAlpha().raw().toBuffer({resolveWithObject:true});
const W=info.width,H=info.height,n=W*H;const m={ink:Buffer.alloc(n,255),aqua:Buffer.alloc(n,255),pale:Buffer.alloc(n,255),tag:Buffer.alloc(n,255)};
for(let i=0;i<n;i++){const r=data[i*3],g=data[i*3+1],b=data[i*3+2];const x=i%W,y=(i/W)|0;
 const tagArea=y>H*.752&&x<W*.86&&x>W*.47&&!(x>W*.69&&x<W*.735&&y<H*.765);
 if(tagArea){if((r+g)/2<205)m.tag[i]=0;continue}
 const inO=x>W*.763&&x<W*.83&&y>H*.5&&y<H*.625;
 if(r<140&&g<135)m.ink[i]=0;
 if(inO&&g>150&&r<205){m.aqua[i]=0;}
 if(inO&&g>238&&r>105&&r<205)m.pale[i]=0;}
const tr=(buf,o)=>new Promise(async(res,rej)=>{const png=await sharp(buf,{raw:{width:W,height:H,channels:1}}).png().toBuffer();potrace.trace(png,{turdSize:60,optTolerance:.6,alphaMax:1.1,threshold:128,...o},(e,s)=>e?rej(e):res((s.match(/ d="([^"]+)"/)||[])[1].replace(/(\d+\.\d)\d+/g,'$1')))});
const out={};for(const k in m)out[k]=await tr(m[k],k=='tag'?{turdSize:20}:{});
fs.writeFileSync('scripts/logo-paths.json',JSON.stringify(out));
const vb='150 670 1600 890';const box='150 670 1600 1090';
const svg=(ink,tag)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${tag?box:vb}" role="img" aria-label="Waterqo"><path fill="#4fe0e6" d="${out.aqua}"/><path fill="#7ffbf4" d="${out.pale}"/><path fill="${ink}" fill-rule="evenodd" d="${out.ink}"/>${tag?`<path fill="${tag}" fill-rule="evenodd" d="${out.tag}"/>`:''}</svg>`;
fs.writeFileSync('public/logo/waterqo.svg',svg('#171f9e','#5cb8e8'));fs.writeFileSync('public/logo/waterqo-white.svg',svg('#ffffff','#bdeef5'));
await sharp(Buffer.from(svg('#171f9e','#5cb8e8')),{density:60}).flatten({background:'#fff'}).resize(1000).png().toFile(process.argv[3]);
for(const k in out)console.log(k,out[k].length);
