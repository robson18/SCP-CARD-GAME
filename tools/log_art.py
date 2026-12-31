#!/usr/bin/env python3
"""Recolore e reilumina a sala da Logística (raw/log_room_cinza.webp -> assets/log_room.webp).
Mantém o desenho original: só troca a paleta, pinta os objetos por região e soma as luzes."""
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
R='/'.join(__file__.split('/')[:-2]) or '.'
im=Image.open(R+'/raw/log_room_cinza.webp').convert('RGB');W,H=im.size;K=W/1536
a=np.asarray(im).astype(np.float32)/255
lum=(a*[.3,.59,.11]).sum(2);sat=a.max(2)-a.min(2)
# 1) paleta base: sombra arroxeada -> luz creme (a mesma das outras salas)
xs=[0,.06,.18,.32,.5,.72,1];pal=np.array([(5,6,12),(17,15,24),(52,43,58),(98,82,94),(146,124,130),(206,184,170),(255,244,222)])/255
base=np.stack([np.interp(lum,xs,pal[:,i]) for i in range(3)],2).astype(np.float32)
# 2) objetos pintados por região; o contorno preto continua preto
def mask(rs,blur=1.2):
    m=Image.new('L',(1536,1024),0);d=ImageDraw.Draw(m)
    for r in rs:d.rectangle(r,fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur)).resize((W,H),Image.BILINEAR)).astype(np.float32)/255
def tint(rs,dark,mid,light,amt=1):
    global base
    c=np.array([(6,6,10),dark,mid,light,(255,246,220)])/255
    t=np.stack([np.interp(lum,[.03,.13,.27,.5,1],c[:,i]) for i in range(3)],2).astype(np.float32)
    m=(mask(rs)*amt)[...,None];base=base*(1-m)+t*m
OLI=((38,44,30),(92,98,58),(170,166,104));CAR=((74,44,26),(160,104,58),(226,170,104));AZU=((26,38,58),(58,84,116),(140,170,190));VER=((66,22,24),(142,52,44),(214,120,92));MAD=((60,36,28),(122,78,52),(190,136,92))
tint([(150,300,360,490)],(44,34,44),(104,84,92),(190,170,160))               # estante
tint([(170,360,230,403),(278,428,340,470)],*CAR);tint([(238,360,284,403)],*CAR);tint([(293,360,340,403)],*AZU);tint([(168,428,256,470)],*OLI)
tint([(402,332,510,410),(468,410,508,468)],*OLI);tint([(378,404,470,500)],*VER);tint([(506,374,592,488)],*AZU)
tint([(76,342,136,470)],*AZU);tint([(1360,303,1460,450)],*OLI);tint([(1338,452,1450,545)],*CAR);tint([(1396,604,1460,734)],*AZU)
tint([(136,588,284,704)],*AZU);tint([(136,704,284,802)],*OLI);tint([(284,672,362,802)],*CAR)
tint([(1070,676,1158,796)],*VER);tint([(1166,662,1382,790)],*MAD);tint([(1280,698,1352,806)],(30,28,36),(70,64,78),(150,140,150))
tint([(998,198,1110,278)],*CAR,amt=.55);tint([(702,212,882,362)],(34,42,56),(78,94,112),(170,186,196))
tint([(1056,312,1116,390)],(36,46,48),(84,102,100),(160,176,166))
# 3) o que já era colorido (faixas, máquina, LEDs) volta mais vivo
s=np.clip((sat-.07)*6,0,1)[...,None];viv=np.clip(lum[...,None]+(a-lum[...,None])*1.45,0,1);viv=np.clip(viv*1.18,0,1);base=base*(1-s)+viv*s
vm=mask([(1130,176,1316,400),(1256,608,1348,690)],2)[...,None];base=base*(1-vm)+np.clip(a*1.15,0,1)*vm
# 4) luzes: tetos quentes, corredor, máquina azul e tela do computador
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)/K
L=np.full((H,W,3),(.80,.78,.90),np.float32)
def light(x,y,rx,ry,col,p=1.6):
    global L
    d=np.clip(1-np.sqrt(((xx-x)/rx)**2+((yy-y)/ry)**2),0,1)**p;L=L+d[...,None]*np.array(col,np.float32)
for x in(280,793,1195):light(x,150,300,330,(.95,.68,.38))
light(793,480,420,330,(.42,.30,.16));light(250,560,330,300,(.40,.26,.12));light(1230,700,300,230,(.42,.30,.16));light(1185,420,190,150,(.12,.42,.85));light(1300,650,150,130,(.05,.28,.55))
light(918,275,90,110,(.0,.55,.15));light(668,940,170,150,(.95,.55,.15));light(864,940,170,150,(.95,.55,.15));light(120,560,200,260,(.25,.13,.03))
out=base*L
# passos de luz levemente quantizados: mantém a cara de pixel art, sem degradê liso
g=np.clip(out/(1+np.clip(out-.82,0,None)*.55),0,1)
fora=np.clip((lum-.045)*40,0,1)[...,None];g=g*np.maximum(fora,.55)
Image.fromarray((g*255).astype(np.uint8)).save(R+'/assets/log_room.webp',quality=88,method=5)
