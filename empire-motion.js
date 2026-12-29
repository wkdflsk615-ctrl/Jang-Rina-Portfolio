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
  let sky, mask, cloudsOnly, foliage, mist;
  function prepare() {
    sky = layer(240);
    mask = layer(210);
    // Cut out the sky before translation. Apply the same matte again at
    // the destination so neither side of the skyline can cross the other.
    // Trace the skyline in 800 x 320 reference coordinates, including the spire.
    const skyArea=new Path2D(
      'M-2 -2H404V5L401 16Q390 24 391 37Q357 45 348 83L343 88L338 82L331 90L323 100V131H306V94L300 81L292 94V128L287 141L278 135L270 143L253 142L242 161L230 158L210 126L192 129L164 108L140 125L107 159L91 158L65 147L55 136L45 135L35 151L0 169Z '+
      'M409 -2H802V120L785 117L767 112L762 98L756 113L727 124L710 126L701 142H695L693 106L686 102L678 107V149L652 139L638 121L628 121L618 109L608 124L592 127L578 140L553 164L550 136H542L539 152L530 135L522 131L509 140L505 154H501L497 119L488 104L480 99L472 102L465 82Q455 48 422 37Q423 24 412 15Z');
    mask.save();
    mask.scale(1.25,1.25);
    mask.fill(skyArea);
    mask.restore();
    cloudsOnly = layer(210);
    cloudsOnly.drawImage(photo,0,0,1000,400);
    cloudsOnly.globalCompositeOperation = 'destination-in';
    cloudsOnly.filter="blur(14px)";
    cloudsOnly.drawImage(mask.canvas,0,0,1000,210);
    cloudsOnly.filter="none";
    const feather=layer(210);
    feather.drawImage(mask.canvas,0,0,1000,210);
    feather.globalCompositeOperation="destination-out";
    feather.filter="blur(9px)";
    feather.scale(1.25,1.25);
    feather.lineWidth=13;
    feather.stroke(skyArea);
    cloudsOnly.drawImage(feather.canvas,0,0,1000,210);
    // Small independent crowns and trailing vines. Exclude warm masonry by hue.
    const leaves = layer(400);
    leaves.drawImage(photo, 0, 0, 1000, 400);
    const patches = [[190,230,21,20],[273,219,12,15],[307,240,22,16],
      [391,221,34,11],[415,222,16,14],[507,191,10,12],[539,232,34,12],
      [392,263,17,9],[337,283,19,17],[225,288,27,20],[456,360,15,23],[501,349,15,18],
      [760,374,30,29],[843,349,22,21],[170,370,17,22],[207,372,20,14],[55,291,33,48],[91,270,13,19]];
    // Extract only foliage pixels. Never sample the architecture during motion.
    foliage=patches.map(([x,y,w,h])=>{
      const sprite=document.createElement('canvas');
      sprite.width=4*w;
      sprite.height=4*h;
      const brush=sprite.getContext('2d');
      const crop=leaves.getImageData(2*(x-w),2*(y-h),sprite.width,sprite.height);
      const rgba=crop.data;
      for(let i=0;i<rgba.length;i+=4){
        const u=(i/4%sprite.width)/(2*w)-1;
        const v=Math.floor(i/4/sprite.width)/(2*h)-1;
        const green=clamp((rgba[i+1]-.91*rgba[i])/4)*clamp((rgba[i+1]-rgba[i+2]-4)/8);
        rgba[i+3]=255*green*clamp((1-u*u-v*v)*4);
      }
      brush.putImageData(crop,0,0);
      return {sprite,x,y,w,h};
    });
    // Tile a translucent, multi-scale cloud bank over the mountain air only.
    mist=layer(80);
    let seed=813;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let i=0;i<240;i++){
      const x=rand()*360,y=37+10*sin(x*.055)+rand()*22-11;
      const r=4+rand()**2*31;
      for(const offset of [-360,0,360,720]){
        mist.save();
        mist.translate(x+offset,y);
        mist.scale(r,r*.52);
        const g=mist.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,'rgba(255,234,208,.32)');
        g.addColorStop(1,'rgba(255,234,208,0)');
        mist.fillStyle=g;
        mist.fillRect(-1,-1,2,2);
        mist.restore();
      }
    }
  }
  function clouds(t) {
    sky.clearRect(0,0,1000,240);
    // Blend complementary samples so neither jumps at the loop boundary.
    const p=t/10%1;
    sky.globalCompositeOperation='lighter';
    sky.globalAlpha=cos(PI*p/2)**2;
    sky.drawImage(cloudsOnly.canvas,62*p,0,1000,210);
    sky.globalAlpha=sin(PI*p/2)**2;
    sky.drawImage(cloudsOnly.canvas,62*(p-1),0,1000,210);
    sky.globalAlpha=1;
    sky.globalCompositeOperation='source-over';
    // Keep a moving layer visible right up to both sides of the dome.
    drift(194,112,206,53,10,t,.25);
    drift(700,133,193,51,9,t,.3);
    sky.globalCompositeOperation='destination-in';
    sky.drawImage(mask.canvas,0,0,1000,210);
    sky.globalCompositeOperation='source-over';
    ctx.drawImage(sky.canvas,0,0,1000,240);
  }
  const bank=layer(80);
  function drift(x,y,w,h,speed,t,opacity){
    bank.clearRect(0,0,360,80);
    bank.drawImage(mist.canvas,2*(360-(t*speed)%360),0,720,160,0,0,360,80);
    bank.save();
    bank.globalCompositeOperation='destination-in';
    bank.translate(180,40);
    bank.scale(180,40);
    const fade=bank.createRadialGradient(0,0,0,0,0,1);
    fade.addColorStop(.28,'black');
    fade.addColorStop(1,'transparent');
    bank.fillStyle=fade;
    bank.fillRect(-1,-1,2,2);
    bank.restore();
    sky.globalAlpha=opacity;
    sky.drawImage(bank.canvas,0,0,720,160,x-w,y-h,2*w,2*h);
    sky.globalAlpha=1;
  }
  const valley=new Path2D('M0 142H302V210L272 204L258 185L241 186L221 204L193 210L184 216L160 205L146 180L130 201L104 215L78 229L0 239Z');
  function mountainMist(t){
    sky.clearRect(0,0,1000,240);
    sky.save();
    sky.clip(valley);
    drift(174,181,148,33,18,t,.58);
    drift(226,163,87,25,12,t,.42);
    drift(105,198,98,21,22,t,.48);
    sky.restore();
    ctx.drawImage(sky.canvas,0,0,1000,240);
  }
  const braziers=[[467.5,181.5,1],[485.4,181.5,1.2],[532.4,180.5,.65],[551,181,.55],
    [477.6,195.5,.65],[497,263,1],[513,261,.85],[648,267,.9],[679,270,1]];
  function flames(t){
    for(const [x,y,size] of braziers){
      const phase=t*5+x, flicker=.55*sin(phase)+.2*sin(phase*2.37);
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(size,size);
      ctx.globalAlpha=.24+.04*flicker;
      ctx.fillStyle='#ffb133';
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.quadraticCurveTo(-2,-1,1.55*sin(phase*.7),-3.5-1.2*flicker);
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
    // Anchor each crown at its base and let gusts travel across the hillside.
    for(const {sprite,x,y,w,h} of foliage){
      const phase=time*2.35-x*.025+y*.014;
      const gust=.82+.18*sin(time*1.3-x*.012);
      const tip=Math.min(6.56,w*.3463)*gust*(sin(phase)+.22*sin(phase*2.4+y));
      ctx.save();
      ctx.translate(x,y+h);
      ctx.transform(1,.016*sin(phase+.7),-tip/(2*h),1,0,0);
      ctx.drawImage(sprite,-w,-2*h,2*w,2*h);
      ctx.restore();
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
