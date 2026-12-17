(() => {
  'use strict';
  const en = document.documentElement.lang === 'en';
  const tr = (de,uk)=>en?uk:de;
  const $ = sel=>document.querySelector(sel);
  const el = (name,cls,text)=>{
    const node=document.createElement(name);
    if(cls) node.className=cls;
    if(text!=null) node.textContent=text;
    return node;
  };
  const button = (label,cls,press,handler)=>{
    const node=el('button',cls,label);
    node.type='button';
    if(press!=null) node.setAttribute('aria-pressed',String(press));
    node.addEventListener('click',handler);
    return node;
  };
  const demo = document.body.dataset.demo==='true';
  const assets = document.body.dataset.assets;
  const fmt = new Intl.NumberFormat(en?'en-GB':'de-DE');
  const groups = [
    [tr('Aufträge & Fähigkeiten','Work & skills'),['photo','video','ugc','hosting','acting','singing','stunts']],
    [tr('Produkte ausdrücklich willkommen','Products explicitly welcomed'),['fashion','gear','food']],
    [tr('Sport','Sports'),['fitness','strength','running','yoga','cycling']],
    [tr('Sprachen','Languages'),['de','en','fr','es','it']]
  ];
  const labels = {
    photo:tr('Foto','Photo'),video:'Video',ugc:'UGC',hosting:tr('Moderation','Presenting'),acting:tr('Schauspiel','Acting'),
    singing:tr('Gesang','Singing'),stunts:'Stunts',fashion:'Fashion',gear:'Equipment',food:tr('Ernährung','Nutrition'),
    fitness:'Fitness',strength:tr('Krafttraining','Strength training'),running:tr('Laufen','Running'),yoga:'Yoga',cycling:tr('Radsport','Cycling'),
    de:tr('Deutsch','German'),en:tr('Englisch','English'),fr:tr('Französisch','French'),es:tr('Spanisch','Spanish'),it:tr('Italienisch','Italian'),
    influencer:'Influencer',travel:tr('Reisebereit','Willing to travel'),saved:tr('Merkliste','Saved')
  };
  const platforms={instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube'};
  const aliases = {
    photo:'foto fotos fotografie fotoshooting photos photography shooting',video:'film videos reels',ugc:'creator creators',
    hosting:'moderator moderatorin moderation presenter presenting host',fashion:'mode kleidung sportmode apparel activewear',
    gear:'equipment ausstattung zubehor ausrustung',food:'nahrung ernahrung nutrition supplements',
    strength:'kraft gym krafttraining bodybuilding',fitness:'sport',running:'laufen laufsport jogging',
    cycling:'radsport radfahren',singing:'gesang singen',acting:'schauspiel',stunts:'stunt',influencer:'influencerin influencers',
    de:'deutsch german',en:'englisch english',fr:'franzosisch french',es:'spanisch spanish',it:'italienisch italian',
    travel:'reisen reisebereit',instagram:'insta ig',koln:'cologne koeln',munchen:'munich muenchen',dusseldorf:'duesseldorf'
  };
  const synonyms=new Map();
  for(const [key,words] of Object.entries(aliases)) for(const word of words.split(' ')) synonyms.set(word,key);
  const normalize=value=>value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim();
  const tokens=value=>normalize(value).split(' ').filter(Boolean).map(w=>synonyms.get(w)||w);
  const reads=()=>new URLSearchParams(location.hash.slice(1));
  const param=reads();
  const query=$('#query'), sort=$('#sort'), grid=$('#grid'), sheet=$('#facets'), profile=$('#profile');
  const small=matchMedia('(max-width:510px)');
  const placeholder=query.placeholder;
  function adjustHint(){query.placeholder=small.matches?tr('Name, Ort, Talent','Name, city, skill'):placeholder}
  adjustHint();small.addEventListener('change',adjustHint);
  const ranks=['1000','5000','10000','25000','50000','100000','250000','500000','1000000'];
  const perPage=12;
  let page=Math.max(1,Math.min(10000,parseInt(param.get('page'),10)||1));
  let saved=[];
  try {saved=JSON.parse(sessionStorage.getItem('ath-casting-list')||'[]').filter(x=>typeof x==='string').slice(0,100)} catch {}
  const blank=()=>({tags:[],city:'',platform:'',min:''});
  let state={
    tags:[...new Set(param.getAll('tag').filter(k=>Object.hasOwn(labels,k)))],
    city:(param.get('city')||'').slice(0,60),
    platform:Object.hasOwn(platforms,param.get('platform'))?param.get('platform'):'',
    min:ranks.includes(param.get('min'))?param.get('min'):''
  };
  query.value=(param.get('q')||'').slice(0,96);
  if(['az','reach'].includes(param.get('order'))) sort.value=param.get('order');
  const icon = key=>{
    if (['fashion','gear','food'].includes(key))return window.athFit.symbol(key,'');
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    path.setAttribute('d',key==='saved'?'M6 3h12v18l-6-4-6 4z':'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0');
    svg.append(path);
    return svg;
  };
  const countFilters=f=>f.tags.length+Number(!!f.city.trim())+Number(!!f.platform)+Number(!!f.min);
  const title=n=>n===1?tr('1 Profil','1 profile'):fmt.format(n)+tr(' Profile',' profiles');
  function media(item,platform) {
    return platform?item.channels[platform]||0:Math.max(0,...Object.values(item.channels));
  }
  function searchLocal(f,words,city) {
    const rank=new Map();
    const rows=window.athExamples.filter(item=>{
      if(f.tags.includes('saved')&&!saved.includes(item.id)) return false;
      const available=[...item.tags,...Object.keys(item.channels),...Object.keys(item.products).filter(k=>item.products[k]==='yes')];
      const fields=[...tokens(item.name+' '+item.city),...available];
      if(!f.tags.every(tag=>tag==='saved'||available.includes(tag)))return false;
      if((f.platform||f.min)&&(!item.tags.includes('influencer')||media(item,f.platform)<(+f.min||1)))return false;
      if(!city.every(word=>tokens(item.city).some(v=>v.startsWith(word))))return false;
      if(!words.every(word=>fields.some(v=>v.startsWith(word)))) return false;
      rank.set(item,words.filter(word=>fields.includes(word)).length);
      return true;
    });
    rows.sort((a,b)=>(sort.value==='reach'?media(b,f.platform)-media(a,f.platform):sort.value==='fit'?rank.get(b)-rank.get(a):0)
        ||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
    return {total:rows.length,items:rows.slice((page-1)*perPage,page*perPage)};
  }
  function parameters(f,server=false) {
    const p=new URLSearchParams();
    if(query.value.trim())p.set('q',server?tokens(query.value).join(' '):query.value.trim());
    if(f.city.trim())p.set('city',server?tokens(f.city).join(' '):f.city.trim());
    for(const key of ['platform','min'])if(f[key])p.set(key,f[key]);
    for(const tag of f.tags)p.append('tag',tag);
    if(server&&f.tags.includes('saved'))saved.forEach(id=>p.append('id',id));
    if(sort.value!=='fit')p.set('order',sort.value);
    if(page>1)p.set('page',page);
    return p;
  }
  function updateAddress(){
    const hash=parameters(state).toString();
    const url=new URL(location.href);
    url.hash=hash;
    history.replaceState(null,'',url);
    for(const link of document.querySelectorAll('.languages a'))link.hash=hash;
  }
  $('.languages [aria-current]').onclick=event=>event.preventDefault();
  function photo(item,index){
    const img=el('img');
    img.src=demo?assets+item.images[index]:item.images[index];
    img.alt=item.name+' · '+(demo?(index?tr('Kampagne','Campaign'):tr('Im Gym','In the gym')):tr('Portfolio','Portfolio'));
    img.loading='lazy';
    return img;
  }
  function names(item,group) {
    return group.filter(tag=>item.tags.includes(tag)).map(key=>labels[key]).join(' · ');
  }
  function reach(item){
    const box=el('div','audience');
    if(!item.tags.includes('influencer'))return box;
    box.append(el('strong','','Influencer'));
    for(const [key,count] of Object.entries(item.channels)){
      box.append(el('span','',platforms[key]+' '+fmt.format(count)));
    }
    return box;
  }
  function saveButton(item){
    const update=btn=>{
      const active=saved.includes(item.id);
      btn.setAttribute('aria-pressed',String(active));
      btn.title=item.name+' · '+(active?tr('Von Merkliste entfernen','Remove from saved'):tr('Merken','Save profile'));
      btn.setAttribute('aria-label',btn.title);
    };
    const btn=button('','round save',false,()=>{
      if(saved.includes(item.id))saved=saved.filter(value=>value!==item.id);
      else if(saved.length<100)saved.push(item.id);
      else {$('#count').textContent=tr('Maximal 100 gemerkte Profile','Save up to 100 profiles');return}
      try{sessionStorage.setItem('ath-casting-list',JSON.stringify(saved))}catch{}
      update(btn);
      if(state.tags.includes('saved'))refresh();else quick();
    });
    btn.append(icon('saved'));update(btn);
    return btn;
  }
  function detail(item){
    const gallery=el('div','gallery'), content=el('div','person-copy');
    gallery.append(photo(item,0));
    if(item.images.length>1){
      const modes=el('div','switches');
      item.images.forEach((_,i)=>{
        const btn=button(demo?[tr('Im Gym','In the gym'),tr('Kampagne','Campaign')][i]:String(i+1),'',!i,()=>{
          for(const node of modes.children)node.setAttribute('aria-pressed',String(node===btn));
          gallery.firstElementChild.replaceWith(photo(item,i));
        });
        modes.append(btn);
      });
      gallery.append(modes);
    }
    const heading=el('h2','',item.name);heading.id='person-title';
    content.append(el('small','note',demo?tr('Fiktives KI-Profil · nicht buchbar','AI example · not bookable'):tr('Athlevato · Profil','Athlevato · Profile')),heading,
      el('strong','',item.city+(item.tags.includes('travel')?' · '+labels.travel:'')),el('p','',item.intro[+en]||item.intro[0]),
      el('p','more',groups.map(([,keys])=>names(item,keys)).filter(Boolean).join(' · ')));
    content.append(window.athFit.fit(item));
    if (item.tags.includes('influencer')){
      content.append(reach(item),el('small','note',tr('Follower je Plattform. Die Kanäle werden einzeln gezählt.','Followers per platform. Channels are counted separately.')));
    }
    if(!demo){
      const ask=el('a','enquire main-key',tr('Dieses Model anfragen','Enquire about this model'));
      ask.href='../?model='+encodeURIComponent(item.id)+'#produktionsanfrage';
      content.append(ask);
    }
    $('#person').replaceChildren(gallery,content);
    profile.showModal();profile.scrollTop=0;
  }
  function card(item){
    const tile=el('article','tile'),frame=el('div','frame'),body=el('div','body'),line=el('div','line');
    frame.append(photo(item,0));
    if(demo)body.append(el('small','note',tr('KI-Beispielprofil','AI sample profile')));
    const place=el('span','place',item.city);place.prepend(icon('pin'));
    line.append(el('h3','',item.name),place,saveButton(item));
    body.append(line,el('p','roles',names(item,groups[0][1])));
    if(item.tags.includes('influencer'))body.append(reach(item));
    const bottom=el('div','tile-bottom');
    const open=button(tr('Profil ansehen ↗','View profile ↗'),'inspect main-key',null,()=>detail(item));
    open.setAttribute('aria-label',tr('Profil ansehen','View profile')+' · '+item.name);
    open.setAttribute('aria-haspopup','dialog');
    bottom.append(window.athFit.fit(item,true),open);
    body.append(bottom);tile.append(frame,body);
    return tile;
  }
  function reset(){
    query.value='';sort.value='fit';state=blank();refresh();query.focus({preventScroll:true});
  }
  function empty(error=false){
    const box=el('div','empty');
    const only=state.tags.includes('saved')&&!saved.length;
    box.append(el('h2','',error?tr('Suche nicht erreichbar','Search unavailable'):only?tr('Deine Merkliste ist leer.','No saved profiles yet.'):tr('Kein passendes Profil.','No matching profiles.')),
      el('p','',error?tr('Versuche es gleich noch einmal.','Please try again shortly.'):only?tr('Tippe auf das Lesezeichen am Profil. Deine Auswahl bleibt in diesem Tab erhalten.','Tap a bookmark to keep a profile in this tab.'):tr('Entferne einen Filter oder kürze den Suchbegriff.','Try removing a filter or shortening your search.')),
      button(error?tr('Erneut versuchen','Retry'):tr('Alle Profile zeigen','Show all profiles'),'main-key',null,error?()=>refresh(false):reset));
    return box;
  }
  function toggle(f,key){
    if(f.tags.includes(key)){
      f.tags=f.tags.filter(v=>v!==key);
      if(key==='influencer')f.min=f.platform='';
    }else f.tags.push(key);
  }
  function choice(key,f,action){
    const btn=button(labels[key]+(key==='saved'?' ('+saved.length+')':''),'toggle '+key,f.tags.includes(key),action);
    btn.dataset.tag=key;
    if(['fashion','food','gear','saved'].includes(key))btn.prepend(icon(key));
    return btn;
  }
  function quick(){
    const area=$('#quick'), focus=area.contains(document.activeElement)?document.activeElement.dataset.tag:'';
    area.replaceChildren();
    for(const key of new Set(['fashion','influencer','ugc','hosting',...state.tags.filter(x=>x!=='saved')])){
      area.append(choice(key,state,()=>{toggle(state,key);refresh()}));
    }
    for(const [key,name] of Object.entries({city:state.city,platform:platforms[state.platform],min:state.min?fmt.format(+state.min)+'+':''})){
      if(name)area.append(button(name+' ×','',true,()=>{state[key]='';refresh()}));
    }
    area.append(choice('saved',state,()=>{toggle(state,'saved');refresh()}));
    if(focus)area.querySelector('[data-tag="'+focus+'"]')?.focus({preventScroll:true});
    const number=countFilters(state);
    $('#filters span').textContent=tr('Filter','Filters')+(number?' · '+number:'');
    $('#reset').hidden=!number&&!query.value&&sort.value==='fit';
  }
  let pending,timer;
  async function render(jump=false){
    const request=new AbortController();
    pending=request;
    try{
      let data;
      if(demo)data=searchLocal(state,tokens(query.value),tokens(state.city));
      else{
        const response=await fetch('/api/models/?'+parameters(state,true),{signal:request.signal,credentials:'omit'});
        if(!response.ok)throw Error('search');
        data=await response.json();
      }
      if(request.signal.aborted)return;
      const last=Math.max(1,Math.ceil(data.total/perPage));
      if(page>last){page=last;refresh(false);return}
      $('#count').textContent=title(data.total);
      grid.classList.toggle('many',data.items.length>2);
      grid.replaceChildren(...(data.total?data.items.map(card):[empty()]));
      const nav=$('#pages');nav.replaceChildren();
      if(last>1){
        const move=n=>{page=n;refresh(false,true)};
        if(page>1)nav.append(button(tr('← Zurück','← Previous'),'',null,()=>move(page-1)));
        nav.append(el('span','',page+' / '+fmt.format(last)));
        if(page<last)nav.append(button(tr('Weiter →','Next →'),'',null,()=>move(page+1)));
      }
      if(jump){$('#count').focus({preventScroll:true});$('#count').scrollIntoView({block:'start',behavior:'instant'})}
    }catch(error){
      if(request.signal.aborted)return;
      $('#pages').replaceChildren();grid.replaceChildren(empty(true));$('#count').textContent=tr('Suche pausiert','Search paused');
      if(demo)throw error;
    }finally{if(!request.signal.aborted)grid.setAttribute('aria-busy','false')}
  }
  function refresh(restart=true,jump=false,delay=0){
    pending?.abort();clearTimeout(timer);
    if(restart)page=1;
    quick();updateAddress();
    grid.setAttribute('aria-busy','true');
    timer=setTimeout(()=>render(jump),delay);
  }
  function openFilters(){
    const draft={...state,tags:[...state.tags]};
    const fields=$('#fields');
    const section=label=>{
      const block=el('fieldset');block.append(el('legend','',label));fields.append(block);
      return block;
    };
    fields.replaceChildren(el('p','',tr('Alle gewählten Merkmale müssen passen.','Profiles must match all selected criteria.')));
    function choices(block,keys){
      const row=el('div','choices');
      keys.forEach(key=>{
        const btn=choice(key,draft,()=>{
          toggle(draft,key);btn.setAttribute('aria-pressed',String(draft.tags.includes(key)));
          if(key==='influencer'){platform.value=draft.platform;min.value=draft.min}
        });
        row.append(btn);
      });
      block.append(row);return row;
    }
    const region=section(tr('Ort & Mobilität','Location & travel'));
    const city=el('input');city.type='search';city.maxLength=60;city.value=draft.city;
    city.placeholder=tr('z. B. Hamburg','e.g. Hamburg');city.setAttribute('aria-label',tr('Stadt','City'));
    city.oninput=()=>draft.city=city.value;
    const field=el('label','finder');field.append(city);region.append(field);
    choices(region,['travel']);
    const social=section(tr('Influencer & Reichweite','Influencers & audience'));
    const creator=choices(social,['influencer']).firstChild;
    const network=el('div','network');
    function dropdown(key,label,options){
      const box=el('label','',label), select=el('select');select.name=key;
      for(const [value,name] of options)select.append(new Option(name,value));
      select.value=draft[key];
      select.onchange=()=>{
        draft[key]=select.value;
        if(select.value&&!draft.tags.includes('influencer'))creator.click();
      };
      box.append(select);network.append(box);return select;
    }
    const platform=dropdown('platform',tr('Plattform','Platform'),[['',tr('Alle Plattformen','Any platform')],...Object.entries(platforms)]);
    const min=dropdown('min',tr('Follower je Plattform','Followers per platform'),[['',tr('Egal','Any')],...ranks.map(n=>[n,fmt.format(+n)+'+'])]);
    social.append(network,el('p','',tr('Das Model veröffentlicht auf einem eigenen Kanal. UGC kann auch nur für deine Marke produziert werden.','The model posts on their own channel. UGC may be produced just for your brand.')));
    for(const [title,keys] of groups)choices(section(title),keys);
    $('#apply').onclick=()=>{state=draft;sheet.close();refresh()};
    $('#clear').onclick=()=>{state=blank();sheet.close();refresh()};
    sheet.showModal();sheet.scrollTop=0;
  }
  for(const dialog of [profile,sheet]){
    dialog.querySelector('.close').onclick=()=>dialog.close();
    dialog.addEventListener('click',event=>{
      if(event.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
    });
  }
  query.oninput=()=>refresh(true,false,demo?0:170);
  query.onkeydown=event=>{if(event.key==='Enter'){refresh();query.blur()}};
  sort.onchange=()=>refresh();
  $('#filters').onclick=openFilters;
  $('#reset').onclick=reset;
  refresh(false);
})();
