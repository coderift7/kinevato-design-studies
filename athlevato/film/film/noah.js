(()=>{
 const film=document.querySelector('.cinema'),q=s=>film.querySelector(s),clip=q('video'),stage=q('.cine-stage');
 const play=q('.cine-play'),rail=q('input'),label=q('.cine-chapter'),apply=q('.next-apply');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const limit=x=>Math.max(0,Math.min(1,x));
 const distance=()=>Math.max(0,film.offsetHeight-stage.clientHeight);
 let desired=null,manual=false,skip=false,ticket=0,tracked=-1;
 const time=()=>limit(clip.currentTime/20);
 function paint(t){
  const n=Math.round(t*20);
  rail.value=Math.round(t*1000);rail.style.setProperty('--pos',(t*100)+'%');
  rail.setAttribute('aria-valuetext',n+' von 20 Sekunden');
  q('time').textContent='00:'+String(n).padStart(2,'0')+' / 00:20';
  label.textContent=t>.902?'Athlevato':t>.758?'Fotostudio':t>.52?'Times Square':t>.392?'Der Tropfen':t>.228?'Stillstand':t>.127?'Der Sprint':t>.001?'Der Blick':reduced.matches?'Film abspielen':'Scrollen oder abspielen';
  apply.hidden=t<.93;
 }
 function draw(){
  if(desired===null||clip.readyState===0||clip.seeking)return;
  const to=desired;desired=null;
  if(Math.abs(to-clip.currentTime)>.018)clip.currentTime=to;
 }
 function seek(t){
  if(!clip.paused)clip.pause();
  desired=19.99*t;paint(t);
  if(!clip.readyState&&clip.networkState!==2)clip.load();
  draw();
 }
 function position(t){
  if(reduced.matches||skip)return;
  tracked=Math.round(film.offsetTop+t*distance());window.scrollTo({top:tracked,behavior:'instant'});
 }
 function tick(){
  ticket=0;
  if(clip.paused||skip)return;
  const t=time();position(t);paint(t);
  ticket=requestAnimationFrame(tick);
 }
 function pause(){
  cancelAnimationFrame(ticket);ticket=0;
  play.setAttribute('aria-pressed','false');
  q('.cine-play span').textContent=time()>.998?'Noch einmal':'Film starten';
 }
 for(const evt of ['loadedmetadata','seeked','canplay'])clip.addEventListener(evt,draw);
 clip.addEventListener('pause',pause);
 clip.addEventListener('ended',()=>{pause();paint(1);position(1)});
 clip.addEventListener('playing',()=>{play.setAttribute('aria-pressed','true');q('.cine-play span').textContent='Pause';if(!ticket)ticket=requestAnimationFrame(tick)});
 clip.addEventListener('error',()=>{pause();label.textContent='MP4 direkt öffnen ↗'});
 play.onclick=async()=>{
  if(clip.error){q('.cine-mp4').click();return}
  if(!clip.paused){clip.pause();return}
  desired=null;manual=false;skip=false;
  if(clip.ended||time()>.997){clip.currentTime=0;position(0)}
  label.textContent='Film lädt …';
  try{await clip.play()}catch(e){if(e.name!=='AbortError'){pause();label.textContent='MP4 direkt öffnen ↗';clip.controls=true}}
 };
 rail.oninput=()=>{skip=false;const t=rail.valueAsNumber/1000;position(t);seek(t)};
 q('.cine-skip').addEventListener('click',()=>{skip=true;clip.pause()});
 function interrupt(){manual=true;skip=false;if(!clip.paused)clip.pause()}
 addEventListener('wheel',interrupt,{passive:true});
 addEventListener('touchmove',e=>{if(e.target!==rail)interrupt()},{passive:true});
 addEventListener('keydown',e=>{if(['PageUp','PageDown','ArrowUp','ArrowDown','Home','End','Escape'].includes(e.key))interrupt()});
 addEventListener('scroll',()=>{
  if(reduced.matches||skip||!clip.paused||Math.abs(scrollY-tracked)<2)return;
  if(scrollY>=distance()+film.offsetTop){if(!manual)return;paint(1);return}
  tracked=-1;seek(limit((scrollY-film.offsetTop)/distance()));
 },{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clip.pause()});
 reduced.addEventListener('change',()=>{interrupt();position(time())});
 paint(0);
})();
