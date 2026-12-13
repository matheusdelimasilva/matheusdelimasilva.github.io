// Cloud speed is in artwork pixels per second. Other speeds are multipliers.
const motion = {
  rotationSeconds: 20,
  cloudSpeed: 7,
  waterSpeed: 1,
  starSpeed: 1,
  steamSpeed: .48,
  breathingSpeed: 1
};

(() => {
  const canvas = document.querySelector('#weather');
  const ctx = canvas.getContext('2d');
  const plate = document.querySelector('.background');
  const peach = document.querySelector('#peach');
  const drawPeach = createPeach(document.querySelector('#pup'));
  const motionButton = document.querySelector('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 680px)');
  const desk = createDesk(ctx, block, mobile);

  const tau = 2 * Math.PI;
  const {sin, cos, round, abs, max} = Math;
  // Work in the source image's pixel coordinates but draw in 2px blocks.
  ctx.scale(0.5,0.5);
  ctx.imageSmoothingEnabled = false;
  const snap = n => round(n/2) * 2;
  let t = 0, previous = 0, frame = 0;
  let hovering = false, pinned = false, visible = true, paused = reduced.matches;

  function block(x, y, w, h, color, opacity) {
    ctx.fillStyle = color;
    ctx.globalAlpha = opacity;
    ctx.fillRect(snap(x),snap(y),snap(w),snap(h));
  }

  // Small star positions avoid the headline, the beams and the navigation.
  const stars = [
    [209,122,6],[466,74,6],[604,28,4],[829,86,4],[1388,168,5],
    [163,201,4],[218,274,6],[297,184,4],[359,298,4],[489,341,3],
    [253,96,3],[410,119,3],[549,96,4],[708,71,3],[918,111,4],
    [1180,258,4],[1250,206,6],[1325,230,4],[1127,316,5],[1072,272,3],
    [972,347,3],[767,111,3],[306,241,3],[155,258,3],[1014,102,3]
  ];

  function starlight(time) {
    stars.forEach(([x,y,size],i) => {
      const pulse = (.5+.5*sin(i*3.7+time*(1.1+(i%7)*.24)))**3;
      block(x-2,y-2,size,size,'#fff5cf',.32+.67*pulse);
      if (size > 3 && pulse > .25) {
        block(x-7,y,16,2,'#ffe4ac',pulse*.77);
        block(x,y-7,2,16,'#fff5cd',pulse*.9);
      }
    });
  }

  // Pixel clusters clipped to the window. Distant clouds travel more slowly.
  function clouds(time) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(85,170); ctx.lineTo(1430,170); ctx.lineTo(1380,270);
    ctx.lineTo(1280,270); ctx.lineTo(1206,376); ctx.lineTo(1214,430);
    ctx.lineTo(1090,444); ctx.lineTo(1036,391); ctx.lineTo(1036,448);
    ctx.lineTo(420,448); ctx.lineTo(330,412); ctx.lineTo(278,355);
    ctx.lineTo(219,347); ctx.lineTo(160,292); ctx.lineTo(100,298); ctx.clip();
    const layers = [
      [100,226,1.18,.78],[1090,249,1.56,.69],[130,282,1.5,.93],
      [1100,307,1.11,1.04],[240,335,.86,1.27],[728,388,1.48,.56],
      [536,416,1.12,.62],[852,450,.67,.46],[63,399,.87,.75],
      [944,360,.75,1.05],[368,381,.95,.82],[1230,434,.92,.57]
    ];
    layers.forEach(([start,y,scale,v],i) => {
      const x = (start+time*motion.cloudSpeed*v+420)%1960-420;
      const warm = y>370;
      const shade = warm ? '#e594ad' : '#7983e7';
      const side = i%2 ? -1 : 1;
      const anchor = x+(side===1?0:220*scale);
      function streak(dx, dy, length, height, alpha) {
        block(anchor+dx*scale*side,y+dy*scale,length*scale*side,height*scale,shade,alpha);
      }
      const crest = 32+(i*19)%43;
      const height = 9+(i*7)%11;
      streak(0,0,187,4,.19);
      streak(19,-5,146,6,.17);
      streak(crest-12,-9,70,5,.15);
      streak(crest,-height,38,height-7,.15);
      streak(crest+8,-height-3,21,4,.13);
      streak(133,-9,18,4,.14);
      if (i%3!==0) streak(197,0,20,3,.18);
      if (i%2===0) streak(96,9,52,3,.15);
    });
    ctx.restore();
  }

  function beacon(time) {
    // Project a rotating light cone on the plane of the harbor.
    const phase = time*tau/motion.rotationSeconds + 2.6;
    const dx = 283*cos(phase), dy = 37*sin(phase);
    const intensity = .12+.32*(.5+.5*sin(phase));
    const length = max(1,round(abs(dx)/2));
    for (let i=0; i<length; i++) {
      const f=i/length;
      const x=1060+Math.sign(dx)*2*i, y=419+f*dy;
      if (x>1216) break;
      const r=3+f*(19+sin(phase)*6);
      const fade = Math.min(1,(1218-x)/60);
      block(x,y-r,2,2*r,'#ffd982',fade*intensity*(1-f)**1.5);
      block(x,y-r*.52,2,r,'#fff3b6',fade*intensity*.62*(1-f));
    }
    const flash=max(0,sin(phase))**28;
    const glow=ctx.createRadialGradient(1060,419,1,1060,419,36+flash*32);
    glow.addColorStop(0,'#fff2a6'); glow.addColorStop(1,'rgba(255,166,68,0)');
    block(986,345,148,148,glow,.33+.64*flash);
    block(1055,415,11,8,'#fffada',.64+.33*flash);
  }

  // Break the reflections into moving, alternating bands. Keep the boats
  // and roofs out of the water mask, including the nearest window ledge.
  const glints = [[510,512,5],[568,510,6],[758,512,8],[835,558,4],
    [914,568,5],[993,518,11],[1060,518,10],[1115,519,6],[1197,519,7]];
  function water(time) {
    if (!plate.naturalWidth) return;
    const tick = time*motion.waterSpeed;
    glints.forEach(([x,y,count],index) => {
      const width=index===6?32:24;
      for (let i=0;i<count;i++) {
        const py=y+i*8;
        const phase=1.6*tick+index*39+i*1.9;
        const drift=snap(3*sin(phase)+2*cos(phase*1.7));
        ctx.globalAlpha=.86;
        ctx.drawImage(plate,x-width/2,py,width,6,x-width/2+drift,py,width,6);
        const glimmer=.5+.5*cos(phase*1.36);
        block(x+drift-7+3*sin(phase),py,4+glimmer*13,2,
          i<4?'#ffdf8f':'#ffb588',glimmer*.76*(1-i/count));
      }
    });
    for (let i=0;i<74;i++) {
      let x=445+(i*127)%818, y=521+(i*43)%78;
      if (y>569 && x>1060 || y>561 && x<850 ||
          (x>585 && x<741 && y>534) || (x>795 && x<955 && y<565) ||
          (x>670 && x<724 && y<545)) continue;
      const phase=tick*1.8+i*4.56;
      block(x+sin(phase)*6,y,6+10*(1+cos(phase)),2,
        i%3?'#a7b4ff':'#fa94bc',.26*(.5+.5*cos(phase*.71)));
    }
  }

  function steam(time, [x0,y0]) {
    for (let i=0;i<3;i++) {
      const phase=(time*.31+i*.333)%1;
      for (let j=0;j<24;j++) {
        const f=phase-j*.017;
        if (f<0) continue;
        const x=x0+(i-1)*15 + sin(f*10+time*.81+i*2)*(5+7*f)+8*f;
        const alpha=sin(f*Math.PI)**.75 * sin(j*Math.PI/24)*.49;
        block(x,y0-f*96,4+5*f,5,'#ffe9ce',alpha);
      }
    }
    ctx.globalAlpha=1;
  }

  function fireflies(t) {
    ctx.save();
    for(let i=0;i<18;i++) {
      const x=210+((i*127)%1100)+18*sin(i+1.1*t);
      const y=426+(i*113)%150+12*cos(1.34*t+i);
      const power=(.5+.5*sin(i*7.22+t))**3;
      block(x-5,y-5,14,14,'#ffb250',.19*power);
      block(x,y,4,4,'#ffe994',power);
    }
    ctx.restore();
  }

  function paint(delta = 0) {
    ctx.clearRect(0,0,1536,716);
    const sunset = document.querySelector('.hero').classList.contains('sunset');
    if (!sunset) starlight(t*motion.starSpeed);
    clouds(t);
    beacon(t);
    water(t);
    if (!sunset) fireflies(t);
    steam(t*motion.steamSpeed, desk(delta, paused));
    drawPeach(t*motion.breathingSpeed, hovering || pinned, paused);
  }

  function animate(now) {
    if (now-previous >= 1000/30) {
      const delta = Math.min(.1,(now-previous)/1000);
      t += delta;
      previous=now;
      paint(delta);
    }
    frame=requestAnimationFrame(animate);
  }

  function sync() {
    cancelAnimationFrame(frame);
    previous=performance.now();
    motionButton.textContent=paused?'Play motion':'Pause motion';
    document.querySelector('.hero').classList.toggle('paused',paused);
    paint();
    if (visible && !paused && !document.hidden) frame=requestAnimationFrame(animate);
  }

  // Keep direct interactions available when ambient movement is off.
  for (const link of document.querySelectorAll('.object')) {
    for (const event of ['pointerenter','pointerleave','focus','blur']) {
      link.addEventListener(event, () => { if (paused) paint(); });
    }
  }
  peach.addEventListener('pointerenter', event => {
    hovering=event.pointerType==='mouse' || event.pointerType==='pen';
    paint();
  });
  peach.addEventListener('pointerleave', () => { hovering=false; paint(); });
  peach.addEventListener('click', () => {
    pinned=!pinned;
    peach.setAttribute('aria-pressed', String(pinned));
    peach.setAttribute('aria-label', pinned?'Let Peach sleep':'Wake Peach, my Pomeranian');
    paint();
  });
  const lamp = document.getElementById('lamp');
  lamp.addEventListener('click', () => {
    const sunset = lamp.closest('.hero').classList.toggle('sunset');
    lamp.setAttribute('aria-pressed', String(!sunset));
    document.getElementById('lamp-hint').textContent = sunset ? 'Switch to night' : 'Switch to sunset';
    if (paused) paint();
  });
  motionButton.addEventListener('click', () => { paused=!paused; sync(); });
  reduced.addEventListener('change', () => { paused=reduced.matches; sync(); });
  mobile.addEventListener('change', () => paint());
  document.addEventListener('visibilitychange',sync);
  plate.addEventListener('load', () => paint());
  new IntersectionObserver(([entry]) => {
    visible=entry.isIntersecting;
    sync();
  }).observe(canvas);
  sync();
})();
