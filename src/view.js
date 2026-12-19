'use strict';
(() => {
  const api=EngineeringUI, by=id=>document.getElementById(id);
  let p=api.fresh(), dirty=false, tab='plan', step=0;
  const names={codex:'Codex',opencode:'OpenCode',claude:'Claude Code',plain:'Обычный текст'};
  const all=q=>Array.from(document.querySelectorAll(q));
  const text=(id,val)=>{by(id).textContent=val};
  function note(message,error=false){
    text('notice',message);
    by('notice').className=error?'error':'';
    if(message)by('notice').scrollIntoView({block:'nearest'});
  }
  function changed(v=true){
    dirty=v;
    text('dirty',v?'Есть изменения. Сохраните JSON до закрытия вкладки.':'Данные в памяти вкладки. Для продолжения сохраните JSON.');
    text('notice','');
  }
  function make(tag,content,cls){
    const el=document.createElement(tag);
    if(content!==undefined)el.textContent=content;
    if(cls)el.className=cls;
    return el;
  }
  function options(el,items,selected){
    el.replaceChildren();
    for(const [value,label] of Object.entries(items)){
      const option=make('option',label);option.value=value;el.append(option);
    }
    el.value=selected;
  }
  const current=()=>api.profiles[p.scenario];
  const title=()=>p.title.trim()||current().title;
  function plan(){
    text('currentTitle',title());text('currentGoal',p.goal.trim()||current().goal);
    text('risk',current().risk);text('remedy',current().remedy);
    current().zones.forEach((z,i)=>text('zone'+i,z));
    text('auditTitle',title()+' · '+current().label+' · '+api.platforms[p.platform][0]);
  }
  function showStep(n){
    step=n;
    all('#steps button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
    text('event',current().demo[step]);text('position',(n+1)+' / '+current().states.length);
  }
  function progress(){
    const s=api.summary(p),total=api.checks(p).length;
    text('navCount',(total-s.unknown)+'/'+total);
    text('progress','Пройдено '+s.pass+' · Проблемы '+s.fail+' · Не проверено '+s.unknown+' · Неприменимо '+s.na);
    text('progressText','По P0 проблем '+s.critical+', не проверено '+s.pending+'. Всего отметок без обоснования — '+s.missing+'.');
  }
  function filter(){
    const key=by('filter').value;
    const cards=all('.check');
    for(const el of cards) el.hidden=!(key==='all'||el.dataset.status===key||el.dataset.level===key);
    by('empty').hidden=cards.some(el=>!el.hidden);
  }
  function items(){
    const holder=by('items');holder.replaceChildren();
    for(const [id,level,name,action,expect] of api.checks(p)){
      const r=api.review(p,id),card=make('article',undefined,'card check');
      card.dataset.status=r.status;card.dataset.level=level;
      const desc=make('div'),entry=make('div'),status=make('select'),msg=make('textarea');
      const expected=make('p');expected.append(make('b','Ожидается. '),expect);
      desc.append(make('span',id+' · '+level,'tag '+level),make('h3',name),make('p',action),expected);
      const lab=make('label','Результат '+id);status.id='status-'+id;
      options(status,api.labels,r.status);lab.append(status);
      const obs=make('label','Наблюдение или основание '+id);msg.id='note-'+id;
      msg.rows=2;msg.maxLength=1200;msg.value=r.note;msg.placeholder='Что произошло, где это видно';
      obs.append(msg);entry.append(lab,obs);card.append(desc,entry);holder.append(card);
      function update(){
        p.reviews[id]={status:status.value,note:msg.value};card.dataset.status=status.value;
        changed();progress();
      }
      status.onchange=()=>{update();filter();if(card.hidden)by('filter').focus()};
      msg.oninput=update;
    }
    progress();filter();
  }
  function pairs(){
    const holder=by('pairs');holder.replaceChildren();
    for(const c of api.colors(p)){
      const row=make('div',undefined,'rating');
      const sample=make('span',c.name,'sample');
      sample.style.color=c.fg;sample.style.backgroundColor=c.bg;
      row.append(sample,make('strong',api.score(c.ratio)),make('span',c.ratio>=4.5?'Порог выполнен':'Ниже порога',c.ratio>=4.5?'good':'bad'));
      holder.append(row);
    }
    by('preset').value=Object.keys(api.palettes).find(name=>Object.keys(p.colors).every(k=>p.colors[k]===api.palettes[name][k]))||'custom';
  }
  function colors(){
    by('colors').replaceChildren();
    for(const [id,name] of Object.entries({bg:'Фон',...api.colorNames})){
      const line=make('div',undefined,'colorLine'),l=make('label',name),hex=make('input'),pick=make('input');
      hex.id='hex-'+id;hex.maxLength=7;hex.value=p.colors[id];hex.spellcheck=false;
      pick.type='color';pick.value=p.colors[id];pick.setAttribute('aria-label','Выбрать цвет. '+name);
      l.append(hex);line.append(l,pick);by('colors').append(line);
      function set(v){
        try{
          p.colors[id]=api.hex(v);pick.value=p.colors[id];hex.value=p.colors[id];
          changed();pairs();
        }catch(err){
          hex.value=p.colors[id];note(err.message+'. Сохранено предыдущее значение.',true);
        }
      }
      hex.onchange=()=>set(hex.value.trim());
      pick.oninput=()=>set(pick.value);
    }
    pairs();
  }
  function output(){
    const prompt=by('format').value==='prompt';
    by('agentLabel').hidden=!prompt;
    by('result').value=api.documentText(p,prompt);
    text('explain',prompt?(p.client==='plain'?'Этот вариант не требует подключения скилла.':'Первая строка вызывает установленный скилл. Если он недоступен, выберите «Обычный текст».')+' Перед отправкой проверьте содержание и приложите макет или код при необходимости.':'Отчёт включает структуру, цветовые пары и ручные отметки. Его можно отправить на ревью.');
  }
  function go(key){
    tab=key;note('');
    for(const btn of all('[data-tab]')){
      const selected=btn.dataset.tab===tab;
      by(btn.dataset.tab).hidden=!selected;
      if(selected)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');
    }
    if(tab==='output')output();
    if(tab==='audit')filter();
    window.scrollTo(0,0);
  }
  function render(){
    for(const b of all('[data-domain]'))b.setAttribute('aria-pressed',String(b.dataset.domain===current().kind));
    const labels=list=>Object.fromEntries(Object.entries(list).map(([k,v])=>[k,v[0]]));
    const choices=Object.entries(api.profiles).filter(([,v])=>v.kind===current().kind).map(([k,v])=>[k,v.label]);
    options(by('scenario'),Object.fromEntries(choices),p.scenario);
    options(by('mode'),labels(api.modes),p.mode);options(by('platform'),labels(api.platforms),p.platform);
    for(const id of ['client','client2'])options(by(id),names,p.client);
    for(const id of ['title','goal','context']) by(id).value=p[id];
    by('title').placeholder=current().title;by('goal').placeholder=current().goal;
    by('steps').replaceChildren();
    current().states.forEach((label,i)=>{
      const b=make('button',label);b.onclick=()=>showStep(i);by('steps').append(b);
    });
    by('filter').value='all';showStep(0);plan();items();colors();
  }
  function changeRoute(k,v){
    if(p[k]===v)return;
    if(Object.keys(p.reviews).length && !confirm('Для нового сценария или платформы нужны новые проверки. Очистить текущие отметки и наблюдения?')){
      by(k).value=p[k];return;
    }
    p[k]=v;p.reviews={};changed();render();
  }
  for(const b of all('[data-tab]'))b.onclick=()=>go(b.dataset.tab);
  for(const b of all('[data-go]'))b.onclick=()=>{by('format').value=b.id==='toReport'?'md':'prompt';go(b.dataset.go);by('format').focus()};
  for(const b of all('[data-domain]'))b.onclick=()=>{
    if(b.dataset.domain!==current().kind)changeRoute('scenario',b.dataset.domain==='admin'?'bulk':'input');
  };
  for(const id of ['title','goal','context'])by(id).oninput=()=>{p[id]=by(id).value;changed();plan()};
  for(const id of ['scenario','platform'])by(id).onchange=()=>changeRoute(id,by(id).value);
  by('mode').onchange=()=>{p.mode=by('mode').value;changed()};
  for(const id of ['client','client2'])by(id).onchange=()=>{
    p.client=by(id).value;by('client').value=by('client2').value=p.client;changed();if(tab==='output')output();
  };
  by('format').onchange=output;by('filter').onchange=filter;
  by('all').onclick=()=>{by('filter').value='all';filter();by('filter').focus()};
  by('preset').onchange=()=>{
    const colorset=api.palettes[by('preset').value];
    if(colorset){p.colors={...colorset};changed();colors()}
  };
  by('reset').onclick=()=>{
    if(dirty && !confirm('Открыть чистый проект? Несохранённые изменения будут потеряны.'))return;
    p=api.fresh();changed(false);render();go('plan');by('title').focus();
  };
  function download(value,ext,type){
    const a=make('a');
    a.download=(title().replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,65)||'engineering-ui')+'-'+p.scenario+'.'+ext;
    const u=URL.createObjectURL(new Blob([value],{type:type+';charset=utf-8'}));a.href=u;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
  }
  by('save').onclick=()=>{
    download(JSON.stringify(api.validate(p),null,2),'json','application/json');
    changed(false);note('Запрошено сохранение JSON. Убедитесь, что файл появился в загрузках.');
  };
  by('download').onclick=()=>download(api.documentText(p),'md','text/markdown');
  by('saveText').onclick=()=>download(by('result').value,by('format').value==='md'?'md':'txt','text/plain');
  by('open').onclick=()=>by('file').click();
  by('file').onchange=async()=>{
    const file=by('file').files[0];by('file').value='';if(!file)return;
    try{
      if(file.size>200000)throw Error('Слишком большой файл');
      const next=api.validate(JSON.parse(await file.text()));
      if(dirty && !confirm('Заменить проект в этой вкладке данными из файла?'))return;
      p=next;changed(false);render();go('plan');
      note('Проект загружен. Проверьте текст и наблюдения перед передачей агенту.');
    }catch(e){note('Не удалось прочитать проект. Проверьте формат JSON версии 1 и размер до 200 КБ.',true)}
  };
  async function copy(prompt){
    const value=api.documentText(p,prompt);
    try{await navigator.clipboard.writeText(value);note('Текст скопирован.')}
    catch(e){
      by('format').value=prompt?'prompt':'md';go('output');by('result').focus();by('result').select();
      note('Автокопирование недоступно. Текст выделен, нажмите ⌘C или Ctrl+C.');
    }
  }
  by('copy').onclick=()=>copy(true);
  by('copyText').onclick=()=>copy(by('format').value==='prompt');
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
  render();
})();
