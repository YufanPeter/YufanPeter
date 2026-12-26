import fs from 'fs';import zlib from 'zlib';
// Draws the pixel map in the profile README. Each ore is one day of GitHub contributions.
// node scripts/world.mjs contributions.json pixel         the top piece only, which the daily workflow does
// node scripts/world.mjs contributions.json pixel --all   every piece
// text.json holds the outlines of the words used, so the script needs no font and no packages.
const [,,dataFile,out,all]=process.argv;const here=n=>new URL('./'+n,import.meta.url);const cal=JSON.parse(fs.readFileSync(dataFile));
const T=8,UP=2,GY=15,OY=18;
// ---- helpers
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const rnd=(x,y,s=0)=>{let n=Math.imul(x*374761393+y*668265263+s*2147483647|0,1274126177);n=Math.imul(n^n>>>13,1103515245);return((n^n>>>16)>>>0)/4294967296};
class Px{constructor(w,h){this.w=w;this.h=h;this.d=new Uint8Array(w*h*4)}
 set(x,y,c,a=255){x|=0;y|=0;if(x<0||y<0||x>=this.w||y>=this.h||!c)return;const i=(y*this.w+x)*4;const[r,g,b]=typeof c==='string'?hex(c):c;if(a<255&&this.d[i+3]){const t=a/255;this.d[i]=this.d[i]*(1-t)+r*t;this.d[i+1]=this.d[i+1]*(1-t)+g*t;this.d[i+2]=this.d[i+2]*(1-t)+b*t}else this.d.set([r,g,b,a],i)}
 rect(x,y,w,h,c,a){for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.set(x+i,y+j,c,a)}
 on(x,y){return x>=0&&y>=0&&x<this.w&&y<this.h&&this.d[(y*this.w+x)*4+3]>0}
 blit(p,x,y){for(let j=0;j<p.h;j++)for(let i=0;i<p.w;i++)if(p.on(i,j)){const k=(j*p.w+i)*4;this.set(x+i,y+j,[...p.d.slice(k,k+3)],p.d[k+3])}}
 outline(c){const o=new Px(this.w+2,this.h+2);for(let y=-1;y<=this.h;y++)for(let x=-1;x<=this.w;x++)if(!this.on(x,y)&&(this.on(x-1,y)||this.on(x+1,y)||this.on(x,y-1)||this.on(x,y+1)))o.set(x+1,y+1,c);o.blit(this,1,1);return o}
 png(){const w=this.w*UP,h=this.h*UP,raw=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=((y/UP|0)*this.w+(x/UP|0))*4;raw.set(this.d.subarray(i,i+4),y*(w*4+1)+1+x*4)}
  const ch=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(zlib.crc32(b));return Buffer.concat([l,b,c])};const ih=Buffer.alloc(13);ih.writeUInt32BE(w);ih.writeUInt32BE(h,4);ih.set([8,6,0,0,0],8);
  return 'data:image/png;base64,'+Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',ih),ch('IDAT',zlib.deflateSync(raw,{level:9})),ch('IEND',Buffer.alloc(0))]).toString('base64')}}
const sprite=(rows,pal,ol='#1d1a26')=>{const p=new Px(Math.max(...rows.map(r=>r.length)),rows.length);rows.forEach((r,y)=>[...r].forEach((c,x)=>pal[c]&&p.set(x,y,pal[c])));return ol?p.outline(ol):p};
// ---- materials: dark, mid, light, highlight
const M={dirt:['#5f3f2c','#7a5238','#8f6446','#a57a58'],stone:['#4c4c56','#62626e','#767684','#8c8c9b'],grass:['#1c7a3a','#27a04a','#45c25c','#86e277'],wood:['#5a3b24','#7b5332','#94683f','#ad8050'],gold:['#8a5a12','#c98d1c','#efbf3a','#fff0a0']};
const ORE={FIRST_QUARTILE:['#8a4420','#d0733a','#f2a56c'],SECOND_QUARTILE:['#7d8f9e','#b9cbd6','#f0f8fb'],THIRD_QUARTILE:['#a3700f','#eab526','#fff2a0'],FOURTH_QUARTILE:['#1c7fa8','#45cdea','#d8fbff']};
const BLOB=['..11....','.1221...','.12331..','..1231.1','.1.11.12','12...123','131.1231','.1..121.'];
const tex=(m,x,y)=>{const a=rnd(x>>1,y>>1,m.length+7),b=rnd(x,y,3);return a<.2?m[0]:a>.86?m[2]:b>.965?m[3]:m[1]};
// ---- pixel font 5x7
const F={Y:['1...1','1...1','.1.1.','..1..','..1..','..1..','..1..'],U:['1...1','1...1','1...1','1...1','1...1','1...1','.111.'],F:['11111','1....','1....','1111.','1....','1....','1....'],A:['.111.','1...1','1...1','11111','1...1','1...1','1...1'],N:['1...1','11..1','11..1','1.1.1','1..11','1..11','1...1'],S:['.1111','1....','1....','.111.','....1','....1','1111.'],H:['1...1','1...1','1...1','11111','1...1','1...1','1...1'],I:['111','.1.','.1.','.1.','.1.','.1.','111'],
C:['.111.','1...1','1....','1....','1....','1...1','.111.'],D:['1111.','1...1','1...1','1...1','1...1','1...1','1111.'],g:['.....','.....','.1111','1...1','.1111','....1','.111.'],a:['.....','.....','.111.','....1','.1111','1...1','.1111'],n:['.....','.....','1111.','1...1','1...1','1...1','1...1'],i:['1','.','1','1','1','1','1'],e:['.....','.....','.111.','1...1','11111','1....','.1111'],o:['.....','.....','.111.','1...1','1...1','1...1','.111.'],w:['.....','.....','1...1','1...1','1.1.1','1.1.1','.1.1.'],r:['....','....','1.11','11..','1...','1...','1...'],d:['....1','....1','.1111','1...1','1...1','1...1','.1111'],E:['11111','1....','1....','1111.','1....','1....','11111'],M:['1...1','11.11','1.1.1','1.1.1','1...1','1...1','1...1'],2:['.111.','1...1','....1','..11.','.1...','1....','11111'],0:['.111.','1...1','1..11','1.1.1','11..1','1...1','.111.'],7:['11111','....1','...1.','..1..','..1..','.1...','.1...'],G:['.1111','1....','1....','1..11','1...1','1...1','.1111'],O:['.111.','1...1','1...1','1...1','1...1','1...1','.111.'],W:['1...1','1...1','1...1','1.1.1','1.1.1','11.11','1...1'],R:['1111.','1...1','1...1','1111.','1.1..','1..1.','1...1'],Z:['11111','....1','...1.','..1..','.1...','1....','11111'],B:['1111.','1...1','1...1','1111.','1...1','1...1','1111.'],T:['11111','..1..','..1..','..1..','..1..','..1..','..1..'],L:['1....','1....','1....','1....','1....','1....','11111'],K:['1...1','1..1.','1.1..','11...','1.1..','1..1.','1...1'],' ':['...']};
const text=(s,c)=>{const w=[...s].reduce((a,k)=>a+F[k][0].length+1,0),p=new Px(w,7);let x=0;for(const k of s){F[k].forEach((r,y)=>[...r].forEach((v,i)=>v==='1'&&p.set(x+i,y,c)));x+=F[k][0].length+1}return p.outline('#15131c')};
// ---- sprites
const catPal={g:'#a9a39a',d:'#6d675f',l:'#cbc5ba',w:'#f0ebe1',e:'#c9d64a',n:'#d98a7c',p:'#d9a79a'};
const catBody=['.g...g..........','.gp.gp..........','gdgdgg..........','ggdggdg.........','gegggeg.........','ggggggd.........','wwnwwggdgdgg....','.wwwwggdgdgdg...','..wwggdgdgdgg...','..wwgggggdgdg...','..wwggggggggg...','..ww.gg..wggg...','..ww......www...'];
const cat=[['............gg','...........gd.','..........gg..','..........gd..'],['..........gg..','..........gd..','..........gg..','..........gd..']].map((t,f)=>{const p=new Px(18,14);const b=sprite(catBody,catPal,null);[[13,9],[14,8],[15,7],[15,6]].forEach(([x,y],i)=>p.set(x,y,i%2?catPal.d:catPal.g));(f?[[15,5],[14,4],[14,3]]:[[15,5],[16,4],[16,3]]).forEach(([x,y],i)=>p.set(x,y,i%2?catPal.d:catPal.g));p.blit(b,0,0);return p.outline('#1d1a26')});
const mp={y:'#f0b92e',Y:'#ffe27a',l:'#fffbe0',s:'#eebb92',S:'#d4976e',h:'#2b2230',k:'#241d2b',b:'#3a62b8',B:'#5b85d8',j:'#39414f',J:'#4d5768',o:'#6b4226'};
const miner=sprite(['...YYyyy...','..Yyyyyyy..','.lyyyyyyyy.','.sssssshh..','.sksssshh..','.sssssShh..','..sssSS....','..bBbbbb...','.bBbbbbbb..','.bBbbbbbb..','.bbbbbbbb..','..bbbbbb...','..kkkkkk...','..jJjjjj...','..jJjjjj...','..jJ..jj...','..jJ..jj...','.ooo.ooo...'],mp);
const pick=down=>{const p=new Px(17,17);const h=['#7b5332','#94683f'],m=['#8fa3b5','#d5e2ec'];if(down){for(let i=0;i<9;i++){p.set(14-i,9+(i>>1),h[0]);p.set(14-i,8+(i>>1),h[1])}[[7,7],[6,8],[5,9],[4,10],[4,11],[4,12],[5,13],[6,14],[6,15]].forEach(([x,y])=>{p.set(x,y,m[0]);p.set(x-1,y,m[1])})}else{for(let i=0;i<8;i++){p.set(13-i,10-i,h[0]);p.set(12-i,10-i,h[1])}[[1,6],[1,5],[2,4],[3,3],[4,2],[5,1],[6,1],[7,1],[8,1]].forEach(([x,y])=>{p.set(x,y,m[1]);p.set(x+1,y+1,m[0])})}p.rect(12,down?8:9,3,2,'#eebb92');return p.outline('#1d1a26')};
const sp={a:'#2f6fd6',b:'#4d92f0',c:'#8cc0ff',w:'#e8f5ff',k:'#142a5c'};
const slime=[sprite(['.....bbbb.....','...bbccbbbb...','..bccbbbbbbb..','.bwcbbkbbkbbb.','.bcbbbkbbkbbb.','bbbbbbbbbbbbba','bbbbbbbbbbbbaa','.aabbbbbbbaaa.'],sp,'#173a80'),sprite(['......bbb.....','....bbcbbb....','...bccbbbbb...','...bwcbbbbb...','..bccbkbbkbb..','..bcbbkbbkbb..','..bbbbbbbbba..','..bbbbbbbbaa..','...aabbbbaa...'],sp,'#173a80')];
const shark=sprite(['...........ss.............','..........sss.............','...ssssssssssssss.......ss','.sssssssssssssssssss...sss','ssskssssssdsdsssssssssssS.','sssssssssssdsdssssssssSS..','.rwrwwwwwwwwwwwwwssssSsS..','..wwwwwwwwwwwwwwww...SSs..','....wwwwSSwwwww.......ss..','........SSS...............'],{s:'#6d8aa3',S:'#506b83',d:'#506b83',w:'#eef3f5',r:'#d9807c',k:'#15131c'});
const vn=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,s=t=>t*t*(3-2*t),m=(p,q,t)=>p+(q-p)*s(t);return m(m(rnd(a,b,21),rnd(a+1,b,21),u),m(rnd(a,b+1,21),rnd(a+1,b+1,21),u),v)};
const blockText=(name,U)=>{const sp=U*(U>3?1:1.5),nw=[...name].reduce((a,k)=>a+(k===' '?3*U:F[k][0].length*U+sp),0)-sp,L=new Px(nw,7*U),at=[];let nx=0;
 for(const k of name){at.push(nx);if(k===' '){nx+=3*U;continue}const g=F[k];g.forEach((row,j)=>[...row].forEach((v,i)=>{if(v!=='1')return;const X=nx+i*U,Y=j*U,up=j===0||g[j-1][i]!=='1';for(let b=0;b<U;b++)for(let a=0;a<U;a++)L.set(X+a,Y+b,tex(['#8a5d3f','#a87550','#bd8b62','#d3a67c'],X+a,Y+b));if(up)for(let a=0;a<U;a++){const d=(U>3?2:1)+(rnd(X+a,j,6)*(U>3?1.7:1.4)|0);for(let b=0;b<d;b++)L.set(X+a,Y+b,b===0?M.grass[3]:M.grass[1])}}));nx+=g[0].length*U+sp}
 const o=L.outline('#1d1a26');o.at=at;return o};
const flame=f=>sprite(f?['..o.','.oy.','oywo','.yw.']:['.o..','.yo.','owyo','.wy.'],{o:'#ff8a2a',y:'#ffc93d',w:'#fff6c8'},null);
const cloud=(s,n)=>{const p=new Px(54,18);for(let y=0;y<18;y++)for(let x=0;x<54;x++){const e=Math.min(((x-17)/14)**2+((y-11)/6)**2,((x-29)/12)**2+((y-8)/8)**2,((x-40)/11)**2+((y-12)/5)**2)+(rnd(x>>1,y>>1,s)-.5)*.15;if(e<1&&y<16)p.set(x,y,n?(y<8?'#4a5886':'#3b4874'):(y<9?'#ffffff':y<13?'#eaf4fd':'#d2e6f7'))}return p};
const K='#1d1a26',ip={b:'#3a62b8',B:'#6f9bf0',k:K,w:'#f4f1e6',o:'#ff8a2a',y:'#efbf3a',Y:'#fff0a0',r:'#b5423a'};
const photo='data:image/jpeg;base64,'+fs.readFileSync(here('photo.jpg')).toString('base64');
const sleep=f=>{const v=['..g..g..............','..gpgg..............','.gggggggdggdggdgg...','.gkkgkkggdggdggdgg..','.ggnggggdggdggdgggg.','.wwwwgggggggggggggd.','..wwwwwwgggggggwggdg','...dgdgdgdgdgddwwggd'];if(!f)v[1]='..gpgg..gggdggg.....';return sprite(v,{...catPal,k:'#2c2622'})};
const fire=f=>sprite(f?['....r.....','...rr..r..','..rooo.r..','..rooorr..','.rooyoor..','.royyyoor.','.oyYYyyor.','..oyYYyo..']:['......r...','..r..rr...','..rroor...','.rrooor...','..rooyoor.','.rooyyyor.','.royyYYyo.','..oyYYyo..'],{...ip,r:'#e0502a'},null);
const TEXT=JSON.parse(fs.readFileSync(here('text.json')));const known=(k,v)=>{if(v===undefined)throw new Error('text.json has no entry for '+k);return v};
const reg={getAdvanceWidth:(t,s)=>known(t,TEXT.w[t+'|'+s]),getPath:(t,x,y,s)=>({toPathData:()=>known(t,TEXT.p[[t,x,y,s].join('|')])})},bold=reg;
// runs: [text, bold?]; wraps words to a width and returns path markup plus the height used
const para=(runs,x,y,width,size,lead)=>{const words=[];for(const[t,b]of runs)for(const m of t.matchAll(/(\S+)(\s*)/g))words.push([m[1],b,m[2]!=='']);
 const sp=reg.getAdvanceWidth(' ',size);let cx=x,cy=y+size,o='',i=0;
 while(i<words.length){const g=[words[i]];while(!g.at(-1)[2]&&i+g.length<words.length)g.push(words[i+g.length]);i+=g.length;const w=g.reduce((a,[t,b])=>a+(b?bold:reg).getAdvanceWidth(t,size),0);if(cx>x&&cx+w>x+width){cx=x;cy+=lead}
  for(const[t,b]of g){const f=b?bold:reg;o+=`<path class="${b?'h':'i'}" d="${f.getPath(t,cx,cy,size).toPathData(1)}"/>`;cx+=f.getAdvanceWidth(t,size)}cx+=sp}
 return[o,cy+size*.35]};
const plain=r=>r.map(x=>x[0]).join('');
const intro=[[["Hi, I'm "],['Yufan Shi',1],[', an M.S. student in Electrical and Computer Engineering at '],['UC San Diego',1],['. My interests center on Agentic AI, Agentic Systems, Agent Infrastructure, and AI Applications.']],[['Previously, I interned at '],['Microsoft',1],[', building multi-agent systems and agent benchmarks.']]];
const tools=[['python','Python'],['pytorch','PyTorch'],['git','Git'],['docker','Docker'],['huggingface','Hugging Face'],['mysql','MySQL'],['linux','Linux']],LOGO=JSON.parse(fs.readFileSync(here('logos.json')));
const logo=(n,night)=>{const p=new Px(26,26);LOGO[n].forEach((c,i)=>{if(!c.length)return;const x=i%26,y=i/26|0;if(n==='mysql'&&night&&c[2]>c[0])c=[96,178,214];if(n==='docker'&&y<13&&x<17&&Math.max(...c)<130)c=(x+y*2)%5?[92,184,240]:[58,150,214];p.set(x,y,c)});if(n==='mysql'){const q=new Px(28,28);q.blit(p,1,1);return q}return p.outline(n==='linux'&&night?'#e8e6df':K)};
const caption=[['This is '],['Yakult',1],[', my coding supervisor.']];

const weeks=cal.weeks.slice(-53),today=weeks.at(-1).contributionDays.at(-1).weekday;
const CREAM='#f6ead0';
M.pearl=['#655a80','#80739e','#9a8cb8','#c6b8e0'];M.holy=['#2b7fb8','#3fa9dd','#74d4f2','#d2f7ff'];
const GEM=[['#b04fa0','#ee86d4','#ffd3f4'],['#3a7fc8','#6fc6f5','#d8f8ff'],['#7a55c8','#ad8af5','#e8dcff']];
// a cluster of crystals growing up (dir 1) or down (dir -1)
const crystals=(n,h,s)=>{const w=n*6+6,q=new Px(w,h);for(let k=0;k<n;k++){const g=GEM[(k+s)%3],x0=3+k*6,H=h*(.5+rnd(k,s,5)*.5)|0,lean=(k-(n-1)/2)*.28;for(let y=0;y<H;y++){const t=y/H,hw=t>.78?(1-t)*11:2.4;for(let i=-3;i<=3;i++)if(Math.abs(i)<=hw)q.set(x0+i+lean*y*.5+1,h-1-y,i<-0.5?g[2]:i<1.5?g[1]:g[0])}}return q.outline('#2a1c4a')};
const flip=p=>{const q=new Px(p.w,p.h);for(let y=0;y<p.h;y++)for(let x=0;x<p.w;x++)if(p.on(x,y)){const i=(y*p.w+x)*4;q.set(x,p.h-1-y,[...p.d.slice(i,i+3)])}return q};
const unicorn=sprite(['....y.....................','....yy....................','.....y.pp.................','.....wwppp................','....wwwwppb...............','...wwkwwwbbv..............','..wwwwwwwwbvv.............','..wwwwwwwwwvvp..........p.','..swws.wwwwvpp.........ppb','........wwwwwwwwwwwwwwwpbb','........wwwwwwwwwwwwwwwwbv','........wwwwwwwwwwwwwwww.v','.........wwwwwwwwwwwwwww.v','.........swwwwwwwwwwwwws..','.........swwsssssssswwws..','.........ww.ws.....ww.ws..','.........ww.ws.....ww.ws..','.........ww.ws.....ww.ws..','.........gg.gg.....gg.gg..'],{w:'#fbf6ff',s:'#cfc3e6',p:'#f58ad0',b:'#74c8f5',v:'#a988f0',y:'#ffd34d',k:'#2a1c4a',g:'#d8a53a'});
const pixie=c=>sprite(['w...w','ww.ww','.wcw.','..c..'],{w:'#eafaff',c},'#6a4fb0');
function make(v,night){
 const wide=v==='wide',COLS=wide?57:30,W=COLS*T,S=wide?54:27; // S: first column of the entrance shaft
 const fs1=wide?16:14,ld=wide?21:18;
 // ---- plan the rooms, top to bottom
 const L0=wide?2:1,R0=S+1,cut=wide?26:34;
 const inner=side=>side==='R'?[L0*T+(wide?22:9),(R0-1)*T-(wide?20:7)]:[(L0+2)*T+(wide?20:7),(R0+1)*T-(wide?22:9)]; // free space beside the ladder
 const [ix0,ix1]=inner('R');let[a,ya]=para(intro[0],ix0,0,ix1-ix0,fs1,ld),[b,yb]=para(intro[1],ix0,ya+ld*.35,ix1-ix0,fs1,ld);const introH=yb;
 const rooms=[];let r=cut+2;const add=(k,h,side,gap)=>{const o={k,r0:r,r1:r+h-1,side};r+=h+gap;rooms.push(o);return o};
 const A=add('intro',Math.ceil((14+introH+66)/T),'R',4);
 const per=wide?7:4,rowsN=Math.ceil(7/per),rowH=58;
 const B=add('skills',Math.ceil((46+rowsN*rowH+48)/T),'L',4);
 const C=add('cat',Math.ceil((30+146+24+(wide?48:46))/T),'R',5);
 const D0=r,D={k:'connect',r0:D0,r1:D0+(wide?15:14),side:'L'};rooms.push(D);const cut2=D.r1+1-8,ROWS=D.r1+4,H=ROWS*T;
 const p=new Px(W,H),up=[],em=[]; // up: animated or vector overlays, em: things drawn after the light
 const ladders=[{c:S,y0:GY,y1:A.r1},{c:L0,y0:A.r1+1,y1:B.r1},{c:S,y0:B.r1+1,y1:C.r1},{c:L0,y0:C.r1+1,y1:D.r1}];
 // ---- which tiles are open
 const top=wide?(c=>GY+(c<6?-1:c>=50&&c<53?-1:0)-(c<3?1:0)):(c=>GY+(c<3?-1:0));
 const cave=o=>o.k==='connect'||o.k==='skills',roof=(o,c)=>o.r0+Math.round(Math.max(0,rnd(c>>1,o.k==='connect'?77:41)*3.4-1.4))+(c<L0+1||c>R0-1?1:0);
 const holyC=wide?39:18,holy=(x,y)=>{const q=y/T,w=vn(x/19,y/13)*5-2.5;return(q<B.r0+2&&x/T+w>holyC+1)||(q+w*.6>A.r1+1.5&&q+w*.6<B.r1+3.2)};
 const roomAt=(c,q)=>rooms.find(o=>c>=L0&&c<=R0&&q<=o.r1&&(cave(o)?q>=roof(o,c):q>=o.r0));
 const lad=(c,q)=>ladders.find(l=>c>=l.c&&c<l.c+2&&q>=l.y0&&q<=l.y1);
 const isAir=(c,q)=>q<ROWS&&(q<top(c)||!!lad(c,q)||!!roomAt(c,q));
 // ---- contributions: one tile a day, a column a week; the phone folds the year into two seams, older one deeper
 const cell=(c,q)=>{let w,d;if(wide){w=c-(1+53-weeks.length);d=q-OY}else if(q<OY+7){w=weeks.length-27+c;d=q-OY}else{w=weeks.length-54+c;d=q-OY-8}if(d<0||d>6||w<0||c>=S)return;const x=weeks[w]?.contributionDays.find(x=>x.weekday===d);return x&&ORE[x.contributionLevel]};
 const sky=night?['#0b1026','#101734','#172144','#212d56','#2e3b68']:['#4a8fe0','#62a3ea','#7fb8f1','#a0cdf6','#c5e2fa'];
 for(let y=0;y<150;y++)for(let x=0;x<W;x++){const f=Math.min(3.999,y/34),k=f|0,t=f-k;p.set(x,y,sky[k+(t>[.86,.97,.97,.86][(x&1)+(y&1)*2]?1:0)])}
 if(night)for(let i=0;i<(wide?70:40);i++)p.set(rnd(i,1)*W|0,rnd(i,2)*95|0,i%4?'#8f9cc8':'#ffffff');
 const sx=W-(wide?46:24),sy=wide?24:20;for(let y=-11;y<=11;y++)for(let x=-11;x<=11;x++){const q=x*x+y*y;if(q<=115)p.set(sx+x,sy+y,night?((x+4)**2+(y-3)**2<9||(x-4)**2+(y+4)**2<6?'#b9bdcf':q>84?'#c9cddc':'#eceef6'):(q>84?'#ffd34d':q>50?'#ffe37d':'#fff3b8'))}
 const hills=(b,a,f,c,c2,s)=>{for(let x=0;x<W;x++){const y=b-a*Math.sin(x*f+s)-a*.5*Math.sin(x*f*2.7+s*3),jag=rnd(x>>2,s)*5+Math.abs((x%8)-4);for(let j=y+jag|0;j<130;j++)p.set(x,j,j<y+jag+2?c2:c)}};
 hills(92,8,.018,night?'#1f2b50':'#8fc3d8',night?'#28365f':'#a5d2e2',2);hills(108,5,.03,night?'#16253c':'#5aa583',night?'#1d3049':'#72b995',5);
 if(true){const rx=wide?404:206,ry=122,R=wide?64:48,RB=['#ff8fa8','#ffc38a','#fff0a0','#a4ecb0','#8fd4ff','#c0a4ff'];for(let y=ry-R;y<ry;y++)for(let x=rx-R;x<=rx+R;x++){const d=R-Math.hypot(x-rx,y-ry),k=Math.floor(d/2.5);if(k>=0&&k<6)p.set(x,y,RB[k],night?46:150)}}
 const tree=(c,h,s,hol)=>{const G=hol?[[ '#a04fa8','#dd7fd0','#f7aee4','#ffe0f6'],['#4a78c8','#6fb2ee','#a0dcfb','#e2f8ff'],['#7355c0','#9d80e6','#c6aef8','#efe4ff']][hol-1]:M.grass,wd=hol?['#8b7f96','#b3a7c0','#d2c8de','#efe8f6']:M.wood;const x=c*T+1,b=top(c)*T;for(let y=b-h;y<b;y++)for(let i=0;i<6;i++)p.set(x+i,y,i===0||i===5?(hol?'#5c5068':'#3f2818'):tex(wd,x+i,y));p.rect(x-3,b-2,3,2,hol?'#8b7f96':'#5a3b24');p.rect(x+6,b-2,3,2,hol?'#8b7f96':'#5a3b24');
  const cx=x+3,cy=b-h-5,l=new Px(44,36);for(let y=0;y<36;y++)for(let xx=0;xx<44;xx++){const dx=xx-22,dy=y-18,e=(dx/15)**2+(dy/12)**2+(rnd(xx>>1,y>>1,s)-.5)*.35+Math.sin(xx*.9+s)*.08;if(e<1){const q=rnd(xx>>1,y>>1,s+9)+(dy-dx*.4)/40;l.set(xx,y,q<.12?G[3]:q<.42?G[2]:q<.85?G[1]:G[0])}}p.blit(l.outline(hol?'#3a2a66':'#0d4423'),cx-23,cy-19)};
 if(wide){tree(1,38,1);tree(6,26,2);tree(50,34,4,1);tree(44,24,6,2);tree(39,30,8,3)}else{tree(1,30,1);tree(24,26,4,1);tree(20,18,6,2)}
 const cabin=(hx,hy)=>{p.rect(hx,hy,40,28,'#3b2616');for(let y=0;y<28;y++)for(let x=1;x<39;x++)p.set(hx+x,hy+y,y%7===6?'#4a2f1c':tex(M.wood,x+((y/7|0)*13),y));
  for(let i=0;i<13;i++)for(let x=-3+i*1.7|0;x<43-i*1.7;x++)p.set(hx+x,hy-i,i===12||x<=(-3+i*1.7|0)+1||x>=42-i*1.7?'#4d1d1d':(i%4===0?'#6d2b28':rnd(x>>2,i>>2,5)>.5?'#9c4038':'#b34d42'));
  p.rect(hx+6,hy+8,12,10,'#3b2616');p.rect(hx+7,hy+9,10,8,'#ffd66e');p.rect(hx+7,hy+9,10,2,'#fff0b0');p.rect(hx+11,hy+9,1,8,'#3b2616');p.rect(hx+7,hy+13,10,1,'#3b2616');p.rect(hx+25,hy+9,10,19,'#3b2616');p.rect(hx+26,hy+10,8,18,'#6b4226');p.rect(hx+29,hy+10,1,18,'#523018');p.set(hx+32,hy+19,'#efbf3a')};
 const hx=(wide?11:6)*T,hy=GY*T-28;cabin(hx,hy);const shx=wide?18*T+6:12*T+4;p.blit(shark,shx,GY*T-11);
 // ---- ground, rock and the walls behind the rooms
 const rock=(x,y)=>{const c=x/T,q=y/T;return q>GY+2&&vn(c/3.2,q/2.1)+Math.min(.3+Math.max(0,q-60)*.01,(q-GY)*.035)+(rnd(x>>1,y>>1,31)-.5)*.16>.7};
 const dim=(c,f)=>(typeof c==='string'?hex(c):c).map(n=>n*f);
 const wall=(o,x,y)=>{ // background of a room
  if(o.k==='intro'||o.k==='cat'){const h=o.k==='cat'?9:8,n=(y-o.r0*T)/h|0;return y%1===0&&(y-o.r0*T)%h===h-1?'#1d120b':dim(tex(M.wood,x+n*17,y),o.k==='cat'?.72:.56)}
  if(o.k==='skills'){const s=vn(x/22,y/13)+(rnd(x>>1,y>>1,14)-.5)*.14;return s>.64?'#4d3f78':s>.42?'#3f3366':'#322853'}
  const s=vn(x/26,y/15)+(rnd(x>>1,y>>1,12)-.5)*.12;return s>.62?'#2b3568':s>.4?'#232b58':'#1b2249'};
 for(let q=GY-2;q<ROWS;q++)for(let c=0;c<COLS;c++){const X=c*T,Y=q*T;if(q<top(c))continue;
  if(isAir(c,q)){const o=roomAt(c,q);for(let j=0;j<T;j++)for(let i=0;i<T;i++)p.set(X+i,Y+j,o?wall(o,X+i,Y+j):dim(tex(M.dirt,X+i,Y+j),.38));continue}
  for(let j=0;j<T;j++)for(let i=0;i<T;i++)p.set(X+i,Y+j,tex(rock(X+i,Y+j)?(holy(X+i,Y+j)?M.pearl:M.stone):M.dirt,X+i,Y+j));
  for(let i=0;i<T;i++)if((i+c)%3){p.set(X+i,Y+7,'#000000',45);p.set(X+7,Y+i,'#000000',45)}
  const o=cell(c,q);if(o){const fx=rnd(c,q,1)>.5,fy=rnd(c,q,2)>.5;for(let j=0;j<T;j++)for(let i=0;i<T;i++){const n=+BLOB[fy?7-j:j][fx?7-i:i];if(n)p.set(X+i,Y+j,o[n-1])}}
  const above=q>0&&roomAt(c,q-1),e='#1f1510';
  if(above&&above.k==='skills'){for(let i=0;i<T;i++){const d=3+(rnd(X+i,q,4)*3|0);for(let j=0;j<d;j++)p.set(X+i,Y+j,j===0?M.holy[3]:j<2?M.holy[2]:j===d-1?M.holy[0]:M.holy[1])}}
  else if(above&&above.k==='connect'){for(let i=0;i<T;i++){const d=3+(rnd(X+i,q,4)*3|0);for(let j=0;j<d;j++)p.set(X+i,Y+j,['#9be8ff','#4fb4ee','#3a7fd6','#2b56a8','#2b56a8','#2b56a8'][j])}}
  else if(above){for(let j=0;j<T;j++)for(let i=0;i<T;i++)p.set(X+i,Y+j,j===0?'#d3a067':j===7?'#2c1a0e':(X+i)%24===0?'#4a2f1c':tex(M.wood,X+i,Y+j))}
  for(let i=0;i<T;i++){if(c>0&&isAir(c-1,q)&&q>=top(c-1))p.set(X,Y+i,e);if(c<COLS-1&&isAir(c+1,q)&&q>=top(c+1))p.set(X+7,Y+i,e);if(q+1<ROWS&&isAir(c,q+1))p.set(X+i,Y+7,e)}
  if(q===top(c))for(let i=0;i<T;i++){const d=3+(rnd(X+i,q,4)*3|0);for(let j=0;j<d;j++){const g=c>=holyC?M.holy:M.grass;p.set(X+i,Y+j,j===0?g[3]:j<2?g[2]:j===d-1?g[0]:g[1])}}}
 for(let x=0;x<W;x++){const c=x/T|0;if(isAir(c,top(c)))continue;const y=top(c)*T,q=rnd(x,9);const gr=c>=holyC?M.holy:M.grass;if(q>.6)p.set(x,y-1,gr[2]);if(q>.85)p.set(x,y-2,gr[1]);if(q>.975&&x>(wide?200:120)&&x<S*T-30){p.rect(x,y-5,1,5,M.grass[0]);p.rect(x-1,y-7,3,3,['#ff6b7d','#ffd84d','#c78bff'][x%3]);p.set(x,y-6,'#fff7d0')}}
 // beams holding up the built rooms
 for(const o of[A,C]){const y0=o.r0*T,y1=(o.r1+1)*T;for(let x=L0*T;x<(R0+1)*T;x++)for(let j=0;j<4;j++)if(!ladders.some(l=>l.y0<o.r0&&l.y1>=o.r0&&x>=l.c*T&&x<l.c*T+16))p.set(x,y0+j,j===3?'#24150b':j===0?'#ad8050':tex(M.wood,x,j));
  for(const x of[L0*T,(R0+1)*T-4])if(!ladders.some(l=>l.y1===o.r1&&x>=l.c*T&&x<l.c*T+16))for(let y=y0+4;y<y1;y++)for(let i=0;i<4;i++)p.set(x+i,y,i===0||i===3?'#3f2818':tex(M.wood,i,y))}
 // ladders
 for(const l of ladders){const x=l.c*T,y1=(l.y1+1)*T;for(let y=l.y0*T;y<y1;y++){for(const i of[3,11]){p.set(x+i,y,'#c08f5c');p.set(x+i+1,y,'#7b5332')}if(y%6===2)p.rect(x+5,y,6,1,'#d3a067');if(y%6===3)p.rect(x+5,y,6,1,'#6b4226')}}
 // things left in the rock between rooms
 const bone=(x,y)=>p.blit(sprite(['.ww......ww..','wwww....wwww.','.wwwwwwwwww..','wwww....wwww.','.ww......ww..'],{w:'#d9d2bd'},'#2a2320'),x,y);
 const skull=(x,y)=>p.blit(sprite(['..wwwwww..','.wwwwwwww.','wwwwwwwwww','wkkwwwkkww','wkkwwwkkww','wwwwkwwwww','.wwwwwwww.','..wkwkww..'],{w:'#d9d2bd',k:'#2a2320'},'#2a2320'),x,y);
 bone(wide?250:100,(A.r1+2)*T+7);skull(wide?120:60,(C.r1+3)*T);if(wide)bone(330,(C.r1+3)*T+2);
 // ---- furniture
 const books=(x,y,n,s)=>{p.rect(x,y,38,n*13+3,K);p.rect(x+1,y+1,36,n*13+1,'#7b5332');for(let k=0;k<n;k++){const Y=y+3+k*13;p.rect(x+3,Y,32,10,'#2d1c11');let X=x+4;while(X<x+32){const q=rnd(X,Y,s),bw=2+(q*2.4|0),bh=6+(rnd(X,Y,3)*4|0);if(q<.88&&X+bw<x+35){p.rect(X,Y+10-bh,bw,bh,['#b5423a','#3a62b8','#27806f','#c98d1c','#8c5aa8','#cfc8b4'][rnd(X,Y,4)*6|0]);p.rect(X,Y+12-bh,bw,1,'#f0dfa8')}X+=bw+(q>.7?1:0)}}};
 const chest=(x,y)=>p.blit(sprite(['.bbbbbbbbbbbbbb.','bBBBBBByyBBBBBBb','bBBBBBByyBBBBBBb','kkkkkkkyykkkkkkk','bbbbbbbyybbbbbbb','bBBBBBBBBBBBBBBb','bBBBBBBBBBBBBBBb','bbbbbbbbbbbbbbbb'],{b:'#7b5332',B:'#a87550',y:'#efbf3a',k:'#3b2616'}),x,y-10);
 const crate=(x,y,s=14)=>{p.rect(x,y-s,s,s,K);for(let j=1;j<s-1;j++)for(let i=1;i<s-1;i++)p.set(x+i,y-s+j,i===1||j===1||i===s-2||j===s-2?'#ad8050':i===j||i===s-1-j?'#94683f':'#6b4226')};
 const pot=(x,y)=>{p.rect(x,y-7,10,7,K);p.rect(x+1,y-6,8,5,'#b5623f');p.rect(x,y-8,10,2,'#d27b52');for(let i=0;i<26;i++){const g=rnd(i,x,1)*Math.PI,d=2+rnd(i,x,2)*10;p.set(x+5+Math.cos(g)*d*.7,y-9-Math.sin(g)*d,M.grass[1+i%3])}};
 const chair=(x,y,c,d)=>{p.rect(x,y-22,24,20,K);p.rect(x+1,y-21,22,18,c);p.rect(x+5,y-19,14,9,d);p.rect(x,y-13,5,11,K);p.rect(x+1,y-12,3,9,d);p.rect(x+19,y-13,5,11,K);p.rect(x+20,y-12,3,9,d);p.rect(x+5,y-9,14,4,d);p.rect(x+5,y-10,14,1,K);p.rect(x+2,y-2,3,2,'#3f2818');p.rect(x+19,y-2,3,2,'#3f2818')};
 const sofa=(x,y,w,c,d)=>{p.rect(x,y-19,w,17,K);p.rect(x+1,y-18,w-2,15,c);p.rect(x+5,y-9,w-10,4,d);p.rect(x+w/2|0,y-17,1,8,d);for(const i of[0,w-6]){p.rect(x+i,y-13,6,11,K);p.rect(x+i+1,y-12,4,9,d)}p.rect(x+3,y-2,3,2,'#3f2818');p.rect(x+w-6,y-2,3,2,'#3f2818')};
 const clock=(x,y)=>{p.rect(x,y-46,16,46,K);for(let j=1;j<45;j++)for(let i=1;i<15;i++)p.set(x+i,y-46+j,tex(M.wood,x+i,j));p.rect(x+3,y-43,10,10,K);p.rect(x+4,y-42,8,8,'#f4f1e6');p.rect(x+8,y-41,1,4,K);p.rect(x+8,y-38,3,1,K);p.rect(x+4,y-30,8,20,'#2d1c11');p.rect(x+7,y-30,1,12,'#c98d1c');p.rect(x+6,y-19,4,4,'#ffd34d')};
 const table=(x,y,w,h=14)=>{p.rect(x,y-h,w,4,K);p.rect(x+1,y-h+1,w-2,1,'#d3a067');p.rect(x+1,y-h+2,w-2,1,'#94683f');p.rect(x+3,y-h+4,3,h-4,'#5a3b24');p.rect(x+w-6,y-h+4,3,h-4,'#5a3b24')};
 const globe=(x,y)=>{const q=new Px(13,13);for(let j=0;j<13;j++)for(let i=0;i<13;i++)if((i-6)**2+(j-6)**2<38)q.set(i,j,vn(i/3+4,j/3)>.52?'#45a95c':i<5?'#7fb8f1':'#4a8fe0');p.blit(q.outline(K),x,y-20);p.rect(x+6,y-6,3,4,'#c98d1c');p.rect(x+3,y-2,9,2,'#c98d1c')};
 const rack=(x,y,s)=>{p.rect(x,y-48,22,48,K);p.rect(x+1,y-47,20,46,'#39414f');for(let k=0;k<7;k++){const Y=y-45+k*6;p.rect(x+3,Y,16,5,'#1b2029');p.rect(x+4,Y+1,8,1,'#4d5768');p.rect(x+4,Y+3,8,1,'#4d5768');em.push(()=>{p.rect(x+14,Y+1,2,1,['#86e277','#6fc3ff','#ffd66e'][(k+s)%3]);p.rect(x+17,Y+1,1,1,'#86e277');p.rect(x+14,Y+3,1,1,'#6fc3ff')})}glows.push([x+16,y-26,34,.45,[.6,1,1.1]])};
 const art=(x,y,w,h,kind)=>{p.rect(x,y,w,h,K);p.rect(x+1,y+1,w-2,h-2,'#c98d1c');p.rect(x+2,y+2,w-4,h-4,K);const X=x+3,Y=y+3,a=w-6,b=h-6;if(kind==='sea'){for(let j=0;j<b;j++)for(let i=0;i<a;i++)p.set(X+i,Y+j,j<b*.55?(j<b*.3?'#f7a98a':'#ffd3a0'):(i+j*3)%7===0?'#a0dcfb':'#3a7fc8');for(let i=0;i<5;i++)p.rect(X+(a>>1)-2+i,Y+(b*.55|0)-(i===0||i===4?2:3),1,3,'#fff0a0')}else if(kind==='paw'){p.rect(X,Y,a,b,'#e8dcc0');const u=X+(a>>1),v=Y+(b>>1);p.rect(u-3,v,6,4,'#6b4226');p.rect(u-2,v-1,4,1,'#6b4226');for(const[i,j]of[[-5,-2],[-2,-4],[1,-4],[4,-2]])p.rect(u+i,v+j,2,2,'#6b4226')}else{for(let j=0;j<b;j++)for(let i=0;i<a;i++)p.set(X+i,Y+j,j>b*.75?'#45a95c':j>b-Math.abs(i-a*.6)*-.9-a*.62&&j>Math.abs(i-a*.6)*.9+2?(j<Math.abs(i-a*.6)*.9+5?'#ffffff':'#7f8fb8'):'#a0cdf6')}};
 const vine=(x,y,n,c)=>{for(let j=0;j<n;j++){const i=Math.round(Math.sin(j/3+x)*1.3);p.set(x+i,y+j,c[0]);if(j%3===1)p.rect(x+i+(j%2?1:-2),y+j,2,1,c[1])}};
 const potions=(x,y)=>[['#ee6fb0','#ffc3e4'],['#6fc6f5','#d8f8ff'],['#86e277','#d9ffd0']].forEach(([c,d],k)=>{const X=x+k*9;p.rect(X+2,y-9,3,3,K);p.rect(X+2,y-10,3,1,'#ad8050');p.rect(X,y-6,7,6,K);em.push(()=>{p.rect(X+1,y-5,5,4,c);p.rect(X+1,y-5,2,1,d)})});
 const bed=(x,y)=>{p.rect(x,y-7,26,7,K);p.rect(x+1,y-6,24,5,'#6f9bf0');p.rect(x+4,y-6,18,3,'#f4f1e6');p.rect(x+1,y-2,24,1,'#3a62b8')};
 const catTree=(x,y)=>{for(const[a,h]of[[8,58],[24,34]]){p.rect(x+a,y-h,5,h,K);for(let j=0;j<h;j++)p.rect(x+a+1,y-h+j,3,1,j%3?'#d8c49a':'#b39c70')}for(const[a,h,w]of[[0,60,22],[14,36,24],[0,4,38]]){p.rect(x+a,y-h,w,5,K);p.rect(x+a+1,y-h+1,w-2,2,'#a9b8e0');p.rect(x+a+1,y-h+3,w-2,1,'#6d7db0')}p.rect(x+1,y-22,18,18,K);p.rect(x+2,y-21,16,16,'#7486bd');const q=new Px(10,10);for(let j=0;j<10;j++)for(let i=0;i<10;i++)if((i-4.5)**2+(j-4.5)**2<22)q.set(i,j,'#1b2249');p.blit(q,x+5,y-18);p.rect(x+34,y-31,1,8,'#d8c49a');p.rect(x+33,y-23,3,3,'#d8685a')};
 const glows=[];const torches=[];const torch=(x,y,s=1)=>{torches.push([x,y]);glows.push([x,y,52*s,1])};
 const floorLamp=(x,y)=>{p.rect(x+5,y-32,2,32,K);p.rect(x+2,y-2,8,2,K);em.push(()=>{for(let j=0;j<9;j++)p.rect(x+3-(j>>1),y-40+j,6+(j>>1)*2,1,j===8?'#d8a53a':'#ffe6a0')});glows.push([x+6,y-34,70,.9])};
 const lamp=(x,y,s=64,d=14)=>{const y0=y;y+=d;em.push(()=>{for(let j=y0;j<y+8;j++)p.set(x+3,j,j%3===2?'#5a4a2c':'#c98d1c');p.rect(x,y+8,7,8,K);p.rect(x+1,y+9,5,6,'#ffc93d');p.rect(x+2,y+10,3,4,'#fff6c8')});glows.push([x+3,y+12,s,1])};
 const AF=(A.r1+1)*T,BF=(B.r1+1)*T,CF=(C.r1+1)*T,DF=(D.r1+1)*T;
 // the entrance shaft, where today's digging happens
 const mr=OY+today;p.rect(S*T,(mr+1)*T,16,3,'#ad8050');p.rect(S*T,(mr+1)*T+2,16,1,'#3b2616');
 torch(S*T+(wide?3:3),(OY-2)*T,.8);if(wide)torches.push([37*T,GY*T-9]);glows.push([hx+12,hy+13,40,1]);if(wide)glows.push([37*T,GY*T-9,40,1]);
 // study: the introduction
 const dx=wide?ix1-70:ix1-58;p.rect(dx,AF-19,56,4,K);p.rect(dx+1,AF-18,54,2,'#c99a6a');for(const i of[3,49])p.rect(dx+i,AF-15,4,15,'#5a3b24');p.rect(dx+20,AF-37,24,17,K);p.rect(dx+30,AF-21,4,3,K);p.rect(dx+4,AF-23,7,5,'#d8685a');p.rect(dx+11,AF-22,2,3,'#d8685a');
 em.push(()=>{p.rect(dx+21,AF-36,22,14,'#0f2a22');for(let i=0;i<5;i++)p.rect(dx+23+(i%3)*2,AF-34+i*2,5+rnd(i,3)*9|0,1,['#86e277','#6fc3ff','#ffd66e'][i%3])});glows.push([dx+32,AF-29,34,.5,[.6,1,.8]]);
 const rugAt=(x,w,y,a='#3f6f8a',c='#5590ac')=>{for(let j=0;j<4;j++)for(let i=x-j;i<x+w+j;i++)p.set(i,y+j,j===0||j===3?'#efd9a0':(i+j)%8<4?a:c)};
 p.rect(dx+45,AF-33,9,13,K);em.push(()=>{p.rect(dx+46,AF-32,7,11,'#1b2249');for(let i=0;i<4;i++)p.rect(dx+47,AF-30+i*2,2+rnd(i,9)*4|0,1,'#ad8af5')});
 if(wide){books(ix0,AF-55,4,2);pot(ix0+43,AF);clock(ix0+58,AF);rugAt(ix0+84,62,AF);chair(ix0+82,AF,'#8a3a34','#b5524a');table(ix0+110,AF,24,12);globe(ix0+115,AF-12);chair(ix0+138,AF,'#8a3a34','#b5524a');art(ix0+104,AF-58,34,24,'sea');rack(ix0+184,AF,0);rack(ix0+208,AF,1);crate(ix0+236,AF);crate(ix0+252,AF,11);crate(ix0+239,AF-14,10);art(dx+10,AF-64,26,20,'hill');p.blit(sprite(['..kkk..','.krrrk.','.krrrk.','.krrrk.','.kkkkk.','...k...','...k...','.kkkkk.','.k...k.'],{k:'#94683f',r:'#5b85d8'},null),dx+10,AF-9);torch(ix0+168,AF-36);torch(ix0+244,AF-46)}
 else{books(ix0,AF-55,4,2);rugAt(ix0+42,36,AF);chair(ix0+46,AF,'#8a3a34','#b5524a');rack(ix0+90,AF,0);art(ix0+46,AF-52,26,20,'sea');torch(ix0+81,AF-34)}
 glows.push([ix0+(ix1-ix0)*.25,A.r0*T+50,120,.6],[ix0+(ix1-ix0)*.75,A.r0*T+50,120,.6]);
 const g=(m,x,y)=>`<g transform="translate(${x} ${y})">${m}</g>`;
 up.push([A.r0*T,g(a+b,0,A.r0*T+12)]);
 // workshop: skills
 const[bx0,bx1]=inner('L'),bm=(bx0+bx1)/2,title=(s,cx,y)=>{const q=blockText(s,2);em.push(()=>p.blit(q,cx-(q.w>>1),y));};
 title('SKILLS',bm,B.r0*T+24);const cw=(bx1-bx0)/per;
 for(let k=0;k<rowsN;k++){const y=B.r0*T+46+k*rowH+29,n=k===0?per:7-per,x0=bm-n*cw/2|0,w=n*cw|0;p.rect(x0,y,w,5,K);for(let x=1;x<w-1;x++){p.set(x0+x,y+1,'#d3a067');p.set(x0+x,y+2,tex(M.wood,x0+x,y));p.set(x0+x,y+3,'#5a3b24')}for(const x of[x0+6,x0+w-9])p.rect(x,y+5,3,5,'#3f2818');
  for(let i=0;i<n;i++){const[key,name]=tools[k*per+i],q=logo(key,true),cx=x0+(i+.5)*cw|0;em.push(()=>{let bot=q.h;while(bot>0){let hit=false;for(let x=0;x<q.w;x++)if(q.on(x,bot-1))hit=true;if(hit)break;bot--}p.blit(q,cx-(q.w>>1),y-bot)});const f=wide?12:11;up.push([y,`<path class="i" d="${reg.getPath(name,cx-reg.getAdvanceWidth(name,f)/2,y+17,f).toPathData(1)}"/>`]);if(i%2===0)glows.push([cx,y-12,70,.55])}}
 const grow=(x,n,h,k,down)=>{const q=crystals(n,h,k);if(down){const c=x/T|0,y=roof(B,c)*T-2;p.blit(flip(q),x-(q.w>>1),y);glows.push([x,y+h,46,.6,[1,.75,1.2]])}else{p.blit(q,x-(q.w>>1),BF-q.h+2);glows.push([x,BF-h/2,56,.75,k%2?[.7,1,1.25]:[1.15,.75,1.2]])}};
 const bench=(x)=>{table(x,BF,40,15);p.rect(x+4,BF-20,9,5,'#7d8f9e');p.rect(x+6,BF-22,2,2,'#b9cbd6');p.rect(x+20,BF-17,12,2,'#ad8050');p.rect(x+30,BF-20,4,5,'#a9b0bd');p.rect(x+4,BF-36,32,2,'#5a3b24');for(const i of[7,15,23,31]){p.rect(x+i,BF-34,1,7,'#ad8050');p.rect(x+i-1,BF-28,3,3,'#a9b0bd')}};
 const furnace=(x)=>{for(let j=0;j<28;j++)for(let i=0;i<30;i++)p.set(x+i,BF-28+j,i===0||i===29||j===0?K:(j%7===6||(i+(j/7|0)*5)%10===0)?'#3c3c46':tex(M.stone,x+i,j));p.rect(x+9,BF-42,12,14,K);for(let j=0;j<13;j++)p.rect(x+10,BF-41+j,10,1,j%6===5?'#3c3c46':'#62626e');em.push(()=>{p.rect(x+8,BF-14,14,11,'#7a2a14');p.rect(x+9,BF-10,12,7,'#ff8a2a');p.rect(x+11,BF-7,8,4,'#ffd66e')});p.rect(x+7,BF-3,16,2,'#17120f');glows.push([x+15,BF-9,56,.9,[1.2,.85,.6]])};
 const anvil=x=>p.blit(sprite(['ssssssssssss..','.sSSSSSSSSssss','...SSSSSSSs...','....SSSS......','....SSSS......','...SSSSSS.....','..SSSSSSSS....'],{s:'#a9b0bd',S:'#656c7a'}),x,BF-9);
 if(wide){grow(bx0+2,3,34,0);bench(bx0+30);furnace(bx0+84);anvil(bx0+124);grow(bx0+160,4,28,1);table(bx0+192,BF,38,15);potions(bx0+198,BF-15);crate(bx0+240,BF);crate(bx0+256,BF,11);chest(bx0+282,BF);grow(bx0+318,2,20,2);grow(bx1-14,5,40,1);for(const[x,n,h,k]of[[96,3,20,1],[168,2,14,0],[292,3,18,2],[352,2,14,1],[424,4,26,0]])grow(x,n,h,k,true)}
 else{grow(bx0+4,3,28,0);furnace(bx0+30);anvil(bx0+66);table(bx0+88,BF,38,15);potions(bx0+94,BF-15);chest(bx0+132,BF);grow(bx1-6,3,32,1);for(const[x,n,h,k]of[[64,3,18,1],[212,3,20,0]])grow(x,n,h,k,true)}
 for(let k=0;k<(wide?7:4);k++)glows.push([bx0+(bx1-bx0)*(k+.5)/(wide?7:4),B.r0*T+40,80,.35,[1,.85,1.15]]);
 // living room: the cat
 const[cx0,cx1]=inner('R'),cm=(cx0+cx1)/2|0;title('MY CAT',cm,C.r0*T+10);const fy=C.r0*T+31,fw=154,fx=cm-77;
 p.rect(fx,fy,fw,146,K);p.rect(fx+1,fy+1,fw-2,144,'#c98d1c');p.rect(fx+1,fy+1,fw-2,2,'#fff0a0');p.rect(fx+1,fy+1,2,144,'#efbf3a');p.rect(fx+4,fy+4,fw-8,138,'#8a5a12');p.rect(fx+6,fy+6,fw-12,134,K);
 up.push([fy,`<image href="${photo}" x="${fx+7}" y="${fy+7}" width="140" height="132" preserveAspectRatio="xMidYMid slice"/>`]);
 const cf=wide?16:13,ct=plain(caption),tw=reg.getAdvanceWidth(ct,cf);{const[m]=para(caption,cm-tw/2,0,tw+20,cf,20);up.push([fy+148,g(m,0,fy+148)])}
 const rug=wide?cm-40:cx0+6;for(let y=0;y<4;y++)for(let x=rug-y;x<rug+70+y;x++)p.set(x,CF+y,y===0||y===3?'#efd9a0':(x+y)%8<4?'#a8423c':'#bb5449');p.blit(shark,rug+20,CF-11);
 const FX=wide?cx1-62:cx1-54,fh=wide?56:36;for(let y=CF-fh;y<CF;y++)for(let x=FX+4;x<FX+48;x++)p.set(x,y,((CF-y)%7===0||(x+(y/7|0)*5)%11===0)?'#3c3c46':tex(M.stone,x,y));p.rect(FX,CF-fh-3,52,4,'#7b5332');p.rect(FX,CF-fh-3,52,1,'#ad8050');p.rect(FX+13,CF-24,26,24,'#17120f');p.rect(FX+12,CF-25,28,1,'#8c8c9b');p.rect(FX+16,CF-3,20,3,'#5a3b24');
 glows.push([FX+26,CF-12,wide?120:90,1]);lamp(cx0+(wide?26:0),C.r0*T+4,wide?90:60);if(wide)lamp(cx1-34,C.r0*T+4,90);if(wide){books(cx0,CF-81,6,2);p.rect(FX+6,CF-fh-8,5,5,'#d8685a');p.rect(FX+40,CF-fh-11,3,8,'#f4f1e6')}
 glows.push([cm,fy+150,130,.8]);
 const bowls=x=>{for(const[i,c,d]of[[0,'#b5423a','#c98d1c'],[13,'#3a62b8','#a0dcfb']]){p.rect(x+i,CF-5,11,5,K);p.rect(x+i+1,CF-3,9,2,c);p.rect(x+i+1,CF-5,9,2,d)}};
 if(wide){catTree(cx0+40,CF);bowls(cx0+104);sofa(cm+46,CF,48,'#2f6b5e','#418a79');floorLamp(cm+100,CF);art(cx0+8,fy+70,28,24,'paw');art(cx0+42,fy+66,34,24,'hill');art(cx1-62,fy+66,34,26,'sea');p.blit((()=>{const q=new Px(17,17);for(let j=0;j<17;j++)for(let i=0;i<17;i++){const d=(i-8)**2+(j-8)**2;if(d<68)q.set(i,j,d>48?'#c98d1c':'#f4f1e6')}q.rect(8,3,1,6,K);q.rect(8,8,4,1,K);return q.outline(K)})(),cx1-22,fy+70);for(const x of[cx0+72,cx1-76]){p.rect(x-4,C.r0*T+4,1,14,'#c98d1c');p.rect(x+4,C.r0*T+4,1,14,'#c98d1c');p.rect(x-5,C.r0*T+17,11,6,K);p.rect(x-4,C.r0*T+18,9,4,'#b5623f');for(const i of[-5,-2,2,5])vine(x+i,C.r0*T+15,14+Math.abs(i)*2,[M.grass[1],M.grass[2]])}}
 else{bowls(cx0+84);p.rect(cx0+112,CF-4,6,3,'#a9b0bd');p.rect(cx0+118,CF-3,5,1,'#d98a7c');p.rect(cx0+110,CF-3,2,2,'#a9b0bd')}
 if(wide){const ledge=(x,y,w)=>{p.rect(x,y,w,4,K);p.rect(x+1,y+1,w-2,1,'#d3a067');p.rect(x+1,y+2,w-2,1,'#94683f');for(const i of[5,w-8])p.rect(x+i,y+4,3,4,'#3f2818')};
  const yarn=(x,y,c,d)=>{const q=new Px(11,11);for(let j=0;j<11;j++)for(let i=0;i<11;i++)if((i-5)**2+(j-5)**2<27)q.set(i,j,(i+j)%4===0||(i-j+20)%5===0?d:c);p.blit(q.outline(K),x,y-12)};
  ledge(cx0+4,fy+44,58);yarn(cx0+12,fy+44,'#d8685a','#a8423c');yarn(cx0+26,fy+44,'#6f9bf0','#3a62b8');pot(cx0+45,fy+44);
  ledge(cx1-64,fy+44,58);p.blit(sprite(['..bbbbb...b.','.bBBBBBb.bb.','bBkBBBBBbBb.','bBBBBBBBbBb.','.bBBBBBb.bb.','..bbbbb...b.'],{b:'#c98d1c',B:'#ffd66e',k:K}),cx1-58,fy+36);yarn(cx1-38,fy+44,'#efbf3a','#c98d1c');p.blit(sprite(['.wwwwwww.','wwwwwwwww','rrrrrrrrr','rRRRRRRRr','.rrrrrrr.'],{w:'#eef3f5',r:'#b5423a',R:'#d8685a'}),cx1-22,fy+37)}
 // glowing cavern: connect
 const third=W/3;const shroom=(x,h,w,s)=>em.push(()=>{const q=new Px(w+2,h);for(let y=0;y<h;y++)for(let i=-2;i<=2;i++)if(y>w*.3)q.set((w>>1)+i+Math.round(Math.sin(y/9+s)*1.2),y,i===-2?'#5f70a8':i===2?'#7486bd':'#a3b2dc');const ch=w*.42|0;for(let y=0;y<ch;y++)for(let i=0;i<w;i++){const u=(i-w/2+.5)/(w/2),t=1-y/ch;if(u*u+t*t<1){const k=rnd(i>>2,y>>2,s);q.set(i,y,y>=ch-2?'#2b56a8':k>.8?'#d8fbff':t>.62?'#7fe0ff':u<-.2?'#4fb4ee':'#3a8fe0')}}p.blit(q.outline('#10204e'),x-(w>>1),DF-h)});
 title('CONNECT',wide?W/2:(L0+3)*T+((R0-L0-2)*T>>1),(D.r0+(wide?3:2))*T);
 for(const[x,h,w,s]of wide?[[52,30,22,1],[150,54,40,2],[170,20,14,3],[300,44,32,4],[318,16,12,5],[436,40,28,6]]:[[80,34,22,2],[160,30,20,4],[232,20,12,6]]){shroom(x,h,w,s);glows.push([x,DF-h+6,wide?70:44,.75,[.45,.85,1.25]])}
 for(let c=L0+3;c<R0;c++)if(rnd(c,91)>.45&&Math.abs(c*T+4-(wide?W/2:(L0+3)*T+((R0-L0-2)*T>>1)))>58)vine(c*T+3,roof(D,c)*T,6+rnd(c,92)*(wide?26:16)|0,['#3a7fd6','#7fe0ff']);
 for(let k=0;k<(wide?26:12);k++){const x=(L0+3)*T+rnd(k,51)*(R0-L0-4)*T|0,h=3+(rnd(k,52)*4|0);em.push(()=>{p.rect(x,DF-h,1,h,'#a3b2dc');p.rect(x-1,DF-h-1,3,1,'#7fe0ff');p.rect(x-2,DF-h,5,1,k%3?'#4fb4ee':'#ad8af5')})}
 const post=x=>{p.rect(x,DF-26,2,26,'#5a3b24');p.rect(x,DF-26,9,2,'#7b5332');em.push(()=>{p.rect(x+5,DF-24,1,2,'#c98d1c');p.rect(x+3,DF-22,6,7,K);p.rect(x+4,DF-21,4,5,'#ffc93d');p.rect(x+5,DF-20,2,3,'#fff6c8')});glows.push([x+6,DF-19,50,.8])};
 if(wide){post(118);post(262);p.blit(sprite(['.....ooo...','....oOOOo..','k.k.oOoOo..','.bb.oOOoo..','.bbbbooobb.','..bbbbbbbbb'],{o:'#b5623f',O:'#efa06a',b:'#c6aef8',k:'#c6aef8'}),338,DF-8);chest(400,DF);table(270,DF,24,8)}
 for(let k=0;k<(wide?10:6);k++){const x=(L0+4)*T+rnd(k,61)*(R0-L0-6)*T|0,y=cut2*T-6-rnd(k,62)*20|0;up.push([y,`<rect class="ff" style="animation-delay:-${k*1.3}s" x="${x}" y="${y}" width="1.6" height="1.6" fill="#d8fbff"/>`])}
 const mid=k=>Math.round(third*(k+.5));const ox=wide?14:7;
 cabin(mid(0)-20+(wide?ox:5),DF-28);
 const s0=mid(1)-20;p.rect(s0+17,DF-24,6,24,K);p.rect(s0+18,DF-24,4,24,'#94683f');p.rect(s0,DF-34,40,20,K);for(let y=0;y<18;y++)for(let x=0;x<38;x++)p.set(s0+1+x,DF-33+y,y===8?'#7b5332':tex(['#94683f','#a87550','#b98658','#c99a6a'],x,y));for(const[x,y,w,h]of[[12,3,3,3],[12,7,3,8],[18,7,3,8],[21,7,4,2],[24,8,3,7]])p.rect(s0+x,DF-33+y,w,h,'#2b1a10');
 const m0=mid(2)-14;p.rect(m0+12,DF-16,6,16,K);p.rect(m0+13,DF-16,4,16,'#94683f');const mb=new Px(30,17);for(let y=0;y<17;y++)for(let x=0;x<30;x++){const u=x<9?(9-x)/9:0;if(y<1+(x<9?u*u*7:0)||(x>28&&y<3))continue;mb.set(x,y,y<4?'#7ea6f5':x<13?'#3a62b8':x===13?'#22407f':'#5480dd')}mb.rect(4,8,6,5,'#22407f');mb.rect(18,7,8,6,'#f4f1e6');mb.set(19,8,'#b9b3a0');mb.set(20,9,'#b9b3a0');mb.set(21,10,'#b9b3a0');mb.set(22,10,'#b9b3a0');mb.set(23,9,'#b9b3a0');mb.set(24,8,'#b9b3a0');p.blit(mb.outline(K),m0-1,DF-32);p.rect(m0+22,DF-41,10,7,K);p.rect(m0+22,DF-41,3,11,K);p.rect(m0+23,DF-40,1,10,'#f4f1e6');p.rect(m0+24,DF-40,7,5,'#d8685a');
 for(let k=0;k<3;k++)glows.push([mid(k),DF-20,60,.7,[1,.95,.9]]);
 const lf=wide?15:13;['Website','LinkedIn','Email'].forEach((t,k)=>{const cx=mid(k)+(k===0?(wide?ox:5):k===2&&!wide?-1:0);up.push([cut2*T+5,`<path class="i" d="${reg.getPath(t,cx-reg.getAdvanceWidth(t,lf)/2,cut2*T+15,lf).toPathData(1)}"/>`,k])});
 // ---- light: day or night above, the same darkness below, pushed back by lamps
 const blue=y=>Math.min(1,Math.max(0,(y/T-C.r1-1)/4));
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=x/T|0,dep=y/T-top(c),i=(y*W+x)*4;let l=1,add=[0,0,0];
  if(dep<0){if(!night)continue;l=y<92&&p.d[i+2]>p.d[i]?1:.78}else{const f=Math.min(1,dep/(cut-GY-1)),s=night?.62:1;l=s+(.66-s)*f}
  if(dep>=0||night)for(const[gx,gy,R,k,col]of glows){if(Math.abs(y-gy)>R||Math.abs(x-gx)>R)continue;const d=Math.hypot(x-gx,y-gy)/R;if(d<1){const e=(1-d)**1.3*.75*k;for(let n=0;n<3;n++)add[n]+=e*(col?col[n]:[1.05,1,.86][n])}}
  const u=dep>0?blue(y):0,tint=[1-.14*u,1-.03*u,1+.12*u];for(let n=0;n<3;n++)p.d[i+n]=Math.min(255,p.d[i+n]*Math.min(1.15,Math.round((l+add[n])*20)/20)*tint[n])}
 for(let q=OY;q<cut;q++)for(let c=0;c<S;c++){const o=cell(c,q);if(o){const fx=rnd(c,q,1)>.5,fy=rnd(c,q,2)>.5;for(let j=0;j<T;j++)for(let i=0;i<T;i++){const n=+BLOB[fy?7-j:j][fx?7-i:i];if(n)p.set(c*T+i,q*T+j,o[n-1],night?200:225)}}}
 for(const f of em)f();
 for(const[x,y]of torches){p.rect(x,y,2,7,'#7b5332');p.set(x+1,y+3,'#ad8050')}
 const word=blockText('YUFAN SHI',wide?4:4),nx=(W-word.w)/2|0,ny=38;p.blit(word,nx,ny-1);
 // ---- moving things
 const im=(s,x,y,c='')=>`<image${c?` class="${c}"`:''} href="${s.png()}" x="${x}" y="${y}" width="${s.w}" height="${s.h}"/>`;
 const catX=nx+word.at[6]+1,mx=S*T+4,my=(mr+1)*T-19;
 up.push([0,`<g class="d">${im(cloud(1,night),wide?64:10,wide?4:2)}</g>`+im(cat[0],catX,ny-15,'c a')+im(cat[1],catX,ny-15,'c b')+`<g class="j">${im(slime[0],(wide?27:16)*T,GY*T-10,'s1')}${im(slime[1],(wide?27:16)*T,GY*T-11,'s2')}</g>`+im(miner,mx,my-1)+im(pick(false),mx-9,my-3,'m a')+im(pick(true),mx-12,my+1,'m b')]);
 {up.push([0,im(unicorn,wide?323:186,GY*T-20)+[['#ff9fdc',wide?338:152,100],['#8fe0ff',wide?380:178,96],['#ffe58a',wide?420:214,84]].map(([c,x,y],k)=>`<g class="ff" style="animation-delay:-${k*2}s">${im(pixie(c),x,y)}</g>`).join('')])}
 for(const[x,y]of torches)up.push([y,im(flame(0),x-1,y-4,'t a')+im(flame(1),x-1,y-4,'t b')]);
 up.push([CF-20,im(sleep(0),rug+23,CF-16,'c a')+im(sleep(1),rug+23,CF-16,'c b')+im(fire(0),FX+21,CF-11,'a')+im(fire(1),FX+21,CF-11,'b')+im(text('Z','#ffffff'),rug+13,CF-20,'z')]);
 const css=`.i{fill:${CREAM}}.h{fill:#ffd66e}.a,.b{animation:f 1.6s step-end infinite}.b{opacity:0;animation-name:g}.t{animation-duration:1.2s}.m{animation-duration:1.4s}.c{animation-duration:3s}@keyframes f{0%{opacity:1}50%{opacity:0}}@keyframes g{0%{opacity:0}50%{opacity:1}}.d{animation:d 60s linear infinite alternate}@keyframes d{to{transform:translateX(${wide?70:40}px)}}.s1{animation:s1 9s step-end infinite}.s2{opacity:0;animation:s2 9s step-end infinite}@keyframes s1{0%,60%{opacity:1}20%,80%{opacity:0}30%,90%{opacity:1}}@keyframes s2{0%,60%{opacity:0}20%,80%{opacity:1}30%,90%{opacity:0}}.j{animation:j 9s linear infinite}@keyframes j{0%,20%{transform:none}25%{transform:translate(14px,-16px)}30%,80%{transform:translate(28px,0)}85%{transform:translate(14px,-16px)}90%,100%{transform:none}}.ff{animation:ff 7s ease-in-out infinite alternate}@keyframes ff{0%{transform:none}35%{transform:translate(6px,-5px)}70%{transform:translate(-4px,-8px)}100%{transform:translate(5px,2px)}}.z{opacity:0;animation:z 6s linear infinite}@keyframes z{0%{opacity:0;transform:none}15%,60%{opacity:1}85%,100%{opacity:0;transform:translate(7px,-13px)}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;
 // ---- cut the one picture into pieces that sit flush in the README
 const piece=(n,x,y,w,h,k)=>{const G=2,q=new Px(w+2*G,h+2*G),cl=(n,m)=>Math.max(0,Math.min(m-1,n));for(let j=0;j<q.h;j++)for(let i=0;i<q.w;i++){const o=(cl(y+j-G,H)*W+cl(x+i-G,W))*4;q.set(i,j,[p.d[o],p.d[o+1],p.d[o+2]])}
  const inside=up.filter(u=>u[0]>=y&&u[0]<y+h&&(k===undefined||u[2]===k)).map(u=>u[1]).join('');
  fs.writeFileSync(`${out}/${n}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="none" style="background:${n.startsWith('go')?'#1d2450':n.startsWith('under')?'#262a48':'#45434f'}"><style>${css}</style><image href="${q.png()}" x="${x-G}" y="${y-G}" width="${q.w}" height="${q.h}"/>${inside}</svg>`)};
 piece(`map-${v}-${night?'night':'day'}`,0,0,W,cut*T);
 if(all&&!night){piece(`under-${v}`,0,cut*T,W,(cut2-cut)*T);['website','linkedin','email'].forEach((n,k)=>piece(`go-${n}-${v}`,k*third,cut2*T,third,H-cut2*T,k))}
 console.log(v,night?'night':'day',W,H,'rooms',rooms.map(o=>o.r0+'-'+o.r1).join(' '));
}
fs.mkdirSync(out,{recursive:true});for(const v of['wide','small'])for(const n of[false,true])make(v,n);
// keep the image description in the README in step with the new total
if(fs.existsSync('README.md'))fs.writeFileSync('README.md',fs.readFileSync('README.md','utf8').replace(/from the past year, \d+ in all/,`from the past year, ${cal.totalContributions} in all`));
