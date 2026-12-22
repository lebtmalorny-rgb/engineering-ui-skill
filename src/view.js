'use strict';
(() => {
  const api=EngineeringUI, by=id=>document.getElementById(id);
  let p=api.fresh(), dirty=false, tab='plan', step=0;
  const names={codex:'Codex',opencode:'OpenCode',claude:'Claude Code',plain:'Обычный текст'};
  const all=q=>Array.from(document.querySelectorAll(q));
  const text=(id,val)=>{by(id).textContent=val};
  let copyVersion=0;
  function clearCopy(){
    copyVersion++;
    text('planCopyStatus','');
    text('outputCopyStatus','');
  }
  function note(message,error=false){
    clearCopy();
    text('notice',message);
    by('notice').className=error?'error':'';
  }
  function changed(v=true){
    dirty=v;
    text('dirty',v?'Есть изменения. Сохраните JSON до закрытия вкладки.':'Данные в памяти вкладки. Для продолжения сохраните JSON.');
    text('notice','');
    clearCopy();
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
  function showStructure(id,sc){
    const rows=sc.zones.map((line,i)=>{
      const pair=make('div');
      pair.append(make('dt',api.zoneLabels[i]),make('dd',line));
      return pair;
    });
    by(id).replaceChildren(...rows);
  }
  function plan(){
    text('fieldExample',current().copy[0]);text('actionExample',current().copy[1]);
    text('exampleHint',current().copy[2]);
    text('risk','Риск — '+current().risk.charAt(0).toLowerCase()+current().risk.slice(1));
    text('remedy',current().remedy);
    text('decision',current().decision);
    showStructure('structure',current());
    text('auditTitle',title()+' · '+current().label+' · '+api.platforms[p.platform][0]);
  }
  function showStep(n){
    step=n;
    all('#steps button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
    text('event',current().demo[step]);text('position',(n+1)+' / '+current().states.length);
  }
  let caseKey;
  function showCue(open){
    by('cueToggle').setAttribute('aria-expanded',String(open));
    by('cue').hidden=!open;
    by('facts').classList.toggle('withCue',open);
    text('cueToggle',open?'Скрыть изменения':'Показать изменения');
  }
  function snapshot(after){
    const c=WorkspaceCases[caseKey];
    by('before').setAttribute('aria-pressed',String(!after));
    by('after').setAttribute('aria-pressed',String(after));
    text('caseTime',c.times[Number(after)]);
    by('facts').replaceChildren(...c.rows.map(([label,prior,next=prior])=>{
      const row=make('tr'),key=make('th',label);
      key.scope='row';
      if(after && prior!==next)row.className='updated';
      row.append(key,make('td',after?next:prior));
      return row;
    }));
    by('intro').hidden=after;
    by('answers').hidden=by('cueBox').hidden=!after;
    showCue(false);
    text('feedback','');
    for(const b of all('#choices button'))b.removeAttribute('aria-pressed');
    text('caseStatus',c.title+' · '+(after?'После перерыва':'До перерыва')+' · '+by('caseTime').textContent);
  }
  function showCase(key){
    caseKey=key;
    const c=WorkspaceCases[key],sc=api.profiles[key];
    for(const b of all('[data-case]'))b.setAttribute('aria-pressed',String(b.dataset.case===key));
    text('caseTitle',c.title);text('caseLabel',c.label);
    text('caseTask',c.task);text('caseQuestion',sc.decision);
    text('cue',c.cue);text('caseProbe',sc.resume);
    showStructure('caseZones',sc);
    by('rationale').open=false;
    by('choices').replaceChildren(...c.options.map(([action,why],i)=>{
      const choice=make('button',action);
      choice.onclick=()=>{
        for(const b of all('#choices button'))b.setAttribute('aria-pressed',String(b===choice));
        const correct=i===c.correct;
        by('feedback').className=correct?'confirmed':'warning';
        text('feedback',(correct?'Верно. ':'Проверьте ещё раз. ')+why);
      };
      return choice;
    }));
    snapshot(false);
  }
  for(const [key,c] of Object.entries(WorkspaceCases)){
    const b=make('button',c.name);
    b.dataset.case=key;
    b.onclick=()=>{if(caseKey!==key)showCase(key)};
    by('cases').append(b);
  }
  by('openCase').onclick=()=>{go('workspace');showCase(p.scenario);by('before').focus()};
  by('before').onclick=()=>{if(by('intro').hidden)snapshot(false)};
  by('after').onclick=()=>{if(!by('intro').hidden)snapshot(true)};
  by('resumeCase').onclick=()=>{snapshot(true);by('after').focus()};
  by('cueToggle').onclick=()=>showCue(by('cue').hidden);
  function progress(){
    const s=api.summary(p),total=api.checks(p).length;
    text('navCount',(total-s.unknown)+'/'+total);
    text('progress','Пройдено '+s.pass+' · Проблемы '+s.fail+' · Не проверено '+s.unknown+' · Неприменимо '+s.na);
    text('progressText','P0 · проблем '+s.critical+' · не проверено '+s.pending+(s.missing?' · без обоснования по всем пунктам '+s.missing:''));
  }
  function filter(){
    const key=by('filter').value;
    const cards=all('.check');
    for(const el of cards)el.hidden=!(key==='all'||el.dataset.status===key||el.dataset.level===key);
    by('empty').hidden=cards.some(el=>!el.hidden);
  }
  function items(){
    const holder=by('items');holder.replaceChildren();
    for(const [id,level,name,action,expect] of api.checks(p)){
      const r=api.review(p,id),card=make('details',undefined,'check');
      card.dataset.status=r.status;card.dataset.level=level;
      const summary=make('summary'),state=make('span',api.labels[r.status],'checkState');
      summary.append(make('span',id+' · '+level,'tag '+level),name,state);
      const body=make('div',undefined,'checkBody'),desc=make('div'),entry=make('div'),status=make('select'),msg=make('textarea');
      const expected=make('p');expected.append(make('b','Ожидается. '),expect);
      desc.append(make('p',action),expected);
      if(id==='U3')desc.append(make('p',current().resume,'hint'));
      const lab=make('label','Результат '+id);status.id='status-'+id;
      options(status,api.labels,r.status);lab.append(status);
      const obs=make('label','Наблюдение или основание '+id);msg.id='note-'+id;
      msg.rows=2;msg.maxLength=1200;msg.value=r.note;
      obs.append(msg);entry.append(lab,obs);body.append(desc,entry);card.append(summary,body);holder.append(card);
      if(holder.children.length===1)card.open=true;
      function update(){
        p.reviews[id]={status:status.value,note:msg.value};card.dataset.status=status.value;
        state.textContent=api.labels[status.value];changed();progress();
      }
      status.onchange=update;
      msg.oninput=update;
      // Keep the note editable if the new status no longer matches the filter.
      card.ontoggle=()=>{
        if(!card.open && card.isConnected){
          const hadFocus=card.contains(document.activeElement);
          filter();
          if(hadFocus&&card.hidden)by('filter').focus();
        }
      };
    }
    progress();filter();
  }
  function paint(target,set){
    for(const [key,value] of Object.entries(set))target.style.setProperty('--'+key,value);
  }
  function theme(dark){
    const root=document.documentElement;
    root.classList.toggle('dark',dark);
    paint(root,dark?api.palettes.dark:api.palettes.light);
    root.style.setProperty('--line',dark?'#37465C':'#D8E1EB');
    by('theme').setAttribute('aria-pressed',String(dark));
  }
  // The comparison controls are temporary. Only an explicit profile goes into the project.
  let pinned='console',swatch='project';
  const fontKey=()=>p.typography||'system';
  function applyType(target,key){
    for(const role of Object.keys(api.fontRoles)){
      target.style.setProperty('--type-'+role,api.typography[key][role]);
    }
  }
  function compareFonts(){
    const key=fontKey(),profile=api.typography[key];
    text('typeNote',profile.note);text('typeName',profile.label);text('pinName',api.typography[pinned].label);
    by('pinType').disabled=pinned===key;
    for(const b of all('[data-font]'))b.setAttribute('aria-pressed',String(key===b.dataset.font));
    for(const b of all('[data-swatch]'))b.setAttribute('aria-pressed',String(swatch===b.dataset.swatch));
    for(const panel of all('.typePanel'))paint(panel,swatch==='project'?p.colors:api.palettes[swatch]);
    applyType(by('pinnedType'),pinned);
    applyType(by('projectType'),key);
    applyType(by('specimen'),key);
    by('fontRoles').replaceChildren();
    for(const [role,label] of Object.entries(api.fontRoles)){
      by('fontRoles').append(make('dt',label),make('dd',profile[role]));
    }
  }
  for(const panel of all('.typePanel')){
    panel.append(by('typeWindow').content.cloneNode(true));
    const action=panel.querySelector('button');
    action.onclick=()=>{
      const open=action.getAttribute('aria-expanded')!=='true';
      for(const more of all('.typePanel .typeMore'))more.hidden=!open;
      for(const button of all('.typePanel button')){
        button.setAttribute('aria-expanded',String(open));
        button.textContent=open?'Скрыть параметры':'Показать параметры';
      }
    };
  }
  for(const [key,profile] of Object.entries(api.typography)){
    const b=make('button',profile.label);
    b.dataset.font=key;
    b.onclick=()=>{
      if(key===fontKey())return;
      if(key==='system')delete p.typography;
      else p.typography=key;
      changed();compareFonts();
    };
    by('fontChoices').append(b);
  }
  by('pinType').onclick=()=>{pinned=fontKey();compareFonts()};
  for(const b of all('[data-swatch]'))b.onclick=()=>{swatch=b.dataset.swatch;compareFonts()};
  // Window presets and data scales share the actual plot background. The latter are opt-in.
  const quick=['sea','graphite','irisLight','irisDark','sandLight','sandDark'];
  for(const key of quick){
    const button=make('button'),strip=make('span',undefined,'chips');
    strip.setAttribute('aria-hidden','true');
    for(const name of ['canvas','bg','ink','primary','focus']){
      const chip=make('span');
      chip.style.backgroundColor=api.palettes[key][name];
      strip.append(chip);
    }
    button.dataset.preset=key;
    button.append(strip,make('span',api.palette.titles[key]));
    button.onclick=()=>{
      if(api.preset(p)===key&&!invalid())return;
      by('preset').value=key;
      by('preset').onchange();
    };
    by('quickPalettes').append(button);
  }
  function colorView(id){
    for(const b of all('[data-color-view]')){
      const selected=b.dataset.colorView===id;
      b.setAttribute('aria-pressed',String(selected));
      by(b.dataset.colorView).hidden=!selected;
    }
  }
  for(const b of all('[data-color-view]'))b.onclick=()=>colorView(b.dataset.colorView);
  let scaleKey='lines';
  const series=[
    ['Узел A','●','',[32,55,45,65,86]],
    ['Узел B','■','11 6',[74,64,70,48,53]],
    ['Узел C','▲','3 5',[14,25,19,35,27]]
  ];
  function svg(tag,attrs){
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    return el;
  }
  function traces(colors){
    const plot=by('traces'),labels=by('seriesLabels');
    plot.replaceChildren();labels.replaceChildren();
    series.forEach(([name,symbol,dash,values],i)=>{
      const color=colors[i],points=values.map((v,j)=>[20+95*j,138-1.28*v]);
      const line=svg('polyline',{points:points.map(p=>p.join(',')).join(' '),stroke:color});
      if(dash)line.setAttribute('stroke-dasharray',dash);
      plot.append(line);
      for(const [x,y] of points){
        const marker=i===0?svg('circle',{cx:x,cy:y,r:5}):i===1?
          svg('rect',{x:x-5,y:y-5,width:10,height:10}):
          svg('path',{d:'M'+x+' '+(y-7)+'l6 12h-12Z'});
        marker.setAttribute('fill',color);
        plot.append(marker);
      }
      const label=make('span'),icon=make('b',symbol);
      icon.style.color=color;
      label.append(icon,' '+name+' · '+values[values.length-1]+' %');
      labels.append(label);
    });
  }
  function scalePreview(){
    const s=api.dataScale(p,scaleKey),lines=scaleKey==='lines',levels=scaleKey==='levels';
    const area=by('plotSample');
    paint(area,p.colors);
    for(const b of all('[data-scale]'))b.setAttribute('aria-pressed',String(b.dataset.scale===scaleKey));
    by('includeScale').checked=!!p.dataPalette;
    by('linePlot').hidden=!lines;
    by('bandPlot').hidden=lines;
    text('plotTitle',lines||levels?'Загрузка ЦП, %':'Отклонение от задания, °C');
    text('scaleNote',lines?'Показаны значения на 16:00. Цвета линий подобраны под фон окна.':s.note);
    const score=by('lineScore');
    score.hidden=!lines;
    if(lines){
      traces(s.colors);
      score.className=s.pass?'hint':'warning';
      score.textContent=(s.pass?'Минимальный контраст линий':'Ниже 3:1 · подберите другой фон')+' — '+api.score(s.ratio);
    }else{
      const stops=levels?['0 %','50 %','100 %']:['−5 °C','0 °C','+5 °C'];
      by('scaleTicks').replaceChildren(...stops.map(v=>make('b',v)));
      by('band').replaceChildren(...s.colors.map(c=>{
        const chip=make('span');chip.style.backgroundColor=c;return chip;
      }));
    }
    const entries=by('scaleEntries');
    entries.replaceChildren();
    entries.append(make('p',lines?'Учебные отсчёты с 12 до 16 ч, шаг 1 ч.':'Учебный диапазон. В проекте задайте свои границы и единицы.','hint'));
    s.colors.forEach((color,i)=>{
      const row=make('div'),chip=make('i');
      const val=lines?series[i][1]+' '+series[i][0]+' · '+series[i][3].join(' / ')+' %':
        levels?String(i*12.5).replace('.',',')+' %':(i>5?'+':'')+String(i-5).replace('-','−')+' °C';
      chip.style.backgroundColor=color;
      row.append(chip,make('span',val),make('code',color));entries.append(row);
    });
  }
  for(const [key,s] of Object.entries(api.palette.scales)){
    const button=make('button',s.label);
    button.dataset.scale=key;
    button.onclick=()=>{
      if(scaleKey===key)return;
      scaleKey=key;
      if(p.dataPalette){p.dataPalette=key;changed()}
      scalePreview();
    };
    by('scaleChoices').append(button);
  }
  by('includeScale').onchange=()=>{
    if(by('includeScale').checked)p.dataPalette=scaleKey;
    else delete p.dataPalette;
    changed();
  };
  function preview(){
    paint(by('specimen'),p.colors);
    const state=by('buttonState').value,confirming=state==='danger';
    by('editSample').hidden=confirming;by('confirmSample').hidden=!confirming;
    by('specimen').setAttribute('aria-label',confirming?'Удаление снимка s-42. Фокус на отмене.':'Настройки проекта. Поле с фокусом, выбранная строка, сохранение и отмена.');
    by('specimen').style.setProperty('--sampleFill',p.colors[state]);
  }
  function pairs(){
    const holder=by('pairs');holder.replaceChildren();
    const list=api.colors(p),below=list.filter(c=>!c.pass).length;
    text('pairSummary',below?'Ниже порога — '+below+' из '+list.length:'Все пары в норме · '+list.length);
    if(below)by('contrasts').open=true;
    for(const c of list.sort((a,b)=>a.pass-b.pass)){
      const row=make('div',undefined,'rating'),name=make('div',c.name);
      name.append(make('small',c.fg+' / '+c.bg));
      row.append(name,make('b',(c.pass?'✓ ':'Ниже порога · ')+api.score(c.ratio)+' / '+api.threshold(c.min),c.pass?'good':'bad'));
      holder.append(row);
    }
    const key=api.preset(p);
    by('preset').value=key;
    for(const button of all('[data-preset]'))button.setAttribute('aria-pressed',String(key===button.dataset.preset));
    text('paletteNote',api.palette.origins[key]||'Палитра меняет образец и отчёт. Тема конструктора выбирается отдельно.');
    scalePreview();
    const reference=api.palette.referenceThemes[by('preset').value];
    by('vmExample').hidden=!reference;
    if(reference)by('vmExample').href='examples/vm-panel.html#vc-'+reference+'-vm';
    else by('vmExample').removeAttribute('href');
    preview();
  }
  function invalid(){
    return by('colors').querySelector('[data-draft=true]');
  }
  function verifyDraft(){
    const field=invalid();
    if(!field)return true;
    go('palette');colorView('uiSample');field.closest('details').open=true;field.onchange();field.focus();
    return false;
  }
  function colors(){
    const box=by('colors');box.replaceChildren();
    text('invalidColors','');by('contrasts').open=false;
    for(const [group,entries] of api.palette.groups){
      const part=make('details');part.append(make('summary',group));box.append(part);
      if(box.children.length===1)part.open=true;
      for(const [id,name] of Object.entries(entries)){
        const line=make('div',undefined,'colorLine'),l=make('label',name),hex=make('input'),pick=make('input');
        const message=make('p',undefined,'colorError');
        message.hidden=true;message.id='error-'+id;
        hex.id='hex-'+id;hex.value=p.colors[id];hex.spellcheck=false;hex.autocomplete='off';
        hex.setAttribute('aria-describedby','hexHint '+message.id);
        pick.type='color';pick.value=p.colors[id];pick.setAttribute('aria-label','Выбрать цвет. '+name);
        l.append(hex);line.append(l,pick);part.append(line,message);
        function set(v,finished){
          let value;
          try{value=api.hex(v.trim())}
          catch(e){
            changed();hex.dataset.draft='true';
            if(finished){
              hex.setAttribute('aria-invalid','true');
              message.textContent='Нужен цвет вида #123ABC. ';
              const undo=make('button','Вернуть '+p.colors[id],'link');
              undo.onclick=()=>{set(p.colors[id],true);hex.focus()};
              message.append(undo);message.hidden=false;
              text('invalidColors','В образце остался последний верный цвет. Исправьте ввод перед сохранением.');
            }
            return;
          }
          delete hex.dataset.draft;
          hex.removeAttribute('aria-invalid');message.hidden=true;message.textContent='';
          if(!invalid())text('invalidColors','');
          if(finished)hex.value=value;
          pick.value=value;
          if(p.colors[id]!==value){p.colors[id]=value;changed();pairs()}
        }
        hex.oninput=()=>set(hex.value,false);
        hex.onchange=()=>set(hex.value,true);
        pick.oninput=()=>set(pick.value,true);
      }
    }
    pairs();
  }
  function modeHint(){
    text('modeHint',{design:'План экрана без изменения кода.',audit:'Разбор снимков с опорой на исследования. Компоновка, текст и вкладки. Код останется без изменений.',build:'Агенту понадобится доступ к коду проекта.',test:'Задания для участников и критерии приёмки.'}[p.mode]);
  }
  function output(){
    clearCopy();
    const prompt=by('format').value==='prompt';
    by('agentLabel').hidden=!prompt;
    by('download').hidden=prompt;
    by('saveText').hidden=!prompt;
    text('copyText',prompt?'Скопировать задание':'Скопировать отчёт');
    by('result').value=api.documentText(p,prompt);
    const explain=prompt?(p.client==='plain'?'Можно использовать без скилла.':'Без установленного скилла выберите «Обычный текст».')+' Перед отправкой проверьте данные.':'Отчёт содержит цвета, сценарий и ваши наблюдения.';
    text('explain',explain+(p.mode==='audit'?' В текст входит план визуального разбора. Снимки в него не копируются.':''));
  }
  function go(key){
    if(key==='output'&&!verifyDraft())return false;
    tab=key;note('');
    for(const btn of all('[data-tab]')){
      const selected=btn.dataset.tab===tab;
      by(btn.dataset.tab).hidden=!selected;
      if(selected)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');
    }
    if(tab==='output')output();
    if(tab==='audit')filter();
    if(tab==='fonts')compareFonts();
    if(tab==='palette')scalePreview();
    window.scrollTo(0,0);return true;
  }
  function render(){
    compareFonts();
    showCase(p.scenario);
    for(const b of all('[data-domain]'))b.setAttribute('aria-pressed',String(b.dataset.domain===current().kind));
    const labels=list=>Object.fromEntries(Object.entries(list).map(([k,v])=>[k,v[0]]));
    const choices=Object.entries(api.profiles).filter(([,v])=>v.kind===current().kind).map(([k,v])=>[k,v.label]);
    options(by('scenario'),Object.fromEntries(choices),p.scenario);
    options(by('mode'),labels(api.modes),p.mode);options(by('platform'),labels(api.platforms),p.platform);
    for(const id of ['client','client2'])options(by(id),names,p.client);
    for(const id of ['title','goal','context'])by(id).value=p[id].trim()?p[id]:(current()[id]||'');
    modeHint();
    by('steps').replaceChildren();
    current().states.forEach((label,i)=>{
      const b=make('button',label);b.onclick=()=>showStep(i);by('steps').append(b);
    });
    by('filter').value='all';showStep(0);plan();items();
  }
  function changeRoute(k,v){
    if(p[k]===v)return;
    if(Object.keys(p.reviews).length && !confirm('Для нового сценария или платформы нужны новые проверки. Очистить текущие отметки и наблюдения?')){
      by(k).value=p[k];return;
    }
    p[k]=v;p.reviews={};changed();render();
  }
  options(by('preset'),{...api.palette.titles,custom:'Свои цвета'},'light');
  by('preset').querySelector('[value=custom]').disabled=true;
  by('buttonState').onchange=preview;
  by('theme').onclick=()=>theme(!document.documentElement.classList.contains('dark'));
  for(const b of all('[data-tab]'))b.onclick=()=>go(b.dataset.tab);
  for(const b of all('[data-go]'))b.onclick=()=>{by('format').value=b.id==='toReport'||b.dataset.format==='md'?'md':'prompt';if(go(b.dataset.go))by('format').focus()};
  for(const b of all('[data-domain]'))b.onclick=()=>{
    if(b.dataset.domain!==current().kind)changeRoute('scenario',b.dataset.domain==='admin'?'bulk':'input');
  };
  for(const id of ['title','goal','context']){
    by(id).oninput=()=>{p[id]=by(id).value;changed();plan()};
    if(id!=='context')by(id).onblur=()=>{
      if(!p[id].trim())by(id).value=current()[id];
    };
  }
  for(const id of ['scenario','platform'])by(id).onchange=()=>changeRoute(id,by(id).value);
  by('mode').onchange=()=>{p.mode=by('mode').value;modeHint();changed()};
  for(const id of ['client','client2'])by(id).onchange=()=>{
    p.client=by(id).value;by('client').value=by('client2').value=p.client;changed();if(tab==='output')output();
  };
  by('format').onchange=output;by('filter').onchange=()=>filter();
  by('all').onclick=()=>{by('filter').value='all';filter();by('filter').focus()};
  by('preset').onchange=()=>{
    const colorset=api.palettes[by('preset').value];
    if(colorset){
      if((invalid()||api.preset(p)==='custom')&&!confirm('Заменить свои цвета выбранной палитрой?')){
        by('preset').value=api.preset(p);return;
      }
      p.colors={...colorset};changed();colors();
    }
  };
  by('reset').onclick=()=>{
    if(dirty && !confirm('Открыть чистый проект? Несохранённые изменения будут потеряны.'))return;
    p=api.fresh();scaleKey='lines';colorView('uiSample');changed(false);render();colors();by('walk').open=false;go('plan');by('title').focus();
  };
  function download(value,ext,type){
    const a=make('a');
    a.download=(title().replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,65)||'engineering-ui')+'-'+p.scenario+'.'+ext;
    const u=URL.createObjectURL(new Blob([value],{type:type+';charset=utf-8'}));a.href=u;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
  }
  by('save').onclick=()=>{
    if(!verifyDraft())return;
    download(JSON.stringify(api.validate(p),null,2),'json','application/json');
    changed(false);note('Запрошено сохранение JSON. Убедитесь, что файл появился в загрузках.');
  };
  by('download').onclick=()=>download(api.documentText(p),'md','text/markdown');
  by('saveText').onclick=()=>download(by('result').value,'txt','text/plain');
  by('open').onclick=()=>by('file').click();
  by('file').onchange=async()=>{
    const file=by('file').files[0];by('file').value='';if(!file)return;
    try{
      if(file.size>200000)throw Error('Слишком большой файл');
      const source=JSON.parse(await file.text());
      const next=api.validate(source);
      if(dirty && !confirm('Заменить проект в этой вкладке данными из файла?'))return;
      p=next;scaleKey=p.dataPalette||'lines';colorView(p.dataPalette?'scales':'uiSample');changed(false);render();colors();by('walk').open=false;go('plan');
      note(source.version===1?'Проект версии 1 открыт. Новые цвета подобраны по фону. При сохранении будет создан JSON версии 2.':'Проект открыт.');
    }catch(e){note('Не удалось прочитать проект. Проверьте формат JSON версии 1 или 2 и размер до 200 КБ.',true)}
  };
  async function copy(prompt){
    if(!verifyDraft())return;
    clearCopy();
    const version=copyVersion;
    const value=api.documentText(p,prompt);
    try{
      await navigator.clipboard.writeText(value);
      if(version===copyVersion)text(tab==='plan'?'planCopyStatus':'outputCopyStatus',prompt?'Задание скопировано.':'Отчёт скопирован.');
    }
    catch(e){
      if(version!==copyVersion)return;
      by('format').value=prompt?'prompt':'md';go('output');by('result').focus();by('result').select();
      text('outputCopyStatus','Автокопирование недоступно. Текст выделен, нажмите ⌘C или Ctrl+C.');
    }
  }
  by('copy').onclick=()=>copy(true);
  by('copyText').onclick=()=>copy(by('format').value==='prompt');
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
  theme(window.matchMedia?.('(prefers-color-scheme: dark)').matches||false);
  render();colors();
  function openSection(){
    const name=window.location.hash.slice(1);
    if(['fonts','workspace'].includes(name))go(name);
    if(name==='palette'||name==='scales'){
      go('palette');colorView(name==='scales'?'scales':'uiSample');
    }
  }
  openSection();
  window.addEventListener('hashchange',openSection);
})();
