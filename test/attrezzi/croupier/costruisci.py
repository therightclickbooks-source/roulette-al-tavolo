# La croupier: corpo, viso ed espressioni con MPFB (MakeHuman), abito e capelli dai pacchetti liberi della comunita'.
# Uso: python costruisci.py uscita.glb '{"forma":{...}}'
# Serve: pip install bpy==4.5.*, l'estensione MPFB in mpfb.zip e i pacchetti di MakeHuman (system assets, suits01, hair02, skins01, eyelashes01, eyebrows01, faceunits01).
# Poi: node comprimi.mjs uscita.glb piccolo.glb, e il risultato va in modelli/figura.json come {da, base64}.
import sys, os, json, math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from avvio import *
import numpy as np, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
prepara()
ATL=json.load(open(U+'/atlante.json'))
H=di('mpfb.services.humanservice','HumanService'); A=di('mpfb.services.assetservice','AssetService'); TS=di('mpfb.services.targetservice','TargetService'); FS=di('mpfb.services.faceservice','FaceService'); LS=di('mpfb.services.locationservice','LocationService')
C=dict(africa=.62,capelli='elvs_50s_updo', vestito='toigo_suit_with_dinner_jacket', ciglia='eyelashes01', sopracciglia='eyebrow010', asia=.06, eta=.5, raggi=48, forma={}); C.update(json.loads(sys.argv[2]) if len(sys.argv)>2 else {})
M=TS.get_default_macro_info_dict(); M.update(gender=0.0, age=C['eta'], muscle=.5, weight=.4, proportions=.9, height=.6, cupsize=.4, firmness=.7); M['race']=dict(asian=C['asia'], caucasian=1-C['asia']-C['africa'], african=C['africa'])
b=H.create_human(macro_detail_dict=M); T=LS.get_mpfb_data('targets')
F=json.load(open(f'{U}/forma.json')); F.update(C['forma'])
for k,v in F.items():
    for lato in (('l','r') if '/?-' in k else ('',)):
        if v: TS.load_target(b, f"{T}/{k.replace('?',lato)}.target.gz", weight=v)
TS.bake_targets(b)
cerca=lambda n,d: A.find_asset_absolute_path(n, asset_subdir=d)
rig=H.add_builtin_rig(b,'game_engine'); P={}
for k,d,n,t in [('occhi','eyes','high-poly','Eyes'),('sopracciglia','eyebrows',C['sopracciglia'],'Eyebrows'),('ciglia','eyelashes',C['ciglia'],'Eyelashes'),('denti','teeth','teeth_base','Teeth'),('capelli','hair',C['capelli'],'Hair'),('abito','clothes',C['vestito'],'Clothes'),('scarpe','clothes','shoes02','Clothes')]:
    P[k]=H.add_mhclo_asset(cerca(n+'.mhclo',d),b,asset_type=t,subdiv_levels=0,material_type='GAMEENGINE')
FS.load_targets(b, load_microsoft_visemes=False, load_arkit_faceunits=True); FS.interpolate_targets(b)
# una sola espressione per coppia destra e sinistra: pesa la meta' e basta per un viso che sorride e parla
UNITE={'batti':['eyeBlinkLeft','eyeBlinkRight'],'socchiudi':['eyeSquintLeft','eyeSquintRight','cheekSquintLeft','cheekSquintRight'],'sorriso':['mouthSmileLeft','mouthSmileRight'],'fossette':['mouthDimpleLeft','mouthDimpleRight'],'apri':['jawOpen'],'chiudi':['mouthPressLeft','mouthPressRight'],'o':['mouthFunnel'],'u':['mouthPucker'],'su':['mouthUpperUpLeft','mouthUpperUpRight'],'giu':['mouthLowerDownLeft','mouthLowerDownRight'],'fronte':['browInnerUp','browOuterUpLeft','browOuterUpRight'],'guardagiu':['eyeLookDownLeft','eyeLookDownRight'],'guardasu':['eyeLookUpLeft','eyeLookUpRight']}
def prendi(o):
    n=len(o.data.vertices); base=np.zeros(n*3); o.data.vertices.foreach_get('co',base); base=base.reshape(-1,3); D={}
    if o.data.shape_keys:
        kb=o.data.shape_keys.key_blocks; q=np.zeros(n*3); kb[0].data.foreach_get('co',q); base=q.reshape(-1,3).copy()
        for k,L in UNITE.items():
            d=np.zeros((n,3))
            for i in L:
                if i in kb: kb[i].data.foreach_get('co',q); d+=q.reshape(-1,3)-base
            if np.abs(d).max()>5e-5: D[k]=d
    return base,D
# via quello che l'abito copre
gi={g.index:g.name for g in b.vertex_groups}; masc=[m.vertex_group for m in b.modifiers if m.type=='MASK' and m.vertex_group!='body']
nomi=[{gi[g.group] for g in v.groups if g.weight>1e-4} for v in b.data.vertices]
testa_v=[('body' in n and not any(m in n for m in masc)) for n in nomi]; co=np.array([v.co[:] for v in b.data.vertices])
def pezzo(o, tieni, nome, suddividi=0):
    """Copia le facce i cui vertici sono tutti in tieni, con pesi, uv ed espressioni; se serve le suddivide."""
    base,D=prendi(o); me=o.data; ids=np.nonzero(tieni)[0]; nuovo={int(i):k for k,i in enumerate(ids)}; fac=[p for p in me.polygons if all(v in nuovo for v in p.vertices)]
    usati=sorted({v for p in fac for v in p.vertices}); nuovo={i:k for k,i in enumerate(usati)}
    def rete(c):
        m=bpy.data.meshes.new(nome); m.from_pydata([tuple(x) for x in c[usati]],[],[[nuovo[v] for v in p.vertices] for p in fac]); return m
    m=rete(base); u=m.uv_layers.new(name='UVMap'); L=me.uv_layers[0].data; k=0
    for p in fac:
        for l in p.loop_indices: u.data[k].uv=L[l].uv; k+=1
    x=bpy.data.objects.new(nome,m); bpy.context.collection.objects.link(x)
    for g in o.vertex_groups:
        if g.name in rig.data.bones: x.vertex_groups.new(name=g.name)
    for i in usati:
        for g in o.data.vertices[i].groups:
            n=o.vertex_groups[g.group].name
            if n in x.vertex_groups and g.weight>.004: x.vertex_groups[n].add([nuovo[i]],g.weight,'REPLACE')
    D={k:d[usati] for k,d in D.items() if np.abs(d[usati]).max()>5e-5}
    if suddividi:
        x.modifiers.new('s','SUBSURF').levels=suddividi; x.modifiers['s'].boundary_smooth='PRESERVE_CORNERS'; dg=bpy.context.evaluated_depsgraph_get(); bc=np.array([v.co[:] for v in m.vertices])
        def liscia(c):
            m.vertices.foreach_set('co',c.ravel()); m.update(); dg.update(); e=x.evaluated_get(dg).data; q=np.zeros(len(e.vertices)*3); e.vertices.foreach_get('co',q); return q.reshape(-1,3).copy()
        b1=liscia(bc); D={k:liscia(bc+d)-b1 for k,d in D.items()}; liscia(bc); n=bpy.data.meshes.new_from_object(x.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); x.modifiers.clear(); x.data=n; n.name=nome
    if nome in ('testa','mani'):
        for l in x.data.uv_layers[0].data:
            for (u0,v0,u1,v1),(a0,b0,a1,b1) in ATL:
                if u0<=l.uv[0]<=u1 and v0<=l.uv[1]<=v1: l.uv=(a0+(l.uv[0]-u0)*(a1-a0)/(u1-u0), b0+(l.uv[1]-v0)*(b1-b0)/(v1-v0)); break
            else: print('uv fuori',tuple(l.uv))
    if nome=='testa': np.savez(U+'/testa.npz',uv=np.array([l.uv[:] for l in x.data.uv_layers[0].data]),li=np.array([l.vertex_index for l in x.data.loops]),co=np.array([v.co[:] for v in x.data.vertices]))
    x.data.shade_smooth(); x['D']=0; ESPR[nome]=D; return x
ESPR={}; T_=np.array(testa_v)
testa=pezzo(b,T_&(co[:,2]>1.2),'testa',1); mani=pezzo(b,T_&(co[:,2]<1.2)&(np.abs(co[:,0])>.3),'mani')
ombra=pezzo(b,T_&(co[:,2]>1.2),'ombra'); ESPR['ombra']={}
O=[testa,mani]+[pezzo(P[k],np.ones(len(P[k].data.vertices),bool),k) for k in ('sopracciglia','ciglia','denti','capelli','abito','scarpe')]
for v in O[4].data.vertices: v.co.x*=.93; v.co.y+=.0035 # i denti stavano a filo delle labbra
assert O[4].name.startswith('denti'),O[4].name
# occhi: solo centro e raggio, il resto lo fa il gioco
base,_=prendi(P['occhi']); DATI={}
for s,m in (('l',base[:,0]>0),('r',base[:,0]<0)): q=base[m]; k=(q.min(0)+q.max(0))/2; f=np.hypot(q[:,0]-k[0],q[:,2]-k[2])>.0105; z=q[f]; c=np.linalg.lstsq(np.c_[2*z,np.ones(len(z))],(z**2).sum(1),rcond=None)[0]; r=math.sqrt(c[3]+(c[:3]**2).sum()); DATI[s]=[round(float(x),5) for x in (c[0],c[2],-c[1],r)]; print('occhio',s,DATI[s],'scarto',np.abs(np.linalg.norm(z-c[:3],axis=1)-r).max().round(5),'davanti',-q[:,1].min()+c[1]-r)
# ombre di contatto: quanto cielo vede ogni punto
tutti_v=[];tutti_f=[];o0=0
for x in O:
    if x.name in('ciglia','sopracciglia'): continue
    tutti_v+= [v.co[:] for v in x.data.vertices]; tutti_f+=[[i+o0 for i in p.vertices] for p in x.data.polygons]; o0=len(tutti_v)
bvh=BVHTree.FromPolygons(tutti_v,tutti_f); rng=np.random.default_rng(4); dirs=rng.normal(size=(C['raggi'],3)); dirs/=np.linalg.norm(dirs,axis=1)[:,None]
for x in O:
    a=np.ones(len(x.data.vertices))
    if x.name not in('ciglia','sopracciglia'):
        for i,v in enumerate(x.data.vertices):
            n=v.normal; p=v.co+n*.0022; tot=0; lib=0
            for d in dirs:
                c=d[0]*n.x+d[1]*n.y+d[2]*n.z
                if c<=.05: d=-d; c=-c
                if c<=.05: continue
                tot+=c; h=bvh.ray_cast(p,Vector(d),.14)
                lib+=c if h[0] is None else c*min(1,(h[3]/.14)**1.5)
            a[i]=lib/max(tot,1e-6)
    ca=x.data.color_attributes.new('ombra','FLOAT_COLOR','POINT'); q=np.ones((len(a),4)); q[:,:3]=a[:,None]; ca.data.foreach_set('color',q.ravel()); x.data.color_attributes.active_color=ca; print(x.name,len(a),len(x.data.polygons),'luce media',a.mean().round(2),list(ESPR[x.name]))
# abito diviso per stoffa, dalle sue isole di uv
O.append(ombra)
import bmesh
ez=DATI['l'][1]; bm=bmesh.new(); bm.from_mesh(testa.data); bm.verts.ensure_lookup_table(); capelli=O[5]; bc_=BVHTree.FromPolygons([v.co[:] for v in capelli.data.vertices],[p.vertices[:] for p in capelli.data.polygons]); sotto=set()
for v in bm.verts:
    if v.co.z<ez-.01 or v.co.y<-.075 and v.co.z<ez+.085: continue
    k=0
    for d in dirs:
        if d[0]*v.normal.x+d[1]*v.normal.y+d[2]*v.normal.z<.66: d=-d
        if d[0]*v.normal.x+d[1]*v.normal.y+d[2]*v.normal.z<.66: continue
        if bc_.ray_cast(v.co+v.normal*.0005,Vector(d),.2)[0] is None: k=1; break
    if not k: sotto.add(v.index)
ff=[f for f in bm.faces if all(v.index in sotto for v in f.verts)]; print('occhio nascoste',len(ff),'di',len(bm.faces)); VIA=np.zeros(len(testa.data.polygons),bool); VIA[[f.index for f in ff]]=True; bm.free()
abito=next(o for o in O if o.name=='abito'); S={'lana':0,'raso':1,'cotone':2,'bottoni':3}; ME=[bpy.data.materials.new(k) for k in S]; [abito.data.materials.append(m) for m in ME]; L=abito.data.uv_layers[0].data
def stoffa(u,v):
    if .39<u<.665 and .555<v<.613 or .465<u<.6 and .405<v<.58 or .47<u<.59 and .30<v<.405 and False: return 2
    if .165<u<.32 and .625<v<.97 or .645<u<.82 and .01<v<.11: return 1
    if u>.665 and not(.645<u<.82 and v<.11): return 3
    if .46<u<.6 and .33<v<.41: return 2
    return 0
for p in abito.data.polygons:
    u=sum((L[l].uv for l in p.loop_indices),Vector((0,0)))/len(p.loop_indices); p.material_index=stoffa(u.x,u.y)
import bmesh
bm=bmesh.new(); bm.from_mesh(abito.data); bm.faces.ensure_lookup_table(); visti=set(); via=[]
for f in bm.faces:
    if f.index in visti or f.material_index!=2: continue
    pila=[f]; visti.add(f.index); isola=[]
    while pila:
        q=pila.pop(); isola.append(q)
        for e in q.edges:
            for r in e.link_faces:
                if r.index not in visti and r.material_index==2: visti.add(r.index); pila.append(r)
    P_=np.array([v.co[:] for q in isola for v in q.verts]); lo,hi=P_.min(0),P_.max(0); print('occhio cotone',len(isola),lo.round(3),hi.round(3))
    if lo[0]>.03 and hi[0]<.2 and hi[2]<1.4: via+=isola # pochette: da vicino sembrava altro
bmesh.ops.delete(bm,geom=via,context='FACES'); bm.to_mesh(abito.data); bm.free()
# bottoncini neri della camicia: punti sul davanti, sotto il papillon
bv=BVHTree.FromPolygons([v.co[:] for v in abito.data.vertices],[p.vertices[:] for p in abito.data.polygons]); BOT=[]
for z in (DATI['l'][1]-.2537,DATI['l'][1]-.3087):
    h=bv.ray_cast(Vector((0,-1,z)),Vector((0,1,0)))
    if h[0] and abito.data.polygons[h[2]].material_index==2: BOT.append([round(float(q),5) for q in (h[0][0],h[0][2],-h[0][1],h[1][0],h[1][2],-h[1][1])])
print('occhio bottoni',BOT)
json.dump({'occhi':DATI,'bottoni':BOT},open(sys.argv[1].replace('.glb','.json'),'w'))
for o in list(bpy.data.objects):
    if o.type=='MESH' and o not in O: bpy.data.objects.remove(o)
restano=np.zeros(len(testa.data.vertices),bool)
for p in testa.data.polygons:
    if not VIA[p.index]: restano[list(p.vertices)]=True
bm=bmesh.new(); bm.from_mesh(testa.data); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[f for f in bm.faces if VIA[f.index]],context='FACES'); bm.to_mesh(testa.data); bm.free(); assert len(testa.data.vertices)==restano.sum(),(len(testa.data.vertices),restano.sum()); ESPR['testa']={k:d[restano] for k,d in ESPR['testa'].items()}
for x in O:
    if x.name!='abito' : x.data.materials.clear(); x.data.materials.append(bpy.data.materials.new(x.name))
    if ESPR[x.name]:
        x.shape_key_add(name='Basis'); bc=np.array([v.co[:] for v in x.data.vertices])
        for k,d in ESPR[x.name].items(): x.shape_key_add(name=k).data.foreach_set('co',(bc+d).ravel())
    x.parent=rig; x.modifiers.new('rig','ARMATURE').object=rig
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[1].replace('.glb','.blend'))
bpy.ops.export_scene.gltf(filepath=sys.argv[1], export_format='GLB', export_animations=False, export_morph=True, export_morph_normal=True, export_try_sparse_sk=True, export_materials='EXPORT', export_image_format='NONE', export_vertex_color='ACTIVE', export_all_influences=False, export_yup=True)
print('fatto',os.path.getsize(sys.argv[1]),flush=True); os._exit(0)
