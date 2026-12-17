'use strict';
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const scenes = [
  ['07:12', '„Ich schaff keinen', 'Kilometer.“', $('#voice p').textContent],
  ['07:13', '„Nur bis zur', 'nächsten Laterne.“', '„Dann gehen wir“, sagt Mira. „Und dort entscheiden wir, ob wir umdrehen.“'],
  ['07:16', '„Schaffen wir', 'noch eine?“', 'Diesmal fragt Lena. Mira grinst. Die beiden sind an der ersten Laterne längst vorbei.']
];
const hero=$('#start'), video=$('#film'), toggle=$('#toggle'), stops=all('[data-step]');
const pictures=all('.frames picture');
const moments=[0,10,20,30];
const budgetMode=navigator.connection?.saveData;
let step=0, startTouch, pending=null, playing=false, raf=0, request=0;
video.defaultMuted=video.muted=true;
let audible=false, heard=false;
const sound=$('#sound');
function setSound(on){
  audible=on;
  video.muted=!on;
  sound.dataset.audible=String(on);
  sound.title=on?'Ton ausschalten':heard?'Ton anschalten':'Mit Ton abspielen';
  sound.setAttribute('aria-label',sound.title);
  sound.querySelector('span').textContent=on?'Ton aus':heard?'Ton an':'Mit Ton';
  sound.querySelector('use').setAttribute('href',on?'#quiet':'#speaker');
}
sound.onclick=()=>{
  if(audible){setSound(false);return}
  // The first deliberate tap should include the opening line, even after muted autoplay.
  if(!heard || video.ended)seek(0);
  setSound(true);
  heard=true;
  playback(true);
};

function progress(value){
  stops[step].style.setProperty('--progress',String(Math.max(0,Math.min(1,value))));
}
function caption(index){
  if(index===step)return;
  step=index;
  const [time,line,em,copy]=scenes[step];
  hero.dataset.page=step;
  $('#time').textContent=time+' Uhr';
  pictures.forEach((el,i)=>el.classList.toggle('on',i===step));
  stops.forEach((el,i)=>{
    if(i===step)el.setAttribute('aria-current','step');
    else el.removeAttribute('aria-current');
    el.classList.toggle('seen',i<step);
  });
  $('#voice').innerHTML='<h1>'+line+'<br><em>'+em+'</em></h1><p>'+copy+'</p>';
  $('#next span').textContent=step===2?'Zu Mira':'Weiter';
  if(!motion.matches) $('#voice').animate([{opacity:.42,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
}
// A single continuous clock keeps all three titles in sync even after buffering or a seek.
function sync(){
  if(pending!==null || video.seeking || video.readyState<2)return;
  const t=video.currentTime;
  caption(t>=moments[2]?2:t>=moments[1]?1:0);
  progress((t-moments[step])/(moments[step+1]-moments[step]));
  video.classList.add('visible');
}
function paint(){
  sync();
  if(playing && !motion.matches)raf=requestAnimationFrame(paint);
}
function controls(active){
  playing=active;
  cancelAnimationFrame(raf);
  hero.classList.toggle('paused',!active);
  const label=active?'Film pausieren':video.ended?'Film erneut abspielen':video.currentTime>0?'Film fortsetzen':'Film abspielen';
  toggle.setAttribute('aria-label',label);
  toggle.title=label;
  toggle.innerHTML=icon(active?'pause':'play');
  $('#voice').setAttribute('aria-live',active?'off':'polite');
  if(active)paint();
}
function seek(index){
  pending=index;
  caption(index);
  progress(0);
  video.classList.remove('visible');
  if(video.readyState>=1){
    video.currentTime=moments[index];
    pending=null;
  }
}
function playback(on){
  const turn=++request;
  if(!on){
    video.pause();
    controls(false);
    return;
  }
  if(video.ended)seek(0);
  if(!video.hasAttribute('src')){
    pending=step;
    video.src=video.dataset.src;
  }
  video.muted=!audible;
  controls(true);
  video.play().catch(()=>{
    if(request===turn)controls(false);
  });
}
function chapter(index){
  const resume=playing;
  seek((index+scenes.length)%scenes.length);
  if(resume)playback(true);
  else controls(false);
}
video.addEventListener('loadedmetadata',()=>{
  if(pending!==null){
    const target=moments[pending];
    pending=null;
    if(target>0)video.currentTime=target;
  }
});
video.addEventListener('seeked',sync);
video.addEventListener('timeupdate',sync);
video.addEventListener('playing',sync);
video.addEventListener('pause',()=>{if(video.paused)controls(false)});
video.addEventListener('ended',()=>{progress(1);controls(false)});
video.addEventListener('error',()=>{
  playback(false);
  video.classList.remove('visible');
  const msg=$('#filmstatus');
  msg.textContent='Film nicht verfügbar. Du kannst durch die Bilder blättern.';
  msg.hidden=false;
  toggle.hidden=true;
  sound.parentElement.hidden=true;
});
toggle.onclick=()=>playback(!playing);
stops.forEach(b=>b.onclick=()=>chapter(+b.dataset.step));
$('#next').onclick=()=>step===2?profile(0):chapter(step+1);
hero.addEventListener('touchstart',e=>{startTouch=e.touches.length===1?e.touches[0]:null},{passive:true});
hero.addEventListener('touchend',e=>{
  if(!startTouch)return;
  const x=startTouch.clientX-e.changedTouches[0].clientX;
  if(Math.abs(x)>60 && Math.abs(x)>Math.abs(startTouch.clientY-e.changedTouches[0].clientY)*1.5)chapter(step+Math.sign(x));
  startTouch=null;
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)playback(false)});
motion.onchange=()=>playback(false);
hero.addEventListener('focusin',e=>{if(e.target!==toggle && e.target.matches(':focus-visible'))playback(false)});
new IntersectionObserver(([entry])=>{
  if(entry.intersectionRatio<.12)playback(false);
},{threshold:.12}).observe(hero);
controls(false);
if(!motion.matches && !budgetMode && !document.hidden && (!location.hash||location.hash==='#start')){
  // Load the lightweight first image before fetching motion footage.
  window.addEventListener('load',()=>{
    if(!request && !motion.matches && !document.hidden && !step && hero.getBoundingClientRect().bottom>0)playback(true);
  },{once:true});
}

$('#readfilm').onclick=()=>modal(`
  <div class="bio">
    <div class="kicker">Lenas Geschichte · KI-Film</div>
    ${title('Nur bis zur nächsten Laterne.')}
    <h3>07:12 Uhr · Die Pause</h3>
    <p>Acht Monate lagen Lenas Laufschuhe im Schrank. Am Ufer der Lahn steht sie in ihrer orangefarbenen Jacke neben Mira, ihrer Trainerin. „Ich schaff keinen Kilometer.“ Lena schaut zu Boden und atmet aus. Mira nickt ihr zu. Als sich ihre Blicke wieder treffen, lächelt Lena.</p>
    <h3>07:13 Uhr · Die Laterne</h3>
    <p>„Dann gehen wir“, sagt Mira. „Nur bis zur nächsten Laterne. Und dort entscheiden wir, ob wir umdrehen.“ Die beiden gehen nebeneinander über das Herbstlaub. Rechts von ihnen leuchten die Laternen. Links spiegelt sich die Morgensonne im Wasser.</p>
    <h3>07:16 Uhr · Noch eine?</h3>
    <p>„Schaffen wir noch eine?“ Diesmal fragt Lena. Die erste Laterne liegt schon hinter ihnen. Lena lacht und läuft los. Mira läuft dicht hinter ihr. Lena schaut nach vorn und grinst.</p>
    <button class="cta" data-end>Zurück zum Film</button>
  </div>`);

// All people, offers and route coordinates here are illustrative.
const people=[
 {name:'Mira Feld',city:'Limburg',img:'mira',goals:[1,2],focus:'Lauftraining und Wiedereinstieg',quote:'Du gibst das Tempo vor. Auch wenn wir die ganze Runde gehen.',first:'Wir gehen an der Lahn entlang. Du erzählst mir, wann du zuletzt gern gelaufen bist. Lust auf ein paar Laufschritte? Du wählst die Laterne, an der wir wieder ins Gehen wechseln.',take:'Zum Schluss suchen wir eine kleine Runde aus, die auch an einem vollen Dienstag in deinen Tag passt.',ask:'Ich möchte nach einer längeren Pause wieder laufen. Können wir die erste Runde zusammen gehen?'},
 {name:'Ben Amani',city:'Diez',img:'ben',goals:[1,3],focus:'Krafttraining im Studio',quote:'Ich zeige dir, wie du dich auch allein im Studio zurechtfindest.',first:'Wir suchen uns eine ruhige Ecke im Studio. Du zeigst mir, was du schon kennst. Dann probieren wir eine Kniebeuge und stellen das erste Gerät zusammen ein.',take:'Wir halten Sitzhöhe und Gewicht fest. Beim nächsten Besuch weißt du, wo du anfangen kannst.',ask:'Ich bin im Studio oft unsicher. Können wir gemeinsam die Geräte durchgehen?'},
 {name:'Eva Marten',city:'Online',img:'evi',goals:[4,3],focus:'Kraft und Beweglichkeit zu Hause',quote:'Zeig mir, wie viel Platz du zwischen Sofa und Tisch hast.',first:'Im Videoanruf schauen wir uns an, wo du zu Hause trainieren kannst. Wir nutzen einen Stuhl und probieren gemeinsam zwei Übungen aus.',take:'Du bekommst eine kurze Abfolge, die du direkt in der nächsten Arbeitspause ausprobieren kannst.',ask:'Ich möchte zu Hause beweglicher werden. Wie läuft eine erste Videostunde ab?'},
 {name:'Tom Lenz',city:'Elz',goals:[1,4],focus:'Wiedereinstieg und Beweglichkeit im Freien'},
 {name:'Nora Weiß',city:'Wiesbaden',goals:[2],focus:'Lauftechnik und Vorbereitung auf die ersten fünf Kilometer'},
 {name:'Jule Kern',city:'Online',goals:[1,2],focus:'Online-Laufplanung für den Wiedereinstieg'}
];
const places={'Limburg':[50.39,8.06,'65549','65550','65551','65552','65553','65554','65555','65556'],'Diez':[50.37,8.01,'65582'],'Elz':[50.41,8.03,'65604'],'Wiesbaden':[50.08,8.24,'65183','65185'],'Frankfurt':[50.11,8.68,'60311'],'Koblenz':[50.36,7.59,'56068']};
const cities=Object.keys(places);
$('#cities').innerHTML=cities.map(c=>'<option value="'+c+'"></option>').join('');
const where=$('#where'),range=$('#range'),goal=$('#goal'),mode=$('#mode');
const saved=new Set();
function kmValue(){
  const raw=range.value.trim().replace(',','.');
  return /^(?:[0-9]+(?:[.][0-9]*)?|[.][0-9]+)$/.test(raw) && Number.isFinite(+raw)?+raw:null;
}
function adjustKm(delta){
  const next=Math.max(0,(kmValue()??25)+delta);
  range.value=String(Number(next.toFixed(5))).replace('.',',');
  render();
}
all('[data-delta]').forEach(button=>button.onclick=()=>adjustKm(+button.dataset.delta));
range.addEventListener('keydown',e=>{
  if(e.key==='ArrowUp' || e.key==='ArrowDown'){
    e.preventDefault();
    adjustKm(e.key==='ArrowUp'?1:-1);
  }
});
$('#use-city').onclick=()=>{where.value='Limburg';render();where.focus()};
function distance(a,b){
  const [x,y]=places[a],[u,v]=places[b];
  return Math.round(Math.hypot((x-u)*111,(y-v)*71)*10)/10;
}
const img=p=>p.img?'../img/'+p.img+'.webp':'../trainerfinden-monogramm.svg';
const heart=i=>'<button class="heart" data-heart="'+i+'" aria-pressed="'+saved.has(i)+'" aria-label="'+people[i].name+' merken">'+icon('heart')+'</button>';
function card(i,location,compact=false){
  const p=people[i];
  const btn='<button class="open" data-'+(p.img?'profile':'contact')+'="'+i+'" aria-label="'+(p.img?'Profil ansehen':'Kontakt')+' – '+p.name+'">'+(p.img?'Profil ansehen':'Kontakt')+icon('go')+'</button>';
  if(!p.img || compact)return '<article class="row"><img alt="" src="'+img(p)+'"><div class="text"><small>'+location+'</small><h3>'+p.name+'</h3><p>'+p.focus+'</p></div>'+btn+heart(i)+'</article>';
  return '<article class="card"><div class="portrait"><img loading="lazy" src="'+img(p)+'" alt=""><div class="caption"><span>'+location+' · '+['Lauftraining','Krafttraining','Beweglichkeit'][i]+'</span><h3>'+p.name+'</h3></div></div>'+heart(i)+'<p>„'+p.quote+'“</p>'+btn+'</article>';
}
function render(){
  const online=mode.selectedIndex===2;
  where.disabled=online;
  const q=online?'':where.value.trim().toLowerCase().replace(/ an der lahn$| a\. d\. lahn$| am main$/,'');
  const city=q && cities.find(c=>c.toLowerCase()===q || places[c].slice(2).includes(q));
  const km=kmValue();
  const g=goal.selectedIndex;
  const valid=km!==null;
  const radiusLabel=valid?km.toLocaleString('de-DE',{maximumFractionDigits:5})+' km':'';
  $('[data-delta="-1"]').disabled=km===0;
  range.setAttribute('aria-invalid',String(!valid));
  $('#use-city').hidden=online || !!city || !valid;
  $('#range-help').textContent=!valid?'Gib eine Zahl ab 0 ein, zum Beispiel 7,5.':
    online?'Online ist der Ort egal. Dein Umkreis bleibt für die Suche vor Ort erhalten.':
    city?radiusLabel+' Luftlinie ab '+city+'.'+(mode.selectedIndex===0?' Online-Angebote sind ortsunabhängig.':''):
    q?'Wähle einen Beispielort. Dieser Ort ist in der Vorschau nicht hinterlegt.':
    'Wähle einen Ort für deinen Umkreis von '+radiusLabel+'.';
  const hits=people.map((p,i)=>({i,p,d:city && p.city!=='Online'?distance(city,p.city):0})).filter(({p})=>!g || p.goals.includes(g));
  const local=online?[]:hits.filter(({p})=>p.city!=='Online').sort((a,b)=>a.d-b.d);
  const close=local.filter(({d})=>!q || (city && valid && d<=km));
  const remote=mode.selectedIndex===1?[]:hits.filter(({p})=>p.city==='Online');
  const total=close.length+remote.length;
  const count=total+(total===1?' Beispielprofil':' Beispielprofile');
  $('#status').textContent=count+(city && valid?' · '+radiusLabel:'');
  $('#reset').hidden=!where.value && !mode.selectedIndex && !g && range.value==='25';
  function group(items,title){
    if(!items.length)return '';
    const display=({p,i,d})=>card(i,p.city+(city && p.city!=='Online'?' · '+d.toLocaleString('de-DE')+' km':''));
    return (title?'<h3 class="group">'+title+'</h3>':'')+'<div class="grid">'+items.filter(x=>x.p.img).map(display).join('')+'</div>'+items.filter(x=>!x.p.img).map(display).join('');
  }
  let empty='';
  if((!online && !close.length) || !total){
    const unknown=q && !city;
    let message=unknown?'Probiere Limburg (65549), Diez (65582), Elz (65604), Wiesbaden, Frankfurt oder Koblenz.':!valid?'Gib einen Umkreis ab 0 km ein.':'Wähle ein anderes Ziel oder eine andere Trainingsart.';
    if(city && valid && local.length)message='Das nächste Beispiel liegt rund '+Math.ceil(local[0].d)+' km entfernt.';
    empty='<div class="empty"><h3>'+(unknown?'Dieser Ort fehlt in der Vorschau.':online?'Kein passendes Online-Profil.':'Kein passendes Profil vor Ort.')+'</h3><p>'+message+'</p>'+(city && valid && local.length?'<button class="link" data-expand="'+Math.ceil(local[0].d)+'">Auf '+Math.ceil(local[0].d)+' km erweitern</button>':'')+'<button class="link" data-clear>Alle zeigen</button></div>';
  }
  $('#list').innerHTML=empty+((q||mode.selectedIndex)?group(close,'Vor Ort')+group(remote,'Online · ortsunabhängig'):group([...close,...remote],''));
}
function reset(){
  where.value='';range.value='25';goal.selectedIndex=mode.selectedIndex=0;
  render();where.focus();
}
[where,goal,range,mode].forEach(el=>el.addEventListener('input',render));
$('#reset').onclick=reset;
render();

const dialog=$('dialog'),panel=$('#panel');
function modal(html){
  playback(false);
  panel.innerHTML=html;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  $('#dialogtitle').focus({preventScroll:true});
}
$('.dismiss').onclick=()=>dialog.close();
dialog.onclick=e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)dialog.close();
};
const title=text=>'<h2 id="dialogtitle" tabindex="-1">'+text+'</h2>';
function profile(i){
  const p=people[i];
  modal(`<div class="fullprofile">
    <div class="profilephoto"><img alt="" src="${img(p)}"><div><small>Beispielprofil · ${p.city}</small>${title(p.name)}</div></div>
    <div class="bio">
    <div class="line"><strong>${p.focus}</strong>${heart(i)}</div>
    <h3>Deine erste Stunde</h3><p>${p.first}</p>
    <h3>Was du mitnimmst</h3><p>${p.take}</p>
    <button class="cta" data-contact="${i}">Kontakt mit ${p.name.split(' ')[0]} ${icon('arrow')}</button>
    <p class="note">Fiktives Premiumprofil · KI-Porträt</p></div></div>`);
}
function contact(i){
  const p=people[i],name=p.name.split(' ')[0];
  modal('<div class="bio">'+(p.img?'<button class="back" data-profile="'+i+'">'+icon('arrow')+'Zurück zum Profil</button>':'')+'<div class="kicker">Kontaktvorschau</div>'+title('Hallo '+name+'!')+'<p>Über den Link auf der Trainerkarte erreichst du '+name+' direkt. So könnte deine erste Nachricht aussehen.</p><blockquote>Hallo '+name+', '+(p.ask||'ich interessiere mich für dein Angebot „'+p.focus+'“. Wie können wir uns kennenlernen?')+'</blockquote><p class="note">Beispiel für '+p.name+' · '+p.city+'. Hier öffnet sich keine externe Seite. Es wird nichts gesendet.</p><button class="cta" data-end>Zurück zur Seite</button></div>');
}
function shortlist(){
  modal('<div class="bio"><div class="kicker">Für diesen Besuch</div>'+title('Merkliste')+ (saved.size?[...saved].map(i=>card(i,people[i].city,true)).join(''):'<p>Tippe auf das Herz bei einem Profil. Hier findest du deine Auswahl wieder, bis du die Seite neu lädst.</p>')+'<a class="cta" href="#suche" data-end>Zur Trainersuche '+icon('arrow')+'</a></div>');
}
function mark(i){
  saved.has(i)?saved.delete(i):saved.add(i);
  all('[data-heart="'+i+'"]').forEach(b=>b.setAttribute('aria-pressed',String(saved.has(i))));
  all('[data-saved]').forEach(b=>{
    b.classList.toggle('has',!!saved.size);
    b.querySelector('b').hidden=!saved.size;
    b.querySelector('b').textContent=saved.size;
    b.setAttribute('aria-label','Merkliste ('+saved.size+')');
  });
  if(dialog.open && $('#dialogtitle').textContent==='Merkliste')shortlist();
}
function compare(premium){
  all('[data-plan]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.plan===premium)));
  $('#sample').innerHTML=premium?'<button class="samplepic" data-profile="0"><img loading="lazy" src="../img/mira.webp" alt=""><span class="caption">„Du gibst das Tempo vor. Auch wenn wir die ganze Runde gehen.“<span>Miras Profil ansehen '+icon('go')+'</span></span></button>':'<div class="basic"><img class="profilelogo" src="../trainerfinden-monogramm.svg" alt=""><h3>Mira Feld</h3><p>Limburg · Lauftraining und Wiedereinstieg</p><button class="link" data-contact="0">Kontakt ansehen</button></div>';
  $('#offer').innerHTML=(premium?
    '<h3>Deine eigene Seite</h3><strong>36 € im ersten Jahr</strong><p>Zeig dein Gesicht und erzähl, wie du trainierst. Verlinke deine Website und Instagram. Wenn du magst, zeig ein kurzes Video.</p><p>Nach deiner Freigabe stellen wir dich einmal auf Instagram vor.</p><small>Jährlich per Rechnung. Ab dem zweiten Jahr regulär 49 € pro Jahr. Für die ersten 50 gilt der Preisvorteil unten.</small>':
    '<h3>Deine Trainerkarte</h3><strong>0 € · dauerhaft kostenlos</strong><p>Deine Karte zeigt, wo du trainierst, ob du online coachst und worauf du dich spezialisierst. Ein Link führt direkt zu deiner Website oder zu Instagram.</p>')+
    '<small>Alle Preise brutto · Stand 13.12.2026</small><button class="cta" data-inquiry="'+premium+'">'+(premium?'Private Vorschau anfragen':'Kostenlose Karte anfragen')+icon('arrow')+'</button><small>'+(premium?'Erst die private Vorschau. Dann entscheidest du, ob du buchst.':'Du siehst einen Beispieltext für deine Anfrage.')+'</small>';
  if(!motion.matches)$('#sample').animate([{opacity:.3,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:350});
}
function inquiry(premium){
  modal('<div class="bio"><div class="kicker">Beispielanfrage</div>'+title(premium?'Private Vorschau':'Kostenlose Karte')+'<p>So könnte deine E-Mail an Michael aussehen.</p><blockquote>Hallo Michael, ich möchte '+(premium?'mir mein Premiumprofil unverbindlich ansehen. Schickst du mir eine private Vorschau?':'eine dauerhaft kostenlose Trainerkarte anfragen.')+' Ich bin Mira und biete in Limburg Lauftraining für den Wiedereinstieg an.</blockquote><p class="note">In der Vorschau wird keine E-Mail verschickt und nichts gebucht.</p><button class="cta" data-end>Zurück zum Vergleich</button></div>');
}
compare(1);
document.addEventListener('click',e=>{
  const button=e.target.closest('button,a');
  if(!button)return;
  const d=button.dataset;
  if('profile' in d)profile(+d.profile);
  if('contact' in d)contact(+d.contact);
  if('heart' in d)mark(+d.heart);
  if('plan' in d)compare(+d.plan);
  if('saved' in d)shortlist();
  if('inquiry' in d)inquiry(+d.inquiry);
  if('end' in d)dialog.close();
  if('clear' in d)reset();
  if('expand' in d){range.value=d.expand;render();range.focus()}
});

// The arrow shares the same travel as the key. Its bevel catches the pointer's light.
const keySelector='.cta,.pro,.heart,.saved,.dismiss,.back,.open,.meet,#next,#readfilm,#toggle,#sound,.stops button,.switch button,.stepper button,#reset,#use-city,.link,.samplepic,summary';
function finishKeys(root){
  for(const key of root.querySelectorAll('.cta:not(.finished)')){
    const cap=document.createElement('span');
    cap.className='key-label';
    const end=document.createElement('span');
    end.className='key-end';
    end.setAttribute('aria-hidden','true');
    const glyph=key.querySelector('svg');
    if(glyph)end.append(glyph);
    else end.innerHTML=icon('arrow');
    cap.append(...key.childNodes);
    key.append(cap,end);
    key.classList.add('finished');
  }
}
finishKeys(document);
const keyUpdates=new MutationObserver(entries=>{
  for(const entry of entries){
    if(entry.addedNodes.length && !entry.target.closest('.cta'))finishKeys(entry.target);
  }
});
for(const root of [$('#offer'),$('#panel')])keyUpdates.observe(root,{childList:true});
let down=null,lit=null;
function up(){
  if(!down)return;
  down.classList.remove('pushed');
  down=null;
}
function unlight(){
  if(!lit)return;
  for(const property of ['--shine','--beam','--tilt-x','--tilt-y'])lit.style.removeProperty(property);
  lit=null;
}
document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||motion.matches)return;
  const key=e.target.closest(keySelector);
  if(lit!==key)unlight();
  if(!key||key.disabled)return;
  lit=key;
  const r=key.getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  key.style.setProperty('--shine',Math.round(x*100)+'%');
  key.style.setProperty('--beam',Math.round(y*100)+'%');
  key.style.setProperty('--tilt-x',((.5-y)*5).toFixed(2)+'deg');
  key.style.setProperty('--tilt-y',((x-.5)*3).toFixed(2)+'deg');
},{passive:true});
document.addEventListener('pointerdown',e=>{
  up();
  const key=e.target.closest(keySelector);
  if(!key||key.disabled||e.button!==0)return;
  down=key;key.classList.add('pushed');
},{passive:true});
for(const event of ['pointerup','pointercancel','dragstart','blur'])window.addEventListener(event,up);
document.addEventListener('pointerout',e=>{if(!e.relatedTarget){up();unlight()}});
document.addEventListener('keydown',e=>{
  if((e.key===' '||e.key==='Enter') && !e.repeat && e.target.matches('button,a,summary')){
    up();down=e.target;down.classList.add('pushed');
  }
});
document.addEventListener('keyup',up);
motion.addEventListener('change',unlight);


// Keep the caption text inside the visible crop, independent of the native video frame.
const subtitleTrack=video.textTracks[0],cc=$('#cc'),words=$('#words');
function showWords(){
  const enabled=cc.getAttribute('aria-pressed')==='true';
  const lines=enabled?Array.from(subtitleTrack.activeCues||[],c=>c.text).join(' '):'';
  words.textContent=lines;
  words.hidden=!lines;
}
cc.addEventListener('click',()=>{
  const enable=cc.getAttribute('aria-pressed')!=='true';
  cc.setAttribute('aria-pressed',String(enable));
  cc.title=enable?'Untertitel ausschalten':'Untertitel einschalten';
  if(enable)subtitleTrack.mode='hidden';
  showWords();
});
subtitleTrack.addEventListener('cuechange',showWords);
