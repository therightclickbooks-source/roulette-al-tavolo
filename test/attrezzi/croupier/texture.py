# Texture della croupier: solo viso, collo, mani e bocca (niente parti nascoste), capelli castani, stoffe. python texture.py cartella
import sys, json; sys.path.insert(0,'.')
import numpy as np
from PIL import Image, ImageFile, ImageFilter
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import gaussian_filter
ImageFile.LOAD_TRUNCATED_IMAGES=True
import os; D=os.environ.get('MPFB_DATI','mpfb/data')+'/'; out=sys.argv[1]; N=2048; ATL=json.load(open('atlante.json')); rng=np.random.default_rng(3)
# ── pelle ──
s=Image.open(D+'skins/young_african_female/young_darkskinned_female_diffuse.png').convert('RGB'); W=s.size[0]; s=Image.blend(s,Image.open(D+'skins/young_caucasian_female2/young_lightskinned_female_diffuse2.png').convert('RGB').resize(s.size,Image.LANCZOS),.30)
A=Image.new('RGB',(N,N),(128,84,62))
for (u0,v0,u1,v1),(a0,b0,a1,b1) in ATL:
    p=s.crop((round(u0*W),round((1-v1)*W),round(u1*W),round((1-v0)*W))).resize((round((a1-a0)*N),round((b1-b0)*N)),Image.LANCZOS); A.paste(p,(round(a0*N),round((1-b1)*N)))
a=np.asarray(A).astype(float)/255
t=np.load('testa.npz'); uv=t['uv']; co=t['co'][t['li']]; m=(uv[:,0]<.535); G=512; gx,gy=np.meshgrid((np.arange(int(.535*G))+.5)/G,1-(np.arange(G)+.5)/G)
q=np.unique(np.round(np.c_[uv[m],co[m]],5),axis=0); f=LinearNDInterpolator(q[:,:2],q[:,2:]); P=f(gx,gy); P=np.nan_to_num(P,nan=0); w=int(.535*N)
P=np.stack([np.asarray(Image.fromarray(P[...,i].astype('f4')).resize((w,N),Image.BICUBIC)) for i in range(3)],-1); x,y,z=np.abs(P[...,0]),P[...,1],P[...,2] # y davanti negativo, z alto
np.save('pos.npy',P[::4,::4]); v=a[:,:w].copy()
occ=json.load(open(sys.argv[2])); oc=occ['occhi']['l']; ez=oc[1]; print('altezza occhi',ez,'cima',z.max(),'mento')
lum=v.mean(-1,keepdims=True)
# cuoio capelluto scuro come i capelli, cosi' tra le ciocche non si vede pelle
cuoio=np.clip((z-(ez+.052+.10*np.clip(-y-.06,0,1)))/.022,0,1)*np.clip((.165-(-y))/.02,0,1); dietro=np.clip((y+.035-.0*x)/.02,0,1)*np.clip((z-(ez-.035))/.02,0,1); cu=gaussian_filter(np.maximum(cuoio,dietro),5)[...,None]
v=v*(1-cu)+cu*np.array([.045,.03,.025])*(.8+.6*lum)
# incarnato: un po' piu' caldo e vivo, guance e punta del naso appena rosate
v=np.clip(v*np.array([1.10,1.08,1.07]),0,1); g=lambda dx,dz,rx,rz: np.exp(-(((x-dx)/rx)**2+((z-(ez+dz))/rz)**2))*(y<-.06)
ros=(.55*g(.047,-.033,.022,.017)+.35*g(0,-.036,.010,.009))[...,None]; v=v*(1-ros*np.array([.02,.16,.13]))
# labbra: dove la pelle e' gia' piu' rossa del resto, sotto il naso
rosso=v[...,0]/np.maximum(v[...,1],.02); bz=ez-.0655; gm=np.median(rosso[(y<-.1)&(np.abs(z-(ez-.035))<.012)&(x<.05)&(x>.03)]); print('rosso guancia',gm); lab=np.clip((rosso/gm-1.0)/.09,0,1)*np.exp(-((x/.030)**4+((z-bz)/.014)**4))*(y<-.09); lab=gaussian_filter(lab,2.5)[...,None]; v=v*(1-lab)+lab*(v*np.array([.90,.74,.75])+np.array([.0,.0,.012])); print('labbra',lab.mean())
# ombretto leggero sopra l'occhio e linea scura alla radice delle ciglia
om=(np.exp(-(((x-.032)/.019)**2+((z-(ez+.0125))/.0065)**2))*(y<-.08))[...,None]; v=v*(1-om*np.array([.20,.28,.26]))
gr=gaussian_filter(rng.normal(size=(N,w)),1.1); gr/=gr.std(); v=v*(1+.018*gr[...,None]*(1-cu)); gr=gaussian_filter(rng.normal(size=(N,w)),14); gr/=gr.std(); v=v*(1+gr[...,None]*np.array([.006,.014,.013])*(1-cu))
a[:,:w]=np.clip(v,0,1); im=Image.fromarray((np.clip(a,0,1)*255).astype('u1')); im=im.filter(ImageFilter.UnsharpMask(2.2,55,0)); im.save(out+'/pelle.jpg',quality=90,subsampling=0)
# ── capelli, sopracciglia, ciglia ──
h=np.asarray(Image.open(D+'hair/elvs_50s_updo/patsytex1.png').convert('RGBA')).astype(float)/255; l=h[...,:3].mean(-1); low=gaussian_filter(l,(60,30)); d=l-gaussian_filter(l,(40,8)); l=np.clip(.42+(low-low.mean())*.45+d*2.6,0,1)[...,None]
c=(1-l)*np.array([.022,.015,.013])+l*np.array([.25,.155,.112]); al=h[...,3:]; al=np.clip((al-.04)*1.12,0,1)
Image.fromarray((np.clip(np.concatenate([c,al],-1),0,1)*255).astype('u1')).resize((1536,1536),Image.LANCZOS).save(out+'/capelli.webp',quality=88,method=6)
for n,k,col in (('eyebrows/eyebrow010/eyebrow010.png','sopracciglia',(24,15,12)),('eyelashes/eyelashes01/eyelashes01.png','ciglia',(14,9,8))):
    al=Image.open(D+n).convert('RGBA').getchannel('A').resize((768,768),Image.LANCZOS); al=al.point(lambda q: int(min(1,(q/255)**.62*1.05)*235) if k=='sopracciglia' else int((q/255)**1.25*235)); im=Image.new('RGBA',al.size,col+(0,)); im.putalpha(al); im.save(out+f'/{k}.webp',quality=86,method=6,exact=True)
Image.open(D+'hair/elvs_50s_updo/normals.png').convert('RGB').save(out+'/capelli-n.jpg',quality=85)
# ── abito: le pieghe ── (lato y come per la pelle)
Image.open(D+'clothes/toigo_suit_with_dinner_jacket/SuitDinnerJacket-norm.png').convert('RGB').save(out+'/abito-n.jpg',quality=88)
Image.open(D+'teeth/teeth_base/teeth.png').convert('RGB').resize((512,512),Image.LANCZOS).save(out+'/denti.jpg',quality=86)
# ── pori e trama di lana, piastrelle senza giunte ──
def normali(H,f): gx=(np.roll(H,-1,1)-np.roll(H,1,1))*f; gy=(np.roll(H,-1,0)-np.roll(H,1,0))*f; n=np.stack([-gx,gy,np.ones_like(H)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); return Image.fromarray(((n*.5+.5)*255).astype('u1'))
n=512; r=rng.normal(size=(n,n)); H=gaussian_filter(r,1.6,mode='wrap')*3.2+gaussian_filter(rng.normal(size=(n,n)),4,mode='wrap')*6; poro=np.zeros((n,n)); poro[rng.integers(0,n,2600),rng.integers(0,n,2600)]=1; H-=gaussian_filter(poro,2.1,mode='wrap')*16; normali(H,.55).save(out+'/pori-n.jpg',quality=88)
n=256; X,Y=np.meshgrid(np.arange(n),np.arange(n)); H=np.sin((X+Y)*2*np.pi/8)*.5+.35*np.sin((X-Y)*2*np.pi/4)+gaussian_filter(rng.normal(size=(n,n)),1,mode='wrap')*1.6; normali(H,.35).save(out+'/lana-n.jpg',quality=88)
