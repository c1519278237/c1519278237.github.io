"""Build a module dependency view and a sequence view for each project.
Requires Python >= 3.10 and PyYAML. The published site uses only static SVG.
"""
from html import escape
from pathlib import Path
from unicodedata import east_asian_width
from xml.etree import ElementTree
import yaml

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets"
INK, SOFT, BLUE, TEAL, ALT = "#112b50", "#405775", "#2457cb", "#006f68", "#a94a11"
COLORS = [(BLUE, "#ecf2ff"), (TEAL, "#e6f6f0"), ("#6542ad", "#f2eeff")]
CENTERS = (289, 644, 999)
SYMBOLS = {
    "screen": "M2 3h20v14H2z M12 17v4 M7 21h10",
    "port": "M8 6h13 M17 2l4 4-4 4 M16 18H3 M7 14l-4 4 4 4",
    "stack": "M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5",
    "data": "M3 6a9 4 0 1 0 18 0a9 4 0 1 0-18 0v12a9 4 0 0 0 18 0V6 M3 12a9 4 0 0 0 18 0",
    "module": "M2 2h8v8H2z M14 2h8v8h-8z M2 14h8v8H2z M14 14h8v8h-8z",
    "code": "M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 3l-4 18",
}


class Drawing:
    def __init__(self, title, desc, height, number):
        self.parts = [
            f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="{height}" viewBox="0 0 1200 {height}" role="img" aria-labelledby="title desc">',
            '<title id="title">'+escape(title)+'</title><desc id="desc">'+escape(desc)+'</desc>',
            '<style>text{font-family:"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}path{stroke-linecap:round;stroke-linejoin:round}.pulse{animation:flow 1.6s linear infinite;stroke-dasharray:6 8}@keyframes flow{to{stroke-dashoffset:-28}}@media(prefers-reduced-motion:reduce){.pulse{animation:none}}</style>',
        ]
        self.box(0,0,1200,height,"#f6f9fe",r=0)
        self.box(0,0,1200,68,INK,r=0)
        self.box(24,16,50,36,"#305584",r=8)
        self.txt(49,41,number,21,"#fff",700)
        self.txt(94,44,title,26,"#fff",650,730,"start")

    def box(self,x,y,w,h,fill,stroke="none",r=8,extra=""):
        self.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{stroke}" rx="{r}" {extra}/>')

    def txt(self,x,y,s,sz=18,color=INK,weight=500,limit=390,anchor="middle"):
        units=sum(1 if east_asian_width(c) in "WF" else .57 for c in s)
        size=min(sz,round(limit/max(1,units),2))
        if size<13: print('Small label',size,s)
        self.parts.append(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}" fill="{color}">{escape(s)}</text>')

    def line(self,d,color="#a4bad4",width=1.6,extra=""):
        self.parts.append(f'<path d="{d}" stroke="{color}" stroke-width="{width}" fill="none" {extra}/>')

    def arrow(self,x,y,direction="down",color=BLUE):
        deg={"down":0,"left":90,"right":-90}[direction]
        self.parts.append(f'<path d="M-5 -9L0 0 5 -9Z" fill="{color}" transform="translate({x} {y}) rotate({deg})"/>')

    def icon(self,x,y,name,color,scale=1):
        self.line(SYMBOLS[name],color,1.9,f'transform="translate({x} {y}) scale({scale})"')

    def save(self,name):
        doc="\n".join(self.parts+['</svg>'])+'\n'
        ElementTree.fromstring(doc)
        (OUT/name).write_bytes(doc.encode())


def technical(key,d):
    g=Drawing(d['title']+'  /  技术架构',d['principle'],877,"01")
    g.line("M828 34h41","#a6cbff",2)
    g.arrow(874,34,'right','#a6cbff')
    g.txt(929,40,"直接依赖",16,"#eaf3ff")
    g.line("M1000 34h41","#8ae3cb",2,'stroke-dasharray="5 4"')
    g.arrow(1044,34,"right","#8ae3cb")
    g.txt(1114,40,"跨模块访问",16,"#eaf3ff")
    for i,(y,h,ic) in enumerate([(90,84,'screen'),(223,83,'port'),(363,265,'module'),(760,94,'stack')]):
        g.box(20,y,92,h,"#e6edf8",r=10)
        g.icon(54,y+h/2-28,ic,SOFT)
        g.txt(66,y+h/2+20,d['areas'][i],17,SOFT,650,85)
    for i,x in enumerate(CENTERS):
        c,pale=COLORS[i]
        top,sub=d['top'][i].split('|')
        port,scope=d['ports'][i].split('|')
        store,state=d['stores'][i].split('|')
        g.box(x-159,90,318,84,'#fff','#cedcec',11)
        g.icon(x-141,108,'screen',c,.92)
        g.txt(x+8,125,top,21,INK,650,242)
        g.txt(x,153,sub,17,SOFT,480,290)
        g.line(f'M{x} 174V218',c,2)
        g.arrow(x,222,'down',c)
        g.txt(x+13,204,d['topLinks'][i],16,c,580,148,'start')
        g.box(x-159,223,318,83,pale,c,10)
        g.txt(x,257,port,20,c,650,295)
        g.txt(x,284,scope,17,INK,500,293)
        g.line(f'M{x} 307V357',c,2)
        g.arrow(x,362,'down',c)
        name,impl,*parts=d['modules'][i]
        g.box(x-159,363,318,265,"#fff",c,11)
        g.box(x-158,364,316,63,pale,r=10)
        g.icon(x-142,383,'module',c)
        g.txt(x-104,392,name,21,c,680,242,"start")
        g.txt(x-104,414,impl,16,SOFT,550,246,"start")
        for j,part in enumerate(parts):
            a,b=part.split('|')
            y=427+65*j
            if j: g.line(f'M{x-139} {y}h278','#dfe7f2',1)
            g.box(x-137,y+20,6,25,c,r=3)
            g.txt(x-118,y+39,a,18,INK,650,84,'start')
            g.txt(x+57,y+39,b,17,SOFT,480,181)
        g.box(x-159,760,318,94,'#fff','#bdcde5',10)
        g.icon(x-141,777,'data' if 'SQL' in store or 'DAO' in store or 'Redis' in store else 'code',c,.9)
        g.txt(x+10,794,store,19,INK,660,242)
        g.txt(x,827,state,17,SOFT,500,292)
        g.line(f'M{x} 629V723','#8299b7',1.8)
        g.line(f'M{x} 629V718',BLUE,2,'class="pulse"')
        g.box(x-111,714,222,30,'#e6edf9',r=7)
        g.txt(x,735,d['pipes'][i],16,INK,600,207)
        g.line(f'M{x} 744v10',BLUE,1.8)
        g.arrow(x,759)
    for j,(a,b,label) in enumerate(d['edges']):
        direction=1 if b>a else -1
        x=CENTERS[a]+direction*88
        X=CENTERS[b]-direction*(118 if j==2 else 89)
        if j==2 and a==2 and b==0:
            x-=44
        level=650+j*25
        g.line(f'M{x} 629V{level}H{X}V754','#fff',6)
        g.line(f'M{x} 629V{level}H{X}V754',TEAL,2,'stroke-dasharray="6 5"')
        g.arrow(X,759,'down',TEAL)
        mid=(x+X)/2 if abs(a-b)==1 else (x+X)/2-72
        g.box(mid-45,level-12,90,24,'#def2ef',r=6)
        g.txt(mid,level+6,label,15,TEAL,600,80)
    if key=='alove':
        g.line('M212 363V335H1076V363',TEAL,2,'stroke-dasharray="5 5"')
        g.box(455,319,380,31,'#e3f5f2',r=7)
        g.txt(645,341,'共享对话服务 · execute_chat_turn',17,TEAL,650)
        g.arrow(1076,363,'down',TEAL)
    if key=='orders':
        g.box(330,318,275,30,'#e8f0ff',r=6)
        g.txt(468,339,'创建与状态更新共用 OrderService',16,BLUE,600,264)
    g.save('arch-'+key+'.svg')


def sequence(key,s):
    count=sum(len(p['messages']) for p in s['phases'])
    height=182+len(s['phases'])*57+count*48+24
    g=Drawing(s['label']+'  /  实现架构',s['why'],height,"02")
    for x,name,c,dash in [(773,'调用','#aaccff',''),(918,'返回','#a1e4da','stroke-dasharray="6 5"'),(1054,'分支','#ffd6a3','')]:
        g.line(f'M{x} 34h38',c,2,dash)
        g.arrow(x+40,34,'right',c)
        g.txt(x+78,41,name,17,'#fff',550)
    centers=[132+i*234 for i in range(5)]
    for i,(x,(name,tech)) in enumerate(zip(centers,s['actors'])):
        c,pale=COLORS[(0,1,2,1,0)[i]]
        g.box(x-106,86,212,75,pale,'#c6d7e9',10)
        g.txt(x,118,name,21,c,670,197)
        g.txt(x,144,tech,17,SOFT,500,198)
        g.line(f'M{x} 162V{height-20}',"#a9bad3",1.6,'stroke-dasharray="5 5"')
        g.box(x-19,height-20,38,5,c,r=2)
    y=174
    for n,phase in enumerate(s['phases']):
        g.box(18,y,1164,41,'#e2eaf6',r=8)
        g.box(27,y+5,46,31,INK,r=6)
        g.txt(50,y+27,f'{n+1:02}',17,'#fff',700)
        g.txt(88,y+28,phase['name'],20,INK,670,259,'start')
        g.txt(1159,y+27,phase['intent'],17,SOFT,540,740,'end')
        y+=57
        for a,b,label,kind in phase['messages']:
            x,X=centers[a],centers[b]
            color={"call":BLUE,"return":TEAL,"async":"#6749b4","self":SOFT,"alt":ALT}[kind]
            if kind=='alt':
                g.box(22,y-7,1156,43,'#fff0df',r=7)
                g.txt(60,y+21,'分支',16,ALT,650)
            if kind=='async':
                g.txt(60,y+21,'异步',16,color,650)
            if x==X:
                sign=1 if a<4 else -1
                g.line(f'M{x} {y}h{sign*25}v26h{-sign*22}',color,2)
                g.arrow(x,y+26,'left' if sign>0 else 'right',color)
                g.txt(x+sign*38,y+19,label,17,color,600,188,'start' if sign>0 else 'end')
            else:
                sign=1 if X>x else -1
                style='stroke-dasharray="7 5"' if kind=='return' else ''
                g.line(f'M{x} {y+27}H{X-sign*6}',color,2,style)
                g.arrow(X,y+27,'right' if sign>0 else 'left',color)
                mid=(x+X)/2
                if abs(a-b)>1:
                    g.box(mid-205,y-6,410,28,'#fff0df' if kind=='alt' else '#f6f9fe',r=5)
                g.txt(mid,y+16,label,18,color if kind=='alt' else INK,540,min(abs(x-X)-18,408))
            g.box(x-3.5,y-2,7,33,color,r=2)
            y+=48
    g.save('design-'+key+'.svg')


if __name__=='__main__':
    projects=yaml.safe_load((ROOT/'_data/projects.yml').read_text(encoding='utf8'))
    for key,project in projects.items():
        technical(key,project['technical'])
        sequence(key,project['sequence'])
    print('Rendered',len(projects)*2,'architecture diagrams.')
