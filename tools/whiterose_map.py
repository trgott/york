import json,math,collections,re,sys
d=json.load(open('york.json')); els=d['elements']
LAT0,LON0=39.9626,-76.7277
def xy(lat,lon): return ((lon-LON0)*math.cos(math.radians(LAT0))*111320,(LAT0-lat)*110540)
BOX=(-3100,-2300,2900,2000)
inb=lambda p:BOX[0]<=p[0]<=BOX[2] and BOX[1]<=p[1]<=BOX[3]
def norm(n):
    m=re.match(r'^(North|South|East|West) (.+)$',n)
    return m.group(2) if m and len(m.group(2).split())>=2 else n
NET=set('''Market Street|Philadelphia Street|King Street|Princess Street|College Avenue|North Street|Jackson Street|Maple Street|Springettsbury Avenue|Parkway Boulevard|Boundary Avenue|Prospect Street|George Street|Duke Street|Queen Street|Beaver Street|Pershing Avenue|Penn Street|Newberry Street|West Street|Hartley Street|Richland Avenue|Belvidere Avenue|Pine Street|Broad Street|Sherman Street|Albemarle Street|Highland Avenue|Adams Street|Carlisle Avenue|Carlisle Road|Roosevelt Avenue|Pennsylvania Avenue|Linden Avenue|Edgar Street|Hill Street|Arch Street|Mount Rose Avenue|Grantley Road|Country Club Road|Elmwood Boulevard|Kings Mill Road|Rathton Road|Loucks Mill Road|Poplar Street|Salem Avenue|Lincoln Street|Madison Avenue|Texas Avenue|Dewey Street|11th Avenue|Hokes Mill Road'''.split('|'))
pos={}; nst=collections.defaultdict(set); adj=collections.defaultdict(lambda: collections.defaultdict(set))
bg=[]; water=[]; rail=[]
for e in els:
    t=e.get('tags',{})
    if e['type']!='way': continue
    pts=[xy(g['lat'],g['lon']) for g in e['geometry']]
    if 'waterway' in t:
        if t.get('name') in('Codorus Creek',) or t.get('waterway')=='river': water.append((t.get('name',''),e['nodes'],pts))
        continue
    if 'railway' in t: rail.append(pts); continue
    if t['highway'] in('motorway','trunk'): continue
    name=norm(t['name']); bg.append((t['highway'],name,pts))
    if name in NET:
        for nid,p in zip(e['nodes'],pts): pos[nid]=p; nst[nid].add(name)
        for a,b in zip(e['nodes'],e['nodes'][1:]): adj[name][a].add(b); adj[name][b].add(a)
junc=[n for n,s in nst.items() if len(s)>=2 and inb(pos[n])]
cl=[]; of={}
for n in junc:
    p=pos[n]
    for i,c in enumerate(cl):
        if math.hypot(c['x']-p[0],c['y']-p[1])<75: c['ids'].add(n); c['names']|=nst[n]; of[n]=i; break
    else: of[n]=len(cl); cl.append({'x':p[0],'y':p[1],'ids':{n},'names':set(nst[n])})
edges=set()
for name,g in adj.items():
    for i,c in enumerate(cl):
        if name not in c['names']: continue
        for s in c['ids']:
            if s not in g: continue
            seen={s:0}; q=[s]
            while q:
                u=q.pop(0)
                for v in g[u]:
                    if v in seen: continue
                    seen[v]=seen[u]+math.hypot(pos[u][0]-pos[v][0],pos[u][1]-pos[v][1])
                    if v in of and of[v]!=i:
                        if seen[v]<1500: edges.add((min(i,of[v]),max(i,of[v]),name))
                        continue
                    if v in of or seen[v]<1500: q.append(v)
print('nodes',len(cl),'edges',len(set((a,b) for a,b,_ in edges)))
deg=collections.Counter()
for a,b in set((a,b) for a,b,_ in edges): deg[a]+=1; deg[b]+=1
print('degree hist',sorted(collections.Counter(deg[i] for i in range(len(cl))).items()))
json.dump({'cl':[{'x':c['x'],'y':c['y'],'names':sorted(c['names'])} for c in cl],'edges':sorted(edges)},open('net.json','w'))
print('creek segs',len(water),[w[0] for w in water][:20], 'bg',len(bg),'rail',len(rail))

# ---------- game map ----------
N=len(cl); P=[(c['x'],c['y']) for c in cl]
foot=sorted(set((a,b) for a,b,_ in edges))
byname=collections.defaultdict(list)
for a,b,n in edges: byname[n].append((a,b))
short=lambda n: re.sub(r' (Street|Avenue|Boulevard|Road)$','',n)
def nm(c):
    ns=sorted(c['names'],key=lambda n:(n not in('Market Street','George Street'),n)); return f"{short(ns[0])} and {short(ns[1])}" if short(ns[0])!=short(ns[1]) else f"{ns[0]} and {ns[1]}"
names=[nm(c) for c in cl]
LM={'Continental Square':(39.9626,-76.7277),'Central Market':(39.9634,-76.7296),'the Yorktowne Hotel':(39.9622,-76.7262),'the Strand Theatre':(39.9640,-76.7277),'the railroad station':(39.9668,-76.7262),'the Fairgrounds gate':(39.9560,-76.7500),'Penn Park':(39.9570,-76.7325),'Farquhar Park':(39.9712,-76.7370)}
lmn={}
for k,(la,lo) in LM.items():
    p=xy(la,lo); i=min(range(N),key=lambda i:math.hypot(P[i][0]-p[0],P[i][1]-p[1])); d=math.hypot(P[i][0]-p[0],P[i][1]-p[1]); print(k,'->',names[i],round(d),'m')
    if d<260 and i not in lmn.values(): lmn[k]=i
def chain(name):
    g=collections.defaultdict(set)
    for a,b in byname[name]: g[a].add(b); g[b].add(a)
    out=[]; left=set(g)
    while left:
        ends=[n for n in left if len(g[n]&left)<=1] or list(left); s=min(ends,key=lambda n:(P[n][0]+P[n][1])); path=[s]; left.discard(s)
        while True:
            nx=[n for n in g[path[-1]] if n in left]
            if not nx: break
            n=min(nx,key=lambda n:math.hypot(P[n][0]-P[path[-1]][0],P[n][1]-P[path[-1]][1])); path.append(n); left.discard(n)
        out.append(path)
    return out
trolley=set()
for name in ['Market Street','George Street','Queen Street','Princess Street','Roosevelt Avenue','Philadelphia Street']:
    g=collections.defaultdict(set)
    for x,y in byname[name]: g[x].add(y); g[y].add(x)
    for m in g:
        for x in g[m]:
            for y in g[m]:
                if x<y:
                    v1=(P[m][0]-P[x][0],P[m][1]-P[x][1]); v2=(P[y][0]-P[m][0],P[y][1]-P[m][1]); d1=math.hypot(*v1); d2=math.hypot(*v2)
                    if (v1[0]*v2[0]+v1[1]*v2[1])/(d1*d2)>0.8 and d1+d2<1300: trolley.add((x,y))
trolley-=set(foot)
hubs=[min(range(N),key=lambda i:math.hypot(*P[i]))]
while len(hubs)<11: hubs.append(max(range(N),key=lambda i:min(math.hypot(P[i][0]-P[h][0],P[i][1]-P[h][1]) for h in hubs)))
motor=set()
for h in hubs:
    for o in sorted([x for x in hubs if x!=h],key=lambda o:math.hypot(P[h][0]-P[o][0],P[h][1]-P[o][1]))[:3]: motor.add((min(h,o),max(h,o)))
# the creek: stitch the Codorus into one line, find the nodes beside it, in order
segs=[w[2] for w in water if w[0]=='Codorus Creek']; linepts=[]
used=set(); cur=max(segs,key=len)[:]; used.add(id(max(segs,key=len)))
segs2=[s for s in segs]
import itertools
cur=segs2.pop(max(range(len(segs2)),key=lambda i:len(segs2[i])))[:]
while segs2:
    best=None
    for i,s in enumerate(segs2):
        for end,rev in((cur[-1],False),(cur[-1],True),(cur[0],False),(cur[0],True)):
            pt=s[-1] if rev else s[0]; dd=math.hypot(end[0]-pt[0],end[1]-pt[1])
            if best is None or dd<best[0]: best=(dd,i,end is cur[-1],rev)
    dd,i,atend,rev=best; s=segs2.pop(i)
    if dd>400: continue
    s=s[::-1] if rev else s
    cur=cur+s if atend else (s[::-1]+cur if not rev else s+cur) if False else (cur+s if atend else s[::-1]+cur)
creek=cur
def nearest_on(p):
    b=(1e9,0)
    for k,(q) in enumerate(creek):
        dd=math.hypot(q[0]-p[0],q[1]-p[1])
        if dd<b[0]: b=(dd,k)
    return b
land=sorted([(nearest_on(P[i])[1],i) for i in range(N) if nearest_on(P[i])[0]<230])
land=[i for _,i in land]
# only a handful of landings, spread evenly down the creek, each a long row from the next
land=[land[round(k*(len(land)-1)/4)] for k in range(5)]; boat=set()
for a,b in zip(land,land[1:]): boat.add((min(a,b),max(a,b)))
boat={e for e in boat if e[0]!=e[1]}
print('trolley',len(trolley),'motor',len(motor),'hubs',[names[h] for h in hubs],'landings',len(land),'boat',len(boat))
def simp(pts,tol):
    if len(pts)<3: return pts
    a,b=pts[0],pts[-1]; L=math.hypot(b[0]-a[0],b[1]-a[1]) or 1e-9; mx=(0,0)
    for i in range(1,len(pts)-1):
        p=pts[i]; dd=abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/L
        if dd>mx[0]: mx=(dd,i)
    if mx[0]<=tol: return [a,b]
    return simp(pts[:mx[1]+1],tol)[:-1]+simp(pts[mx[1]:],tol)
M=450; big=(BOX[0]-M,BOX[1]-M,BOX[2]+M,BOX[3]+M); inbig=lambda p:big[0]<=p[0]<=big[2] and big[1]<=p[1]<=big[3]
def clip(pts):
    out=[];run=[]
    for p in pts:
        if inbig(p): run.append(p)
        else:
            if len(run)>1: out.append(run)
            run=[]
    if len(run)>1: out.append(run)
    return out
flat=lambda pts:[round(v) for p in pts for v in p]
streets=[]
for hw,name,pts in bg:
    for run in clip(pts): streets.append([1 if name in NET else 0,flat(simp(run,5))])
labels=collections.defaultdict(list)
for hw,name,pts in bg:
    if name in NET:
        for p in pts:
            if inb(p): labels[name].append(p)
towns=[]
for e in els:
    if e['type']=='relation':
        pts=[xy(g['lat'],g['lon']) for m in e['members'] if m['type']=='way' and 'geometry' in m for g in m['geometry']]
        ins=[p for p in pts if inbig(p)]
        towns.append({'name':e['tags']['name'],'lines':[flat(simp(run,8)) for m in e['members'] if m['type']=='way' and 'geometry' in m for run in clip([xy(g['lat'],g['lon']) for g in m['geometry']])]})
out={'box':list(big),'nodes':[[round(P[i][0]),round(P[i][1]),names[i]] for i in range(N)],'place':{str(i):k for k,i in lmn.items()},
 'foot':foot,'trolley':sorted(trolley),'motor':sorted(motor),'creek':sorted(boat),'hubs':hubs,'landings':land,
 'streets':streets,'water':[flat(simp(r,4)) for r in clip(creek)],'rail':[flat(simp(r,6)) for pts in rail for r in clip(pts)],'towns':towns}
s='// York street geometry: (c) OpenStreetMap contributors, ODbL. Built by a script from an Overpass extract; coordinates are metres east and south of Continental Square.\nconst RoseMap = '+json.dumps(out,separators=(',',':'))+';\nif (typeof module !== "undefined") module.exports = RoseMap;\n'
open('/Users/travis/Developer/York-Game/map.js','w').write(s); print('map.js',len(s)//1024,'KB','towns',[t['name'] for t in towns])
print('LANDINGS',[(names[i],round(nearest_on(P[i])[0])) for i in land])
print('creek pts',len(creek),'span',round(min(p[0] for p in creek)),round(max(p[0] for p in creek)),round(min(p[1] for p in creek)),round(max(p[1] for p in creek)))
