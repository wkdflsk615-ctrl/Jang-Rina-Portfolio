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
  let sky, mask, cloudsOnly, leaves, canopy, mist;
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
      [392,263,17,9],[337,283,19,17],[225,288,27,20],[459,360,19,23],[496,349,17,18],
      [760,374,30,29],[843,349,22,21],[170,370,17,22],[207,372,20,14],[55,291,33,48],[91,270,13,19]];
    for(let i=0;i<data.length;i+=4) {
      const x=i/4%2000/2, y=Math.floor(i/8000)/2;
      const green=clamp((data[i+1]-data[i]*.94)/4)*clamp((data[i+1]-data[i+2]-5)/8);
      let alpha=0;
      if(green && y>175) for(const [cx,cy,w,h] of patches) {
        if(Math.abs(x-cx)>w || Math.abs(y-cy)>h) continue;
        const d=((x-cx)/w)**2+((y-cy)/h)**2;
        alpha=Math.max(alpha,clamp((1-d)*3));
      }
      data[i+3]=255*green*alpha;
    }
    leaves.putImageData(pixels,0,0);
    canopy=layer(400);
    // A seamless strip of lit mist, independent of the mountain silhouettes.
    mist=layer(80);
    for(let i=0;i<120;i++){
      const x=(i*137)%360, y=38+13*sin(i*17), r=12+12*(1+cos(i*7));
      for(const offset of [-360,0,360,720]){
        mist.save();
        mist.translate(x+offset,y);
        mist.scale(r,r*.34);
        const g=mist.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,'rgba(255,231,207,.25)');
        g.addColorStop(1,'rgba(255,231,207,0)');
        mist.fillStyle=g;
        mist.fillRect(-1,-1,2,2);
        mist.restore();
      }
    }
  }
  function clouds(t) {
    sky.clearRect(0,0,1000,210);
    // Crossfade two drifting samples at their zero-opacity points.
    const p=t/9%1;
    sky.drawImage(cloudsOnly.canvas,36*p,0,1000,210);
    sky.globalAlpha=(1-cos(2*PI*p))/2;
    sky.drawImage(cloudsOnly.canvas,36*(p-1),0,1000,210);
    sky.globalAlpha=1;
    sky.globalCompositeOperation='destination-in';
    sky.drawImage(mask.canvas,0,0,1000,210);
    sky.globalCompositeOperation='source-over';
    ctx.drawImage(sky.canvas,0,0,1000,210);
  }
  const banks=[[175,181,134,28,6],[230,159,80,20,4],[105,201,96,19,7]];
  function mountainMist(t){
    for(const [x,y,w,h,speed] of banks){
      sky.clearRect(0,0,360,80);
      sky.drawImage(mist.canvas,2*(360-(t*speed)%360),0,720,160,0,0,360,80);
      sky.globalCompositeOperation='destination-in';
      sky.save();
      sky.translate(180,40);
      sky.scale(180,40);
      const fade=sky.createRadialGradient(0,0,0,0,0,1);
      fade.addColorStop(0,'black');
      fade.addColorStop(1,'transparent');
      sky.fillStyle=fade;
      sky.fillRect(-1,-1,2,2);
      sky.restore();
      sky.globalCompositeOperation='source-over';
      ctx.drawImage(sky.canvas,0,0,720,160,x-w,y-h,2*w,2*h);
    }
  }
  const braziers=[[467.5,181.5,1],[485.4,181.5,1.2],[532.4,180.5,.65],[551,181,.55],
    [477.6,195.5,.65],[497,263,1],[513,261,.85],[648,267,.9],[679,270,1]];
  function flames(t){
    for(const [x,y,size] of braziers){
      const phase=t*13+x, flicker=sin(phase)+.55*sin(phase*2.37);
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(size,size);
      const glow=ctx.createRadialGradient(0,0,0,0,0,7+flicker);
      glow.addColorStop(0,'rgba(255,161,46,'+(.65+.16*flicker)+')');
      glow.addColorStop(1,'rgba(255,76,0,0)');
      ctx.fillStyle=glow;
      ctx.fillRect(-9,-9,18,18);
      ctx.fillStyle='#ffb133';
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.quadraticCurveTo(-2,-1,1.2*sin(phase*.7),-3.5-flicker);
      ctx.quadraticCurveTo(1.8,-1,0,0);
      ctx.fill();
      ctx.fillStyle='#fff3ae';
      ctx.fillRect(-.45,-1.6,.9,1.6);
      ctx.restore();
    }
  }
  const light = layer(356);
  // Keep the full disc inside the cover crop, including the hero's 5vw offset.
  let sunX=420, sunY=44;
  new ResizeObserver(([entry])=>{
    const {width,height}=entry.contentRect;
    if(!width || !height) return;
    const scale=Math.max(width/1000,height/400);
    sunX=Math.max(420,(1000-width/scale)*.52 + width*.05/scale + 24);
    sunY=Math.max(44,(400-height/scale)*.30 + 24);
  }).observe(ctx.canvas);
  function sunlight(t, ctx) {
    ctx.clearRect(0,0,1000,356);
    ctx.save();
    ctx.translate(sunX,sunY);
    ctx.globalCompositeOperation='lighter';
    // One continuous wash passes over the stationary rays.
    const phase = clamp((t % 8) / 4.8);
    const flash = sin(PI * phase) ** 2;
    const radius = 245;
    const glow = ctx.createRadialGradient(0,0,0,0,0,radius);
    glow.addColorStop(0,'#fffef2');
    glow.addColorStop(.065,'#fff2bced');
    glow.addColorStop(.16,'#ffde8998');
    glow.addColorStop(.48,'#ffc46640');
    glow.addColorStop(1,'#ffbd6400');
    ctx.globalAlpha = .68 + .05*sin(t*1.3) + .26*flash;
    ctx.fillStyle = glow;
    ctx.fillRect(-radius,-radius,2*radius,2*radius);

    const disc = ctx.createRadialGradient(0,0,5,0,0,17);
    disc.addColorStop(0,'#fffef5');
    disc.addColorStop(1,'#fff8ca00');
    ctx.globalAlpha = .65;
    ctx.fillStyle = disc;
    ctx.fillRect(-17,-17,34,34);

    ctx.scale(1.9,1.75);
    const shafts = [[-115,80,16],[-76,127,9],[-32,114,19],
                    [8,147,11],[38,105,6],[85,102,18],[125,54,10]];
    for(const [x,y,width] of shafts) {
      ctx.save();
      ctx.transform(width,0,x,y,0,0);
      const beam = ctx.createRadialGradient(0,.5,0,0,.5,.5);
      beam.addColorStop(0,'#fffadf');
      beam.addColorStop(.4,'#ffe6aa98');
      beam.addColorStop(1,'#ffcf6800');
      ctx.globalAlpha = .10 + .04*flash;
      ctx.fillStyle = beam;
      ctx.fillRect(-1,0,2,1);
      ctx.restore();
    }
    // Feather both edges so the light never steps from one ray to the next.
    const center = -105 + 210*phase;
    ctx.transform(70,0,center,158,0,0);
    const wash = ctx.createRadialGradient(0,.46,0,0,.46,.54);
    wash.addColorStop(0,'#fff9d9');
    wash.addColorStop(.55,'#ffe9a776');
    wash.addColorStop(1,'#ffcf6800');
    ctx.fillStyle = wash;
    ctx.globalAlpha = .36*flash;
    ctx.fillRect(-1,0,2,1);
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
    mountainMist(time);
    flames(time);
    sunlight(time,light);
    ctx.globalCompositeOperation='screen';
    ctx.drawImage(light.canvas,0,0,1000,356);
    ctx.globalCompositeOperation='source-over';
    flock(time+9,178,456,62,5,1);
    flock(time*.78+6,807,582,76,4,.78);
    canopy.clearRect(0,0,1000,400);
    for(let y=176;y<400;y+=2) {
      const sway=(1.55+.42*sin(time*1.4))*sin(time*2.7+y*.065)+.48*sin(time*4.6+y*.11);
      canopy.drawImage(leaves.canvas,0,y*2,2000,4,sway,y,1000,2);
    }
    // Clip again after displacement to protect the walls bordering the trees.
    canopy.globalCompositeOperation='destination-in';
    canopy.drawImage(leaves.canvas,0,0,1000,400);
    canopy.globalCompositeOperation='source-over';
    ctx.drawImage(canopy.canvas,0,0,1000,400);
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
