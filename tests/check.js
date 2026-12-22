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
  const additions=['sea','irisLight','irisDark','sandLight','sandDark'];
  const references=['steelLight','steelDark','graphite',...additions];
  for(const key of Object.keys(api.palettes)){
    assert(api.palettes[key] && api.palette.titles[key],key);
    const colors=api.palettes[key],pairs=api.colors({...api.fresh(),colors}),bad=pairs.filter(c=>!c.pass);
    assert.equal(Object.keys(colors).length,16);
    assert.equal(pairs.length,23);
    assert.equal(new Set(pairs.map(c=>c.name)).size,pairs.length);
    assert.deepEqual(bad.map(c=>c.key),key==='example'?['normal','warn','error']:[]);
    for(const item of pairs){
      assert.equal(item.pass,item.ratio>=item.min);
      assert.equal(item.ratio,api.contrast(colors[item.key],colors[item.base]));
    }
    assert.equal(pairs.find(c=>c.key==='focus'&&c.base==='selected').min,3);
    assert.equal(pairs.find(c=>c.key==='onPrimary'&&c.base==='pressed').min,4.5);
    assert(check(bad.length?1:0,process.execPath,[cli,'palette',key]).includes(colors.focus));
  }
  check(2,process.execPath,[cli,'palette','constructor']);
  const blank=api.fresh();
  const chapter=fs.readFileSync(path.join(root,'research/13-palettes.md'),'utf8');
  const documentedRoles=chapter.split('\n').filter(s=>s.startsWith('|')&&(s.match(/#[\dA-F]{6}/g)||[]).length===5);
  assert.deepEqual(documentedRoles.map(row=>row.match(/#[\dA-F]{6}/g)),
    Object.keys(api.palette.names).map(role=>additions.map(key=>api.palettes[key][role])));
  for(const key of additions){
    assert(api.palette.origins[key]);
    assert(Object.hasOwn(api.palettes,key));
    const p={...blank,colors:api.palettes[key]};
    assert(api.documentText(p,true).includes(api.palette.origins[key]));
    assert(api.colors(p).every(c=>c.pass));
  }
  assert(api.contrast('#AB6400','#FCFCFD')<4.5);
  assert.equal(api.palettes.sandLight.warn,'#A05D00');
  for(const name of ['lines','levels','deviation']){
    for(const theme of Object.keys(api.palettes)){
      const p=api.validate({...blank,colors:api.palettes[theme],dataPalette:name});
      const scale=api.dataScale(p);
      assert.equal(scale.colors.length,{lines:3,levels:9,deviation:11}[name]);
      const command=check(0,process.execPath,[cli,'scale',name,theme]);
      assert(command.includes(scale.label));
      for(const c of scale.colors){
        assert.equal(api.hex(c),c);
        assert(chapter.includes(c));
        assert(api.documentText(p).includes(c)&&api.documentText(p,true).includes(c)&&command.includes(c));
        if(name==='lines')assert(api.contrast(c,p.colors.bg)>=3,theme+' '+c);
      }
    }
  }
  assert.deepEqual(api.dataScale({...blank,dataPalette:'levels'}).colors.slice(0,2),['#00204C','#06366E']);
  assert.equal(api.dataScale({...blank,dataPalette:'deviation'}).colors[5],'#EAECCC');
  assert(!api.documentText(blank).includes('## Цвета данных'));
  for(const invalid of ['','constructor','__proto__',null,true,[],{}]){
    assert.throws(()=>api.validate({...blank,dataPalette:invalid}),/шкал/);
  }
  for(const [name,theme] of [['bad','dark'],['lines','__proto__']])check(2,process.execPath,[cli,'scale',name,theme]);
  const gray={...blank,colors:{...blank.colors,bg:'#777777'},dataPalette:'lines'};
  assert(!api.dataScale(gray).pass);
  assert(api.documentText(gray,true).includes('Ниже 3:1'));
  // Product research stays separate from reusable guidance, labels and generated text.
  const branded=/vcenter|vsphere|vmware|autodesk|\bfusion\b|matlab|simulink|figma|feko|mathcad|hyperlynx|linesim|ui[ -]ux[ -]pro[ -]max|cloudscape|carbondesignsystem|radix[ -]?(ui|colors)|uswds/i;
  const skill=path.join(root,'.agents/skills/engineering-ui');
  const specimen='assets/parameter-window.html';
  assert.doesNotMatch(fs.readFileSync(path.join(skill,specimen),'utf8'),branded);
  for(const file of ['SKILL.md','agents/openai.yaml',...fs.readdirSync(path.join(skill,'references')).map(f=>'references/'+f),...fs.readdirSync(path.join(skill,'scripts')).map(f=>'scripts/'+f)]){
    assert.doesNotMatch(fs.readFileSync(path.join(skill,file),'utf8'),branded,file);
  }
  assert.doesNotMatch(fs.readFileSync(path.join(root,'examples/vm-panel.html'),'utf8'),branded);
  const html=fs.readFileSync(path.join(root,'start.html'),'utf8');
  // Legal notices retain attribution for fonts and color tables.
  assert(html.includes(fs.readFileSync(path.join(skill,'scripts/NOTICE-colors.txt'),'utf8').trim().replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')));
  assert.doesNotMatch(html.replace(/<pre lang="en">[\s\S]*?<\/pre>/g,'').replace(/data:font\/\w+;base64,[\w+/=]+/g,''),branded);
  assert(html.includes("font-src data:;") && html.includes("connect-src 'none'"));
  const embedded=[...html.matchAll(/data:font\/\w+;base64,([\w+/=]+)/g)].map(m=>m[1]);
  assert.equal(embedded.length,6);
  const assets=path.join(root,'assets/fonts');
  for(const group of ['clarity-city','fira-code','fira-sans','golos-text']){
    const dir=path.join(assets,group);
    const license=fs.readFileSync(path.join(dir,'LICENSE'),'utf8');
    assert(html.includes(license.split('\n').find(line=>/copyright/i.test(line))));
    for(const name of fs.readdirSync(dir).filter(f=>/\.(woff2|ttf)$/.test(f))){
      assert(embedded.includes(fs.readFileSync(path.join(dir,name),'base64')),name);
    }
  }
  for(const [old,name] of [['vcLight','steelLight'],['vcDark','steelDark']]){
    assert.equal(check(0,process.execPath,[cli,'palette',old]),check(0,process.execPath,[cli,'palette',name]));
  }
  for(const typography of [null,{},true,'','fake','__proto__','toString','inherit;url()']){
    assert.throws(()=>api.validate({...blank,typography}),/шрифтов/);
  }
  assert.deepEqual(api.validate({...blank,typography:'system'}),blank);
  for(const [key,font] of Object.entries(api.typography)){
    for(const colors of Object.values(api.palettes)){
      const p=api.validate({...blank,typography:key,colors});
      assert.deepEqual(p.colors,colors);
      assert.deepEqual(api.validate(JSON.parse(JSON.stringify(p))),p);
      for(const prompt of [true,false]){
        const report=api.documentText(p,prompt);
        assert.doesNotMatch(report,branded);
        if(key==='system')assert(!report.includes('## Шрифты'));
        else{
          assert(report.includes('## Шрифты · '+font.label));
          for(const role of Object.keys(api.fontRoles))assert(report.includes(font[role]));
        }
      }
    }
  }
  for(const key of references){
    const p={...blank,colors:{...api.palettes[key]}};
    assert.equal(api.preset(api.validate(p)),key);
    assert(check(0,process.execPath,[cli,'--help']).includes(key));
    for(const prompt of [true,false]){
      const text=api.documentText(p,prompt);
      assert(text.includes(api.palette.titles[key]));
      assert.equal(text.split('## Палитра')[0],api.documentText(blank,prompt).split('## Палитра')[0]);
    }
  }
  const legacy={...blank,version:1,colors:{bg:'#111827',normal:'#86EFAC',warn:'#FCD34D',error:'#ABCDEF'},reviews:{U3:{status:'pass',note:'до обновления'}}};
  const migrated=api.validate(legacy);
  assert.equal(migrated.version,2);
  assert.equal(migrated.colors.ink,api.palettes.dark.ink);
  for(const [key,value] of Object.entries(legacy.colors))assert.equal(migrated.colors[key],value);
  assert.deepEqual(migrated.reviews,legacy.reviews);
  assert.equal(api.review(migrated,'U5').status,'unknown');
  assert.equal(api.review(migrated,'U6').status,'unknown');
  assert.deepEqual(api.validate(migrated),migrated);
  assert.throws(()=>api.validate({...blank,colors:legacy.colors}));
  assert.throws(()=>api.validate({...blank,colors:{...blank.colors,focus:'red'}}));
  const flat={...blank,colors:{...blank.colors,onPrimary:blank.colors.primary}};
  assert(api.colors(flat).some(c=>c.key==='onPrimary'&&c.ratio===1&&!c.pass));
  assert(api.documentText(flat,true).includes('1,000:1'));
  for(const bad of ['#fff','yellow','123456','#FFFFFZ',null])assert.throws(()=>api.hex(bad));
  const keys=Object.keys(api.profiles);
  assert.equal(keys.length,6);
  assert.equal(new Set(api.zoneLabels).size,4);
  assert.equal(new Set(keys.map(k=>api.profiles[k].resume)).size,6);
  let variants=0;
  const prefixes={codex:'$engineering-ui',opencode:'@engineering-ui',claude:'/engineering-ui'};
  for(const scenario of keys){
    const p=api.fresh(scenario);
    assert.equal(api.preset(p),'light');
    assert.doesNotMatch(api.documentText(p,true),/vCenter|Графит/i);
    const sc=api.profiles[scenario];
    assert.equal(sc.states.length,sc.demo.length);assert.equal(sc.zones.length,4);
    assert(sc.decision.endsWith('?')&&sc.resume.trim());
    const strategy=[sc.decision,...sc.zones.map((z,i)=>api.zoneLabels[i]+' — '+z),sc.resume];
    for(const item of strategy)assert(api.documentText(p).includes(item));
    for(const platform of ['web','desktop']){
      p.platform=platform;
      const checks=api.checks(p),ids=checks.map(c=>c[0]);
      assert.equal(checks.length,10);
      assert.equal(new Set(ids).size,10);
      assert.equal(api.summary(p).unknown,10);
      for(const mode of Object.keys(api.modes))for(const client of Object.keys(api.clients)){
        p.client=client;p.mode=mode;
        const doc=api.documentText(p,true);
        if(client!=='plain')assert.equal(doc.split('\n')[0],prefixes[client]);
        else assert(!doc.includes('engineering-ui'));
        for(const [id,,name,task,expected] of checks)assert((mode!=='test'||doc.includes(task))&&doc.includes(expected)&&doc.includes(name),id);
        for(const label of sc.copy)assert(doc.includes(label));
        for(const item of strategy)assert(doc.includes(item));
        for(const value of Object.values(p.colors))assert(doc.includes(value));
        assert(doc.includes(api.modes[mode][1]));
        assert.deepEqual(p,api.validate(JSON.parse(JSON.stringify(p))));
        variants++;
      }
    }
    const reportText=api.documentText(p);
    for(const [id,,name,task,expected] of api.checks(p))assert(reportText.includes(task)&&reportText.includes(expected)&&reportText.includes(name),id);
    const critical=api.checks(p).find(c=>c[1]==='P0')[0];
    p.reviews[critical]={status:'fail',note:'Учебное наблюдение'};
    p.reviews.U1={status:'na',note:''};
    const totals=api.summary(p);
    assert.equal(totals.critical,1);assert.equal(totals.unknown,8);assert.equal(totals.missing,1);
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
    assert.deepEqual(fs.readFileSync(path.join(tmp,dir,'engineering-ui',specimen)),fs.readFileSync(path.join(skill,specimen)));
    for(const file of ['SKILL.md','references/forms.md','references/colors.md','references/modeling.md','references/typography.md','references/visual.md','references/feedback.md','references/panels.md','references/workspace.md','scripts/palette.js','scripts/NOTICE-colors.txt','scripts/typography.js'])
      assert(fs.existsSync(path.join(tmp,dir,'engineering-ui',file)));
    check(0,process.execPath,[path.join(tmp,dir,'engineering-ui/scripts/run.js'),'palette','dark']);
    check(0,process.execPath,[path.join(tmp,dir,'engineering-ui/scripts/run.js'),'scale','lines','irisDark']);
  }
  const custom=path.join(tmp,'.agents/skills/engineering-ui/SKILL.md');
  fs.writeFileSync(custom,'LOCAL');check(1,'sh',['install.command']);assert.equal(fs.readFileSync(custom,'utf8'),'LOCAL');
  console.log('OK · '+variants+' вариантов · 6 установок · контраст, JSON, CLI, установка и защита локальных изменений');
}finally{fs.rmSync(tmp,{force:true,recursive:true})}
