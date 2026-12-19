'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {Window}=require(process.env.HAPPY_DOM_PATH||'happy-dom');
const w=new Window({url:'https://example.test/'}),doc=w.document;
const html=fs.readFileSync(path.resolve(__dirname,'../research/model-lab.html'),'utf8');
const $=s=>doc.querySelector(s), click=s=>$(s).click();
const read=s=>$(s).textContent, edit=(s,v)=>{
  $(s).value=v;
  $(s).dispatchEvent(new w.Event('input',{bubbles:true}));
};
const run=()=>$('#edit').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
try{
  doc.write(html.replace(/<script>[\s\S]*?<\/script>/g,''));
  w.eval(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
  assert.match(read('#timeA'),/31,416/);
  assert.match(read('#timeB'),/38,013/);
  assert.match(read('#growth'),/21/);
  assert.match(read('#levelA'),/1,273/);
  assert.match(read('#levelB'),/1,052/);
  const snapshot=read('#timeB');
  edit('#diameter','1000');
  assert.match(read('#status'),/1100/);
  for(const view of ['calc','signal','model']){
    click('[data-view='+view+']');
    assert(!$('#'+view).hidden);
    assert.equal(read('#timeB'),snapshot);
    assert.equal($('#diameter').value,'1000');
  }
  run();
  assert.equal(read('#timeA'),read('#timeB'));
  assert.equal(read('#levelA'),read('#levelB'));
  assert.match(read('#growth'),/^0/);
  for(const bad of ['','1e-','1000.5','0','799','1401','1,2,3','1e3']){
    edit('#diameter',bad);run();
    assert.equal($('#diameter').value,bad);
    assert.equal($('#diameter').getAttribute('aria-invalid'),'true');
    assert.equal(read('#timeA'),read('#timeB'));
  }
  click('#reset');
  click('[data-view=signal]');
  edit('#time','22');
  assert.match(read('#sample'),/интерполяция/i);
  assert.match(read('#levelB'),/1,157/);
  const cursor=read('#levelB');
  click('#theme');
  assert.equal(read('#levelB'),cursor);
  assert.equal($('#time').value,'22');
  assert(!$('#signal').hidden);
  for(const k of ['diam','area','speed','level']){
    click('[data-formula='+k+']');
    assert(!$('#calc').hidden);
    assert.equal(doc.activeElement.id,'step-'+k);
    click('[data-view=signal]');
    assert.equal($('#time').value,'22');
  }
  edit('#time','40');
  assert.match(read('#sample'),/отсчёт/i);
  assert.equal(read('#levelA'),read('#levelB'));
  for(const d of [800,999,1000,1100,1400]){
    edit('#diameter',String(d));run();
    const expected=10*Math.PI*Math.pow(d/1000,2);
    assert.equal(parseFloat(read('#timeB').replace(',','.')),Number(expected.toFixed(3)));
    for(const t of [0,1,5,22,31,32,38,39,61,62,70]){
      edit('#time',String(t));
      const value=parseFloat(read('#levelB').replace(',','.'));
      assert.equal(value,Number(Math.min(2,2*t/expected).toFixed(3)));
    }
  }
  assert(!doc.body.innerHTML.includes('NaN'));
  console.log('OK · 3 представления, правка и восстановление, 55 точек, две темы');
}finally{w.close()}
