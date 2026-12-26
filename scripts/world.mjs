import fs from 'fs';import zlib from 'zlib';
// Draws pixel/world-day.svg and pixel/world-night.svg. Each ore is one day of GitHub contributions.
// Usage: node scripts/world.mjs contributions.json pixel
const [,,dataFile,out]=process.argv;const cal=JSON.parse(fs.readFileSync(dataFile));
const T=8,COLS=57,ROWS=27,W=COLS*T,H=ROWS*T,UP=3,GY=15,OY=18;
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
// ---- terrain
const top=c=>GY+(c<6?-1:c>=50&&c<53?-1:0)-(c<3?1:0);
const weeks=cal.weeks.slice(-53),today=weeks.at(-1).contributionDays.at(-1).weekday;
const off=1+53-weeks.length,shaftBottom=OY+today;
const isAir=(c,r)=>r<top(c)||((c===54||c===55)&&r<=shaftBottom);
const ore=(c,r)=>{const w=weeks[c-off],d=w&&w.contributionDays.find(d=>d.weekday===r-OY);return d&&ORE[d.contributionLevel]};
const vn=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,s=t=>t*t*(3-2*t),m=(p,q,t)=>p+(q-p)*s(t);return m(m(rnd(a,b,21),rnd(a+1,b,21),u),m(rnd(a,b+1,21),rnd(a+1,b+1,21),u),v)};
const blockText=(name,U)=>{const sp=U*(U>3?1:1.5),nw=[...name].reduce((a,k)=>a+(k===' '?3*U:F[k][0].length*U+sp),0)-sp,L=new Px(nw,7*U),at=[];let nx=0;
 for(const k of name){at.push(nx);if(k===' '){nx+=3*U;continue}const g=F[k];g.forEach((row,j)=>[...row].forEach((v,i)=>{if(v!=='1')return;const X=nx+i*U,Y=j*U,up=j===0||g[j-1][i]!=='1';for(let b=0;b<U;b++)for(let a=0;a<U;a++)L.set(X+a,Y+b,tex(['#8a5d3f','#a87550','#bd8b62','#d3a67c'],X+a,Y+b));if(up)for(let a=0;a<U;a++){const d=(U>3?2:1)+(rnd(X+a,j,6)*(U>3?1.7:1.4)|0);for(let b=0;b<d;b++)L.set(X+a,Y+b,b===0?M.grass[3]:M.grass[1])}}));nx+=g[0].length*U+sp}
 const o=L.outline('#1d1a26');o.at=at;return o};
function build(night){
 const p=new Px(W,H);
 // sky in bands
 const sky=night?['#0b1026','#101734','#172144','#212d56','#2e3b68']:['#4a8fe0','#62a3ea','#7fb8f1','#a0cdf6','#c5e2fa'];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const f=Math.min(3.999,y/34),k=f|0,t=f-k;p.set(x,y,sky[k+(t>[.86,.97,.97,.86][(x&1)+(y&1)*2]?1:0)])}
 if(night)for(let i=0;i<70;i++){const x=rnd(i,1)*W|0,y=rnd(i,2)*95|0;p.set(x,y,i%4?'#8f9cc8':'#ffffff')}
 // sun or moon
 const sx=W-46,sy=24;for(let y=-11;y<=11;y++)for(let x=-11;x<=11;x++){const r=x*x+y*y;if(r<=115)p.set(sx+x,sy+y,night?((x+4)**2+(y-3)**2<9||(x-4)**2+(y+4)**2<6?'#b9bdcf':r>84?'#c9cddc':'#eceef6'):(r>84?'#ffd34d':r>50?'#ffe37d':'#fff3b8'))}
 // far hills and tree line
 const hills=(b,a,f,c,c2,s)=>{for(let x=0;x<W;x++){const y=b-a*Math.sin(x*f+s)-a*.5*Math.sin(x*f*2.7+s*3);const jag=rnd(x>>2,s)*5+Math.abs((x%8)-4);for(let j=y+jag|0;j<130;j++)p.set(x,j,j<y+jag+2?c2:c)}};
 hills(92,8,.018,night?'#1f2b50':'#8fc3d8',night?'#28365f':'#a5d2e2',2);hills(108,5,.03,night?'#16253c':'#5aa583',night?'#1d3049':'#72b995',5);
 // trees
 const tree=(c,h,s)=>{const x=c*T+1,b=top(c)*T;for(let y=b-h;y<b;y++)for(let i=0;i<6;i++)p.set(x+i,y,i===0||i===5?'#3f2818':tex(M.wood,x+i,y));p.rect(x-3,b-2,3,2,'#5a3b24');p.rect(x+6,b-2,3,2,'#5a3b24');
  const cx=x+3,cy=b-h-5,l=new Px(44,36);for(let y=0;y<36;y++)for(let xx=0;xx<44;xx++){const dx=xx-22,dy=y-18;const e=(dx/15)**2+(dy/12)**2+(rnd(xx>>1,y>>1,s)-.5)*.35+Math.sin(xx*.9+s)*.08;if(e<1){const q=rnd(xx>>1,y>>1,s+9)+(dy-dx*.4)/40;l.set(xx,y,q<.12?M.grass[3]:q<.42?M.grass[2]:q<.85?M.grass[1]:M.grass[0])}}p.blit(l.outline('#0d4423'),cx-23,cy-19)};
 tree(1,38,1);tree(6,26,2);tree(50,30,4);
 // cabin
 const hx=11*T,hy=GY*T-28;p.rect(hx,hy,40,28,'#3b2616');for(let y=0;y<28;y++)for(let x=1;x<39;x++)p.set(hx+x,hy+y,y%7===6?'#4a2f1c':tex(M.wood,x+((y/7|0)*13),y));
 for(let i=0;i<13;i++)for(let x=-3+i*1.7|0;x<43-i*1.7;x++)p.set(hx+x,hy-i,i===12||x<=(-3+i*1.7|0)+1||x>=42-i*1.7?'#4d1d1d':(i%4===0?'#6d2b28':rnd(x>>2,i>>2,5)>.5?'#9c4038':'#b34d42'));
 p.rect(hx+6,hy+8,12,10,'#3b2616');p.rect(hx+7,hy+9,10,8,'#ffd66e');p.rect(hx+7,hy+9,10,2,'#fff0b0');p.rect(hx+11,hy+9,1,8,'#3b2616');p.rect(hx+7,hy+13,10,1,'#3b2616');p.rect(hx+25,hy+9,10,19,'#3b2616');p.rect(hx+26,hy+10,8,18,'#6b4226');p.rect(hx+29,hy+10,1,18,'#523018');p.set(hx+32,hy+19,'#efbf3a');
 // shark plush by the door
 p.blit(shark,18*T+6,GY*T-11);
 // tiles
 for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const X=c*T,Y=r*T;if(isAir(c,r)){if(r>=top(c)){for(let j=0;j<T;j++)for(let i=0;i<T;i++)p.set(X+i,Y+j,hex(tex(M.dirt,X+i,Y+j)).map(v=>v*.38))}continue}
  const st=r>top(c)+1&&(vn(c/3.2,r/2.1)+(r-GY)*.035>.7),m=st?M.stone:M.dirt,o=ore(c,r);
  for(let j=0;j<T;j++)for(let i=0;i<T;i++){const wob=(rnd(X+i>>1,Y+j>>1,31)-.5)*.16,q=r>top(c)+1&&vn((X+i)/T/3.2,(Y+j)/T/2.1)+((Y+j)/T-GY)*.035+wob>.7;p.set(X+i,Y+j,tex(q?M.stone:M.dirt,X+i,Y+j))}
  for(let i=0;i<T;i++){if((i+c)%3){p.set(X+i,Y+7,'#000000',45);p.set(X+7,Y+i,'#000000',45)}}
  if(o){const fx=rnd(c,r,1)>.5,fy=rnd(c,r,2)>.5;for(let j=0;j<T;j++)for(let i=0;i<T;i++){const v=+BLOB[fy?7-j:j][fx?7-i:i];if(v)p.set(X+i,Y+j,o[v-1])}}
  const e='#2c1c14';for(let i=0;i<T;i++){if(isAir(c-1,r)&&c>0)p.set(X,Y+i,e);if(isAir(c+1,r)&&c<COLS-1)p.set(X+7,Y+i,e);if(r+1<ROWS&&isAir(c,r+1))p.set(X+i,Y+7,e);if(isAir(c,r-1)&&r>top(c))p.set(X+i,Y,e)}
  if(r===top(c))for(let i=0;i<T;i++){const d=3+(rnd(X+i,r,4)*3|0);for(let j=0;j<d;j++)p.set(X+i,Y+j,j===0?M.grass[3]:j<2?M.grass[2]:j===d-1?M.grass[0]:M.grass[1])}}
 // grass blades and flowers
 for(let x=0;x<W;x++){const c=x/T|0;if(isAir(c,top(c)))continue;const y=top(c)*T,q=rnd(x,9);if(q>.6)p.set(x,y-1,M.grass[2]);if(q>.85)p.set(x,y-2,M.grass[1]);if(q>.975&&x>200&&x<400){p.rect(x,y-5,1,5,M.grass[0]);const f=['#ff6b7d','#ffd84d','#c78bff'][x%3];p.rect(x-1,y-7,3,3,f);p.set(x,y-6,'#fff7d0')}}
 // name, built from grassy earth
 const word=blockText('YUFAN SHI',4),nx=(W-word.w)/2|0,ny=38,catX=nx+word.at[6]+1;const Lo=word;const light=new Px(W,H);
 // light: daylight fades with depth, torches push it back
 const torches=[[54*T+3,(shaftBottom-3)*T+1],[37*T,GY*T-9]];
 const glow=[...torches,[hx+12,hy+13]];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=x/T|0,dep=y/T-top(c);let l=night?(dep<0?.78:.62-dep*.012):(dep<0?1:1-Math.max(0,dep-1)*.035);for(const[gx,gy]of glow){const d=Math.hypot(x-gx,y-gy)/(night?46:38);if(d<1&&(night||dep>=0))l+=(1-d)**1.4*.6}l=Math.min(1.12,Math.round(l*18)/18);const i=(y*W+x)*4;if(night&&y<120&&dep<0){if(l<=.79&&!(p.d[i]<60&&p.d[i+2]<115&&p.d[i+2]>50))l=l;if(p.d[i+2]>p.d[i]&&y<92)l=Math.max(l,1)}
  p.d[i]=Math.min(255,p.d[i]*l*(night&&l>.8&&dep>=0?1.05:1));p.d[i+1]=Math.min(255,p.d[i+1]*l);p.d[i+2]=Math.min(255,p.d[i+2]*Math.min(1,l*(night?1.05:1)))}
 // ore keeps its colour in the dark
 for(let r=OY;r<OY+7;r++)for(let c=1;c<54;c++){const o=ore(c,r);if(o){const fx=rnd(c,r,1)>.5,fy=rnd(c,r,2)>.5;for(let j=0;j<T;j++)for(let i=0;i<T;i++){const v=+BLOB[fy?7-j:j][fx?7-i:i];if(v)p.set(c*T+i,r*T+j,o[v-1],night?200:225)}}}
 for(const[x,y]of torches){p.rect(x,y,2,7,'#7b5332');p.set(x+1,y+3,'#ad8050')}
 p.blit(Lo,nx,ny-1);
 return{p,torches,catX,ny}}
const flame=f=>sprite(f?['..o.','.oy.','oywo','.yw.']:['.o..','.yo.','owyo','.wy.'],{o:'#ff8a2a',y:'#ffc93d',w:'#fff6c8'},null);
const cloud=(s,n)=>{const p=new Px(54,18);for(let y=0;y<18;y++)for(let x=0;x<54;x++){const e=Math.min(((x-17)/14)**2+((y-11)/6)**2,((x-29)/12)**2+((y-8)/8)**2,((x-40)/11)**2+((y-12)/5)**2)+(rnd(x>>1,y>>1,s)-.5)*.15;if(e<1&&y<16)p.set(x,y,n?(y<8?'#4a5886':'#3b4874'):(y<9?'#ffffff':y<13?'#eaf4fd':'#d2e6f7'))}return p};
const ALT=`A pixel-art world. The name Yufan Shi floats above the grass with Yakult the cat on top. Underground, each ore is a day of GitHub contributions from the past year, ${cal.totalContributions} in all.`;
for(const night of[false,true]){const{p,torches,catX,ny}=build(night);
 const im=(s,x,y,c='',st='')=>`<image${c?` class="${c}"`:''}${st?` style="${st}"`:''} href="${s.png()}" x="${x}" y="${y}" width="${s.w}" height="${s.h}"/>`;
 const mx=54*T+1,my=(shaftBottom+1)*T-19;
 const css=`.a,.b{animation:f 1.6s step-end infinite}.b{animation-name:g}.t.a,.t.b{animation-duration:.9s}.m.a,.m.b{animation-duration:1.4s}.c.a,.c.b{animation-duration:2.6s}@keyframes f{0%{opacity:1}50%{opacity:0}}@keyframes g{0%{opacity:0}50%{opacity:1}}.d{animation:d 60s linear infinite alternate}@keyframes d{to{transform:translateX(70px)}}.h{animation:h 9s steps(1) infinite}.s1{animation:s1 9s step-end infinite}.s2{opacity:0;animation:s2 9s step-end infinite}@keyframes s1{0%,60%{opacity:1}20%,80%{opacity:0}30%,90%{opacity:1}}@keyframes s2{0%,60%{opacity:0}20%,80%{opacity:1}30%,90%{opacity:0}}.j{animation:j 9s linear infinite}@keyframes j{0%,20%{transform:none}25%{transform:translate(14px,-16px)}30%,80%{transform:translate(28px,0)}85%{transform:translate(14px,-16px)}90%,100%{transform:none}}.b{opacity:0}@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${ALT}"><style>${css}</style>${im(p,0,0)}<g class="d">${im(cloud(1,night),64,4)}</g>`+
 `<g class="c a">${im(cat[0],catX,ny-15)}</g><g class="c b">${im(cat[1],catX,ny-15)}</g>`+
 `<g class="j">${im(slime[0],27*T,GY*T-10,'s1')}${im(slime[1],27*T,GY*T-11,'s2')}</g>`+
 im(miner,mx+3,my-1)+`<g class="m a">${im(pick(false),mx-6,my-3)}</g><g class="m b">${im(pick(true),mx-9,my+1)}</g>`+
 torches.map(([x,y])=>im(flame(0),x-1,y-4,'t a')+im(flame(1),x-1,y-4,'t b')).join('')+`</svg>`;
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(`${out}/world-${night?'night':'day'}.svg`,svg);console.log(night,svg.length/1024|0,'KB',W,H,'today',today)}

// keep the image description in the README in step with the new total
if(fs.existsSync('README.md'))fs.writeFileSync('README.md',fs.readFileSync('README.md','utf8').replace(/from the past year, \d+ in all/,`from the past year, ${cal.totalContributions} in all`));
