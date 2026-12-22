'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {Window}=require(process.env.HAPPY_DOM_PATH||'happy-dom');
const w=new Window({url:'https://example.test/'}),doc=w.document;
const html=fs.readFileSync(path.resolve(__dirname,'../.agents/skills/engineering-ui/assets/parameter-window.html'),'utf8');
const by=id=>doc.getElementById(id);
function edit(id,value){
  by(id).value=value;
  by(id).dispatchEvent(new w.Event('input',{bubbles:true}));
}
function apply(id){
  const submit=new w.Event('submit',{bubbles:true,cancelable:true});
  by(id).dispatchEvent(submit);
  assert(submit.defaultPrevented);
}
function key(name){
  doc.activeElement.dispatchEvent(new w.KeyboardEvent('keydown',{key:name,bubbles:true,cancelable:true}));
}
try{
  doc.write(html.replace(/<script>[\s\S]*?<\/script>/g,''));
  w.eval(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
  assert.equal(by('outValue').textContent,'2,40 В');
  by('toggle').click();
  assert.equal(doc.activeElement,by('settings'));
  key('ArrowDown');
  assert.equal(doc.activeElement,by('grid'));
  by('grid').click();
  assert(!by('sheet').classList.contains('grid'));
  assert.equal(by('grid').getAttribute('aria-checked'),'false');
  assert.equal(doc.activeElement,by('toggle'));
  key('ArrowUp');
  assert.equal(doc.activeElement,by('initial'));
  key('Escape');
  assert(by('menu').hidden);
  assert.equal(doc.activeElement,by('toggle'));
  edit('gain','5');
  assert(by('state').textContent);
  assert.equal(by('outValue').textContent,'2,40 В');
  apply('params');
  assert.equal(by('outValue').textContent,'6,00 В');
  assert(by('summary').classList.contains('error'));
  assert(by('summary').textContent.includes('1,00 В'));
  by('edit').click();
  assert(by('dialog').open);
  edit('limit','0');apply('limits');
  assert(by('dialog').open&&!by('limitError').hidden);
  assert.equal(doc.activeElement,by('limit'));
  by('cancel').click();
  assert(!by('dialog').open);
  assert.equal(by('limitValue').textContent,'> 5,00 В');
  by('toggle').click();by('settings').click();
  assert(by('limitError').hidden);
  assert.equal(by('limit').value,'5,00');
  edit('limit','6.00');apply('limits');
  assert(!by('dialog').open&&!by('summary').classList.contains('error'));
  for(const invalid of ['','-1','0,555','1,2.3','100,01']){
    edit('voltage',invalid);apply('params');
    assert.equal(by('voltage').value,invalid);
    assert(!by('voltageError').hidden);
    assert.equal(by('outValue').textContent,'6,00 В');
  }
  by('revert').click();assert(by('voltageError').hidden);
  edit('voltage','0,01');apply('params');
  assert.equal(by('outValue').textContent,'0,05 В');
  by('toggle').click();by('initial').click();
  assert.equal(by('outValue').textContent,'2,40 В');
  console.log('OK · меню, фокус, выбор, применение, предел, ошибки ввода и отмена');
}finally{w.close()}
