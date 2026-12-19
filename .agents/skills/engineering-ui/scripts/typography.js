'use strict';
// Ordered font families for each role. Only the profile key comes from a saved project.
const Typography = (() => {
  const system='system-ui, sans-serif', mono='ui-monospace, Menlo, Consolas, monospace';
  const sans='"Fira Sans", '+system, code='"Fira Code", '+mono;
  const ru='"Golos Text", '+sans, latin='"Clarity City", '+ru;
  const arial='Arial, '+sans, cad='"Artifakt Element", '+arial;
  return {
    system:{label:'Системный',body:system,heading:system,metric:system,axis:system,id:mono,
      note:'Шрифты устройства. В проекте нет предпочтения по гарнитуре.'},
    console:{label:'Консоль',body:latin,heading:latin,metric:ru,axis:ru,id:code,
      note:'Clarity City для латиницы, Golos Text для кириллицы и чисел. Fira Sans дополняет набор знаков.'},
    data:{label:'Панель данных',body:sans,heading:code,metric:sans,axis:sans,id:code,
      note:'Fira Sans для подписей и чисел. Заголовок и коды набраны Fira Code.'},
    compact:{label:'Компактный',body:sans,heading:sans,metric:sans,axis:sans,id:code,
      note:'Fira Sans для окна и показаний. Fira Code только для идентификаторов и кода.'},
    drawing:{label:'Чертёж',body:cad,heading:'"Artifakt Legend", '+cad,metric:arial,axis:arial,id:code,
      note:'Artifakt Legend и Element при наличии на устройстве. Запасной шрифт и размерные подписи — Arial.'},
    calculation:{label:'Расчёт',body:system,heading:system,metric:'"Courier New", '+code,axis:system,id:'"Courier New", '+code,
      note:'Системные подписи. Для числового вывода и кода — Courier New при наличии, затем Fira Code.'},
    diagram:{label:'Схема',body:arial,heading:arial,metric:arial,axis:arial,id:mono,
      note:'Arial для блоков, линий и подписей осей. При отсутствии — Fira Sans. Коды набраны системным моноширинным.'},
    instrument:{label:'Прибор',body:ru,heading:ru,metric:code,axis:sans,id:code,
      note:'Golos Text для названий, Fira Code для показаний и кодов, Fira Sans для шкал.'}
  };
})();
if(typeof module!=='undefined')module.exports=Typography;
