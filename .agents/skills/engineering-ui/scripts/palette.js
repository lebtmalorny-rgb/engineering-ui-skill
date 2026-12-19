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
    sea:{
      canvas:'#F0F0F0',bg:'#FFFFFF',ink:'#1B1B1B',sub:'#565C65',edge:'#71767A',
      primary:'#005EA2',hover:'#1A4480',pressed:'#162E51',onPrimary:'#FFFFFF',danger:'#B50909',onDanger:'#FFFFFF',
      selected:'#D9E8F6',focus:'#775540',normal:'#216E1F',warn:'#936F38',error:'#B50909'
    },
    irisLight:{
      canvas:'#F0F0F3',bg:'#FFFFFF',ink:'#1C2024',sub:'#60646C',edge:'#80838D',
      primary:'#5B5BD6',hover:'#5151CD',pressed:'#272962',onPrimary:'#FFFFFF',danger:'#CE2C31',onDanger:'#FFFFFF',
      selected:'#DADCFF',focus:'#8145B5',normal:'#2A7E3B',warn:'#AB6400',error:'#CE2C31'
    },
    irisDark:{
      canvas:'#111113',bg:'#18191B',ink:'#EDEEF0',sub:'#B0B4BA',edge:'#777B84',
      primary:'#B1A9FF',hover:'#E0DFFE',pressed:'#9B9EF0',onPrimary:'#13131E',danger:'#FF9592',onDanger:'#111113',
      selected:'#303374',focus:'#70B8FF',normal:'#71D083',warn:'#FFCA16',error:'#FF9592'
    },
    sandLight:{
      canvas:'#F1F0EF',bg:'#FCF9F6',ink:'#21201C',sub:'#63635E',edge:'#82827C',
      primary:'#815E46',hover:'#3E332E',pressed:'#21201C',onPrimary:'#FFFFFF',danger:'#CE2C31',onDanger:'#FFFFFF',
      selected:'#EBDACA',focus:'#5753C6',normal:'#2A7E3B',warn:'#A05D00',error:'#CE2C31'
    },
    sandDark:{
      canvas:'#12110F',bg:'#1C1816',ink:'#EEEEEC',sub:'#B5B3AD',edge:'#7C7B74',
      primary:'#DBB594',hover:'#F2E1CA',pressed:'#CEA37E',onPrimary:'#12110F',danger:'#FF9592',onDanger:'#12110F',
      selected:'#3E3128',focus:'#B1A9FF',normal:'#71D083',warn:'#FFCA16',error:'#FF9592'
    },
    example:{...light,normal:'#22C55E',warn:'#FFA500',error:'#FF0000'}
  };
  const titles={
    light:'Светлая · синяя',dark:'Тёмная · голубая',teal:'Светлая · бирюзовая',
    steelLight:'Сталь · светлая',steelDark:'Сталь · тёмная',graphite:'Графит · тёмная',
    sea:'Морская · светлая',irisLight:'Ирис · светлый',irisDark:'Ирис · тёмный',
    sandLight:'Песок · светлый',sandDark:'Песок · тёмный',
    example:'Пример с низким контрастом'
  };
  const referenceThemes={steelLight:'light',steelDark:'dark',graphite:'graphite'};
  // Independent UI roles and data scales. See NOTICE-colors.txt for attribution.
  const origins={
    sea:'Светлая форма с синими командами. Для текста статусов взяты тёмные оттенки.',
    irisLight:'Белое окно, фиолетовая команда и холодный серый фон.',
    irisDark:'Тёмное окно и светлая заливка кнопки с тёмной надписью.',
    sandLight:'Тёплые нейтральные поверхности. Текст предупреждения затемнён для светлого окна.',
    sandDark:'Тёплый тёмный фон, светлые команды и контрастный фиолетовый фокус.'
  };
  const scales={
    lines:{
      label:'Линии',note:'Серии различаются также штрихом и маркером. Подписи набраны цветом текста окна.',
      colors:['#4477AA','#228833','#AA3377'],onDark:['#77AADD','#44BB99','#FFAABB']
    },
    levels:{
      label:'Уровни',note:'Одна величина от меньшего к большему. Важны подписи границ, единица измерения и отметка пропуска.',
      colors:['#00204C','#06366E','#414D6B','#60646E','#7C7B78','#9B9377','#BCAE6E','#DFCB5D','#FFE945']
    },
    deviation:{
      label:'Отклонения',note:'Центр соответствует нулевому отклонению. Для сравнения нужны знак, единицы и общая шкала.',
      colors:['#364B9A','#4A7BB7','#6EA6CD','#98CAE1','#C2E4EF','#EAECCC','#FEDA8B','#FDB366','#F67E4B','#DD3D2D','#A50026']
    }
  };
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
  return {groups,names,palettes,titles,referenceThemes,pairs,origins,scales};
})();
if(typeof module!=='undefined')module.exports=Palette;
