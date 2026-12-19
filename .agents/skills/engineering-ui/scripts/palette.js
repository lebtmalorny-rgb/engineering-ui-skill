'use strict';
const Palette = (() => {
  // Names are shared by the editor, document generator and CSS custom properties.
  const groups=[
    ['Окно и текст',{canvas:'Рабочий стол',bg:'Окно и поля',ink:'Текст',sub:'Подсказка',edge:'Контур поля'}],
    ['Кнопки',{primary:'Основная',hover:'Наведение',pressed:'Нажатие',onPrimary:'Текст основной',danger:'Опасная',onDanger:'Текст опасной'}],
    ['Выбор и фокус',{selected:'Фон выбора',focus:'Рамка фокуса'}],
    ['Статусы',{normal:'Норма',warn:'Предупреждение',error:'Ошибка'}]
  ];
  const names=Object.assign({},...groups.map(([,entries])=>entries));
  const light={
    canvas:'#F2F5F9',bg:'#FFFFFF',ink:'#152D43',sub:'#475E73',edge:'#687F93',
    primary:'#1755AB',hover:'#10458F',pressed:'#0B346E',onPrimary:'#FFFFFF',
    danger:'#A62A23',onDanger:'#FFFFFF',selected:'#E3EEFF',focus:'#7638BD',
    normal:'#166534',warn:'#92400E',error:'#B91C1C'
  };
  const dark={
    canvas:'#0A101B',bg:'#111827',ink:'#F1F5F9',sub:'#B8C7D9',edge:'#90A5BF',
    primary:'#94C5FF',hover:'#B4D8FF',pressed:'#72B1FA',onPrimary:'#0A213E',
    danger:'#FDA9A3',onDanger:'#431310',selected:'#213857',focus:'#D2ABFF',
    normal:'#86EFAC',warn:'#FCD34D',error:'#FCA5A5'
  };
  const steelLight={
    canvas:'#FCFCFD',bg:'#FFFFFF',ink:'#21333B',sub:'#3A4D55',edge:'#70858F',
    primary:'#0079AD',hover:'#006794',pressed:'#005478',onPrimary:'#FFFFFF',
    danger:'#B42330',onDanger:'#FFFFFF',selected:'#E0F6FF',focus:'#7543CD',
    normal:'#0B7148',warn:'#92400E',error:'#B42330'
  };
  const steelDark={
    canvas:'#1B2B32',bg:'#21333B',ink:'#E3EAED',sub:'#CBD4D8',edge:'#7C98A7',
    primary:'#2EC0FF',hover:'#69D3FF',pressed:'#17A6E5',onPrimary:'#092839',
    danger:'#FFA39E',onDanger:'#4B0A11',selected:'#004B6B',focus:'#E5B6FF',
    normal:'#6BDFAD',warn:'#FFCF83',error:'#FF9C9C'
  };
  const graphite={
    ...steelDark,canvas:'#070C17',bg:'#101827',ink:'#F1F5FB',sub:'#A4B4CB',edge:'#7588A6',
    primary:'#35D487',hover:'#5DE3A3',pressed:'#26BA73',onPrimary:'#071D19',
    selected:'#12322D',focus:'#C2CCFF'
  };
  const palettes={
    light,dark,
    teal:{...light,canvas:'#EFF5F4',ink:'#142E3D',sub:'#405D63',edge:'#617E83',primary:'#096756',hover:'#055143',pressed:'#073D35',selected:'#DDF3EE'},
    steelLight,steelDark,graphite,
    example:{...light,normal:'#22C55E',warn:'#FFA500',error:'#FF0000'}
  };
  const titles={
    light:'Светлая · синяя',dark:'Тёмная · голубая',teal:'Светлая · бирюзовая',
    steelLight:'Сталь · светлая',steelDark:'Сталь · тёмная',graphite:'Графит · тёмная',
    example:'Пример с низким контрастом'
  };
  const referenceThemes={steelLight:'light',steelDark:'dark',graphite:'graphite'};
  // Required pairs depend on actual adjacency. These describe the specimen, not every possible use.
  const pairs=[
    ['Текст окна','ink','bg'],['Подсказка','sub','bg'],['Заголовок на рабочем столе','ink','canvas'],
    ['Подпись на рабочем столе','sub','canvas'],['Ссылка','primary','bg'],
    ['Граница поля','edge','bg',3],['Граница окна','edge','canvas',3],
    ['Кнопка','onPrimary','primary'],['При наведении','onPrimary','hover'],['При нажатии','onPrimary','pressed'],
    ['Фон кнопки','primary','bg',3],['Фон при наведении','hover','bg',3],['Фон при нажатии','pressed','bg',3],
    ['Опасная команда','onDanger','danger'],['Фон опасной команды','danger','bg',3],
    ['Текст выбора','ink','selected'],['Метка выбора','primary','selected',3],
    ['Фокус в окне','focus','bg',3],['Фокус на рабочем столе','focus','canvas',3],['Фокус на выборе','focus','selected',3],
    ['Норма','normal','bg'],['Предупреждение','warn','bg'],['Ошибка','error','bg']
  ];
  return {groups,names,palettes,titles,referenceThemes,pairs};
})();
if(typeof module!=='undefined')module.exports=Palette;
