# La sala: da una foto sola del casinò di una nave da crociera a un giro completo di 360 gradi, a specchio ogni 90.
# Foto: "Bar in Casino Dea Bendata in Costa Firenze", Ximonic (Simo Räsänen), CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Bar_in_Casino_Dea_Bendata_in_Costa_Firenze,_Barcelona,_Spain,_2024_January.jpg
# python3 -I nave.py foto-1920.jpg esce.jpg
import sys, numpy as np
from PIL import Image, ImageFilter
im=Image.open(sys.argv[1]).convert('RGB'); im.paste(im.crop((420,600,486,712)).transpose(Image.FLIP_LEFT_RIGHT),(486,600)) # via il barista: nessuna persona in sala
a=np.asarray(im).astype(np.float32)/255; H,W,_=a.shape; F,CX,OR=805.,960.,650.
sm=lambda x,p,q:np.clip((x-p)/(q-p),0,1)
mx=a.max(2); d=mx-a.min(2); s=d/np.maximum(mx,1e-5); lum=(a*[.3,.59,.11]).sum(2)[...,None]; y=np.arange(H)[:,None]
r,g,b=a[...,0],a[...,1],a[...,2]; caldo=(r>=g)&(g>=b)
# niente crema: soffitto e balconata diventano bianchi, il pavimento chiaro diventa moquette rossa
crema=(caldo*(1-sm(s,.34,.52))*sm(mx,.34,.5)*(1-sm(y,770,800)))[...,None]; a=a*(1-crema*.85)+lum*np.array([1.,1.,1.025])*crema*.85
terra=(caldo*(1-sm(s,.42,.55))*sm(mx,.2,.34)*sm(y,775,800))[...,None]; a=a*(1-terra)+lum*np.array([1.02,.25,.17])*terra
PW,PH=4096,2048; lon=(np.arange(PW)+.5)/PW*4; q=lon.astype(int); t=lon-q; t=np.where(q%2==1,1-t,t); th=(t-.5)*np.pi/2 # -45..45 gradi, uno sì e uno no a specchio
el=(.5-(np.arange(PH)+.5)/PH)*np.pi; X=np.broadcast_to(CX+F*np.tan(th),(PH,PW)); el=np.clip(el,-1.2,1.2)[:,None]; Y=OR-F*np.tan(el)/np.cos(th)[None,:]
sopra=np.clip(-Y/260,0,1); sotto=np.clip((Y-960)/200,0,1); Yc=np.where(Y<0,np.minimum(-Y*.6,150),np.clip(Y,0,1000)); xi=np.clip(X,0,W-1.01); yi=np.clip(Yc,0,H-1.01)
x0=xi.astype(int); y0=yi.astype(int); fx=(xi-x0)[...,None]; fy=(yi-y0)[...,None]
o=(a[y0,x0]*(1-fx)+a[y0,x0+1]*fx)*(1-fy)+(a[y0+1,x0]*(1-fx)+a[y0+1,x0+1]*fx)*fy
o=o*(1-sopra[...,None])+np.array([.20,.045,.04])*sopra[...,None]; o=o*(1-sotto[...,None])+np.array([.26,.05,.035])*sotto[...,None]
p=Image.fromarray((np.clip(o,0,1)*255).astype('uint8')); l=Image.new('RGB',(PW+200,PH)); l.paste(p.crop((PW-100,0,PW,PH)),(0,0)); l.paste(p,(100,0)); l.paste(p.crop((0,0,100,PH)),(PW+100,0))
l.filter(ImageFilter.GaussianBlur(2.2)).crop((100,0,PW+100,PH)).save(sys.argv[2],quality=80,optimize=True,progressive=True) # appena sfocata, come dietro a un soggetto vicino
