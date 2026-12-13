// Position objects and their HTML links together in the 1536 × 716 scene.
// Drawing in the weather canvas keeps the light, steam and sprites on one pixel grid.
function createDesk(ctx, block, mobile) {
  function object(id, left, narrowLeft, top, width, height, seconds) {
    const link = document.getElementById(id);
    const item = { progress: 0, hovered: false, focused: false };
    function place() {
      item.x = mobile.matches ? narrowLeft : left;
      link.style.left = item.x / 1536 * 100 + '%';
      link.style.top = top / 716 * 100 + '%';
      link.style.width = width / 1536 * 100 + '%';
      link.style.height = height / 716 * 100 + '%';
    }
    place();
    mobile.addEventListener('change', place);
    link.addEventListener('pointerenter', e => { item.hovered = e.pointerType !== 'touch'; });
    link.addEventListener('pointerleave', () => { item.hovered = false; });
    link.addEventListener('focus', () => { item.focused = link.matches(':focus-visible'); });
    link.addEventListener('blur', () => { item.focused = false; });
    item.advance = (dt, instant) => {
      const target = item.hovered || item.focused ? 1 : 0;
      const step = dt / seconds;
      item.progress = instant ? target : Math.min(item.progress + step, Math.max(item.progress - step, target));
      // Smoothly reverse direction even when the pointer leaves mid-animation.
      const t = item.progress;
      return t*t*(3-2*t);
    };
    return item;
  }

  const cup = object('coffee', 26, 644, 536, 124, 120, .36);
  const computer = object('laptop', 150, 778, 600, 322, 88, .56);
  function sizeLaptop() {
    // Preserve a gap between the laptop and the cushion on smaller screens.
    computer.scale = mobile.matches ? .78 : 1;
    document.getElementById('laptop').style.width = 322 * computer.scale / 1536 * 100 + '%';
  }
  sizeLaptop();
  mobile.addEventListener('change',sizeLaptop);

  function mug(lift) {
    const x = cup.x, y = 546 - 14*lift;
    const draw = (dx,dy,w,h,color) => block(x+dx,y+dy,w,h,color,1);
    // Contact shadow stays on the desk.
    block(x+18,642,110,10,'#280f2e',.5-.3*lift);
    block(x+30,638,90,12,'#170e24',.6-.4*lift);
    // Enamel handle with an open center
    draw(12,16,38,12,'#231930'); draw(6,22,16,46,'#231930');
    draw(14,60,34,18,'#231930'); draw(10,24,10,38,'#976780');
    draw(16,20,24,6,'#c58f86'); draw(14,60,10,8,'#916681');
    draw(20,66,20,6,'#724863'); draw(18,28,4,30,'#563756');
    // Body and warm side light
    draw(34,8,86,82,'#241832'); draw(40,4,74,94,'#241832');
    draw(48,92,56,10,'#241832'); draw(38,10,76,78,'#544175');
    draw(44,80,64,14,'#544175'); draw(52,90,50,6,'#463360');
    draw(40,18,28,6,'#705289'); draw(60,24,8,22,'#5d4b83');
    draw(86,10,28,76,'#a16c77'); draw(78,44,16,46,'#946278');
    draw(72,58,10,28,'#805577'); draw(82,80,20,12,'#754b69');
    draw(104,14,10,70,'#f9ae65'); draw(108,22,6,34,'#ffe39d');
    draw(100,54,6,20,'#ffcf7c'); draw(44,20,4,22,'#86688f');
    draw(42,2,68,18,'#f4b868'); draw(36,6,80,10,'#ffe1a6');
    draw(44,4,62,12,'#261932'); draw(40,8,70,6,'#291931');
    draw(60,12,44,4,'#503255'); draw(92,8,10,2,'#94635f');
    draw(40,16,32,4,'#ffe8b8');
    return [x+76,y+6];
  }

  function laptop(open) {
    const x = computer.x;
    const draw = (left,top,width,height,color,alpha) => {
      const scale = computer.scale;
      block(x + (left-x)*scale, 678 + (top-678)*scale, width*scale, height*scale, color, alpha);
    };
    // Keep the lid below the viewing angle so the star stays visible.
    const angle = open * 13 * Math.PI / 180;
    const depth = Math.cos(angle);
    const rise = Math.sin(angle);
    const ink = '#19142c';
    const hingeX = x+48, hingeY = 610;
    function surface(lid, left, top, width, height, color) {
      const dx = lid ? -48*depth : -48;
      const dy = lid ? 52*depth-150*rise : 52;
      const rows = Math.max(1,Math.ceil(Math.abs(dy*height/150)/2));
      for (let i=0; i<rows; i++) {
        const f=(top+height*i/rows)/150;
        draw(hingeX+left+dx*f,hingeY+dy*f,width,3,color,1);
      }
    }
    const base = (...args) => surface(false,...args);
    const lid = (...args) => surface(true,...args);
    draw(x-10,672,292,14,'#221126',.8);
    draw(x+6,664,298,12,'#2e142e',.72);
    if (open) {
      // The light falls on the desk along the front edge of the laptop.
      const cx = x + 137*computer.scale, cy = 678 - 20*computer.scale;
      const light = ctx.createRadialGradient(cx,cy,0,cx,cy,172*computer.scale);
      light.addColorStop(0,'#ffcf5e');
      light.addColorStop(1,'rgba(255,145,11,0)');
      draw(x-35,486,344,344,light,open*.34);
    }
    draw(x,660,276,22,ink,1);
    draw(x+4,662,266,14,'#625587',1);
    draw(x+108,664,58,6,ink,1);
    draw(x+258,662,12,14,'#e9a479',1);
    for (let i=0;i<48;i+=2) {
      draw(x+272+i,660-i,6,20,ink,1);
      draw(x+272+i,660-i,4,14,'#ac736b',1);
    }
    base(-2,-5,280,160,ink);
    base(3,0,268,145,'#8670a0');
    base(7,6,258,126,'#bf948e');
    for (let j=0;j<4;j++) {
      for (let i=0;i<13;i++) base(12+19*i,12+j*19,14,11,'#31274e');
    }
    base(90,97,84,32,'#785980');
    if (open) {
      // A narrow wedge of light between lid and base, brightest near the hinge.
      const gap = 52*(1-depth) + 150*rise;
      for (let i=0; i<gap; i+=2) {
        const y = 662 - gap + i;
        draw(x+4,y,266 + gap-i,2,'#ffc03a',open*(1-.44*i/gap));
        draw(x+14,y,246,2,'#fff597',open*(1-i/gap)**2);
      }
    }
    lid(-4,0,280,153,ink);
    lid(1,2,270,146,'#54467d');
    lid(5,7,260,125,'#62518c');
    lid(5,8,73,110,'#574687');
    lid(5,111,52,16,'#574687');
    lid(8,10,148,8,'#67559e');
    lid(230,10,30,11,'#a18192');
    lid(248,21,12,19,'#b98e82');
    lid(256,10,12,133,'#c78f88');
    lid(264,34,5,96,'#ffe09f');
    lid(4,134,264,10,'#b48c96');
    lid(29,119,102,5,'#73669e');
    // Gold star sticker on the closed lid.
    // Foreshorten the decal along with the lid.
    const star = [[0,1],[-3,7],[-4,9],[-5,11],[-13,27],[-11,23],
                  [-8,17],[-6,13],[-8,17],[-9,7],[-10,5]];
    star.forEach(([left,width],row) => {
      const y = 28 + row*10;
      const offset = 192 + left*2 + .32*y;
      lid(offset,y,width*2,10,'#ffbd33');
      if (row>8) lid(384+.64*y-offset-width*2,y,width*2,10,'#ffbd33');
    });
  }

  return (delta, instant) => {
    laptop(computer.advance(delta,instant));
    return mug(cup.advance(delta,instant));
  };
}
