'use strict';
const fs=require('node:fs');
const read=path=>fs.readFileSync(__dirname+'/'+path,'utf8');
const target=__dirname+'/../start.html';
const scripts='../.agents/skills/engineering-ui/scripts/';
let html=read('page.html');
const fontFiles=[
  ['clarity-city','Clarity City','ClarityCity-Regular.woff2','400'],
  ['clarity-city','Clarity City','ClarityCity-SemiBold.woff2','600'],
  ['fira-sans','Fira Sans','FiraSans-Regular.woff2','400'],
  ['fira-sans','Fira Sans','FiraSans-SemiBold.woff2','600'],
  ['fira-code','Fira Code','FiraCode-VF.woff2','300 700'],
  ['golos-text','Golos Text','GolosText.ttf','400 900']
];
const licenses=new Map();
const faces=fontFiles.map(([dir,name,file,weight])=>{
  const base='../assets/fonts/'+dir+'/';
  const license=read(base+'LICENSE')+(dir==='clarity-city'?'\n'+read(base+'NOTICE.md'):'');
  licenses.set(name,license.trimEnd().replace(/[ \t]+$/gm,'').replace(/\r\n?/g,'\n'));
  const ext=file.split('.').pop(),data=fs.readFileSync(__dirname+'/'+base+file,'base64');
  return '@font-face{font-family:"'+name+'";font-weight:'+weight+';font-display:swap;src:url(data:font/'+ext+';base64,'+data+')}';
});
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
html=html.replace('<!-- scale licenses -->',()=>escape(read(scripts+'NOTICE-colors.txt')));
html=html.replace('/* fonts */',()=>faces.join('\n')).replace('<!-- licenses -->',()=>
  [...licenses].map(([name,license])=>'<details><summary>'+name+'</summary><pre lang="en">'+escape(license)+'</pre></details>').join('\n'));
for(const [id,path] of Object.entries({theme:'theme.css',palette:scripts+'palette.js',typography:scripts+'typography.js',catalog:scripts+'catalog.js',engine:scripts+'engine.js',workspace:'workspace.js',view:'view.js'})){
  const key='/* '+id+' */';
  if(!html.includes(key))throw Error('Missing '+id);
  html=html.replace(key,()=>read(path));
}
if(process.argv.includes('--check')){
  if(fs.readFileSync(target,'utf8')!==html)throw Error('Пересоберите start.html');
}else fs.writeFileSync(target,html);
