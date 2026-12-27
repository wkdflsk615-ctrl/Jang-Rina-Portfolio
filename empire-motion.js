// Coordinates follow the 1000 × 400 palace composition, before the responsive crop.
(() => {
  const photo = document.querySelector('#scene');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function layer(height) {
    const canvas = document.createElement('canvas');
    canvas.width = 2000;
    canvas.height = height * 2;
    const context = canvas.getContext('2d');
    context.scale(2, 2);
    return context;
  }
  const ctx = layer(400);
  ctx.canvas.className = 'empire-motion';
  ctx.canvas.setAttribute('aria-hidden', 'true');
  photo.after(ctx.canvas);
  const {sin, cos, PI} = Math;
  const clamp = v => Math.min(1, Math.max(0, v));
  let sky, mask, leaves;
  function prepare() {
    sky = layer(210);
    mask = layer(210);
    // Separate the two cloud banks at the spire, above the mountain ridges.
    const silhouette = new Path2D(
      'M0 0H504L502 19Q488 25 488 47Q445 55 432 108L418 102L403 117L402 162L383 162L381 106L373 99L364 110L363 162L339 166L306 182L273 167L205 134L116 194L62 168L0 198Z '+
      'M512 0H1000V145L961 140L954 119L946 140L873 159L868 128L849 128L845 173L775 136L693 190L686 165L638 166L621 146L607 121L588 125Q574 57 529 46L527 26L514 17Z');
    mask.filter = 'blur(5px)';
    mask.fill(silhouette);
    // Small independent crowns and trailing vines. Exclude warm masonry by hue.
    leaves = layer(400);
    leaves.drawImage(photo, 0, 0, 1000, 400);
    const pixels = leaves.getImageData(0, 0, 2000, 800);
    const data = pixels.data;
    const patches = [[190,230,21,20],[273,219,12,15],[307,240,22,16],
      [391,221,34,11],[415,222,16,14],[507,191,10,12],[539,232,34,12],
      [392,263,17,9],[337,283,19,17],[225,288,27,20],[481,357,45,31],
      [760,374,30,29],[843,349,22,21],[160,370,65,27],[92,286,82,55]];
    for(let i=0;i<data.length;i+=4) {
      const x=i/4%2000/2, y=Math.floor(i/8000)/2;
      const green=clamp((data[i+1]-data[i]*.84-1)/8)*clamp((data[i+1]-data[i+2]-4)/10);
      let alpha=0;
      if(green && y>175) for(const [cx,cy,w,h] of patches) {
        if(Math.abs(x-cx)>w || Math.abs(y-cy)>h) continue;
        const d=((x-cx)/w)**2+((y-cy)/h)**2;
        alpha=Math.max(alpha,clamp((1-d)*3));
      }
      data[i+3]=255*green*alpha;
    }
    leaves.putImageData(pixels,0,0);
  }
  function clouds(t) {
    sky.clearRect(0,0,1000,210);
    // Crossfade two drifting samples at their zero-opacity points.
    const p=t/26%1;
    sky.drawImage(photo,36*p-36,0,1072,400);
    sky.globalAlpha=(1-cos(2*PI*p))/2;
    sky.drawImage(photo,36*(p-1)-36,0,1072,400);
    sky.globalAlpha=1;
    sky.globalCompositeOperation='destination-in';
    sky.drawImage(mask.canvas,0,0,1000,210);
    sky.globalCompositeOperation='source-over';
    ctx.drawImage(sky.canvas,0,0,1000,210);
  }
  function sunlight(t) {
    ctx.save();
    ctx.translate(420,36);
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=.68+.07*sin(t*1.4)+.05*sin(t*2.3);
    const glow=ctx.createRadialGradient(0,0,0,0,0,156);
    glow.addColorStop(0,'#ffffeaff');
    glow.addColorStop(.045,'#fffacd98');
    glow.addColorStop(.18,'#ffda8466');
    glow.addColorStop(.52,'#ffc36628');
    glow.addColorStop(1,'#ffb44900');
    ctx.fillStyle=glow;
    ctx.fillRect(-156,-156,312,312);
    const beam=ctx.createLinearGradient(0,0,0,290);
    beam.addColorStop(0,'#fff5bd40');
    beam.addColorStop(1,'#ffd57900');
    ctx.fillStyle=beam;
    for(let i=0;i<36;i++) {
      ctx.save();
      ctx.rotate(-.79+i*.059+.018*sin(t*.47+i*.1));
      ctx.globalAlpha*=.16+.35*(1+sin(i*19+t*.6))/2;
      const w=1+9*(1+cos(7.7*i));
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-w,290);ctx.lineTo(w,290);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  function flock(t,start,end,y,count,size) {
    const p=t%15/15;
    for(let i=0;i<count;i++) {
      const phase=t*(9+i*.61)+i*4;
      const wing=sin(phase)*(.55+.45*cos(t*1.6+i));
      const x=start+(end-start)*p-i*8*Math.sign(end-start);
      const h=y+sin(p*PI*2)*10+(i%2?1:-1)*i*3+sin(t*1.8+i)*2;
      ctx.save();
      ctx.translate(x,h);
      ctx.rotate(.17*sin(t*1.2+i));
      ctx.scale(size*(1-.07*i),size*(1-.07*i));
      ctx.globalAlpha=.85*clamp(Math.min(p,1-p)*9);
      ctx.fillStyle='#352723';
      ctx.beginPath();
      ctx.moveTo(-3,-2*wing);
      ctx.quadraticCurveTo(-1.3,-1.2-wing,0,-.23);
      ctx.quadraticCurveTo(1.3,-1.2-wing,3,-2*wing);
      ctx.quadraticCurveTo(1.3,-.5-wing,0,.65);
      ctx.quadraticCurveTo(-1.3,-.5-wing,-3,-2*wing);
      ctx.fill();
      ctx.restore();
    }
  }
  let frame=0,last=0,time=0,visible=false;
  function draw(now) {
    frame=requestAnimationFrame(draw);
    if(now-last<32) return;
    time+=Math.min(.07,(now-last)/1000);
    last=now;
    ctx.clearRect(0,0,1000,400);
    clouds(time);
    sunlight(time);
    flock(time+9,178,456,62,5,1);
    flock(time*.78+6,807,582,76,4,.78);
    for(let y=176;y<400;y+=2) {
      const sway=.73*sin(time*2.7+y*.096)+.29*sin(time*4.6+y*.18);
      ctx.drawImage(leaves.canvas,0,y*2,2000,4,sway,y,1000,2);
    }
  }
  function sync() {
    cancelAnimationFrame(frame);
    ctx.clearRect(0,0,1000,400);
    if(!visible || document.hidden || reduced.matches || document.body.dataset.id!=='3' ||
       !photo.complete || !photo.naturalWidth || !photo.currentSrc.endsWith('/empire-dome.png')) return;
    if(!sky) prepare();
    frame=requestAnimationFrame(draw);
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(photo.parentElement);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-id']});
  photo.addEventListener('load',sync);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
})();
