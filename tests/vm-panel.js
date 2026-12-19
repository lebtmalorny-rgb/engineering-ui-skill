'use strict';
// Учебный пример. Проверяем сохранение состояния и совпадение цветов с конструктором.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {Window}=require(process.env.HAPPY_DOM_PATH||'happy-dom')
const {palettes,referenceThemes}=require('../.agents/skills/engineering-ui/scripts/palette.js')
const w=new Window({url:'https://example.test/examples/vm-panel.html#vc-graphite-vm',width:1390,height:960})
const d=w.document,errors=[]
const html=fs.readFileSync(path.resolve(__dirname,'../examples/vm-panel.html'),'utf8')
w.addEventListener('error',e=>errors.push(e.message))
const roles={
  canvas:'canvas',bg:'paper',ink:'ink',sub:'muted',edge:'edge',
  primary:'accent',hover:'primaryHover',pressed:'primaryPressed',onPrimary:'on',
  danger:'danger',onDanger:'onDanger',selected:'pick',focus:'focus',normal:'good',warn:'wait',error:'bad'
}
function checkColors(theme){
  const preset=Object.keys(referenceThemes).find(k=>referenceThemes[k]===theme)
  const style=w.getComputedStyle(d.documentElement)
  for(const [key,token] of Object.entries(roles)){
    const value=style.getPropertyValue('--'+token).trim().toUpperCase()
    const color=value.length===4?value.replace(/[A-F0-9]/g,'$&$&'):value
    assert.equal(color,palettes[preset][key],preset+' '+key)
  }
  assert.equal(style.getPropertyValue('--curve'),'4px')
}
d.write(html.replace(/<script>[\s\S]*?<\/script>/g,''))
w.eval(html.match(/<script>([\s\S]*?)<\/script>/)[1])
const get=k=>d.querySelector(k),all=k=>Array.from(d.querySelectorAll(k)),click=k=>{assert(get(k),k);get(k).click();assert.equal(errors.length,0)},action=a=>click('[data-do='+a+']'),tab=k=>click('#tabs [data-key="'+k+'"]')
const set=(k,v,type='input')=>{let input=get(k);input.value=v;input.dispatchEvent(new w.Event(type,{bubbles:true}))}
const layout=k=>click('[data-layout-id="'+k+'"]'),theme=k=>click('[data-theme-id="'+k+'"]')
assert.equal(all('[data-row]').length,12)
assert.equal(d.documentElement.dataset.palette,'graphite')
assert.equal(get('[data-theme-id=graphite]').getAttribute('aria-pressed'),'true')
click('[data-check=vm-01]');set('#query','api-01');assert.equal(all('[data-row]').length,2)
for(const l of ['vc','blue','graphite','teal']){
 layout(l)
 for(const t of (l==='vc'?['light','dark','graphite']:['light','dark'])){
   theme(t)
   assert.equal(d.documentElement.dataset.mode,t==='graphite'?'dark':t)
   assert.equal(get('[data-theme-id][aria-pressed=true]').dataset.themeId,t)
   assert.equal(d.documentElement.dataset.layout,l)
   if(l==='vc') checkColors(t)
   assert.equal(all('[data-row]').length,2)
   assert(get('[data-check=vm-01]').checked)
   assert(!get('[data-check=vm-07]').checked)
   assert.equal(get('#query').value,'api-01')
   tab('summary');assert.equal(all('#overview .meter').length,3)
   tab('hosts');assert.equal(all('#overview .host').length,4)
   tab('tasks');assert.equal(all('#overview .event').length,2)
   tab('monitor');assert.equal(all('#overview .metric').length,4)
   for (const n of [60,1440,10080]) {
     click('[data-min="'+n+'"]');set('#time','22')
     assert.equal(get('#time').value,'22');assert(get('#read0').textContent.includes('%'))
     action('latest');assert.equal(get('#time').value,'60')
     assert(!get('#overview').innerHTML.includes('NaN'))
   }
   tab('vm');assert(get('[data-check=vm-01]').checked)
 }
}
console.log('PASS 9 combinations, search, selection, metrics, 5 tabs and three periods')
layout('vc')
const row=get('[data-check=vm-01]')
theme('graphite')
assert.equal(d.documentElement.dataset.palette,'graphite')
assert.equal(get('[data-check=vm-01]'),row)
assert.equal(get('#query').value,'api-01')
tab('monitor'); click('[data-min="1440"]'); set('#time','22')
const track=get('#time'), selectedTime=track.getAttribute('aria-valuetext')
for(const t of ['light','dark','graphite']){
  theme(t)
  assert.equal(get('#time'),track)
  assert.equal(get('#time').value,'22')
  assert.equal(get('#time').getAttribute('aria-valuetext'),selectedTime)
  assert.equal(get('[data-min="1440"]').getAttribute('aria-pressed'),'true')
}
tab('vm');assert(get('[data-check=vm-01]').checked)
layout('blue');assert(get('[data-theme-id=graphite]').hidden)
assert.equal(get('[data-theme-id][aria-pressed=true]').dataset.themeId,'dark')
layout('vc');assert.equal(d.documentElement.dataset.palette,'graphite')
assert(!get('[data-theme-id=graphite]').hidden)
console.log('PASS preserved row, palette, search and 24-hour chart cursor')
set('#query','')
click('#inventory [data-key=compute-04]')
assert.equal(all('[data-row]').length,3)
tab('summary')
const lastPair=()=>all('#overview .overCard:nth-child(2) .between b').slice(0,2).map(x=>x.textContent)
let last=lastPair()
tab('monitor')
assert.deepEqual(last,[get('#read0').textContent,get('#read1').textContent])
click('#inventory [data-key=compute-03]')
assert(get('#overview h2').textContent.includes('compute-03'))
click('#inventory [data-key=compute-04]')
tab('summary')
action('showAll')
assert.equal(all('[data-row]').length,3)
console.log('PASS host scope and agreement of CPU and memory',last)
assert(get('#bulk').textContent.includes('Скрыто фильтрами 1'))
action('clearScope');assert.equal(all('[data-row]').length,12)
click('#allVisible');assert.equal(all('[data-check]:checked').length,12)
action('plan-stop')
assert(get('#modal').open)
assert(get('#foot').textContent.includes('Остановить 10 ВМ'));assert(get('#body').textContent.includes('Исключено 2'))
assert.equal(d.activeElement.dataset.do,'cancel')
action('cancel');assert.equal(all('[data-check]:checked').length,12)
action('plan-stop');action('run')
assert(get('#body').textContent.includes('Остановлено 8'));assert(get('#body').textContent.includes('Отказ 1'))
action('close');action('log');click('#body [data-id=OP-47]');action('reconcile')
assert(get('#body').textContent.includes('Остановлено 9'));assert.equal(get('[data-do=reconcile]'),null)
action('close')
console.log('PASS OP-47 and hidden selection')
click('#listPane .machine[data-id=vm-09]');click('#body [data-do=metrics]')
assert.equal(all('#body .metric').length,4);click('#body [data-min="1440"]');assert.equal(all('#body .metric').length,4)
action('backToVM');action('close')
action('new');set('#newDisk','9999');click('button[type=submit]');assert(!get('#diskError').hidden)
set('#newDisk','50');set('#newName','<abc&>');click('button[type=submit]');assert.equal(all('[data-row]').length,13)
assert.equal(get('#listPane [data-id=vm-13]').textContent,'<abc&>')
action('reset');action('doReset');assert.equal(all('[data-row]').length,12)
console.log('PASS per-VM chart, validation, create, reset')
for(const key of ['cluster','lab','dc','compute-01','compute-02','compute-03','compute-04']){
 click('#inventory [data-do=scope][data-key="'+key+'"]')
 tab('summary');last=lastPair();tab('monitor')
 assert.deepEqual(last,[get('#read0').textContent,get('#read1').textContent])
 if(key==='compute-01'){
  click('#inventory [data-id=vm-02]');click('#body [data-do=metrics]')
  assert.equal(get('#read0').textContent,'78%');action('close');assert.equal(all('#overview .metric').length,4)
 }
}
console.log('PASS project, datacenter, cluster and all hosts match monitor')
assert.deepEqual(errors,[])
w.close()
