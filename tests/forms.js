'use strict';
// Check the teaching example and its measurements independently of the constructor.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {Window}=require(process.env.HAPPY_DOM_PATH||'happy-dom');
const w=new Window({url:'https://example.test/'}),d=w.document;
const read=name=>fs.readFileSync(path.resolve(__dirname,'../research',name),'utf8');
const html=read('forms-lab.html'),report=read('05-forms-and-actions.md');
const $=k=>d.querySelector(k);
function put(k,v){
  const input=$(k);input.value=v;input.dispatchEvent(new w.Event('input'));
}
function counts(a,b){
  assert.equal(parseInt($('#a-count').textContent),a);
  assert.equal(parseInt($('#b-count').textContent),b);
  assert(report.includes('| '+a+' слов')&&report.includes('| '+b+' слов'));
}
try{
  d.write(html.replace(/<script>[\s\S]*?<\/script>/g,''));
  w.eval(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
  counts(60,27);
  $('#accent').click();assert(!$('#scenes').classList.contains('highlight'));counts(60,27);
  $('#a [data-next=cancel]').click();assert.match($('#b h3').textContent,/отменена/);
  $('#b [data-next=plan]').click();$('#b .stop').click();counts(62,31);
  assert(!$('.stop'));assert.match($('#a').textContent,/vm-10/);
  $('#a [data-next=checked]').click();assert.match($('#b').textContent,/Остановлено 9/);
  $('#calc').click();counts(54,25);
  $('#asubmit').click();assert.equal($('#aresult').textContent,'Объём · 15,707963 л');
  put('#bd','101');assert.equal($('#ad').value,'101');assert($('#aresult').classList.contains('stale'));
  $('#bsubmit').click();assert.equal($('#aresult').textContent,'Объём · 16,023693 л');
  for(const val of ['','1e-','0','-1','1001','12.2fa','1.2345','1,2,3','abc']){
    put('#ad',val);$('#asubmit').click();
    assert(!$('#bderror').hidden);assert.equal($('#ad').value,val);assert.equal($('#bd').value,val);
    assert($('#bresult').classList.contains('stale'));assert.equal(d.activeElement.id,'ad');
  }
  put('#ad','100,5');put('#bl','2.5');$('#bsubmit').click();
  assert(!$('#bresult').classList.contains('stale'));assert($('#alerror').hidden);assert($('#bderror').hidden);
  $('#brestore').click();assert.equal($('#ad').value,'100');assert($('#aresult').hidden);
  $('#admin').click();counts(60,27);assert($('#a .stop'));
  console.log('OK · сравнение форм, счётчики, отмена, сверка, расчёт и исправление');
}finally{w.close()}
