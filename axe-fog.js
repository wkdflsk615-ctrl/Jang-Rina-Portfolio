(()=>{
 const canvas=document.getElementById('axeFog');
 const ctx=canvas.getContext('2d');
 // Keep the smoke and silhouette in the portrait's original coordinates.
 ctx.scale(canvas.width/1671,canvas.height/941);
 const orc=new Path2D('M106 537L133 505 225 537 Q230 486 267 435 L329 350 Q300 237 437 216 L522 155 Q559 113 634 139 L711 157 Q910 163 909 318 L996 403 Q1083 511 995 602 L951 632 888 615 965 788 668 852 533 848 Q245 990 153 692 L161 598 213 647 228 603 107 571Z');
 // Build soft, irregular wisps once, with multiple scales of noise.
 function cloud(){
  const tile=document.createElement('canvas');
  tile.width=tile.height=160;
  const c=tile.getContext('2d'), data=c.createImageData(160,160);
  const field=Float32Array.from({length:4096},()=>Math.random()-.5);
  const at=(x,y)=>field[(x&63)+64*(y&63)];
  const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t);
  function noise(x,y){
   const i=Math.floor(x),j=Math.floor(y);
   return mix(mix(at(i,j),at(i+1,j),x-i),mix(at(i,j+1),at(i+1,j+1),x-i),y-j);
  }
  for(let i=0;i<25600;i++){
   const x=i%160/80-1,y=Math.floor(i/160)/80-1;
   const u=x+.32*noise(x*3,y*3),v=y+.36*noise(y*4,x*4);
   let density=.31;
   for(let f=3;f<=48;f*=2) density+=noise(u*f,v*f)*Math.pow(3/f,.7);
   data.data.set([255,255,255,255*density*Math.max(0,1-x*x-y*y)**2],4*i);
  }
  c.putImageData(data,0,0);
  return tile;
 }
 let clouds;
 const mask=canvas.cloneNode();
 const m=mask.getContext('2d');
 m.setTransform(ctx.getTransform());
 m.filter='blur(18px)';
 m.globalAlpha=.42;
 m.fill(orc);
 m.globalAlpha=1;
 m.beginPath();
 m.ellipse(628,218,123,141,0,0,Math.PI*2);
 m.fill();
 // Split at the feet, curl around the axe and fist, then disperse at the shoulders.
 const streams=[
  [[596,921],[430,814],[210,763],[265,589],[194,451],[343,323],[201,190]],
  [[596,921],[746,762],[923,726],[867,571],[1042,450],[910,334],[1044,137]]
 ];
 function render(time){
  ctx.clearRect(0,0,1671,941);
  streams.forEach((points,side)=>{
   for(let i=0;i<34;i++){
    const t=(time/(13+side*2+i%5)+i/34)%1;
    const k=t*6,j=Math.floor(k),a=k-j;
    const [x,y]=points[j].map((p,n)=>p+(points[j+1][n]-p)*a);
    const phase=i*13.4+time*.65;
    ctx.save();
    ctx.translate(x+48*Math.sin(phase),y+32*Math.cos(phase*.81));
    ctx.rotate(Math.sin(phase*.52)+side*1.8);
    ctx.globalAlpha=.27*Math.sin(Math.PI*t)**.6;
    const w=330+120*t+50*Math.cos(phase);
    ctx.drawImage(clouds[i%5],-w/2,-115,w,230);
    ctx.restore();
   }
  });
  ctx.save();
  ctx.globalCompositeOperation='destination-out';
  ctx.drawImage(mask,0,0,1671,941);
  ctx.restore();
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let timer,visible=false;
 function update(){
  clearInterval(timer);
  if(!visible||document.hidden)return;
  clouds??=Array.from({length:5},cloud);
  const draw=()=>render(performance.now()/1000);
  draw();
  if(!reduced.matches)timer=setInterval(draw,50);
 }
 const observer=new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  update();
 });
 observer.observe(canvas);
 document.addEventListener('visibilitychange',update);
 reduced.addEventListener('change',update);
})();
