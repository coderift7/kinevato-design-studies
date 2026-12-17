/* Athlevato | 85 mm portrait lens. Geometry and highlights are rendered locally. */
(() => {
  'use strict';
  const fallback = document.querySelector('svg.lens');
  if (!fallback || !window.IntersectionObserver || !window.ResizeObserver) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'lens optic';
  canvas.dataset.surface='prop';
  const en = document.documentElement.lang === 'en';
  const help = document.createElement('span');
  help.hidden = true;
  help.id = 'optic-keys';
  help.textContent = en
    ? 'Tilt the lens with the arrow keys. Press Enter or Space to open the aperture. Press Escape to reset.'
    : 'Mit den Pfeiltasten das Objektiv neigen. Eingabe- oder Leertaste öffnet die Blende. Escape setzt das Objektiv zurück.';
  const g = canvas.getContext('2d');
  if (!g || !g.createConicGradient) return;
  const tau = 2 * Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const size = () => Math.min(960, Math.round((canvas.clientWidth || fallback.clientWidth || 280) * Math.max(devicePixelRatio, 2)));
  const still = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const motion = () => !still.matches && !document.documentElement.classList.contains('still');
  const state = [.5, -.22, 0], rest = state.slice(), target = state.slice();
  let active = false, frame = 0, last = 0, hold = false, introduced = false, release = 0;

  function stops(gradient, colors) {
    colors.forEach((v, i) => gradient.addColorStop(i / (colors.length - 1), v));
    return gradient;
  }
  const metal = ['#869caa','#222d39','#0a121a','#596469','#1d2631','#a6b1b8','#223e42','#101926','#56636d','#d5e0d9','#384953','#a5b7c8','#869caa'];
  const gunmetal = ['#334452','#101419','#17212c','#28333b','#040810','#101c21','#29535a','#415363','#1b2832','#596877','#19252c','#0a141c','#334452'];
  const flank = ['#06151b','#587780','#243641','#384752','#101926','#0a1015','#172630','#2b3d42','#070f15'];
  function draw() {
    const [yaw, pitch, pressure] = state;
    const D = 830, st = Math.hypot(yaw, pitch), ct = Math.sqrt(1 - st * st);
    const roll = Math.atan2(pitch,yaw), px = canvas.width / 340;
    g.setTransform(px,0,0,px,0,0);
    g.clearRect(0,0,340,340);
    g.translate(171,166);
    g.rotate(roll);
    // Exact pinhole projection of each circular section of the barrel.
    const ring = (r,z) => {
      const d = D - ct*z, b = st*r;
      const left = D*(st*z - ct*r)/(d - b), right = D*(st*z + ct*r)/(d + b);
      return [(right+left)/2,(right-left)/2,D*r/Math.sqrt(d*d-b*b)];
    };
    function ellipse(section) {
      const [x,a,b] = section;
      g.beginPath(); g.ellipse(x,0,a,b,0,0,tau);
    }
    function disk(r,z,material) {
      const section = ring(r,z);
      ellipse(section);
      g.fillStyle = Array.isArray(material) ?
        stops(g.createConicGradient(roll * -.78 + .06,section[0],0),material) : material;
      g.fill();
    }
    function shell(r,z0,z1,palette,grooves=0) {
      const back = ring(r,z0), front = ring(r,z1);
      const [x,a,b] = back, [u,h,k] = front;
      const grade = stops(g.createLinearGradient(0,-k,0,k),palette);
      g.beginPath();
      g.ellipse(x,0,a,b,0,Math.PI/2,Math.PI*1.5);
      g.lineTo(u,-k); g.ellipse(u,0,h,k,0,-Math.PI/2,Math.PI/2); g.closePath();
      g.fillStyle=grade; g.fill();
      if (!grooves) return;
      // Flutes follow the projected generators, with a bright chamfer on one edge.
      for (const [phase,color,width] of [[0,'#000812c9',2.2],[.23,'#cef4ff52',.8]]) {
        g.beginPath();
        for (let i=0;i<grooves;i++) {
          const t = tau*(i+phase)/grooves + .085*pressure;
          const ex = r*Math.cos(t), ey = r*Math.sin(t);
          if (ex > -r*r/(D*st)) continue;
          for (const z of [z0,z1]) {
            const m = D/(D-ct*z+st*ex), fx = (ct*ex + st*z)*m;
            if (z===z0) g.moveTo(fx,ey*m); else g.lineTo(fx,ey*m);
          }
        }
        g.strokeStyle=color; g.lineWidth=width; g.stroke();
      }
    }
    function local(r,z,paint) {
      const [x,a,b] = ring(r,z);
      g.save(); g.translate(x,0); g.scale(a/r,b/r); g.rotate(-roll); paint(); g.restore();
    }
    shell(92,-124,-108,flank,100);
    shell(98,-108,-88,flank);
    shell(100,-106,-100,['#395a5e','#f4e3ba','#425059','#a8967a','#4d473e']);
    shell(103,-90,-85,flank);
    shell(108,-85,-65,flank,135);
    shell(109,-65,-46,flank);
    shell(112,-49,-45,['#039e95','#acfff0','#42d1bf','#16545d','#04323a']);
    shell(114,-45,-40,flank);
    shell(117,-40,17,flank,155);
    shell(119,17,24,flank);
    shell(120,24,27,['#166477','#c6ffee','#50e8cc','#176663','#134440']);
    shell(120,27,42,flank);
    shell(122,42,55,flank,163);
    shell(122,55,61,flank);
    disk(122,61,metal);
    disk(120.7,62,'#03070d');
    disk(119,62,gunmetal);
    disk(116,62,'#030810');
    disk(115,62,stops(g.createLinearGradient(-90,-120,70,120),['#49606b','#202c37','#101921','#060c12','#1c2935']));
    local(111,62,()=>{
      g.lineWidth=.85;
      for(let i=0;i<144;i++) {
        const a=tau*i/144;
        g.beginPath();
        g.moveTo(Math.cos(a)*113,Math.sin(a)*113);
        const length=i%6===0?109:111.4;
        g.lineTo(Math.cos(a)*length,Math.sin(a)*length);
        g.strokeStyle=i%6===0?'#d8f6f7a3':'#d8f6f753'; g.stroke();
      }
      function engrave(str,offset,sign,gap) {
        g.save();
        g.textAlign='center'; g.textBaseline='middle';
        g.font='600 10.3px Arial, sans-serif';
        g.fillStyle='#deeee9';
        for(let i=0;i<str.length;i++) {
          g.save();g.rotate(offset+sign*gap*(i-(str.length-1)/2));
          g.fillText(str[i],0,-102*sign);g.restore();
        }
        g.restore();
      }
      engrave('ATHLEVATO',0,1,.097);
      engrave('85 mm   1:1.4',0,-1,.082);
      for(const sign of [-1,1]) {
        g.save(); g.translate(sign*102,0);g.rotate(.38);
        g.fillStyle='#6dffe4';
        for(let j=-1;j<2;j++) g.fillRect(j*4.6-1.3,-4.8,2.6,9.6);
        g.restore();
      }
    });
    disk(93,62,'#060b15');
    disk(91,61,metal);
    disk(90,60,'#02060a');
    ellipse(ring(90,60)); g.save();g.clip();
    for(let i=0;i<6;i++) {
      disk(89-i*1.65,60-i*4,gunmetal);
      disk(88-i*1.65,60-i*4,'#010509');
    }
    disk(80,34,'#0e454b');
    disk(78.8,34,'#010d14');
    ellipse(ring(78,34)); g.clip();
    local(77,20,()=>{
      const opening=25+20*pressure, count=9, step=tau/count;
      const polar = (r, a) => [r*Math.cos(a),r*Math.sin(a)];
      const bend = .24 + pressure*.23;
      g.save(); g.rotate(.36*pressure);
      for(let i=0;i<count;i++) {
        g.rotate(step);
        g.beginPath();
        g.moveTo(opening,0);
        g.lineTo(opening*Math.cos(step),opening*Math.sin(step));
        g.quadraticCurveTo(...polar(68,step+.1),...polar(103,step+bend));
        g.arc(0,0,103,step+bend,bend,true);
        g.quadraticCurveTo(...polar(68,.1),opening,0);
        g.fillStyle=stops(g.createLinearGradient(70,0,42,65),['#172031','#4e6173','#1c3246','#111c28']);
        g.fill();g.strokeStyle='#010d1bbd';g.lineWidth=.8;g.stroke();
      }
      g.beginPath();
      for(let i=0;i<count;i++)g.lineTo(Math.cos(i*step)*(opening+.65),Math.sin(i*step)*(opening+.65));
      g.fillStyle='#01060f';g.fill();
      g.restore();
    });
    local(78,34,()=>{
      const shift=(yaw-.5)*68, rise=(pitch+.22)*68;
      const fill=grad=>{g.fillStyle=grad;g.fillRect(-90,-90,180,180)};
      fill(stops(g.createRadialGradient(0,0,1,0,0,79),['#07071624','#030c2055','#041e3e55','#1664935e','#060b23c3','#069aa68c','#15283ad4']));
      g.globalCompositeOperation='screen';
      function bloom(x,y,r,color) {
        fill(stops(g.createRadialGradient(x,y,0,x,y,r),[color,color.slice(0,7)+'00']));
      }
      bloom(-36+shift,-50+rise,70,'#39fbe4ab');
      bloom(44-shift,42-rise,55,'#546fffb0');
      bloom(44,-53,51,'#ffc98045');
      // Curved strip-box reflections move across the front element.
      g.save();g.translate(shift,rise);
      g.fillStyle=stops(g.createLinearGradient(-40,-63,-34,-16),['#cefffabb','#87ead443','#2e858f11']);
      g.beginPath();g.moveTo(-64,-14);g.quadraticCurveTo(-54,-57,-9,-64);
      g.lineTo(-7,-44);g.quadraticCurveTo(-38,-40,-49,-10);g.closePath();g.fill();
      g.beginPath();g.moveTo(-5,-64);g.quadraticCurveTo(11,-65,27,-57);g.lineTo(20,-41);g.lineTo(-4,-44);g.fill();
      g.restore();
      for(const [x,y,r,c] of [[-33,-39,5,'#c7ffed9c'],[-21,-28,2.2,'#feffeda3'],[38,40,9,'#94ecfb45'],[24,24,4,'#69ecd132']]){
        g.beginPath();g.arc(x+Math.sign(-x)*shift*.62,y+Math.sign(-y)*rise*.62,r,0,tau);g.fillStyle=c;g.fill();
      }
      g.beginPath();g.arc(0,0,74,.28,1.56);
      g.strokeStyle='#58fffdb5';g.lineWidth=1.2;g.stroke();
    });
    g.restore();
  }

  function tick(now) {
    frame=0;
    if (!active) return;
    const rate=motion()?1-Math.exp(-Math.min(now-last,55)/94):1;
    last=now;
    let more=false;
    for(let i=0;i<3;i++) {
      const gap=target[i]-state[i];
      state[i]+=gap*rate;
      if(Math.abs(target[i]-state[i])<.001) state[i]=target[i];
      else more=true;
    }
    draw();
    if(more) frame=requestAnimationFrame(tick);
  }
  function wake() {
    if(active && !frame) { last=performance.now(); frame=requestAnimationFrame(tick); }
  }
  let keyboard = false, pressedKey = '';
  function reset() {
    keyboard = false;
    pressedKey = '';
    clearTimeout(release);
    release=0;
    hold=false;
    target.splice(0,3,...rest);
    wake();
  }
  function aim(e) {
    if(!motion() || !active) return;
    if (keyboard) reset();
    const box=canvas.getBoundingClientRect();
    const nx=clamp((e.clientX-box.left)/box.width*2-1,-1,1);
    const ny=clamp((e.clientY-box.top)/box.height*2-1,-1,1);
    target[0]=.41+.22*nx;
    target[1]=-.16+.22*ny;
    target[2]=hold?1:.5;
    wake();
  }
  function resize() {
    if(canvas.width!==size()) {
      canvas.width=canvas.height=size();
      draw();
    }
  }
  canvas.width=canvas.height=size();
  draw();
  fallback.replaceWith(canvas,help);
  function setAccessibility() {
    if (motion()) {
      canvas.removeAttribute('aria-hidden');
      canvas.tabIndex = 0;
      canvas.setAttribute('role','button');
      canvas.setAttribute('aria-label',en ? 'Open the lens aperture' : 'Objektivblende öffnen');
      canvas.setAttribute('aria-describedby',help.id);
      canvas.title=help.textContent;
      canvas.style.cursor='pointer';
    } else {
      if (document.activeElement===canvas) canvas.blur();
      for (const attr of ['role','aria-label','aria-describedby','tabindex','title']) canvas.removeAttribute(attr);
      canvas.setAttribute('aria-hidden','true');
      canvas.style.removeProperty('cursor');
    }
    reset();
  }
  setAccessibility();

  function openAperture(key) {
    clearTimeout(release);
    release=0;
    keyboard=true;
    pressedKey=key;
    target[2]=1;
    wake();
  }
  function releaseAperture() {
    pressedKey='';
    release=setTimeout(()=>{
      release=0;
      target[2]=0;
      wake();
    },230);
  }
  canvas.addEventListener('keydown',e=>{
    if(!motion() || e.ctrlKey || e.altKey || e.metaKey) return;
    if(e.key==='Escape') { reset(); return; }
    if(e.key==='Enter'||e.key===' ') {
      e.preventDefault();
      if(!e.repeat) openAperture(e.key);
      return;
    }
    const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!direction) return;
    e.preventDefault();
    keyboard=true;
    target[0]=clamp(target[0]+direction[0]*.055,.19,.63);
    target[1]=clamp(target[1]+direction[1]*.055,-.38,.06);
    wake();
  });
  canvas.addEventListener('keyup',e=>{
    if (e.key===pressedKey) { e.preventDefault(); releaseAperture(); }
  });
  // Assistive technologies can dispatch activation without pointer or keyboard events.
  canvas.addEventListener('click',e=>{
    if (motion() && !e.detail && !e.pointerType && !pressedKey) {
      openAperture('');
      releaseAperture();
    }
  });
  canvas.addEventListener('blur',reset);
  window.addEventListener('blur',reset);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting && entry.intersectionRatio>=.12;
    if(!active) {
      cancelAnimationFrame(frame);frame=0;
      reset();state.splice(0,3,...rest);
    } else {
      if(!introduced && motion()) {
        // Settle into focus once, as the objective first enters the frame.
        state.splice(0,3,.68,-.08,.94);
        last=performance.now();
      }
      introduced=true;
      wake();
    }
  },{threshold:.12}).observe(canvas);
  canvas.addEventListener('pointerenter',aim,{passive:true});
  canvas.addEventListener('pointermove',aim,{passive:true});
  canvas.addEventListener('pointerdown',e=>{
    if(!motion() || !e.isPrimary) return;
    if(keyboard) reset();
    clearTimeout(release);
    release=0;
    hold=true;
    aim(e);
  },{passive:true});
  canvas.addEventListener('pointerup',e=>{
    if (!hold) return;
    hold=false;
    if (e.pointerType==='mouse') aim(e);
    else release=setTimeout(reset,230);
  },{passive:true});
  canvas.addEventListener('pointerleave',()=>{ if(!release && !keyboard) reset(); });
  canvas.addEventListener('pointercancel',reset);
  still.addEventListener('change',setAccessibility);
  document.addEventListener('ath-motion',setAccessibility);
  new MutationObserver(setAccessibility).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
})();
