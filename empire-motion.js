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
  let sky, mask, cloudsOnly, leaves;
  function prepare() {
    sky = layer(210);
    mask = layer(210);
    // Cut out the sky before translation. Apply the same matte again at
    // the destination so neither side of the skyline can cross the other.
    const skyArea = new Path2D(
      'M0 -20H487V36Q442 48 424 95L357 92V148L298 162L205 122L112 175L62 155L0 181Z '+
      'M532 -20H1000V108L826 116L775 121L693 155L628 145L599 107Q581 52 532 36Z');
    const soft = layer(210);
    soft.filter = 'blur(18px)';
    soft.fill(skyArea);
    mask.drawImage(soft.canvas,0,0,1000,210);
    mask.globalCompositeOperation = 'destination-in';
    mask.drawImage(soft.canvas,0,0,1000,210);
    mask.globalCompositeOperation = 'destination-in';
    mask.fill(skyArea);
    cloudsOnly = layer(210);
    cloudsOnly.drawImage(photo,0,0,1000,400);
    cloudsOnly.globalCompositeOperation = 'destination-in';
    cloudsOnly.drawImage(mask.canvas,0,0,1000,210);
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
      const green=clamp((data[i+1]-data[i]*.84)/5)*clamp((data[i+1]-data[i+2]-5)/8);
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
    sky.drawImage(cloudsOnly.canvas,36*p,0,1000,210);
    sky.globalAlpha=(1-cos(2*PI*p))/2;
    sky.drawImage(cloudsOnly.canvas,36*(p-1),0,1000,210);
    sky.globalAlpha=1;
    sky.globalCompositeOperation='destination-in';
    sky.drawImage(mask.canvas,0,0,1000,210);
    sky.globalCompositeOperation='source-over';
    ctx.drawImage(sky.canvas,0,0,1000,210);
  }
  const light = layer(356);
  function sunlight(t, ctx) {
    ctx.clearRect(0,0,1000,356);
    ctx.save();
    ctx.translate(420,36);
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=.85+.07*sin(t*1.4)+.05*sin(t*2.3);
    const glow=ctx.createRadialGradient(0,0,0,0,0,156);
    glow.addColorStop(0,'#ffffeaff');
    glow.addColorStop(.045,'#fffacddd');
    glow.addColorStop(.18,'#ffda8480');
    glow.addColorStop(.52,'#ffc36628');
    glow.addColorStop(1,'#ffb44900');
    ctx.fillStyle=glow;
    ctx.fillRect(-156,-156,312,312);
    const flash = Math.pow(.5+.5*cos(2.25*t+.45*sin(t)),12);
    const beam = ctx.createLinearGradient(0,0,0,1);
    beam.addColorStop(0,'#fffce7');
    beam.addColorStop(.32,'#ffe596ad');
    beam.addColorStop(1,'#ffcf6800');
    ctx.fillStyle=beam;
    // Rotate the shafts as a group, with independent glints on narrow rays.
    ctx.rotate(t*.21);
    for(let i=0;i<44;i++) {
      const fine = i%2===0;
      const glint = Math.pow(.5+.5*sin(t*3.6+i*7.2),6);
      const length = (fine?174:235)*(1+.27*sin(i*13.7)+.19*flash);
      ctx.save();
      ctx.rotate(i*PI/22+.037*sin(i*7));
      ctx.scale((fine?1.4:12)*(1+.47*cos(i*9)),length);
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.lineTo(-1,1);
      ctx.lineTo(1,1);
      ctx.closePath();
      ctx.globalAlpha= (fine?.46:.14)*(.8+glint+.65*flash);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle='#fffdeb';
    ctx.globalAlpha=.9;
    ctx.beginPath();
    ctx.arc(0,0,4+flash*1.6,0,2*PI);
    ctx.fill();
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
    sunlight(time,light);
    ctx.globalCompositeOperation='screen';
    ctx.drawImage(light.canvas,0,0,1000,356);
    ctx.globalCompositeOperation='source-over';
    flock(time+9,178,456,62,5,1);
    flock(time*.78+6,807,582,76,4,.78);
    for(let y=176;y<400;y+=2) {
      const sway=(1.55+.42*sin(time*1.4))*sin(time*2.7+y*.065)+.48*sin(time*4.6+y*.11);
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
