'use strict';
const fs=require('node:fs');
const read=path=>fs.readFileSync(__dirname+'/'+path,'utf8');
const target=__dirname+'/../start.html';
const scripts='../.agents/skills/engineering-ui/scripts/';
let html=read('page.html');
for(const [id,path] of Object.entries({theme:'theme.css',palette:scripts+'palette.js',catalog:scripts+'catalog.js',engine:scripts+'engine.js',view:'view.js'})){
  const key='/* '+id+' */';
  if(!html.includes(key))throw Error('Missing '+id);
  html=html.replace(key,()=>read(path));
}
if(process.argv.includes('--check')){
  if(fs.readFileSync(target,'utf8')!==html)throw Error('Пересоберите start.html');
}else fs.writeFileSync(target,html);
