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
  assert.equal($('#navCount').textContent,'0/8');
  assert.equal(doc.querySelectorAll('.check').length,8);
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
  set('status-S1','fail');input('note-S1','Ответ A меняет B');
  assert.equal($('#navCount').textContent,'1/8');set('filter','fail');
  assert.equal(doc.querySelectorAll('.check:not([hidden])').length,1);
  click('#toReport');assert($('#result').value.includes('Ответ A меняет B'));assert(!$('#result').value.includes('<script>'));
  set('format','prompt');assert($('#result').value.startsWith('@engineering-ui'));
  set('client2','claude');assert($('#result').value.startsWith('/engineering-ui'));
  click('[data-tab=palette]');set('preset','example');assert.equal(doc.querySelectorAll('.bad').length,3);
  set('hex-warn','#92400E');assert.equal(doc.querySelectorAll('.bad').length,2);
  set('hex-warn','invalid');assert.equal($('#hex-warn').value,'#92400E');
  let blob;
  w.setTimeout=(fn)=>{fn();return 0};
  w.URL.createObjectURL=file=>{blob=file;return 'blob:mock'};
  w.HTMLAnchorElement.prototype.click=()=>{};
  click('#save');
  const project=JSON.parse(await blob.text());
  assert.equal(project.reviews.S1.note,'Ответ A меняет B');assert.equal(project.platform,'desktop');
  w.confirm=()=>true;click('[data-tab=plan]');click('#reset');
  assert.equal($('#navCount').textContent,'0/8');
  const inputFile=$('#file');
  async function load(obj){
    const file=new w.File([JSON.stringify(obj)],'project.json',{type:'application/json'});
    Object.defineProperty(inputFile,'files',{configurable:true,value:[file]});
    await inputFile.onchange();
  }
  await load(project);
  assert.equal($('#title').value,'Окно проверки');assert.equal($('#status-S1').value,'fail');
  await load({...project,scenario:'broken'});
  assert.equal($('#scenario').value,'solver');assert.equal($('#status-S1').value,'fail');
  w.confirm=()=>false;set('scenario','input');assert.equal($('#scenario').value,'solver');assert.equal($('#status-S1').value,'fail');
  w.confirm=()=>true;set('scenario','input');assert.equal($('#navCount').textContent,'0/8');
  // Быстрый старт из README. Сверить скачиваемый отчёт с опубликованным примером.
  const fs=require('node:fs'),path=require('node:path');
  const example=file=>fs.readFileSync(path.resolve(__dirname,'../examples',file),'utf8');
  await load(JSON.parse(example('desktop.json')));
  for(const title of ['Ответ B','Поздний ответ A']){
    Array.from(doc.querySelectorAll('#steps button')).find(b=>b.textContent===title).click();
  }
  assert.equal($('#position').textContent,'5 / 6');
  click('[data-tab=audit]');assert.equal($('#navCount').textContent,'1/8');
  assert.equal($('#status-S1').value,'fail');
  click('#toReport');assert.equal($('#result').value,example('desktop.md'));
  click('#download');assert.equal(await blob.text(),example('desktop.md'));
  await load(JSON.parse(example('admin.json')));
  assert.equal($('#navCount').textContent,'0/8');
  click('#download');assert.equal(await blob.text(),example('admin.md'));
  console.log('OK · вкладки, 6 сценариев, отметки, импорт и экспорт, защита от сброса, цвета, клиент');
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
