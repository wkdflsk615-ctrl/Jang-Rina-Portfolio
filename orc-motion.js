// Coordinates are relative to the upper body crop in greataxe-orc.png.
(() => {
 const scene=document.querySelector('#scene'), hero=document.querySelector('.hero');
 const dialog=document.querySelector('dialog'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
 canvas.className='orc-motion';
 canvas.setAttribute('aria-hidden','true');
 scene.after(canvas);
 // Keep the wind outside the translated, masked illustration.
 const wind=document.createElement('canvas');
 wind.width=1671;wind.height=941;
 wind.className='axe-wind';
 wind.setAttribute('aria-hidden','true');
 hero.prepend(wind);
 const X=800,W=740,H=590;
 const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 const mix=(a,b,k)=>a+(b-a)*k;
 const torso='M163 225 Q256 106 363 129 L390 143 421 168 Q454 171 484 206 L535 239 592 258 606 290 645 319 664 363 662 388 694 400 703 438 615 445 548 510 470 521 390 560 217 535 151 470 139 441 117 433 129 404 121 347 126 340 129 285 140 254Z';
 const face='M255 216 Q270 166 330 171 Q370 178 370 228 Q393 219 375 263 L349 311 302 346 262 339 251 282Z';
 const hand='M347 570 L486 500 534 505 585 440 630 433 668 431 711 460 740 470V590H347Z';
 const tags=[
  {path:'M180 304 L222 313 Q184 379 160 445 L116 433 Q148 362 180 304Z',x:194,y:320},
  {path:'M295 354 L341 359 Q314 415 299 490 L248 479 Q264 409 295 354Z',x:313,y:368}
 ];
 let started=0;
 let frame=0,visible=false,render,last=0;
 // Keep the whole belt in a single continuous field, including the hanging links.
 function prepareBelt(breath,mask){
  const buckle=mask('M248 48 L346 64 348 149 315 175 260 157 238 133Z',3,8);
  const links=mask('M145 66 L203 57 235 71 232 133 272 177 316 181 363 132 366 105 415 114 413 147 531 102 571 89 545 142 425 193 369 184 318 230 264 213 219 192 181 149 183 98Z',6,5);
  const left=700,top=430,w=620,h=260;
  const data=ctx.getImageData(left,top,w,h),dst=data.data,base=dst.slice();
  const belt=new Float32Array(w*h),chain=new Float32Array(w*h);
  const edge=[[0,154],[58,112],[96,68],[160,49],[208,29],[245,36],[269,51],
   [343,66],[395,80],[476,101],[530,94],[575,68],[620,94]];
  for(let i=1;i<edge.length;i++){
   const [x0,y0]=edge[i-1],[x1,y1]=edge[i];
   for(let x=x0;x<x1;x++){
    const rim=mix(y0,y1,(x-x0)/(x1-x0));
    for(let y=0;y<h;y++){
     const p=y*w+x;
     const k=(y*W+x)*4+3;
     const weight=ease((y-rim-2)/23)*ease((h-y-5)/46)*ease((x-51)/115)*ease((582-x)/64);
     belt[p]=weight;
     chain[p]=weight*(links[k]/255)*(1-buckle[k]/255)*ease((y-62)/100);
    }
   }
  }
  return t=>{
   const lift=5.4*breath(t-.08),lag=8.1*breath(t-.21)-lift;
   const swing=3.2*Math.sin(t*2*Math.PI/3-.9);
   for(let y=25;y<h-4;y++)for(let x=52;x<582;x++){
    const p=y*w+x;
    if(!belt[p])continue;
    const u=x+chain[p]*swing,v=y+belt[p]*lift+chain[p]*lag;
    const ix=u|0,iy=v|0,fx=u-ix,fy=v-iy;
    for(let c=0;c<3;c++){
     const j=4*(iy*w+ix)+c;
     dst[p*4+c]=mix(mix(base[j],base[j+4],fx),mix(base[j+4*w],base[j+4*w+4],fx),fy);
    }
   }
   ctx.putImageData(data,left,top);
   return dst;
  };
 }
 // Two overlapping cloth tails. Displace only the painted strips, with
 // a soft margin for their moving edges and no motion at the shoulder.
 function prepareCloth(mask){
  const w=540,h=390,left=1131;
  const back=mask('M70 120 Q101 111 117 91 Q161 71 201 109 L256 151 Q330 161 344 114 Q419 58 480 95 L540 134 V208 L501 169 Q414 117 375 166 L339 190 256 184 177 112 Q142 100 115 135Z',3,10);
  const front=mask('M19 113 Q50 98 212 184 Q191 98 152 85 Q210 89 253 149 L313 192 422 232 449 275 540 290V365H407L369 301 333 284 285 300 259 256 206 236 160 211 91 169Z',3,10);
  const data=ctx.getImageData(left,0,w,h),dst=data.data,src=dst.slice();
  const armor=mask('M0 105 L43 137 90 166 Q123 171 154 205 L206 238 262 257 278 291 314 319 334 370 338 400H0Z',3,6);
  const far=new Float32Array(w*h),near=new Float32Array(w*h);
  for(let y=64;y<h;y++)for(let x=30;x<w;x++){
   const k=(y*W+x)*4+3,p=y*w+x;
   // Let the first fold lift near the tie, then build toward both tips.
   const reach=.42*ease((x-30)/118)+.58*ease((x-104)/395);
   const gain=reach*ease((h-3-y)/37)*(1-armor[k]/255);
   near[p]=gain*front[k]/255;
   far[p]=gain*back[k]/255*(1-front[k]/255);
  }
  return t=>{
   for(let x=30;x<w;x++){
    const a=2*Math.PI*t/3-x*.014;
    const f=8.6*Math.sin(a)+1.9*Math.sin(2*a+.4),n=7*Math.sin(a-1.15)+1.55*Math.cos(2*a);
    for(let y=64;y<h;y++){
     const p=y*w+x;
     if(!far[p]&&!near[p])continue;
     const v=y+f*far[p]+n*near[p],j=((v|0)*w+x)*4;
     for(let c=0;c<3;c++)dst[p*4+c]=mix(src[j+c],src[j+4*w+c],v-(v|0));
    }
   }
   ctx.putImageData(data,left,0);
   return dst;
  };
 }
 // Trace the painted outer crescent and the faster wake off the blade.
 function prepareGale(){
  const ctx=wind.getContext('2d');
  // Control points extend past the viewport so no ribbon stops at the blade.
  // Sample in reverse: sweep in low, round the blade and exit up-right.
  const paths=['M780 -275 C-160 190 30 745 623 918 Q1250 1045 1980 780',
   'M840 -260 C-300 320 410 1025 1930 760',
   'M880 -240 C-125 360 535 963 1940 660'];
  for(let i=0;i<10;i++){
   const y=95+i*103;
   paths.push('M810 -310 Q'+(30+i*18)+' '+(y-125)+' 480 '+(y-45)+' Q920 '+(y+50)+' 2010 '+y);
  }
  const curves=paths.map(d=>{
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');
   path.setAttribute('d',d);
   const length=path.getTotalLength();
   const points=Array.from({length:601},(_,i)=>path.getPointAtLength(length*i/600));
   points.reverse();
   return points.map((p,i)=>{
    const a=points[Math.max(0,i-1)],b=points[Math.min(600,i+1)];
    const angle=Math.atan2(b.y-a.y,b.x-a.x);
    return {x:p.x,y:p.y,nx:-Math.sin(angle),ny:Math.cos(angle)};
   });
  });
  const rand=Math.random;
  const streaks=curves.flatMap((curve,k)=>Array.from({length:k>=3?4:k===2?14:22},(_,i)=>({
   curve,ambient:k>=3,phaseOffset:i||k>=3?rand():k/3,period:k>=3?1.3+rand()*.9:i?1.12+rand()*.54:1.24,
   length:i?40+rand()*192:310,width:i?.4+rand()*1.7:4,
   offset:i?(rand()-.5)*158:0,phase:rand()*6,core:i===0&&k<3
  })));
  const particles=Array.from({length:400},(_,i)=>{
   const ambient=i>=260;
   const dust=ambient?i%10===0:i<28,grit=ambient?i%3===0:i>=172;
   const rock=!dust&&(grit||(ambient?i%4===0:i>=28&&i<95));
   const t=rand();
   return {ambient,dust,rock,grit,x:ambient?1250+t*740:1050+t*660,y:ambient?rand()*960+55:740+rand()*204,
    start:rand()*2.4,speed:ambient?1160+rand()*650:720+rand()*700,up:ambient?60+rand()*230:170+rand()*480,
    size:grit?1+rand()*3:dust?45+rand()*98:rock?2+rand()**2*10:1+rand()*3,
    spin:rand()*14-7,life:.78+rand()*.68};
  });
  const haze=ctx.createRadialGradient(0,0,0,0,0,1);
  haze.addColorStop(0,'#c59b60');haze.addColorStop(1,'#98693a00');
  const spark=ctx.createRadialGradient(0,0,0,0,0,1);
  spark.addColorStop(0,'#f6ffcf');spark.addColorStop(.18,'#b8ffdc');spark.addColorStop(1,'#18ff4400');
  function ribbon(s,head,scale,color,alpha){
   const lo=Math.max(0,head-s.length),hi=Math.min(600,head);
   if(lo>=hi)return;
   ctx.beginPath();
   for(const side of [1,-1]){
    for(let j=0;j<=40;j++){
     const i=Math.round(mix(lo,hi,side>0?j/40:1-j/40));
     const p=s.curve[i],u=Math.max(0,Math.min(1,(head-i)/s.length));
     const width=s.width*scale*Math.sin(Math.PI*u)**.72*(1.2-u);
     const d=s.offset*(.32+(600-i)/520)+Math.sin(i*.026+s.phase)*6+side*width;
     ctx.lineTo(p.x+d*p.nx,p.y+d*p.ny);
    }
   }
   ctx.fillStyle=color;ctx.globalAlpha=alpha;ctx.fill();
  }
  return time=>{
   ctx.clearRect(0,0,wind.width,wind.height);
   // Stagger individual loops so the wind never pauses between sweeps.
   ctx.save();
   ctx.globalCompositeOperation='lighter';
   for(const s of streaks){
    const head=((time/s.period+s.phaseOffset)%1)*(600+s.length);
    const a=ease(head/95)*ease((600+s.length-head)/210);
    if(s.ambient){
     ribbon(s,head,.58,'#cbffeb',a*(s.width>4?.09:.22));
     continue;
    }
    if(s.core){
     ribbon(s,head,9,'#42ff89',a*.055);
     ribbon(s,head,4,'#52ff94',a*.14);
     ribbon(s,head,1.7,'#9cffb3',a*.38);
    }
    ribbon(s,head,1,s.core?'#ffffff':'#bbffdc',a*(s.core?.58:.31));
   }
   for(const p of particles){
    const age=(time+p.start)%2.4,u=age/p.life;
    if(u<=0||u>=1)continue;
    const travel=p.x-p.speed*age;
    const bend=Math.max(0,875-travel);
    const turn=Math.max(0,550-travel);
    const x=travel+.001*turn*turn;
    const gravity=p.ambient?55:p.rock?285:120;
    const curve=p.ambient?.00022:.00054;
    const y=p.y-p.up*age+gravity*age*age-curve*bend*bend-.00062*turn*turn;
    const size=p.size*(p.ambient?.7:1);
    ctx.save();ctx.translate(x,y);
    ctx.globalAlpha=ease(u*7)*ease((1-u)*2.8)*(p.ambient?.7:1);
    if(p.rock){
     ctx.globalCompositeOperation='source-over';
     ctx.rotate(age*p.spin);ctx.scale(size,size);
     ctx.fillStyle=p.grit?'#654025':'#231d16';ctx.beginPath();ctx.moveTo(-1,-.3);ctx.lineTo(-.2,-.86);
     ctx.lineTo(.8,-.45);ctx.lineTo(1,.28);ctx.lineTo(.28,.73);ctx.lineTo(-.8,.42);ctx.fill();
     ctx.fillStyle=p.grit?'#c38951':'#886644';ctx.beginPath();ctx.moveTo(-1,-.3);ctx.lineTo(-.05,-.14);ctx.lineTo(.8,-.45);ctx.lineTo(-.2,-.86);ctx.lineTo(-1,-.3);ctx.fill();
     ctx.strokeStyle=p.grit?'#d4a361':'#b1f478';ctx.lineWidth=.1;ctx.beginPath();ctx.moveTo(-1,-.3);ctx.lineTo(-.2,-.86);ctx.lineTo(.8,-.45);ctx.stroke();
    }else{
     ctx.rotate(Math.atan2(2*gravity*age-p.up-(2*curve*bend+.00124*turn)*p.speed,p.speed*(.002*turn-1)));
     ctx.scale(size*(p.dust?1.55:6),size*(p.dust?.56:1.6));
     if(p.dust)ctx.globalAlpha*=.18;
     ctx.fillStyle=p.dust?haze:spark;ctx.fillRect(-1,-1,2,2);
    }
    ctx.restore();
   }
   ctx.restore();
  };
 }
 function prepare(){
  canvas.width=scene.naturalWidth;canvas.height=scene.naturalHeight;
  ctx.drawImage(scene,0,0);

  const tmp=document.createElement('canvas');tmp.width=W;tmp.height=H;
  const g=tmp.getContext('2d',{willReadFrequently:true});
  function mask(path,blur,pad=0){
   g.clearRect(0,0,W,H);g.save();g.filter='blur('+blur+'px)';
   const shape=new Path2D(path);g.fill(shape);
   if(pad){g.lineWidth=pad;g.stroke(shape)}
   g.restore();return g.getImageData(0,0,W,H).data;
  }
  const gale=prepareGale();
  const drawBelt=prepareBelt(breath,mask),drawCloth=prepareCloth(mask);
  const outline=mask(torso,1), skull=mask(face,6,22), fixed=mask(hand,5);
  const tagMasks=tags.map(t=>mask(t.path,5,17));
  const pixels=ctx.getImageData(X,0,W,H), out=pixels.data, src=out.slice();
  const plate=src.slice();
  // Reveal a narrow strip of lake or scarf beneath the lifted outer pendant.
  for(let y=397;y<452;y++)for(let x=110;x<167;x++){
   const edge=432+(x-116)*.28;
   const n=(y*W+x)*4;
   const sample=x<139?((y+9)*W+102+Math.floor((x-110)*.32))*4:((y+17)*W+x+9)*4;
   const weight=ease((y-edge+23)/4)*ease((x+0.45*(y-432)-112)/3)*ease((edge+6-y)/5)*ease((x-110)/5)*ease((166-x)/6);
   for(let c=0;c<3;c++)plate[n+c]=mix(src[n+c],src[sample+c],weight);
  }
  // Precompute the deformation field once. Outside the moving silhouette
  // pixels always come from the untouched still, never a previous frame.
  // Trace the top of the waist chain, buckle and gold rim in crop coordinates.
  const rim=[[0,450],[135,450],[146,458],[159,479],[188,485],[244,495],
   [249,504],[303,513],[362,524],[385,527],[420,520],[453,509],[476,492],[W,477]];
  const waist=new Float32Array(W);
  for(let i=1;i<rim.length;i++){
   const [x0,y0]=rim[i-1], [x1,y1]=rim[i];
   for(let x=x0;x<x1;x++)waist[x]=mix(y0,y1,(x-x0)/(x1-x0));
  }
  const fields=new Float32Array(W*H*7);
  for(let y=90;y<H;y++)for(let x=75;x<W;x++){
   const p=y*W+x,k=p*7,n=p*4+3;
   if(y>=waist[x])continue;
   if(!outline[n] && (x<90||y<99||x>716))continue;
   const arm=1-ease((x-435)/120)*ease((y-325)/108);
   const trunk=arm*ease((y-97)/108)*(1-fixed[n]/255);
   const shoulder=ease((x-365)/130);
   let dx=trunk*Math.max(-7,Math.min(10,(x-310)*.039));
   const chest=ease((y-280)/65)*(1-ease((y-395)/57))*(1-shoulder);
   const abdomen=ease((y-411)/65)*ease((x-155)/65)*ease((485-x)/70);
   let dy=-trunk*(21+6*shoulder-2.1*chest+4*abdomen);
   // Fade the abdomen first. The plates move rigidly down to their tips.
   const falloff=ease((waist[x]-y)/(84-13*abdomen));
   dx*=falloff;dy*=falloff;
   let head=skull[n]/255;
   for(let i=0;i<2;i++){
    const m=tagMasks[i][n]/255,t=tags[i];
    dx=mix(dx,i?0:-4,m);dy=mix(dy,i?-19:-16,m);head*=1-m;
    fields[k+3+i*2]=m*(y-t.y);
    fields[k+4+i*2]=m*(t.x-x);
   }
   fields[k]=dx*(1-head);fields[k+1]=dy*(1-head);fields[k+2]=head;

  }
  function breath(t){
   const phase=(t+30)%3/3;
   return (1-Math.cos(Math.PI*(phase<.34?phase/.34:(1-phase)/.66)))/3;
  }
  return time=>{
   const lower=drawBelt(time),cloth=drawCloth(time);
   for(let y=90;y<390;y++){
    pixels.data.set(cloth.subarray(y*540*4,(y*540+394)*4),(y*W+331)*4);
   }
   const b=breath(time),reveal=ease(b*6),h=breath(time-.075),a=2*Math.PI*time/3;
   const l=.032*Math.sin(a-.7)+.009*Math.sin(2*a),r=-.04*Math.sin(a-1.1)-.012*Math.sin(2*a);
   for(let y=90;y<557;y++)for(let x=75;x<725;x++){
    const p=y*W+x,k=p*7,n=p*4;
    if(!fields[k+1] && !fields[k+2] && !fields[k+3] && !fields[k+5])continue;
    const u=x-fields[k]*b+4*h*fields[k+2]-l*fields[k+3]-r*fields[k+5];
    const v=y-fields[k+1]*b+17*h*fields[k+2]-l*fields[k+4]-r*fields[k+6];
    const ix=u|0,iy=v|0,j=(iy*W+ix)*4,fx=u-ix,fy=v-iy;
    const alpha=mix(mix(outline[j+3],outline[j+7],fx),mix(outline[j+W*4+3],outline[j+W*4+7],fx),fy)/255;
    for(let c=0;c<3;c++){
     const q=j+c;
     const behind=x>=331&&y<390?out[n+c]:mix(src[n+c],plate[n+c],reveal);
     out[n+c]=mix(behind,mix(mix(src[q],src[q+4],fx),mix(src[q+W*4],src[q+W*4+4],fx),fy),alpha);
    }
   }
   // Composite both fields along the traced rim, with no rectangular seam.
   for(let y=430;y<557;y++)for(let x=75;x<520;x++){
    if(y<waist[x])continue;
    const srcIndex=((y-430)*620+x+100)*4,dest=(y*W+x)*4;
    for(let c=0;c<3;c++)out[dest+c]=lower[srcIndex+c];
   }
   ctx.putImageData(pixels,X,0,75,90,650,467);
   gale(time);
  };
 }
 function draw(now){
  frame=requestAnimationFrame(draw);
  if(now-last<32)return;
  last=now;
  render((now-started)/1000);
  canvas.classList.add('ready');
 }
 function sync(){
  const active=document.body.dataset.id==='2'&&!reduced.matches;
  wind.hidden=!active;
  if(!active)canvas.classList.remove('ready');
  if(!active||!visible||document.hidden||dialog.open||!scene.complete||!scene.naturalWidth){
   cancelAnimationFrame(frame);frame=0;return;
  }
  if(!render)render=prepare();
  if(!frame){started=performance.now();frame=requestAnimationFrame(draw)}
 }
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(hero);
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-id']});
 new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
 scene.addEventListener('load',sync);
 document.addEventListener('visibilitychange',sync);
 reduced.addEventListener('change',sync);
})();
