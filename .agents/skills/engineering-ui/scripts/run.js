#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const api=require('./engine.js');
function run([cmd,arg,extra,...tail]){
  const help='node run.js list | palette '+Object.keys(api.palettes).join('|')+' | scale lines|levels|deviation [PALETTE] | spec SCENARIO [TITLE] | report PROJECT.json | prompt PROJECT.json [codex|opencode|claude|plain] | contrast "#RRGGBB" "#RRGGBB"';
  if(!cmd||cmd==='--help')return help;
  if(tail.length)throw Error(help);
  if(cmd==='list' && !arg)return Object.entries(api.profiles).map(([key,v])=>key+' · '+v.label).join('\n');
  if(cmd==='scale'&&arg){
    const theme=extra||'light';
    if(!Object.hasOwn(api.palettes,theme))throw Error(help);
    return api.scaleText({colors:api.palettes[theme],dataPalette:arg});
  }
  if(cmd==='palette' && arg && !extra){
    // Keep earlier command lines working without advertising legacy names.
    if(arg==='vcLight')arg='steelLight';
    if(arg==='vcDark')arg='steelDark';
    if(!Object.keys(api.palettes).includes(arg))throw Error(help);
    const colors=api.palettes[arg],pairs=api.colors({colors});
    if(pairs.some(c=>!c.pass))process.exitCode=1;
    return [api.palette.titles[arg],...Object.entries(colors).map(([k,v])=>api.palette.names[k]+' '+v),'',
      ...pairs.map(c=>[c.name,c.fg,c.bg,api.score(c.ratio),api.threshold(c.min),c.pass?'Порог достигнут':'Ниже порога'].join(' · '))].join('\n');
  }
  if(cmd==='spec' && arg)return api.documentText({...api.fresh(arg),title:extra||''});
  if((cmd==='report'||cmd==='prompt') && arg && (cmd==='prompt'||!extra)){
    const stat=fs.statSync(arg);
    if(!stat.isFile()||stat.size>200000)throw Error('Нужен файл проекта размером до 200 000 байт');
    return api.documentText(JSON.parse(fs.readFileSync(arg,'utf8')),cmd==='prompt',extra);
  }
  if(cmd==='contrast' && arg && extra){
    const v=api.contrast(arg,extra);
    if(v<4.5)process.exitCode=1;
    return api.score(v)+' · обычный текст WCAG AA · '+(v>=4.5?'порог выполнен':'ниже порога');
  }
  throw Error(help);
}
try {process.stdout.write(run(process.argv.slice(2)).trimEnd()+'\n')}
catch(err){console.error('Ошибка. '+err.message);process.exitCode=2}
