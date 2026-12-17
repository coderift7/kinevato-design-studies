/* Articulated Fresnel. Project a head, four hinged flags and the stationary yoke
   independently, so the swivel at the base stays planted while the lamp aims. */
(() => {
  'use strict';
  const en=document.documentElement.lang==='en';
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const still=()=>reduced.matches || root.classList.contains('still');
  const tau=Math.PI*2;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const chrome=['#253536','#99b1bc','#455663','#18212a','#dbede8','#678080','#2a4150','#0d1923','#a5bcbc','#d7ecf2','#253536'];
  const black=['#102631','#2f454f','#08131c','#43515d','#0b1c21','#07101a','#354b52','#50606b','#182835','#102631'];
  const silk=['#111a22','#738790','#344551','#1e303c','#13212b','#07131a','#010d12','#293f45','#09181d'];
  const dark=['#162830','#273e48','#14252b','#060f16','#010a0e','#092129','#02090e'];
  function render(g,state) {
    const [pan,tilt,light]=state, cs=Math.cos(pan), sn=Math.sin(pan);
    const ca=Math.cos(tilt),sa=Math.sin(tilt),ce=Math.cos(.18),se=Math.sin(.18);
    const base=(x,y,z)=>[x*cs+z*sn, y*ce+(z*cs-x*sn)*se];
    const project=(x,y,z)=>base(x,y*ca+z*sa,z*ca-y*sa);
    const pos=(p)=>project(...p);
    const color=(gr,tones)=>{tones.forEach((v,i)=>gr.addColorStop(i/(tones.length-1),v));return gr};
    const grad=(a,b,t)=>color(g.createLinearGradient(...a,...b),t);
    const glint=(x,y,r,t)=>color(g.createRadialGradient(x,y,0,x,y,r),t);
    const spin=(x,y,t)=>color(g.createConicGradient(.1+pan*.53,x,y),t);
    const shade=(a,rgb='255,220,150')=>'rgba('+rgb+','+(a*light)+')';
    function paint(fill,line,width=1) {
      if(fill){g.fillStyle=fill;g.fill()}
      if(line){g.lineWidth=width;g.strokeStyle=line;g.stroke()}
    }
    function poly(points,fill,line,width=1) {
      g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
      g.closePath();paint(fill,line,width);
    }
    function stroke(points,style,width=1) {
      g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
      paint(null,style,width);
    }
    function oval(x,y,rx,ry,fill,line,width) {
      g.beginPath();g.ellipse(x,y,rx,ry,0,0,tau);paint(fill,line,width);
    }
    const px=g.canvas.width/456;g.setTransform(px,0,0,px,0,0);
    g.clearRect(0,0,456,372);g.translate(211,158);g.lineJoin='round';g.lineCap='round';
    g.save();g.translate(-10,177);g.scale(1,.129);
    oval(0,0,160,160,glint(0,0,160,['#01080dd9','#020a0c68','#03111a00']));
    g.restore();
    // Floor socket, riser and two milled locking collars.
    function post(r,top,bottom,colors) {
      const bg=grad([-r,0],[r,0],colors);
      g.fillStyle=bg;g.fillRect(-r,top,2*r,bottom-top);
      oval(0,bottom,r,r*.18,bg);
      oval(0,top,r,r*.18,grad([-r,0],[r,0],['#51636b','#172636','#071720','#5e7375']),'#98b9b77d',.8);
    }
    post(53,166,171,dark);post(50,162,165,silk);post(40,158,162,dark);
    post(20,141,157,silk);post(22,139,145,dark);post(14,122,140,chrome);post(24,111,125,dark);
    stroke([[-15,127],[-30,133],[-39,148]],'#061319',8);
    stroke([[-15,125],[-30,131],[-39,146]],'#607781',2);
    // The U-bracket shares its pivots with the barrel, without tilting with it.
    function bracket(side,near) {
      const points=[[0,113],[67,113],[82,108],[87,97],[87,-4],[81,-10],[72,-6],[72,92],[68,98],[62,99],[0,99]];
      const face=z=>points.map(([x,y])=>base(side*x,y,z));
      const back=face(-12),front=face(12);
      poly(back,'#08131e','#6d838b',1.4);
      for(let i=0;i<points.length-1;i++){
        poly([back[i],back[i+1],front[i+1],front[i]],i===3?grad(back[3],front[3],['#0b1822','#39515a','#172832']):'#111e25','#18252c',1);
      }
      poly(front,grad(front[5],front[1],near?silk:dark),'#677b847a',1.4);
      stroke(front.slice(0,5),'#a6c6d282',1);
      if(near)stroke([base(-86,36,-8),base(-86,92,-8)],'#73909980',1.2);
    }
    bracket(1,false);
    const [sx,sy]=project(0,0,1),view=Math.hypot(sx,sy);
    const dz=Math.sqrt(1-view*view);
    const roll=Math.atan2(sy,sx);
    function aligned(fn){g.save();g.rotate(roll);fn();g.restore()}
    function ring(r,z,fill,edge,width=.8) {
      oval(view*z,0,r*dz,r,Array.isArray(fill)?spin(view*z,0,fill):fill,edge,width);
    }
    function drum(radius,z0,z1,palette) {
      const a=z0*view,b=z1*view;
      const paint=grad([0,-radius],[0,radius],palette);
      g.beginPath();g.ellipse(a,0,radius*dz,radius,0,Math.PI*.5,Math.PI*1.5);
      g.lineTo(b,-radius);g.ellipse(b,0,radius*dz,radius,0,-Math.PI*.5,Math.PI*.5);
      g.closePath();g.fillStyle=paint;g.fill();ring(radius,z1,black);
    }
    aligned(()=>{
      drum(49,-117,-105,dark);drum(58,-110,-91,silk);
      drum(65,-95,30,dark);
      for(let i=0;i<10;i++){
        const z=-96+i*7;
        drum(67,z,z+3.4,silk);ring(67,z+3.5,black,'#7096a04a',1.2);
      }
      drum(68,-27,-22,chrome);
      drum(69,-22,29,silk);drum(70,21,26,dark);
      drum(70,26,30,['#98dfde','#80ffeb','#24d2b7','#167f76','#15353d']);
      drum(74,30,51,dark);
      for(let i=0;i<4;i++)drum(75,31+i*5,33+i*5,silk);
      drum(79,50,59,silk);
      ring(78,60,chrome);ring(75.5,60,black);ring(71,61,'#011015');
    });
    bracket(-1,true);
    // Draw the left hand wheel in its own plane, including a threaded boss.
    const [hx,hy]=base(-90,0,-14);
    g.save();g.translate(hx,hy);g.rotate(-.16);g.scale(sn,1);
    oval(0,0,27,27,'#061116','#3e5257',1.5);
    oval(-3,0,25,25,spin(0,0,black),'#67757f',1);
    for(let i=0;i<36;i++){
      const c=Math.cos(tau*i/36),s=Math.sin(tau*i/36);
      stroke([[23*c-3,23*s],[25*c-3,25*s]],'#9baaad75',1);
    }
    oval(-3,0,19,19,'#09171d','#70878b',1);
    oval(-3,0,16,16,spin(0,0,chrome));oval(-3,0,14,14,'#142933');
    for(let i=-1;i<=1;i++){
      const x=-3+i*6;poly([[x, -6],[x+4,-6],[x,6],[x-4,6]],'#67ead5');
    }
    g.restore();
    // Flags swing on the four sides of the front casting.
    function flag(side) {
      const top=side%2===0,near=side===3;
      const angle=(top?.83:.79)+light*.14;
      const span=top?65:60;
      const edge=(x,d,z=0)=>{
        const r=73+d*Math.sin(angle), depth=57+d*Math.cos(angle)+z;
        if(side===0)return project(x,-r,depth);
        if(side===1)return project(r,x,depth);
        if(side===2)return project(x,r,depth);
        return project(-r,x,depth);
      };
      const path=[[-62,0],[62,0],[69,6],[91,span-6],[87,span],[-87,span],[-91,span-6],[-69,6]];
      const rim=path.map(([x,y])=>edge(x,y,-3)),face=path.map(([x,y])=>edge(x,y));
      const metal=grad(edge(-72,0),edge(85,span),['#23313b','#53616a','#23323a','#101823','#040e13','#233440']);
      poly(rim,metal,'#000911',3);
      for(let i=0;i<8;i++){const j=(i+1)%8;poly([rim[i],rim[j],face[j],face[i]],metal,metal,.8)}
      const tones=[['#435664','#26343f','#12232b','#1d3139'],['#182b34','#2e444c','#536068','#192935'],
        ['#111c22','#31464e','#192631','#13242f'],['#3c5057','#1b2e3c','#08141b','#32444a']][side];
      poly(face,grad(edge(-65,8),edge(68,span),tones),grad(face[5],face[1],['#aac2c3','#33464d','#9db8c2']),1.2);
      poly(face,grad(edge(0,0),edge(0,span),[shade(near?.18:.61),shade(.12),'#ffe9b800']));
      stroke([edge(-84,span-3),edge(84,span-3)],'#020b118c',1.5);
      stroke([edge(-82,span-1),edge(83,span-1)],'#e8fafa48',.9);
      for(const x of [-47,47]) {
        const a=edge(x-11,0,1),b=edge(x+11,0,1);
        stroke([a,b],'#020b10',10);stroke([a,b],'#495863',7);stroke([a,b],'#122028',4);
        stroke([edge(x-10,1,2),edge(x+10,1,2)],'#b9d1db9c',1.3);
      }
    }
    flag(1);flag(0);flag(2);
    aligned(()=>{
      ring(70,62,black);ring(68,62,chrome);ring(66.2,62,'#041013');
      for(let i=0;i<16;i++){
        const a=tau*i/16,x=view*62+dz*72.8*Math.cos(a),y=72.8*Math.sin(a);
        oval(x,y,1.3*dz,1.3,i%2?'#000810':'#a6bec2');
      }
      g.save();g.translate(view*63,0);g.scale(dz,1);
      oval(0,0,62,62,glint(-15,-19,87,['#c3fff4','#467a82','#113b44','#092029','#2f8184']));
      oval(0,0,62,62,glint(-6,-3,79,[shade(1,'255,255,248'),shade(1,'255,243,210'),shade(.9,'255,214,129'),shade(.6)]));
      for(let i=1;i<=12;i++){
        const r=5*i;
        const alpha=1-light*.46;
        g.globalAlpha=alpha;
        oval(0,0,r,r,null,spin(0,0,['#faffffc7','#30e1d85e','#cdfcffff','#4c8f9185','#faffffc7']),1.35);
        oval(0,0,r-1.6,r-1.6,null,'#02080e68',1.35);
        g.globalAlpha=1;
      }
      oval(0,0,61,61,glint(-6,-7,63,['#fefffbd2','#9cfff92a','#065b5a00']));
      oval(-15,-21,25,6,grad([-35,-25],[10,-12],['#ffffff2e','#d1ffff59','#9fffff00']));
      if(light>0)oval(0,0,86,86,glint(0,0,86,[shade(1,'255,255,250'),shade(.66,'255,247,216'),shade(.27),shade(0)]));
      g.restore();
    });
    flag(3);
    const [x,y]=project(0,0,65);
    if(light>0){
      g.save();g.translate(x,y);
      const r=154;
      oval(0,0,r,r,glint(0,0,r,[shade(.32,'255,255,250'),shade(.09),shade(.02),shade(0)]));
      g.restore();
    }
  }
  function mount(heading) {
    const button=document.createElement('button'),canvas=document.createElement('canvas'),text=document.createElement('span');
    const g=canvas.getContext('2d');
    if(!g||!g.createConicGradient)return;
    const label=en?'Studio light':'Studiolicht';
    button.type='button';button.className='studio-lamp';button.dataset.surface='prop';
    button.setAttribute('aria-label',label);
    canvas.setAttribute('aria-hidden','true');
    text.className='lamp-label';text.textContent=label;
    button.append(canvas,text);heading.append(button);
    const home=[.76,.025],current=[...home,0],target=current.slice();
    let frame=0,previous=0,visible=false,keyboard=false;
    const refresh=()=>{
      render(g,current);
      button.style.setProperty('--pool',current[2].toFixed(3));
    };
    function tick(now) {
      frame=0;
      if(!visible)return;
      const factor=still()?1:1-Math.exp(-Math.min(now-previous,56)/96);
      previous=now;
      let moving=false;
      for(let i=0;i<3;i++){
        current[i]+=(target[i]-current[i])*factor;
        if(Math.abs(target[i]-current[i])<.001)current[i]=target[i];else moving=true;
      }
      refresh();
      if(moving)frame=requestAnimationFrame(tick);
    }
    function wake(){
      if(visible&&!frame){previous=performance.now();frame=requestAnimationFrame(tick)}
    }
    function reset(){
      keyboard=false;target[0]=home[0];target[1]=home[1];wake();
    }
    function aim(e){
      if(!visible||!e.isPrimary||e.pointerType!=='mouse'||still())return;
      keyboard=false;
      const r=canvas.getBoundingClientRect();
      target[0]=home[0]+.21*clamp(2*(e.clientX-r.left)/r.width-1,-1,1);
      target[1]=home[1]+.20*clamp(2*(e.clientY-r.top)/r.height-1,-1,1);
      wake();
    }
    function update(){
      button.setAttribute('aria-pressed',String(!!target[2]));
      button.title=target[2]?(en?'Switch off':'Licht ausschalten'):(en?'Switch on':'Licht einschalten');
      wake();
    }
    function resize(){
      const w=button.clientWidth;
      if(!w)return;
      const width=Math.min(1140,Math.round(w*Math.max(2,devicePixelRatio)));
      if(canvas.width!==width){canvas.width=width;canvas.height=Math.round(width*372/456);refresh()}
    }
    button.addEventListener('click',()=>{target[2]=1-target[2];update()});
    button.addEventListener('pointermove',aim,{passive:true});
    button.addEventListener('pointerleave',()=>{if(!keyboard)reset()});
    button.addEventListener('pointercancel',reset);
    button.addEventListener('blur',reset);
    button.addEventListener('keydown',e=>{
      if(e.key==='Escape'){reset();return}
      if(still()||e.altKey||e.ctrlKey||e.metaKey||!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();keyboard=true;
      target[0]=clamp(target[0]+(e.key==='ArrowRight'?.09:e.key==='ArrowLeft'?-.09:0),.55,.97);
      target[1]=clamp(target[1]+(e.key==='ArrowDown'?.09:e.key==='ArrowUp'?-.09:0),-.175,.225);
      wake();
    });
    document.addEventListener('ath-motion',reset);
    reduced.addEventListener('change',reset);
    new ResizeObserver(resize).observe(button);
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(!visible){
        cancelAnimationFrame(frame);frame=0;keyboard=false;
        for(let i=0;i<3;i++)current[i]=target[i]=home[i]??target[i];
      }else{resize();refresh();wake()}
    }).observe(button);
    update();resize();
  }
  if(window.IntersectionObserver&&window.ResizeObserver)document.querySelectorAll('.faq-heading').forEach(mount);
})();

// A shared link to the fee examples should also work from the brand tab.
(() => {
  const fees=document.getElementById('honorar');
  if(!fees)return;
  function showFees(){
    if(location.hash!=='#honorar')return;
    if(fees.closest('[hidden]'))document.querySelector('[aria-controls="faq-models"]')?.click();
    fees.open=true;
  }
  showFees();
  window.addEventListener('hashchange',showFees);
})();
