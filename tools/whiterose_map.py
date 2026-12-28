import json,math,collections,re,sys
OUT=sys.argv[1] if len(sys.argv)>1 else '/Users/travis/Developer/York-Game/map.js'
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

# ---------- campuses: walks through York College and Penn State York, on their real footpaths ----------
cgeo=json.load(open('campus_geom.json'))['elements']; cpaths=[[xy(g['lat'],g['lon']) for g in e['geometry']] for e in json.load(open('campus.json'))['elements'] if e.get('tags',{}).get('highway') in('footway','path','pedestrian')]
def hull(pts):
    pts=sorted(set(pts)); cross=lambda o,a,b:(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]); lo=[]; up=[]
    for p in pts:
        while len(lo)>=2 and cross(lo[-2],lo[-1],p)<=0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up)>=2 and cross(up[-2],up[-1],p)<=0: up.pop()
        up.append(p)
    return lo[:-1]+up[:-1]
def inside(p,poly):
    c=False
    for (x1,y1),(x2,y2) in zip(poly,poly[1:]+poly[:1]):
        if (y1>p[1])!=(y2>p[1]) and p[0]<(x2-x1)*(p[1]-y1)/(y2-y1)+x1: c=not c
    return c
for e in cgeo:
    label={'York College of Pennsylvania':'York College','Penn State York':'Penn State York'}[e['tags']['name']]
    poly=[xy(g['lat'],g['lon']) for g in e['geometry']] if e['type']=='way' else hull([xy(g['lat'],g['lon']) for m in e['members'] if m.get('role')=='outer' for g in m.get('geometry',[])])
    cand=[p for w in cpaths for p in w if inside(p,poly) and inb(p)]; cx=sum(p[0] for p in poly)/len(poly); cy=sum(p[1] for p in poly)/len(poly); new=[]
    far=lambda p:min([math.hypot(p[0]-c['x'],p[1]-c['y']) for c in cl]+[math.hypot(p[0]-q[0],p[1]-q[1]) for q in new])
    while cand and len(new)<5:
        p=max(cand,key=far) if new else min([q for q in cand if far(q)>=200] or cand,key=lambda q:math.hypot(q[0]-cx,q[1]-cy))
        if far(p)<200: break
        new.append(p)
    base=len(cl)
    for p in new: cl.append({'x':p[0],'y':p[1],'ids':set(),'names':{label},'label':label})
    for i in range(base,len(cl)):
        got=[]
        for dd,j in sorted((math.hypot(cl[i]['x']-cl[j]['x'],cl[i]['y']-cl[j]['y']),j) for j in range(len(cl)) if j!=i):
            if dd>520 or len(got)>=3: break
            v=(cl[j]['x']-cl[i]['x'],cl[j]['y']-cl[i]['y'])
            if all(math.degrees(math.acos(max(-1,min(1,(v[0]*(cl[k]['x']-cl[i]['x'])+v[1]*(cl[k]['y']-cl[i]['y']))/(math.hypot(*v)*math.hypot(cl[k]['x']-cl[i]['x'],cl[k]['y']-cl[i]['y']))))))>40 for k in got): got.append(j); edges.add((min(i,j),max(i,j),'campus walk'))
    print(label,'walk spots',len(new),[(round(p[0]),round(p[1])) for p in new])
# ---------- no dead ends: a spot with one way out gets a short lane to its nearest neighbour, or, if nothing is near, comes off the board ----------
while True:
    pairs=set((a,b) for a,b,_ in edges); nb=collections.defaultdict(set)
    for a,b in pairs: nb[a].add(b); nb[b].add(a)
    de=[i for i in range(len(cl)) if len(nb[i])<=1]
    if not de: break
    kill=set()
    for i in de:
        # the new lane must leave in a different direction from the way already there, or it is the same road twice
        def turn(j):
            v=(cl[j]['x']-cl[i]['x'],cl[j]['y']-cl[i]['y'])
            return all(math.degrees(math.acos(max(-1,min(1,(v[0]*(cl[k]['x']-cl[i]['x'])+v[1]*(cl[k]['y']-cl[i]['y']))/(math.hypot(*v)*math.hypot(cl[k]['x']-cl[i]['x'],cl[k]['y']-cl[i]['y']))))))>50 for k in nb[i])
        c=sorted((math.hypot(cl[i]['x']-cl[j]['x'],cl[i]['y']-cl[j]['y']),j) for j in range(len(cl)) if j!=i and j not in nb[i] and turn(j))
        if c and c[0][0]<450: edges.add((min(i,c[0][1]),max(i,c[0][1]),'lane')); print('lane',sorted(cl[i]['names']),'<->',sorted(cl[c[0][1]]['names']),round(c[0][0]),'m')
        else: kill.add(i); print('off the board',sorted(cl[i]['names']))
    if kill:
        keep=[i for i in range(len(cl)) if i not in kill]; new={o:k for k,o in enumerate(keep)}; cl=[cl[i] for i in keep]
        edges={(new[a],new[b],n) for a,b,n in edges if a in new and b in new}
# ---------- game map ----------
N=len(cl); P=[(c['x'],c['y']) for c in cl]
foot=sorted(set((a,b) for a,b,_ in edges))
byname=collections.defaultdict(list)
for a,b,n in edges: byname[n].append((a,b))
short=lambda n: re.sub(r' (Street|Avenue|Boulevard|Road)$','',n)
def nm(c):
    if 'label' in c: return c['label']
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
# ---------- bus and trolley, nested like a board: every trolley stop is a bus stop, every bus stop is a foot spot ----------
# Trolley: four lines, few stops, far apart. Streetcars really ran on Market and George; the Carlisle Avenue and Queen Street lines are a guess.
# Bus: lines along the main streets, a stop every few blocks. A line joins each of its stops to the next one along the street.
TROLLEY_ST=['Market Street','George Street','Carlisle Avenue','Queen Street']
BUS_ST=TROLLEY_ST+['Carlisle Road','Philadelphia Street','Princess Street','College Avenue','Roosevelt Avenue','Richland Avenue','Sherman Street','Jackson Street','Parkway Boulevard','Albemarle Street','Newberry Street','Pennsylvania Avenue','Rathton Road','Hill Street','Belvidere Avenue','Pine Street']
dist=lambda a,b: math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1])
def lines(streets): return [(n,p) for n in streets for p in chain(n) if len(p)>=2]
def pick(streets,gap,first=()):
    ls=lines(streets); on=collections.Counter(n for _,p in ls for n in set(p)); ends={p[0] for _,p in ls}|{p[-1] for _,p in ls}; rank={}
    for k,(_,p) in enumerate(ls):
        for n in p: rank.setdefault(n,k)
    # where two lines cross is always a stop (you change there); then the ends of lines; then fill in, the main streets first, from the middle of town outwards
    out=list(first)+[n for n in on if on[n]>1 and n not in first and not first]
    for n in sorted(on,key=lambda n:(-(n in ends),rank[n],math.hypot(*P[n]))):
        if n not in out and all(dist(n,o)>=gap for o in out): out.append(n)
    return set(out),ls
def link(stops,ls,maxhop=None):
    e=set()
    for _,p in ls:
        st=[n for n in p if n in stops]
        # no hop longer than maxhop where the street has a corner to stop at in between
        while maxhop and len(st)>1:
            for a,b in zip(st,st[1:]):
                mid=[n for n in p[p.index(a)+1:p.index(b)]]
                if dist(a,b)>maxhop and mid:
                    m=min(mid,key=lambda n:abs(dist(a,n)-dist(n,b))); st.insert(st.index(b),m); break
            else: break
        for a,b in zip(st,st[1:]): e.add((min(a,b),max(a,b)))
    return e
def comps(nodes,edges):
    g=collections.defaultdict(set)
    for a,b in edges: g[a].add(b); g[b].add(a)
    left=set(nodes); out=[]
    while left:
        q=[left.pop()]; c=set(q)
        while q:
            for v in g[q.pop()]:
                if v in left: left.discard(v); c.add(v); q.append(v)
        out.append(c)
    return sorted(out,key=len,reverse=True)
tstops,tl=pick(TROLLEY_ST,700); trolley=link(tstops,tl)
# a bus stop at the edge of each campus: the corners on a bus street that a campus walk comes out at
gates=set()
for a,b,n in edges:
    if n=='campus walk':
        for g_,o in ((a,b),(b,a)):
            if 'label' not in cl[g_] and 'label' in cl[o] and any(g_ in p for _,p in lines(BUS_ST)): gates.add(g_)
print('campus gates with a bus stop',[names[g_] for g_ in gates])
bstops,bl=pick(BUS_ST,310,first=sorted(tstops|gates)); bus=link(bstops,bl,700); big1=comps({n for e in bus for n in e},bus)[0]; bus={e for e in bus if e[0] in big1}; bstops={n for e in bus for n in e}|tstops
print('trolley stops',len(tstops),'edges',len(trolley),'parts',[len(c) for c in comps(tstops,trolley)])
print('bus stops',len(bstops),'edges',len(bus),'parts',[len(c) for c in comps(bstops,bus)])
for n,p in tl: print('  T',n,[names[i] for i in p if i in tstops])
print('trolley stops not on a bus line',[names[i] for i in tstops if not any(i in e for e in bus)])
for n,p in bl: print('  B',n,len([i for i in p if i in bstops]))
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
print('landings',len(land),'boat',len(boat))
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
 'foot':foot,'bus':sorted(bus),'trolley':sorted(trolley),'creek':sorted(boat),'landings':land,
 'streets':streets,'water':[flat(simp(r,4)) for r in clip(creek)],'rail':[flat(simp(r,6)) for pts in rail for r in clip(pts)],'towns':towns}
s='// York street geometry: (c) OpenStreetMap contributors, ODbL. Built by a script from an Overpass extract; coordinates are metres east and south of Continental Square.\nconst RoseMap = '+json.dumps(out,separators=(',',':'))+';\nif (typeof module !== "undefined") module.exports = RoseMap;\n'
open(OUT,'w').write(s); print('map.js',len(s)//1024,'KB','towns',[t['name'] for t in towns])
print('LANDINGS',[(names[i],round(nearest_on(P[i])[0])) for i in land])
print('creek pts',len(creek),'span',round(min(p[0] for p in creek)),round(max(p[0] for p in creek)),round(min(p[1] for p in creek)),round(max(p[1] for p in creek)))
