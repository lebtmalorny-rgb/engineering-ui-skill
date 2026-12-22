from pathlib import Path
from markdown_it import MarkdownIt
import re
root=Path(__file__).resolve().parent
research=root.parent / "research"
md=MarkdownIt('commonmark',{'html':False}).enable('table')
files=['README.md','03-engineering-ui.md','01-skills.md','02-ergonomics.md','04-evaluation.md','05-forms-and-actions.md','06-colors.md','07-modeling.md','08-industrial.md','09-typography.md','10-literature.md','11-bibliography.md','12-workspace.md','13-palettes.md','14-window-design.md']
keys=['overview','work','skills','science','tests','forms','palette','modeling','industrial','typography','literature','bibliography','focus','colorrefs','windows']
chapters=['Обзор','Рабочее место','Навыки и AI','Эргономика','Испытания','Формы и текст','Цвет и состояния','Модели и графики','Панели и приборы','Шрифты и цифры','Обзор литературы','Библиография','Внимание оператора','Готовые палитры','Окна, формы и меню']
special={'Три готовые палитры':'schemes','Разбор конструктора Engineering UI':'constructor','Две формы в работе':'interactive','А. Консоль системного администратора':'admin','Б. Инженерная расчётная программа':'calc','UI UX Pro Max для инженерных программ':'promax','Сравнение AI-скиллов':'catalog','Проверка одной рекомендации на числах':'colors','Как принимать решения при противоречиях':'decisions','Разобранный пример. Массовая остановка виртуальных машин':'vm','Разобранный пример. Диаметр в миллиметрах, длина в метрах':'volume'}
nav=[]
main=[]
def anchored(match):
    global seq
    level,label=match.groups()
    seq+=1
    i=special.get(label,f'{k}-{seq}')
    if level=='2' and k!='overview':
        row.append(f'<a href="#{i}">{label}</a>')
    return f'<h{level} id="{i}">{label}</h{level}>'
assert len(files)==len(keys)==len(chapters)
for idx,(f,k,c) in enumerate(zip(files,keys,chapters)):
    seq=0
    row=[]
    source=(research/f).read_text(encoding="utf-8")
    title,content=source.split('\n',1)
    title=title[2:]
    if idx==0:
        content=content.split('## С чего начать')[0].strip()+'\n\n## Какие решения проверить первыми'+content.split('## Какие решения проверить первыми')[-1]
    fragment=md.render(content)
    fragment=re.sub('<h([23])>(.*?)</h[23]>',anchored,fragment)
    fragment=fragment.replace('<table>', '<div class="table" tabindex="0" role="region" aria-label="Таблица. При необходимости прокрутите по горизонтали"><table>').replace('</table>','</table></div>').replace('<th>', '<th scope="col">').replace('<th style=', '<th scope="col" style=')
    for fname,key in zip(files,keys):
        fragment=fragment.replace(f'href="{fname}"',f'href="#{key}"')
    if idx==0:
        fragment=fragment.replace('<h2 id="overview-1">','''<nav class="paths" aria-label="Разделы по задачам">
<a href="#windows"><em>Окна и меню</em>Подписи, поля и линии</a>
<a href="../.agents/skills/engineering-ui/assets/parameter-window.html"><em>Канал измерения</em>Схема, форма и диалог</a>
<a href="#colorrefs"><em>Готовые палитры</em>Откуда взяты цвета</a>
<a href="../start.html#palette"><em>Сравнить цвета</em>Окна, кнопки и графики</a>
<a href="#focus"><em>Внимание оператора</em>Какие данные оставить на виду</a>
<a href="../start.html#workspace"><em>После перерыва</em>Шесть учебных ситуаций</a>
<a href="#bibliography"><em>Библиография</em>Список литературы</a>
<a href="#literature"><em>Обзор</em>Что применять и как проверить</a>
<a href="#industrial"><em>Панели и приборы</em>Две статьи и обсуждения</a>
<a href="#typography"><em>Шрифты и цифры</em>Кириллица, знаки и коды</a>
<a href="../start.html#fonts"><em>Сравнить шрифты</em>Один экран, два варианта</a>
<a href="forms-lab.html"><em>Сравнить формы</em>Две версии одной задачи</a>
<a href="#forms"><em>Формы и кнопки</em>Сколько текста оставить</a>
<a href="#palette"><em>Цвет и состояния</em>Выбор палитры</a>
<a href="#admin"><em>Администрирование</em>Контроль операций</a>
<a href="#calc"><em>Вычисления</em>Проверка результата</a>
<a href="#modeling"><em>Модели и графики</em>Модель, расчёт и сигнал</a>
<a href="model-lab.html"><em>Учебная модель</em>Сравнить два бака</a>
<a href="#catalog"><em>Инструкции для ИИ</em>19 скиллов</a>
<a href="#tests"><em>Практика</em>12 контрольных задач</a>
</nav><h2 id="overview-1">''')
    if k in ('skills','palette','colorrefs'):
        for color in set(re.findall(r'<code>#([0-9A-F]{6})</code>',fragment)):
            fragment=fragment.replace(f'<code>#{color}</code>',f'<code class="swatch"><i aria-hidden="true" style="background:#{color}"></i>#{color}</code>')
    num=f'{idx:02d}'
    nav.append(f'<a class="label" href="#{k}"><span>{num}</span>{c}</a>')
    heading='h1' if idx==0 else 'h2'
    if idx>0:
        fragment=re.sub('(/?)h([23])(?=[ >])',lambda m:m[1]+'h'+str(int(m[2])+1),fragment)
    subnav='<nav class="outline" aria-label="Содержание главы">'+' '.join(row)+'</nav>' if row else ''
    day='22' if k=='windows' else '19'
    main.append(f'<section id="{k}"><div class="meta">Исследование UI · {day} декабря 2026</div><{heading} class="chapter">{title}</{heading}>{subnav}{fragment}<a class="back" href="#top">↑ В начало</a></section>')
template='''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Эргономика инженерных интерфейсов • Исследование UI</title>
<style>'''+(root/'report.css').read_text()+'''</style>
</head>
<body id="top"><a class="skip" href="#overview">Перейти к тексту</a>
<div class="layout">
<aside><div class="meta">Содержание</div>
<div class="asideTitle">Инженерные<br>интерфейсы</div>
<nav aria-label="Разделы исследования">'''+''.join(nav)+'''</nav>
<div class="meta">Ключевые примеры</div>
<nav aria-label="Быстрые переходы" class="quick"><a href="../start.html#workspace">Возврат к работе</a><a href="forms-lab.html">Сравнить две формы</a><a href="#colorrefs">Палитры и шкалы</a><a href="#vm">Массовая операция</a><a href="#volume">Проверка расчёта</a><a href="../start.html#fonts">Сравнить шрифты</a><a href="#colors">Контраст статусов</a><a href="#catalog">19 AI-скиллов</a></nav>
</aside><main>'''+''.join(main)+'''</main></div></body></html>'''
(research/'index.html').write_text(template,encoding='utf-8')
