'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const api=require('../.agents/skills/engineering-ui/scripts/engine.js');
const cli=path.join(root,'.agents/skills/engineering-ui/scripts/run.js');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'engineering-ui-test-'));
function check(status,app,args){
  const child=spawnSync(app,args,{encoding:'utf8',cwd:root,env:{...process.env,HOME:tmp,XDG_CONFIG_HOME:path.join(tmp,'.config')}});
  assert.equal(child.status,status,child.stderr||child.error?.message);
  return child.stdout;
}
try{
  check(0,process.execPath,['src/build.js','--check']);
  for(const name of ['desktop','admin']){
    const report=check(0,process.execPath,[cli,'report','examples/'+name+'.json']);
    assert.equal(report,fs.readFileSync(path.join(root,'examples',name+'.md'),'utf8'));
  }
  assert.equal(api.contrast('#000000','#FFFFFF'),21);
  assert.equal(api.contrast('#FFFFFF','#FFFFFF'),1);
  assert(api.contrast('#767676','#FFFFFF')>4.5);
  assert(api.contrast('#777777','#FFFFFF')<4.5);
  assert.equal(api.contrast('#FF0000','#FFFFFF').toFixed(4),'3.9985');
  for(const palette of ['light','dark'])assert(api.colors({...api.fresh(),colors:api.palettes[palette]}).every(c=>c.ratio>=4.5));
  assert(api.colors({...api.fresh(),colors:api.palettes.example}).every(c=>c.ratio<4.5));
  for(const bad of ['#fff','yellow','123456','#FFFFFZ',null])assert.throws(()=>api.hex(bad));
  const keys=Object.keys(api.profiles);
  assert.equal(keys.length,6);
  let variants=0;
  const prefixes={codex:'$engineering-ui',opencode:'@engineering-ui',claude:'/engineering-ui'};
  for(const scenario of keys){
    const p=api.fresh(scenario);
    const sc=api.profiles[scenario];
    assert.equal(sc.states.length,sc.demo.length);assert.equal(sc.zones.length,4);
    for(const platform of ['web','desktop']){
      p.platform=platform;
      const checks=api.checks(p),ids=checks.map(c=>c[0]);
      assert.equal(checks.length,8);
      assert.equal(new Set(ids).size,8);
      assert.equal(api.summary(p).unknown,8);
      for(const mode of Object.keys(api.modes))for(const client of Object.keys(api.clients)){
        p.client=client;p.mode=mode;
        const doc=api.documentText(p,true);
        if(client!=='plain')assert.equal(doc.split('\n')[0],prefixes[client]);
        else assert(!doc.includes('engineering-ui'));
        for(const [id,,name,task,expected] of checks)assert(doc.includes(task)&&doc.includes(expected)&&doc.includes(name),id);
        assert(doc.includes(api.modes[mode][1]));
        assert.deepEqual(p,api.validate(JSON.parse(JSON.stringify(p))));
        variants++;
      }
    }
    const critical=api.checks(p).find(c=>c[1]==='P0')[0];
    p.reviews[critical]={status:'fail',note:'Учебное наблюдение'};
    p.reviews.U1={status:'na',note:''};
    const totals=api.summary(p);
    assert.equal(totals.critical,1);assert.equal(totals.unknown,6);assert.equal(totals.missing,1);
    const file=path.join(tmp,scenario+'.json');
    fs.writeFileSync(file,JSON.stringify(p));
    assert.equal(check(0,process.execPath,[cli,'report',file]),api.documentText(p));
    assert.equal(check(0,process.execPath,[cli,'prompt',file,'opencode']),api.documentText(p,true,'opencode'));
  }
  const init=api.fresh();
  for(const v of [null,{}, {...init,version:4},{...init,scenario:'constructor'},{...init,mode:'__proto__'},{...init,reviews:{S1:{status:'pass',note:''}}},{...init,title:'x'.repeat(121)},{...init,colors:{}},{...init,reviews:{U1:{status:'other',note:''}}}]){
    assert.throws(()=>api.validate(v));
  }
  check(1,process.execPath,[cli,'contrast','#FFA500','#FFFFFF']);
  check(0,process.execPath,[cli,'contrast','#166534','#FFFFFF']);
  check(2,process.execPath,[cli,'spec','unknown']);
  check(2,process.execPath,[cli,'report','missing.json']);
  const project=path.join(tmp,'Мой проект');fs.mkdirSync(project);
  for(const args of [['shared'],['all'],['opencode'],['all','--project',project],['opencode','--project',project]])check(0,'sh',['install.command',...args]);
  for(const dir of ['.agents/skills','.claude/skills','.config/opencode/skills','Мой проект/.agents/skills','Мой проект/.opencode/skills','Мой проект/.claude/skills']){
    assert(fs.existsSync(path.join(tmp,dir,'engineering-ui','SKILL.md')));
  }
  const custom=path.join(tmp,'.agents/skills/engineering-ui/SKILL.md');
  fs.writeFileSync(custom,'LOCAL');check(1,'sh',['install.command']);assert.equal(fs.readFileSync(custom,'utf8'),'LOCAL');
  console.log('OK · '+variants+' вариантов · 6 файлов проекта · контраст, JSON, CLI, установка и защита локальных изменений');
}finally{fs.rmSync(tmp,{force:true,recursive:true})}
