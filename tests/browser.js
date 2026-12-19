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
  for(const [key,theme,accent] of [['vcLight','light','#0079AD'],['vcDark','dark','#2EC0FF'],['graphite','graphite','#35D487']]){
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
  w.confirm=()=>true;click('[data-tab=plan]');click('#reset');
  assert.equal($('#navCount').textContent,'0/10');
  const inputFile=$('#file');
  async function load(obj){
    const file=new w.File([JSON.stringify(obj)],'project.json',{type:'application/json'});
    Object.defineProperty(inputFile,'files',{configurable:true,value:[file]});
    await inputFile.onchange();
  }
  await load(project);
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
  assert.equal($('#navCount').textContent,'0/10');
  click('[data-tab=audit]');click('#toReport');click('#download');assert.equal(await blob.text(),example('admin.md'));
  console.log('OK · вкладки, 6 сценариев, отметки, импорт и экспорт, защита от сброса, цвета, клиент');
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
