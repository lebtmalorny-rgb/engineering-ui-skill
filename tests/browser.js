'use strict';
// Дополнительный тест событий DOM. Укажите путь к уже установленному happy-dom или установите его отдельно.
const {Window}=require(process.env.HAPPY_DOM_PATH||'happy-dom');
const assert=require('node:assert/strict');
const page=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../start.html'),'utf8');
const w=new Window({url:'https://example.test/'});
const doc=w.document;
const $=s=>doc.querySelector(s);
const event=(id,type,value)=>{
  const el=doc.getElementById(id);el.value=value;el.dispatchEvent(new w.Event(type,{bubbles:true}));
};
const set=(id,v)=>event(id,'change',v);
const input=(id,v)=>event(id,'input',v);
const click=sel=>$(sel).click();
async function test(){
  doc.write(page.replace(/<script>[\s\S]*?<\/script>/g,''));
  w.eval([...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).join('\n'));
  assert.equal($('#navCount').textContent,'0/10');
  assert.equal(doc.querySelectorAll('.check').length,10);
  assert.equal($('#walk').open,false);
  assert($('#title').value.length&&$('#goal').value.length);
  const savedTheme=$('#theme').getAttribute('aria-pressed');
  const originalPreview=$('#specimen').style.getPropertyValue('--bg');
  click('#theme');
  assert.notEqual($('#theme').getAttribute('aria-pressed'),savedTheme);
  assert.equal($('#specimen').style.getPropertyValue('--bg'),originalPreview);
  assert.equal($('#preset').value,'light');
  assert($('#vmExample').hidden);
  const chromeTheme=$('#theme').getAttribute('aria-pressed');
  click('[data-tab=palette]');
  for(const [key,theme,accent] of [['steelLight','light','#0079AD'],['steelDark','dark','#2EC0FF'],['graphite','graphite','#35D487']]){
    set('preset',key);
    assert.equal($('#specimen').style.getPropertyValue('--primary'),accent);
    assert.equal($('#theme').getAttribute('aria-pressed'),chromeTheme);
    assert.equal(doc.querySelectorAll('.bad').length,0);
    assert(!$('#vmExample').hidden);
    assert.equal($('#vmExample').getAttribute('href'),'examples/vm-panel.html#vc-'+theme+'-vm');
    click('[data-tab=output]');
    assert($('#result').value.includes('Палитра служит ориентиром'));
    click('[data-tab=palette]');
  }
  set('preset','light');
  assert($('#vmExample').hidden);
  assert(!$('#vmExample').hasAttribute('href'));
  click('[data-tab=plan]');
  const controls=[...doc.querySelectorAll('button,select,textarea,input')].filter(e=>!e.closest('[hidden],details'));
  assert.deepEqual(controls.slice(controls.indexOf($('#context'))+1,controls.indexOf($('#copy'))).map(e=>e.id),['mode','client']);
  let finishCopy;
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:()=>new Promise(resolve=>{finishCopy=resolve})}});
  const firstCopy=$('#copy').onclick();
  click('[data-tab=output]');finishCopy();await firstCopy;
  assert(!$('#planCopyStatus').textContent&&!$('#outputCopyStatus').textContent);
  const secondCopy=$('#copyText').onclick();
  finishCopy();await secondCopy;
  assert($('#outputCopyStatus').textContent&&!$('#notice').textContent);
  set('format','md');assert(!$('#outputCopyStatus').textContent);
  set('format','prompt');click('[data-tab=plan]');
  w.navigator.clipboard.writeText=async()=>{throw Error('clipboard unavailable')};
  await $('#copy').onclick();
  assert(!$('#output').hidden&&$('#outputCopyStatus').textContent);
  assert.equal(doc.activeElement,$('#result'));
  assert.equal($('#result').selectionEnd,$('#result').value.length);
  click('[data-tab=plan]');
  for(const domain of ['calc','admin']){
    click('[data-domain='+domain+']');
    const options=Array.from($('#scenario').options).map(o=>o.value);assert.equal(options.length,3);
    for(const key of options){
      set('scenario',key);click('#steps button:last-child');assert.equal($('#position').textContent,'6 / 6');
    }
  }
  click('[data-domain=calc]');set('scenario','solver');set('mode','audit');set('platform','desktop');
  set('client','opencode');input('title','Окно проверки');input('context','Макет <script>hello()</script>');
  click('[data-tab=audit]');
  set('filter','unknown');
  set('status-S1','fail');
  assert(!$('#note-S1').closest('.check').hidden);input('note-S1','Ответ A меняет B');
  assert.equal($('#navCount').textContent,'1/10');set('filter','fail');
  assert.equal(doc.querySelectorAll('.check:not([hidden])').length,1);
  click('#toReport');assert($('#result').value.includes('Ответ A меняет B'));assert(!$('#result').value.includes('<script>'));
  set('format','prompt');assert($('#result').value.startsWith('@engineering-ui'));
  set('client2','claude');assert($('#result').value.startsWith('/engineering-ui'));
  click('[data-tab=palette]');set('preset','example');assert.equal(doc.querySelectorAll('.bad').length,3);
  set('hex-warn','#92400E');assert.equal(doc.querySelectorAll('.bad').length,2);
  assert.equal(doc.querySelectorAll('.rating').length,23);
  set('buttonState','danger');
  assert($('#editSample').hidden&&!$('#confirmSample').hidden);
  set('buttonState','pressed');
  assert(!$('#editSample').hidden&&$('#confirmSample').hidden);
  assert.equal($('#specimen').style.getPropertyValue('--sampleFill'),$('#hex-pressed').value);
  input('hex-warn','#90');assert(!$('#hex-warn').hasAttribute('aria-invalid'));assert.equal($('#invalidColors').textContent,'');
  set('hex-warn','invalid');assert.equal($('#hex-warn').value,'invalid');
  assert.equal($('#hex-warn').getAttribute('aria-invalid'),'true');
  click('[data-tab=output]');assert(!$('#palette').hidden);
  assert.equal(doc.activeElement.id,'hex-warn');
  click('#error-warn button');assert.equal($('#hex-warn').value,'#92400E');
  assert(!$('#hex-warn').hasAttribute('aria-invalid'));
  click('#palette [data-go]');assert.equal($('#format').value,'md');assert(!$('#download').hidden);
  click('[data-tab=palette]');set('hex-focus','#CCCCFF');assert.equal($('#preset').value,'custom');
  let blob;
  w.setTimeout=(fn)=>{fn();return 0};
  w.URL.createObjectURL=file=>{blob=file;return 'blob:mock'};
  w.HTMLAnchorElement.prototype.click=()=>{};
  click('#save');
  const project=JSON.parse(await blob.text());
  assert.equal(project.version,2);assert.equal(project.colors.focus,'#CCCCFF');
  assert.equal(project.reviews.S1.note,'Ответ A меняет B');assert.equal(project.platform,'desktop');
  assert(!('typography' in project));
  click('[data-tab=plan]');click('#openCase');
  assert(!$('#workspace').hidden&&$('#plan').hidden);
  assert.equal(doc.activeElement.id,'before');
  assert.equal($('[data-case][aria-pressed=true]').dataset.case,'solver');
  assert.equal($('#decision').textContent,$('#caseQuestion').textContent);
  assert($('#status-U3').closest('.check').textContent.includes($('#caseProbe').textContent));
  assert.equal($('#structure').textContent,$('#caseZones').textContent);
  const tasks=[
    ['bulk','vm-10','Сверить vm-10'],['monitor','отказ блока','Выделить отказ'],
    ['config','Версия 18','Сравнить 25'],['input','101 мм','Пересчитать B'],
    ['solver','0,014','Открыть диагностику B'],['compare','Версия 6','Указать +2 мм']
  ];
  assert.equal(doc.querySelectorAll('[data-case]').length,tasks.length);
  for(const [key,change,action] of tasks){
    click('[data-case='+key+']');
    assert.equal($('[data-case][aria-pressed=true]').dataset.case,key);
    const before=$('#facts').textContent;
    const rows=()=>[...doc.querySelectorAll('#facts th')].map(t=>t.textContent);
    const initial=rows();
    assert(!before.includes(change)&&$('#answers').hidden&&$('#cueBox').hidden);
    assert.equal(doc.querySelectorAll('#caseZones dd').length,4);
    click('#resumeCase');
    assert.equal(doc.activeElement.id,'after');
    assert.deepEqual(rows(),initial);
    const after=$('#facts').textContent;
    assert(after.includes(change)&&!$('#answers').hidden&&$('#cue').hidden);
    click('#cueToggle');assert.equal($('#cueToggle').getAttribute('aria-expanded'),'true');
    assert(!$('#cue').hidden&&$('#cue').textContent);
    assert($('#facts.withCue .updated td'));
    click('#theme');click('#theme');assert(!$('#cue').hidden);
    click('#cueToggle');assert.equal($('#facts').textContent,after);
    const choices=[...doc.querySelectorAll('#choices button')];
    assert.equal(choices.length,3);
    assert.equal(choices.filter(b=>b.textContent.startsWith(action)).length,1);
    for(const b of choices){
      b.focus();b.click();
      assert.equal(doc.activeElement,b);
      assert.equal($('#feedback').textContent.startsWith('Верно.'),b.textContent.startsWith(action));
      assert.equal(doc.querySelectorAll('#choices [aria-pressed=true]').length,1);
    }
    click('#before');
    assert.equal($('#facts').textContent,before);
    assert(!$('#feedback').textContent&&$('#answers').hidden);
    click('#after');assert.equal($('#facts').textContent,after);
    assert($('#cue').hidden && !$('#choices [aria-pressed=true]'));
  }
  click('[data-tab=plan]');click('[data-tab=workspace]');
  assert.equal($('[data-case][aria-pressed=true]').dataset.case,'compare');
  click('#save');assert.deepEqual(JSON.parse(await blob.text()),project);
  assert.equal($('#navCount').textContent,'1/10');
  click('[data-tab=fonts]');
  assert.equal($('#typeName').textContent,'Системный');
  assert.equal($('#projectType').style.getPropertyValue('--focus'),'#CCCCFF');
  assert.equal(doc.querySelectorAll('[data-font]').length,8);
  for(const btn of doc.querySelectorAll('[data-font]')){
    btn.click();
    assert.equal($('#typeName').textContent,btn.textContent);
    assert.equal(doc.querySelectorAll('[data-font][aria-pressed=true]').length,1);
    assert.equal($('#projectType table').textContent,$('#pinnedType table').textContent);
  }
  click('[data-font=data]');click('#pinType');click('[data-font=instrument]');
  assert.equal($('#pinName').textContent,'Панель данных');
  assert.equal($('#typeName').textContent,'Прибор');
  assert($('#projectType').style.getPropertyValue('--type-metric').includes('Fira Code'));
  assert($('#specimen').style.getPropertyValue('--type-heading').includes('Golos Text'));
  click('#projectType button');
  assert(!$('#pinnedType .typeMore').hidden);
  click('[data-swatch=graphite]');
  assert.equal($('#projectType').style.getPropertyValue('--primary'),'#35D487');
  assert.equal($('#pinnedType').style.getPropertyValue('--primary'),'#35D487');
  assert(!$('#projectType .typeMore').hidden);
  click('#pinnedType button');assert($('#projectType .typeMore').hidden);
  click('#save');const fontProject=JSON.parse(await blob.text());
  assert.deepEqual(fontProject,{...project,typography:'instrument'});
  click('[data-tab=output]');assert($('#result').value.includes('## Шрифты · Прибор'));
  w.confirm=()=>true;click('[data-tab=plan]');click('#reset');
  assert.equal($('#navCount').textContent,'0/10');
  const inputFile=$('#file');
  async function load(obj){
    const file=new w.File([JSON.stringify(obj)],'project.json',{type:'application/json'});
    Object.defineProperty(inputFile,'files',{configurable:true,value:[file]});
    await inputFile.onchange();
  }
  await load(fontProject);
  assert.equal($('#typeName').textContent,'Прибор');
  await load({...project,typography:'fake'});
  assert.equal($('#typeName').textContent,'Прибор');
  await load(project);
  assert.equal($('#typeName').textContent,'Системный');
  assert.equal($('#hex-focus').value,'#CCCCFF');assert.equal($('#title').value,'Окно проверки');assert.equal($('#status-S1').value,'fail');
  await load({...project,scenario:'broken'});
  assert.equal($('#scenario').value,'solver');assert.equal($('#status-S1').value,'fail');
  w.confirm=()=>false;set('scenario','input');assert.equal($('#scenario').value,'solver');assert.equal($('#status-S1').value,'fail');
  w.confirm=()=>true;set('scenario','input');assert.equal($('#navCount').textContent,'0/10');
  // Быстрый старт из README. Сверить скачиваемый отчёт с опубликованным примером.
  const fs=require('node:fs'),path=require('node:path');
  const example=file=>fs.readFileSync(path.resolve(__dirname,'../examples',file),'utf8');
  await load(JSON.parse(example('desktop.json')));
  $('#walk').open=true;
  for(const title of ['Ответ B','Поздний ответ A']){
    Array.from(doc.querySelectorAll('#steps button')).find(b=>b.textContent===title).click();
  }
  assert.equal($('#position').textContent,'5 / 6');
  click('[data-tab=audit]');assert.equal($('#navCount').textContent,'1/10');
  assert.equal($('#status-S1').value,'fail');
  click('#toReport');assert.equal($('#result').value,example('desktop.md'));
  click('#download');assert.equal(await blob.text(),example('desktop.md'));
  await load(JSON.parse(example('admin.json')));
  assert.equal($('[data-case][aria-pressed=true]').dataset.case,'bulk');
  assert.equal($('#navCount').textContent,'0/10');
  click('[data-tab=audit]');click('#toReport');click('#download');assert.equal(await blob.text(),example('admin.md'));
  w.location.hash='#palette';w.dispatchEvent(new w.Event('hashchange'));
  assert(!$('#palette').hidden&&!$('#uiSample').hidden&&$('#scales').hidden);
  const selectedPreset=()=>$('[data-preset][aria-pressed=true]')?.dataset.preset;
  for(const name of ['irisLight','irisDark','sea','sandLight','sandDark','graphite']){
    const b=$('[data-preset='+name+']');
    b.focus();b.click();
    assert.equal(doc.activeElement,b);assert.equal($('#preset').value,name);
    assert.equal(selectedPreset(),name);
    assert.equal($('#specimen').style.getPropertyValue('--bg'),$('#hex-bg').value);
    assert.equal($('#plotSample').style.getPropertyValue('--bg'),$('#hex-bg').value);
    assert.equal(doc.querySelectorAll('.rating.bad').length,0);
    assert.equal(doc.querySelectorAll('.rating').length,23);
  }
  set('preset','irisLight');assert.equal(selectedPreset(),'irisLight');
  click('[data-color-view=scales]');
  assert(!$('#scales').hidden&&$('#uiSample').hidden&&!$('#includeScale').checked);
  assert.equal(doc.querySelectorAll('#traces polyline').length,3);
  assert.equal($('#plotTitle').textContent,'Загрузка ЦП, %');
  assert($('.plotTimes').textContent.includes('16:00'));
  for(const id of $('#hex-bg').getAttribute('aria-describedby').split(' '))assert(doc.getElementById(id));
  assert.equal($('#traces polyline').getAttribute('stroke'),'#4477AA');
  click('[data-preset=sandDark]');
  assert.equal($('#traces polyline').getAttribute('stroke'),'#77AADD');
  click('[data-scale=deviation]');
  assert.equal(doc.querySelectorAll('#band span').length,11);
  assert($('#scaleTicks').textContent.includes('0 °C'));
  click('#save');const unmarked=JSON.parse(await blob.text());assert(!('dataPalette' in unmarked));
  click('#includeScale');
  click('[data-scale=levels]');
  assert.equal(doc.querySelectorAll('#band span').length,9);
  assert($('#scaleEntries').textContent.includes('#FFE945'));
  click('#save');const withScale=JSON.parse(await blob.text());
  assert.deepEqual(withScale,{...unmarked,dataPalette:'levels'});
  click('[data-tab=output]');set('format','md');assert($('#result').value.includes('#FFE945'));
  set('format','prompt');assert($('#result').value.includes('## Цвета данных · Уровни'));
  click('[data-tab=palette]');click('[data-scale=lines]');await load(withScale);click('[data-tab=palette]');
  assert(!$('#scales').hidden&&$('#includeScale').checked);
  assert.equal($('[data-scale][aria-pressed=true]').dataset.scale,'levels');
  click('#includeScale');click('#save');assert.deepEqual(JSON.parse(await blob.text()),unmarked);
  click('[data-scale=lines]');set('hex-bg','#777777');
  assert($('#lineScore').textContent.includes('Ниже 3:1'));
  assert.equal(selectedPreset(),undefined);
  w.confirm=()=>false;click('[data-preset=sea]');assert.equal($('#preset').value,'custom');
  assert.equal($('#hex-bg').value,'#777777');
  w.confirm=()=>true;click('[data-preset=sea]');assert.equal($('#hex-bg').value,'#FFFFFF');
  w.location.hash='#scales';w.dispatchEvent(new w.Event('hashchange'));assert(!$('#scales').hidden);
  click('[data-color-view=uiSample]');
  assert($('#scales').hidden&&!$('#uiSample').hidden);
  w.location.hash='#workspace';
  w.dispatchEvent(new w.Event('hashchange'));
  assert(!$('#workspace').hidden&&$('#output').hidden);
  console.log('OK · вкладки, 6 сценариев возврата, отметки, импорт и экспорт, защита от сброса, цвета, 8 вариантов шрифтов, клиент');
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
