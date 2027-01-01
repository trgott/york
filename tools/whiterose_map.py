# Builds map.js from the OpenStreetMap extracts in tools/data (fetched from the Overpass API; (c) OpenStreetMap contributors, ODbL).
# Run from anywhere: python3 tools/whiterose_map.py [outfile]. Then node tools/test.js and node tools/sim.js.
import itertools
import json,math,collections,re,sys,os
HERE=os.path.dirname(os.path.abspath(__file__)); DATA=lambda f: os.path.join(HERE,'data',f)
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'..','map.js')
d=json.load(open(DATA('york.json'))); els=d['elements']
LAT0,LON0=39.9626,-76.7277
def xy(lat,lon): return ((lon-LON0)*math.cos(math.radians(LAT0))*111320,(LAT0-lat)*110540)
BOX=(-3100,-2300,2900,2000)
inb=lambda p:BOX[0]<=p[0]<=BOX[2] and BOX[1]<=p[1]<=BOX[3]
def norm(n):
    m=re.match(r'^(North|South|East|West) (.+)$',n)
    return m.group(2) if m and len(m.group(2).split())>=2 else n
# the streets on the board. In the close grid of the west end only every other street is used (West, Madison, Linden, Poplar, Pearl and Salem are left off), which keeps the board near 200 spots
NET=set('''Market Street|Philadelphia Street|King Street|Princess Street|College Avenue|North Street|Jackson Street|Maple Street|Springettsbury Avenue|Parkway Boulevard|Boundary Avenue|Prospect Street|George Street|Duke Street|Queen Street|Beaver Street|Pershing Avenue|Penn Street|Newberry Street|Hartley Street|Richland Avenue|Belvidere Avenue|Pine Street|Broad Street|Sherman Street|Albemarle Street|Highland Avenue|Adams Street|Carlisle Avenue|Carlisle Road|Roosevelt Avenue|Pennsylvania Avenue|Edgar Street|Hill Street|Arch Street|Mount Rose Avenue|Grantley Road|Country Club Road|Elmwood Boulevard|Kings Mill Road|Rathton Road|Loucks Mill Road|Lincoln Street|Texas Avenue|Dewey Street|11th Avenue|Hokes Mill Road|Fulton Street|Charles Street|Franklin Street|Girard Avenue|Courtland Street|Hoke Street|Irving Road|Atlantic Avenue|Harrison Street|Elm Street'''.split('|'))
pos={}; nst=collections.defaultdict(set); adj=collections.defaultdict(lambda: collections.defaultdict(set))
bg=[]; water=[]; rail=[]
for e in els:
    t=e.get('tags',{})
    if e['type']!='way': continue
    pts=[xy(g['lat'],g['lon']) for g in e['geometry']]
    if 'waterway' in t:
        if t.get('name') in('Codorus Creek',) or t.get('waterway')=='river': water.append((t.get('name',''),e['nodes'],pts))
        continue
    if 'railway' in t and 'highway' not in t: rail.append(pts); continue   # a street with old track in it is still a street
    if t['highway'] in('motorway','trunk'): continue
    name=norm(t['name']); bg.append((t['highway'],name,pts))
    if name in NET:
        for nid,p in zip(e['nodes'],pts): pos[nid]=p; nst[nid].add(name)
        for a,b in zip(e['nodes'],e['nodes'][1:]): adj[name][a].add(b); adj[name][b].add(a)
# a street that jogs a few yards sideways at a corner is still one street: join its loose ends where they nearly meet
for name,g in list(adj.items()):
    comp={}
    for s0 in list(g):
        if s0 in comp: continue
        comp[s0]=s0; q=[s0]
        while q:
            u=q.pop()
            for v in g[u]:
                if v not in comp: comp[v]=s0; q.append(v)
    for e0 in [n for n in list(g) if len(g[n])==1]:
        c=[(math.hypot(pos[e0][0]-pos[m][0],pos[e0][1]-pos[m][1]),m) for m in g if comp[m]!=comp[e0]]
        if c and min(c)[0]<90: dd,m=min(c); g[e0].add(m); g[m].add(e0); print('street joined across a jog',name,round(dd),'m')
# every street in the extract, board street or not, as one web of corners: a walk that has to reach its spot by another road is traced on this
FG=collections.defaultdict(dict)
for e in els:
    t=e.get('tags',{})
    if e['type']!='way' or 'highway' not in t or t['highway'] in('motorway','trunk','motorway_link','trunk_link'): continue
    pts=[xy(g['lat'],g['lon']) for g in e['geometry']]
    for p,q in zip(pts,pts[1:]):
        if p!=q: w=math.hypot(q[0]-p[0],q[1]-p[1]); FG[p][q]=w; FG[q][p]=w
junc=[n for n,s in nst.items() if len(s)>=2 and inb(pos[n])]
CLR=75
cl=[]; of={}
for n in junc:
    p=pos[n]
    for i,c in enumerate(cl):
        if math.hypot(c['x']-p[0],c['y']-p[1])<CLR: c['ids'].add(n); c['names']|=nst[n]; of[n]=i; break
    else: of[n]=len(cl); cl.append({'x':p[0],'y':p[1],'ids':{n},'names':set(nst[n])})
# corners that end up a few steps apart are one spot: a walk between them would barely go anywhere. Join the closest pair, and again, until none are nearer than MERGE metres
MERGE=130
while MERGE:
    for c in cl: c['x']=sum(pos[n][0] for n in c['ids'])/len(c['ids']); c['y']=sum(pos[n][1] for n in c['ids'])/len(c['ids'])
    best=min(((math.hypot(a['x']-b['x'],a['y']-b['y']),i,j) for i,a in enumerate(cl) for j,b in enumerate(cl) if i<j),default=(1e9,))
    if best[0]>=MERGE: break
    _,i,j=best; cl[i]['ids']|=cl[j]['ids']; cl[i]['names']|=cl[j]['names']; cl.pop(j)
of={n:i for i,c in enumerate(cl) for n in c['ids']}
# a spot stands on a real corner, never in the gap between the corners it was merged from: the corner of the two streets it is named for if it has one, else the corner where most of its streets meet, and of those the one nearest the middle
moved=0
for c in cl:
    mx=sum(pos[n][0] for n in c['ids'])/len(c['ids']); my=sum(pos[n][1] for n in c['ids'])/len(c['ids'])
    ns=sorted(c['names'],key=lambda n:(n not in('Market Street','George Street'),n))[:2]
    n=min(c['ids'],key=lambda n:(-len(set(ns)&nst[n]),-len(nst[n]),math.hypot(pos[n][0]-mx,pos[n][1]-my)))
    c['x'],c['y']=mx,my; c['sx'],c['sy']=pos[n]; moved+=math.hypot(pos[n][0]-mx,pos[n][1]-my)>25   # the board is planned from the middle, as it always was, so the walks and the bus stops stay as they were; only where the spot is drawn moves
print('spots moved from the middle onto a corner',moved)
edges=set(); geo={}
for name,g in adj.items():
    for i,c in enumerate(cl):
        if name not in c['names']: continue
        for s in c['ids']:
            if s not in g: continue
            seen={s:0}; q=[s]; prev={s:None}
            while q:
                u=q.pop(0)
                for v in g[u]:
                    if v in seen: continue
                    seen[v]=seen[u]+math.hypot(pos[u][0]-pos[v][0],pos[u][1]-pos[v][1]); prev[v]=u
                    if v in of and of[v]!=i:
                        if seen[v]<1500:
                            edges.add((min(i,of[v]),max(i,of[v]),name))
                            # keep the road's own shape between the two corners, so the board can draw along it
                            pp=[]; w=v
                            while w is not None: pp.append(pos[w]); w=prev[w]
                            k=(min(i,of[v]),max(i,of[v])); pp=pp if of[v]<i else pp[::-1]
                            if k not in geo or seen[v]<geo[k][0]: geo[k]=(seen[v],pp)
                        continue
                    if v in of or seen[v]<1500: q.append(v)
print('nodes',len(cl),'edges',len(set((a,b) for a,b,_ in edges)))
deg=collections.Counter()
for a,b in set((a,b) for a,b,_ in edges): deg[a]+=1; deg[b]+=1
print('degree hist',sorted(collections.Counter(deg[i] for i in range(len(cl))).items()))
print('creek segs',len(water),[w[0] for w in water][:20], 'bg',len(bg),'rail',len(rail))

# ---------- campuses: walks through York College and Penn State York, on their real footpaths ----------
cgeo=json.load(open(DATA('campus_geom.json')))['elements']+json.load(open(DATA('park_geom.json')))['elements']; cpaths=[[xy(g['lat'],g['lon']) for g in e['geometry']] for e in json.load(open(DATA('campus.json')))['elements']+json.load(open(DATA('park.json')))['elements'] if e.get('tags',{}).get('highway') in('footway','path','pedestrian')]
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
    label={'York College of Pennsylvania':'York College','Penn State York':'Penn State York','Farquhar Park':'Farquhar Park'}[e['tags']['name']]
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
def rings(e):
    if e['type']=='way':
        g=[xy(p['lat'],p['lon']) for p in e.get('geometry',[])]
        return [g] if len(g)>3 and g[0]==g[-1] else []
    segs=[[xy(p['lat'],p['lon']) for p in m['geometry']] for m in e['members'] if m['type']=='way' and 'geometry' in m and m.get('role')!='inner']
    out=[]
    while segs:
        r=segs.pop(0); grew=True
        while r[0]!=r[-1] and grew:
            grew=False
            for i,q in enumerate(segs):
                if q[0]==r[-1]: r+=q[1:]
                elif q[-1]==r[-1]: r+=q[-2::-1]
                elif q[-1]==r[0]: r=q[:-1]+r
                elif q[0]==r[0]: r=q[:0:-1]+r
                else: continue
                segs.pop(i); grew=True; break
        if len(r)>3 and r[0]==r[-1]: out.append(r)
    return out
# ---------- one walk straight through Memorial Park and one through the fairgrounds: a single spot in the middle, joined to a corner on each side ----------
for e in json.load(open(DATA('land.json')))['elements']:
    label={'Memorial Park':'Memorial Park','York Expo Center':'York Fairgrounds'}.get(e.get('tags',{}).get('name'))
    if not label: continue
    poly=max(rings(e),key=len)[:-1]; cx=sum(p[0] for p in poly)/len(poly); cy=sum(p[1] for p in poly)/len(poly)
    near=lambda p:min(math.hypot(p[0]-c['x'],p[1]-c['y']) for c in cl)
    grid=[(x,y) for x in range(int(min(p[0] for p in poly)),int(max(p[0] for p in poly)),20) for y in range(int(min(p[1] for p in poly)),int(max(p[1] for p in poly)),20) if inside((x,y),poly) and inb((x,y)) and near((x,y))>=170]
    best=None
    for p in sorted(grid,key=lambda q:math.hypot(q[0]-cx,q[1]-cy)):
        # the two ends: the nearest corner, and the nearest one on the far side
        ds=sorted((math.hypot(p[0]-c['x'],p[1]-c['y']),j) for j,c in enumerate(cl) if 'label' not in c)
        a_=ds[0][1]; va=(cl[a_]['x']-p[0],cl[a_]['y']-p[1])
        opp=[(dd,j) for dd,j in ds[1:] if dd<=520 and (va[0]*(cl[j]['x']-p[0])+va[1]*(cl[j]['y']-p[1]))/(math.hypot(*va)*dd)<-0.5]
        if ds[0][0]<=520 and opp: best=(p,a_,opp[0][1]); break
    if not best: print(label,'no walk found'); continue
    p,a_,b_=best; i=len(cl); cl.append({'x':p[0],'y':p[1],'ids':set(),'names':{label},'label':label})
    for j in (a_,b_): edges.add((j,i,'park walk'))
    print(label,'walk through at',(round(p[0]),round(p[1])),'between',sorted(cl[a_]['names']),'and',sorted(cl[b_]['names']))
# and one across Penn Park, corner to corner: from the spot on its south-west side to Beaver Street and College Avenue
# every fix placed by hand names the streets of the corner it means: if fresh street data ever puts another corner nearest, the build stops here and does not quietly move the fix
def near(x,y,*want):
    j=min(range(len(cl)),key=lambda j:math.hypot(cl[j]['x']-x,cl[j]['y']-y)); assert set(want)<=cl[j]['names'],(want,sorted(cl[j]['names'])); return j
pk=[near(-83,769,'Kings Mill Road','Pershing Avenue'),near(10,544,'Beaver Street','College Avenue')]
edges.add((min(pk),max(pk),'park walk')); print('Penn Park walk',sorted(cl[pk[0]]['names']),'-',sorted(cl[pk[1]]['names']),round(math.hypot(cl[pk[0]]['x']-cl[pk[1]]['x'],cl[pk[0]]['y']-cl[pk[1]]['y'])),'m')
# the walk along Kings Mill Road from Penn Street to Grantley and Jackson comes off: with the walk on to Richland Avenue it read as one long line running past the spot
GJ,KP=near(-707,1522,'Grantley Road','Jackson Street'),near(-476,1120,'Kings Mill Road','Penn Street')
assert any(set(e[:2])=={GJ,KP} for e in edges),'the Kings Mill Road walk is not there to take off'
for e in [e for e in edges if set(e[:2])=={GJ,KP}]: edges.discard(e); print('walk taken off',sorted(cl[e[0]]['names']),'-',sorted(cl[e[1]]['names']))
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
        geo={(new[a],new[b]):v for (a,b),v in geo.items() if a in new and b in new}
# A spot can stand for two corners a block apart, and it is drawn on one of them. Walks that come in by the other meet there, a block from the spot, and on the board the line runs round that corner from one to the next with the spot off to the side: a walk to the spot and a walk past it look the same. So the corner gets what it needs to be a place you stop:
#  - if the spot has one other walk or none, it is drawn on that corner instead
#  - if the corner is under 90 m off, the spot is drawn half way, close enough to both to read as one place
#  - otherwise the corner gets a spot of its own, and the walks that met there end at it. It is named for their streets, and joined to the first by a short walk along the street that runs through both
import heapq as _hq
def _reroute(h,q,prs,at):
    if at not in FG: return False
    d2=lambda p,r:math.hypot(p[0]-r[0],p[1]-r[1])
    def toq(k):
        pts=list(geo[k][1]); return pts if d2(pts[-1],q)<=d2(pts[0],q) else pts[::-1]
    def straight(k):   # how nearly the walk runs straight on from the corner to the spot
        pts=toq(k)
        if len(pts)<2: return -2
        u=(q[0]-pts[-2][0],q[1]-pts[-2][1]); v=(at[0]-q[0],at[1]-q[1]); m=math.hypot(*u)*math.hypot(*v)
        return (u[0]*v[0]+u[1]*v[1])/m if m else -2
    keep=max(sorted(prs),key=straight)
    # the walk that keeps its road goes on from the corner to the spot along the street itself, corner by corner, so the roads it takes are known to the others
    sb={q:0}; sp={q:None}; hp=[(0,q)]
    while hp:
        dd,u=_hq.heappop(hp)
        if u==at or dd>sb[u]: continue
        for v,w in FG.get(u,{}).items():
            if dd+w<=2*d2(q,at)+40 and dd+w<sb.get(v,1e18): sb[v]=dd+w; sp[v]=u; _hq.heappush(hp,(dd+w,v))
    if at not in sp: return False
    stub=[at]
    while sp[stub[-1]] is not None: stub.append(sp[stub[-1]])
    kp=toq(keep)+stub[::-1][1:]; used={frozenset(e) for e in zip(kp,kp[1:])}; corners={pos[n] for c in cl for n in c['ids']}; new={}
    for k in sorted(prs):
        if k==keep: continue
        pts=toq(k); st=pts[0]; lim=1.6*geo[k][0]+150
        if st not in FG: return False
        taken=used|{frozenset(e) for k2,v in geo.items() if k2!=k for e in zip(v[1],v[1][1:])}   # every road another walk is on; its own old road it may follow part of the way
        best={st:0}; pv={st:None}; hp=[(0,st)]
        while hp:
            dd,u=_hq.heappop(hp)
            if u==at: break
            if dd>best[u]: continue
            for v,w in FG[u].items():
                if frozenset((u,v)) in taken or (v in corners and v!=at): continue
                nd=dd+w
                if nd<=lim and nd<best.get(v,1e18): best[v]=nd; pv[v]=u; _hq.heappush(hp,(nd,v))
        if at not in pv: return False
        path=[at]
        while pv[path[-1]] is not None: path.append(pv[path[-1]])
        path=path[::-1]; new[k]=(best[at],path); used|={frozenset(e) for e in zip(path,path[1:])}
    first=lambda k,pp:pp if d2(pp[0],geo[k][1][0])<=d2(pp[-1],geo[k][1][0]) else pp[::-1]
    geo[keep]=(geo[keep][0]+sb[at],first(keep,kp))
    for k,(L,path) in new.items(): print('   walk sent by another road:',sorted(cl[k[0]]['names'])[:2],'-',sorted(cl[k[1]]['names'])[:2],round(geo[k][0]),'m ->',round(L),'m'); geo[k]=(L,first(k,path))
    return True
def _thin(h,q,prs,at):   # no other road in: of the walks that meet at the corner, the one that runs most nearly straight on to the spot stays and the rest come off, as long as the spot keeps three ways out and the far end of each keeps two
    d2=lambda p,r:math.hypot(p[0]-r[0],p[1]-r[1])
    def straight(k):
        pts=list(geo[k][1]); pts=pts if d2(pts[-1],q)<=d2(pts[0],q) else pts[::-1]
        if len(pts)<2: return -2
        u=(q[0]-pts[-2][0],q[1]-pts[-2][1]); v=(at[0]-q[0],at[1]-q[1]); m=math.hypot(*u)*math.hypot(*v)
        return (u[0]*v[0]+u[1]*v[1])/m if m else -2
    if {'Irving Road','Pine Street'}<=cl[h]['names']: return False   # not here: the trolley's eastern belt runs along two of these walks, and without them it cannot be laid
    keep=max(sorted(prs),key=straight); nb=collections.defaultdict(set)
    if {'Charles Street','Princess Street'}<=cl[h]['names']:   # here the walk down Charles Street stays: a bus runs on it, and nothing runs on the other
        keep=next(k for k in sorted(prs) if {'Charles Street','College Avenue'}<=cl[k[0] if k[1]==h else k[1]]['names'])
    for a,b,_ in edges: nb[a].add(b); nb[b].add(a)
    if {'Kings Mill Road','Maple Street'}<=cl[h]['names']:   # and here the walk along Maple Street to Boundary and Maple stays, for the bus from the south
        keep=next(k for k in sorted(prs) if {'Boundary Avenue','Maple Street'}<=cl[k[0] if k[1]==h else k[1]]['names'])
    gone=[k for k in sorted(prs) if k!=keep]
    if len(nb[h])-len(gone)<3 or any(len(nb[a if b==h else b])<3 for a,b in gone): return False
    for a,b in gone:
        for e in [e for e in edges if e[:2]==(a,b)]:
            edges.discard(e)
            if any(f<=cl[h]['names'] for f in WHOLE): GHOST.add(e)
        geo.pop((a,b),None); print('   walk taken off, no other road into the spot:',sorted(cl[a]['names'])[:2],'-',sorted(cl[b]['names'])[:2])
    return True
# spots once drawn half way that are put right properly instead, one at a time as each is looked at on the board: a walk goes by another road if there is one, else one comes off
WHOLE=[{'Belvidere Avenue','Carlisle Avenue'},{'Albemarle Street','Boundary Avenue'},{'Charles Street','Princess Street'},{'Albemarle Street','Princess Street'},{'Kings Mill Road','Maple Street'}]
GHOST=set()   # walks taken off at those spots. The stops along a street are picked by going down it corner to corner, and a gap in a street moves stops all over town, so for that picking alone the street is still whole; no walk, ride or line can use the gap
_new=0; _mid=0; _on=0; _rr=0; _th=0; SECOND=set()   # the spots added for second corners: a line may run through one, but it is never a stop, since the first corner a few steps away already is or could be
for _h in list(range(len(cl)))*2:   # twice over: a spot that lost a walk the first time may now have all the rest meeting at one corner, and is drawn there
    _at=(cl[_h].get('sx',cl[_h]['x']),cl[_h].get('sy',cl[_h]['y'])); _gr=[]; _nbh=set(); _all={}
    for (a,b,n) in sorted(edges):
        if _h not in (a,b): continue
        _nbh.add(b if a==_h else a)
        if (a,b) not in geo: continue
        q=min((geo[(a,b)][1][0],geo[(a,b)][1][-1]),key=lambda p:math.hypot(p[0]-_at[0],p[1]-_at[1]))
        _all[(a,b)]=q
        if math.hypot(q[0]-_at[0],q[1]-_at[1])<=50: continue
        for g_ in _gr:
            if math.hypot(g_[0][0]-q[0],g_[0][1]-q[1])<25: g_[1].append((a,b,n)); break
        else: _gr.append([q,[(a,b,n)]])
    _gr=[g_ for g_ in _gr if len({(a,b) for a,b,n in g_[1]})>=2]
    if not _gr: continue
    _q,_es=max(_gr,key=lambda g_:len(g_[1])); _prs={(a,b) for a,b,n in _es}; _d=math.hypot(_q[0]-_at[0],_q[1]-_at[1]); _oth=len(_nbh)-len(_prs)
    _rest=[q for k,q in sorted(_all.items()) if k not in _prs]; _span=max([math.hypot(q[0]-_q[0],q[1]-_q[1]) for q in _rest] or [0])   # how far this corner is from the furthest of the spot's other walks
    _c=(sum(q[0] for q in _rest)/len(_rest),sum(q[1] for q in _rest)/len(_rest)) if _rest else _at
    if _oth<=1: cl[_h]['sx'],cl[_h]['sy']=round(_q[0]),round(_q[1]); _on+=1; print('drawn on the corner its walks meet at:',sorted(cl[_h]['names'])[:2])
    elif _reroute(_h,_q,_prs,_at): _rr+=1; print('walks now come in at the spot itself:',sorted(cl[_h]['names'])[:2])
    elif max(_d,_span)<90 and not any(f<=cl[_h]['names'] for f in WHOLE): cl[_h]['sx'],cl[_h]['sy']=round((_c[0]+_q[0])/2),round((_c[1]+_q[1])/2); _mid+=1; print('drawn half way to its second corner:',sorted(cl[_h]['names'])[:2],round(_d),'m')
    elif _thin(_h,_q,_prs,_at): _th+=1
    else:
        _st={n for a,b,n in _es if n.endswith(('Street','Avenue','Road','Boulevard','Lane','Place','Drive','Alley','Way','Court','Pike'))}
        _n=len(cl); cl.append({'x':_q[0],'y':_q[1],'ids':set(),'names':_st if len(_st)>=2 else set(cl[_h]['names'])}); _new+=1; SECOND.add(_n)
        for a,b in sorted(_prs):
            o=b if a==_h else a; k=(min(o,_n),max(o,_n)); geo[k]=geo.pop((a,b))
            for n in [n for a_,b_,n in _es if (a_,b_)==(a,b)]: edges.discard((a,b,n)); edges.add((k[0],k[1],n))
        _sa={n for a,b,n in edges if _h in (a,b) and (a,b) in geo}; _ln=sorted(_sa&_st) or ['corner']   # the street that runs through both corners carries the walk between them, so a bus or trolley line along it still runs through
        if _rest and max(math.hypot(q[0]-_c[0],q[1]-_c[1]) for q in _rest)<40: _at=(round(_c[0]),round(_c[1])); cl[_h]['sx'],cl[_h]['sy']=_at   # what is left of the first spot is drawn where its own walks meet
        edges.add((_h,_n,_ln[0])); geo[(_h,_n)]=(math.hypot(_q[0]-_at[0],_q[1]-_at[1]),[_at,tuple(_q)]); print('   joined along',_ln[0]); print('a spot of its own for the second corner of',sorted(cl[_h]['names'])[:2],':',sorted(cl[_n]['names']),round(_d),'m')
print('second corners:',_rr,'spots with walks sent by another road,',_th,'with a walk taken off,',_new,'new spots,',_mid,'spots drawn half way,',_on,'drawn on the corner')
# ---------- game map ----------
N=len(cl); P=[(c['x'],c['y']) for c in cl]
foot=sorted(set((a,b) for a,b,_ in edges))
# a spot can stand for two corners a short way apart. Walks that reach it by way of the other corner all run down the same road for the last stretch, so on the board they meet at that corner, and it looks as if you can turn there from one to the other. Now you can: spots whose walks meet at such a corner are joined by a walk of their own, along the roads through it
# A spot is drawn at the corner most of its walks come in by. Where it stood a block off, the walks that met at that corner ran on together down one road to reach it, so two ways out of a spot lay on the same line and could not be told apart. Drawn on the corner they part at the spot. It moves only if more walks meet there than anywhere else, and no other spot is within 70 m
_moved=0
for _j in [near(48,915,'Boundary Avenue','Maple Street')]:   # so far only Boundary and Maple: moving every such spot left a trolley stop with one bus line
    _at=(cl[_j].get('sx',cl[_j]['x']),cl[_j].get('sy',cl[_j]['y'])); _c=[]
    for e in foot:
        if _j in e and e in geo:
            q=min((geo[e][1][0],geo[e][1][-1]),key=lambda p:math.hypot(p[0]-_at[0],p[1]-_at[1]))
            for g_ in _c:
                if math.hypot(g_[0][0]-q[0],g_[0][1]-q[1])<25: g_[1]+=1; break
            else: _c.append([q,1])
    _c.sort(key=lambda g_:-g_[1])
    if not _c or _c[0][1]<2 or (len(_c)>1 and _c[1][1]>=_c[0][1]): continue
    q=_c[0][0]
    if math.hypot(q[0]-_at[0],q[1]-_at[1])<=60: continue
    if any(k!=_j and math.hypot(q[0]-cl[k].get('sx',cl[k]['x']),q[1]-cl[k].get('sy',cl[k]['y']))<70 for k in range(len(cl))): continue
    cl[_j]['sx'],cl[_j]['sy']=round(q[0]),round(q[1]); _moved+=1; print('drawn on its corner:',sorted(cl[_j]['names'])[:2],round(math.hypot(q[0]-_at[0],q[1]-_at[1])),'m')
print(_moved,'spots drawn on the corner their walks meet at')
# (the walks once added here round a far corner, in 1.21.6, are gone: each ran past the spot whose corner it turned at)
foot=sorted(set((a,b) for a,b,_ in edges))
# no walk runs past another spot. Where a walk from A to C lies along the walk from A to B and then the walk from B to C, two ways out of A share one line on the board and cannot be told apart, so the long one goes: you walk to B, then on to C
def _samp(pp):
    out=[]
    for p,q in zip(pp,pp[1:]):
        n=max(1,round(math.hypot(q[0]-p[0],q[1]-p[1])/10)); out+=[(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n) for i in range(n+1)]
    return out
def _dseg(p,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1]; l=dx*dx+dy*dy; t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)) if l else 0
    return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
def _on(k,m):   # share of walk k that lies on walk m
    sm=_samp(geo[k][1]); pm=geo[m][1]
    return sum(1 for q in sm if any(_dseg(q,a,b)<14 for a,b in zip(pm,pm[1:])))/len(sm)
_nb=collections.defaultdict(set)
for a,b,_ in edges:
    if (a,b) in geo: _nb[a].add(b); _nb[b].add(a)
_past=[]
for a,c,n in sorted(edges):
    if (a,c) not in geo: continue
    for b in sorted(_nb[a]&_nb[c]):
        if _on((min(a,b),max(a,b)),(a,c))>0.9 and _on((min(b,c),max(b,c)),(a,c))>0.9: _past.append((a,c,n,b)); break
for a,c,n,b in _past: edges.discard((a,c,n)); print('walk dropped, it ran past',sorted(cl[b]['names'])[:2],':',sorted(cl[a]['names'])[:2],'-',sorted(cl[c]['names'])[:2])
print(len(_past),'walks dropped that ran past another spot')
foot=sorted(set((a,b) for a,b,_ in edges))
byname=collections.defaultdict(list)
for a,b,n in edges|GHOST: byname[n].append((a,b))
short=lambda n: re.sub(r' (Street|Avenue|Boulevard|Road)$','',n)
def nm(c):
    if 'label' in c: return c['label']
    ns=sorted(c['names'],key=lambda n:(n not in('Market Street','George Street'),n)); return f"{short(ns[0])} and {short(ns[1])}" if short(ns[0])!=short(ns[1]) else f"{ns[0]} and {ns[1]}"
names=[nm(c) for c in cl]
LM={'Continental Square':(39.9626,-76.7277),'Central Market':(39.9634,-76.7296),'the Yorktowne Hotel':(39.9622,-76.7262),'the Strand Theatre':(39.9640,-76.7277),'the railroad station':(39.9668,-76.7262),'the Fairgrounds gate':(39.9560,-76.7500),'Penn Park':(39.9564,-76.7274)}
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
# Trolley: few stops, far apart. Streetcars really ran on Market and George; Carlisle Avenue, Queen Street and the outer stretches are a guess.
# Bus: lines along the main streets, a stop every few blocks. A line joins each of its stops to the next one along the street.
TROLLEY_ST=['Market Street','George Street','Carlisle Avenue','Queen Street']
BUS_ST=TROLLEY_ST+['Carlisle Road','Philadelphia Street','Princess Street','College Avenue','Roosevelt Avenue','Richland Avenue','Sherman Street','Jackson Street','Parkway Boulevard','Albemarle Street','Newberry Street','Pennsylvania Avenue','Rathton Road','Hill Street','Belvidere Avenue','Pine Street','King Street','Boundary Avenue','Highland Avenue']
dist=lambda a,b: math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1])
def lines(streets): return [(n,p) for n in streets for p in chain(n) if len(p)>=2]
def pick(streets,gap,first=()):
    ls=lines(streets); on=collections.Counter(n for _,p in ls for n in set(p)); ends={p[0] for _,p in ls}|{p[-1] for _,p in ls}; rank={}
    for k,(_,p) in enumerate(ls):
        for n in p: rank.setdefault(n,k)
    # where two lines cross is always a stop (you change there); then the ends of lines; then fill in, the main streets first, from the middle of town outwards
    out=list(first)
    if not first:
        for n in sorted([n for n in on if on[n]>1],key=lambda n:math.hypot(*P[n])):
            if n not in SECOND and all(dist(n,o)>=gap for o in out): out.append(n)
    for n in sorted(on,key=lambda n:(-(n in ends),rank[n],math.hypot(*P[n]))):
        if n not in out and n not in SECOND and all(dist(n,o)>=gap for o in out): out.append(n)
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
        for a,b in zip(st,st[1:]):
            e.add((min(a,b),max(a,b))); seg=p[p.index(a):p.index(b)+1]; via[(min(a,b),max(a,b))]=seg if a<b else seg[::-1]
    return e
via={}
import heapq
def walk(a,b,avoid=()):
    g=collections.defaultdict(list)
    for x,y,n in edges:
        if n not in ('campus walk','park walk'): g[x].append(y); g[y].append(x)   # trolleys keep to the streets
    best={a:0}; pv={a:None}; h=[(0,a)]
    while h:
        dd,u=heapq.heappop(h)
        if u==b: break
        if dd>best[u]: continue
        for v in g[u]:
            if v in avoid and v!=b: continue
            nd=dd+dist(u,v)
            if nd<best.get(v,1e18): best[v]=nd; pv[v]=u; heapq.heappush(h,(nd,v))
    if b not in pv: return None
    out=[]; w=b
    while w is not None: out.append(w); w=pv[w]
    return out[::-1]
def join(net,a,b,avoid=()):
    k=(min(a,b),max(a,b)); net.add(k); w=walk(a,b,avoid) or walk(a,b); via[k]=w if a<b else w[::-1]; return sum(dist(x,y) for x,y in zip(w,w[1:]))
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
# a line that does not meet the others turns the corner to the nearest stop that does (streetcars did turn corners)
while True:
    cs=comps(tstops,trolley)
    if len(cs)<2: break
    dd,a,b=min((dist(a,b),a,b) for a in cs[0] for c in cs[1:] for b in c); print('trolley turns the corner',names[a],'<->',names[b],round(join(trolley,a,b)),'m by road')
# the belt lines: some of the ends of the lines are joined round the edge of town, with a stop on the way where the ride would be too long
busnodes={n for _,p in lines(BUS_ST) for n in p}
tdeg=collections.Counter(n for e in trolley for n in e); ends=sorted([n for n in tstops if tdeg[n]==1],key=lambda n:math.atan2(P[n][1],P[n][0]))
# an outer stretch keeps to streets no other trolley line runs on, so lines only ever part company at a stop
used=lambda: {n for e in trolley for n in via[e]}
arcs=[]
for a,b in zip(ends,ends[1:]+ends[:1]):
    if (min(a,b),max(a,b)) in trolley or a==b: continue
    w=walk(a,b,used()-{a,b})
    if w: arcs.append((sum(dist(x,y) for x,y in zip(w,w[1:])),a,b))
# not a whole ring: as on a board, only some of the outer ends are joined. The longest stretches are left open
ARCMAX=4000
print('outer stretches possible',[(names[a],names[b],round(L)) for L,a,b in sorted(arcs)])
for L,a,b in [x for x in sorted(arcs) if x[0]<=ARCMAX]:
    av=used()-{a,b}; w=walk(a,b,av)
    if not w: continue
    mids=[n for n in w[1:-1] if n in busnodes and n not in SECOND and all(dist(n,o)>=600 for o in tstops)]
    if L>2000 and mids:
        acc=0; half=None
        for x,y in zip(w,w[1:]):
            acc+=dist(x,y)
            if y in mids and (half is None or abs(acc-L/2)<half[0]): half=(abs(acc-L/2),y)
        m=half[1]; tstops.add(m); print('belt',names[a],'-',names[m],round(join(trolley,a,m,av)),'m -',names[b],round(join(trolley,m,b,av)),'m')
    else: print('belt',names[a],'-',names[b],round(join(trolley,a,b,av)),'m')
# a bus stop at the edge of each campus: the corners on a bus street that a campus walk comes out at
gates=set()
for a,b,n in edges:
    if n=='campus walk':
        for g_,o in ((a,b),(b,a)):
            if 'label' not in cl[g_] and 'label' in cl[o] and any(g_ in p for _,p in lines(BUS_ST)): gates.add(g_)
print('campus gates with a bus stop',[names[g_] for g_ in gates])
bstops,bl=pick(BUS_ST,310,first=sorted(tstops|gates)); bus=link(bstops,bl,700); bstops={n for e in bus for n in e}|tstops
# a line that shares no stop with the rest is carried along the road to the nearest stop that does, so no part of town has buses that go nowhere
while True:
    cs=sorted(comps({n for e in bus for n in e},bus),key=len,reverse=True)
    if len(cs)<2: break
    main=set(cs[0]); c=cs[-1]; best=None
    for a in c:
        for dd,b in sorted((dist(a,b),b) for b in main)[:3]:
            w=walk(a,b)
            if w and (best is None or sum(dist(x,y) for x,y in zip(w,w[1:]))<best[0]): best=(sum(dist(x,y) for x,y in zip(w,w[1:])),a,b)
    if not best or best[0]>900: bus={e for e in bus if e[0] not in c}; print('bus line dropped',[names[n] for n in c][:4]); continue
    join(bus,best[1],best[2]); print('bus line joined on',names[best[1]],'->',names[best[2]],round(best[0]),'m')
bstops={n for e in bus for n in e}|tstops
# a bus must take you further than a walk would: where two stops are next door on foot, one of them stops being a stop and the bus runs through
def bdeg(n): return sum(1 for e in bus if n in e)
def other(e,n): return e[1] if e[0]==n else e[0]
def seg(x,y): k=(min(x,y),max(x,y)); return via[k] if x<y else via[k][::-1]
# and a ride should feel like a ride: a hop shorter than MINHOP metres is treated the same way, shortest first, where that can be done without making a ride too long
MINHOP=450
keepers=set(tstops)|gates; stuck=set()
plen=lambda path: sum(dist(u,v) for u,v in zip(path,path[1:]))
while True:
    short=[e for e in sorted(bus) if len(via[e])==2] or sorted((e for e in bus if e not in stuck and plen(via[e])<MINHOP),key=lambda e:plen(via[e]))
    if not short: break
    a,b=short[0]; soft=len(via[(a,b)])>2
    # which of the two to run through: never a trolley stop or campus gate, and whichever leaves the shorter rides
    def cost(x):
        p=b if x==a else a
        return max([plen([p]+seg(x,other(e,x))) for e in bus if x in e and other(e,x)!=p] or [0])
    cands=[x for x in (a,b) if x not in keepers]
    x=min(cands,key=cost) if cands else None
    if x is None or cost(x)>(1100 if soft else 1000):
        # running through would make a ride longer than a trolley's: just take this hop off, if both stops still have somewhere to go
        rest=bus-{(a,b)}
        if bdeg(a)>1 and bdeg(b)>1 and len(comps({n for e in rest for n in e},rest))==1: bus.discard((a,b)); print('bus hop taken off',names[a],'-',names[b]); continue
        if soft: stuck.add((a,b)); continue
        if x is None: x=min((a,b),key=cost)
    p=b if x==a else a
    for e in [e for e in bus if x in e]:
        y=other(e,x); bus.discard(e)
        if y==p: continue
        k=(min(p,y),max(p,y)); path=seg(p,x)+seg(x,y)[1:]   # every corner on the way from p to x, not a jump straight to x: the line is drawn corner by corner
        if len(set(path))<len(path): path=[p]+seg(x,y)
        if k not in bus or len(path)<len(via[k]): bus.add(k); via[k]=path if p<y else path[::-1]
    print('bus runs through',names[x],'(kept',names[p]+')')
bstops={n for e in bus for n in e}|tstops
# no part of town is left more than two walks from a bus: the corner furthest from one becomes a stop
def fsteps(i):
    g=collections.defaultdict(list)
    for x,y in foot: g[x].append(y); g[y].append(x)
    sn={i:0}; q=[i]
    while q:
        u=q.pop(0)
        if u in bstops: return sn[u]
        for v in g[u]:
            if v not in sn: sn[v]=sn[u]+1; q.append(v)
    return 99
while True:
    far=[(fsteps(i),math.hypot(*P[i]),i) for i in range(len(P)) if 'label' not in cl[i]]; far=[f for f in far if f[0]>=3]
    if not far: break
    n=max(far)[2]; w=min((walk(n,m) for m in bstops),key=lambda w:plen(w) if w else 1e9)
    kk=(min(n,w[-1]),max(n,w[-1])); bus.add(kk); via[kk]=w if n<w[-1] else w[::-1]; bstops.add(n); print('bus stop added out at',names[n],'->',names[w[-1]],round(plen(w)),'m')
def carry(strict):
    for n in sorted(bstops,key=lambda n:math.hypot(*P[n])):
        if bdeg(n)!=1: continue
        # the way on must not double back along the road the bus came in by
        own={x for e in bus if n in e for x in via[e]}-{n}; best=None
        for m in bstops:
            if m==n or m in own: continue
            w=walk(n,m,own) or None
            if w and len(w)>=3 and not any(x in bstops for x in w[1:-1]) and (not strict or plen(w)<=1400):
                if best is None or plen(w)<best[0]: best=(plen(w),w)
        if not best and not strict:
            # last resort: ride on past the corners with no stop to the first stop met, even if the nearest way there shares a little road
            for m in sorted(bstops-{n},key=lambda m:dist(n,m)):
                w=walk(n,m,own) or walk(n,m)
                if not w: continue
                k=next(k for k in range(1,len(w)) if w[k] in bstops); w=w[:k+1]
                if k>=2 and (min(n,w[-1]),max(n,w[-1])) not in bus: best=(plen(w),w); break
        if not best and not strict and n not in tstops:
            # nowhere to carry on to: the line ends one stop sooner instead
            for e in [e for e in bus if n in e]: bus.discard(e)
            bstops.discard(n); print('bus line drawn back from',names[n]); continue
        if not best: print('bus line still ends at',names[n]) if not strict else None; continue
        w=best[1]; hops=[w]
        if best[0]>1000 and len(w)>=5:
            k=min(range(2,len(w)-2),key=lambda k:abs(plen(w[:k+1])-best[0]/2)); hops=[w[:k+1],w[k:]]
        for h in hops:
            a_,b_=h[0],h[-1]; kk=(min(a_,b_),max(a_,b_)); bus.add(kk); via[kk]=h if a_<b_ else h[::-1]; bstops.add(a_); bstops.add(b_)
        print('bus line carried on',[names[h[0]] for h in hops]+[names[w[-1]]],round(best[0]),'m')
# no bus line just stops: a last stop carries on by road to another stop, always at least two walks away, with a stop on the way if the ride would be long
carry(True)
for _ in range(6): carry(False)
# and no ride longer than a trolley's: a long hop gets a stop in the middle, still two walks from each end
for e in sorted(bus):
    w=via[e]
    if plen(w)>1000 and len(w)>=5:
        k=min(range(2,len(w)-2),key=lambda k:abs(plen(w[:k+1])-plen(w)/2)); bus.discard(e)
        for h in (w[:k+1],w[k:]):
            a_,b_=h[0],h[-1]; kk=(min(a_,b_),max(a_,b_)); bus.add(kk); via[kk]=h if a_<b_ else h[::-1]; bstops.add(a_); bstops.add(b_)
        print('bus stop added at',names[w[k]])
# last, the board must read the way it plays. No two bus stops are next door on foot, whichever lines they are on: one of the pair stops being a stop and its two rides join into one.
# And a bus stops at every stop it passes, so no line runs through a stop without calling there.
FOOT=set(foot)|{(b,a) for a,b in foot}
def setv(p):
    k=(min(p[0],p[-1]),max(p[0],p[-1])); p=p if p[0]<p[-1] else p[::-1]
    if k not in bus or plen(p)<plen(via[k]): bus.add(k); via[k]=p
def callat():
    again=True
    while again:
        again=False
        for e in sorted(bus):
            w=via[e]; k=next((i for i in range(2,len(w)-2) if w[i] in bstops),None)
            if k is None: continue
            bus.discard(e); setv(w[:k+1]); setv(w[k:]); again=True; break
        # a stop passed one walk before the end: the ride ends at that stop instead, if the far end still has two ways on
        for e in sorted(bus):
            w=via[e]
            for k,end in ((1,w[0]),(len(w)-2,w[-1])):
                if again or len(w)<4 or w[k] not in bstops or bdeg(end)<3: continue
                rest=bus-{e}
                if len(comps({n for h in rest for n in h},rest))!=1: continue
                bus.discard(e); setv(w[k:] if k==1 else w[:k+1]); again=True; print('bus ride cut back to',names[w[k]])
            if again: break
fixed=set()
def turn(h1,h2,x):
    # how far from straight on two rides are where they meet at x: 0 is straight through
    u,v=seg(x,other(h1,x))[1],seg(x,other(h2,x))[1]; a1=math.atan2(P[u][1]-P[x][1],P[u][0]-P[x][0]); a2=math.atan2(P[v][1]-P[x][1],P[v][0]-P[x][0])
    return abs(math.pi-abs((a1-a2+math.pi)%(2*math.pi)-math.pi))
while True:
    pairs=sorted((a,b) for a,b in foot if a in bstops and b in bstops and (a,b) not in fixed)
    if not pairs: break
    a,b=pairs[0]; done=False
    for x in sorted((a,b),key=bdeg):
        hs=[e for e in bus if x in e]
        if x in keepers or len(hs) not in (2,4): continue
        # the rides through x join up in pairs, straight on where there are four
        prs=[(hs[0],hs[1])] if len(hs)==2 else min(([(hs[0],hs[i]),tuple(h for j,h in enumerate(hs) if j not in (0,i))] for i in (1,2,3)),key=lambda pp:sum(turn(h1,h2,x) for h1,h2 in pp))
        paths=[seg(other(h1,x),x)+seg(x,other(h2,x))[1:] for h1,h2 in prs]
        if any(p[0]==p[-1] or (p[0],p[-1]) in FOOT or plen(p)>1300 or len(set(p))<len(p) for p in paths): continue
        if len(hs)==4 and max(turn(h1,h2,x) for h1,h2 in prs)>0.9: continue
        old={e:via[e] for e in bus}
        for e in hs: bus.discard(e)
        for p in paths: setv(p)
        bstops.discard(x)
        # the corner must not be left more than two walks from a bus
        if max(fsteps(i) for i in range(len(P)))>2:
            bus.clear(); bus.update(old); via.update(old); bstops.add(x); continue
        print('bus stop taken out at',names[x],'(next door to',names[b if x==a else a]+')'); done=True; break
    if not done: fixed.add((a,b)); print('bus stops left next door:',names[a],'-',names[b])
callat()
# a ride that still passes stops it cannot call at (they sit one walk apart) is taken off, and so is any ride that would then lead only to a dead end
for e in sorted(bus):
    if any(n in bstops for n in via[e][1:-1]): bus.discard(e); print('bus ride taken off',names[e[0]],'-',names[e[1]])
while True:
    dead=[e for e in sorted(bus) if any(bdeg(n)==1 and n not in tstops for n in e)]
    if not dead: break
    bus.discard(dead[0]); print('dead-end bus ride taken off',names[dead[0][0]],'-',names[dead[0][1]])
# a bus out of Grantley and Jackson the other way, through York College to Penn Street and on to College Avenue, so the stop is not the end of a line
def at(x,y,want):
    j=min(range(len(P)),key=lambda j:math.hypot(P[j][0]-x,P[j][1]-y)); assert names[j]==want,(want,names[j]); return j
for w in ([at(-707,1522,'Grantley and Jackson'),at(-471,1385,'York College'),at(-476,1120,'Kings Mill and Penn'),at(-613,793,'College and Penn')],[at(-92,1508,'Newberry and Springettsbury'),at(171,1779,'York College'),at(616,1765,'George and Country Club')]):   # and one from Newberry and Springettsbury to the trolley at George and Country Club, for the same reason
    assert all((a_,b_) in FOOT for a_,b_ in zip(w,w[1:])) and not any(n in bstops for n in w[1:-1]) and w[0] in bstops and w[-1] in bstops,[names[n] for n in w]
    kk=(min(w[0],w[-1]),max(w[0],w[-1])); bus.add(kk); via[kk]=w if w[0]<w[-1] else w[::-1]; print('bus ride added',[names[n] for n in w])
# the west end has one stop for bus and trolley, at Adams and Carlisle: the trolley loops out Market Street and back by Carlisle Avenue and Belvidere, and a bus runs from there down Adams Street and in along Carlisle Avenue. Before, the bus lines just ended at Carlisle Road and at Market and Adams
AC,CC,MA=at(-2927,81,'Adams and Carlisle'),at(-2461,242,'Carlisle Avenue and Carlisle Road'),at(-2850,1006,'Market and Adams')
def ride(net,w):
    assert all((a_,b_) in FOOT for a_,b_ in zip(w,w[1:])),[names[n] for n in w]
    kk=(min(w[0],w[-1]),max(w[0],w[-1])); net.add(kk); via[kk]=w if w[0]<w[-1] else w[::-1]
for e in [e for e in trolley if CC in e or MA in e]: trolley.discard(e)
for e in [e for e in bus if CC in e]: bus.discard(e)
AP,BP=at(-2863,845,'Adams and Philadelphia'),at(-1913,132,'Belvidere and Pennsylvania')
ride(trolley,[AC,AP,MA,at(-2682,992,'Market and Highland'),at(-2022,826,'Market and Dewey'),at(-1891,774,'Market and Richland'),at(-1530,628,'Market and Belvidere')]); ride(trolley,[AC,CC,at(-2214,-79,'Belvidere and Texas'),BP,at(-1633,-271,'Hartley and Pennsylvania')])
ride(bus,[AC,AP,MA]); ride(bus,[AC,CC,at(-2104,403,'Carlisle and Pennsylvania'),BP])
# the trolley's south-west side closes the loop round the south of town: from George and Country Club through York College to Grantley and Jackson, and on by Kings Mill Road, Richland Avenue and Belvidere to Market Street. The stop is at Grantley and Jackson and not a corner further on at Kings Mill and Richland, where only one bus line could reach it
GJ2=at(-707,1522,'Grantley and Jackson')
ride(trolley,[at(616,1765,'George and Country Club'),at(171,1779,'York College'),at(-280,1946,'York College'),at(-618,1716,'Grantley and Springettsbury'),GJ2])
ride(trolley,[GJ2,at(-1211,1894,'Kings Mill and Richland'),at(-1705,1236,'College and Richland'),at(-1767,1081,'Princess and Richland'),at(-1371,921,'Belvidere and Princess'),at(-1432,769,'Belvidere and King'),at(-1495,614,'Market and Belvidere')])
tstops={n for e in trolley for n in e}
bstops={n for e in bus for n in e}|tstops
# the bus lines, laid out as on a board: every blue line runs from one stop to another and touches nothing on the way. No plain corner is on two lines, so lines never meet, fork or cross except at a stop, and what you see leaving a stop is exactly where its buses go. The stops are the ones chosen above; the lines are drawn afresh between stops that are near each other, shortest first, each along roads no other line uses
sg=collections.defaultdict(list)
for x,y,n in edges:
    if n not in ('park walk','corner'): sg[x].append(y); sg[y].append(x)   # a bus may run through the college, as it did, but not through a park
MAXRIDE,CAP=1250,4
SQUARES=3   # how many times, while the ordinary lines go down, a ride that closes a ring of four stops is taken ahead of a shorter one that does not
# a spot can stand for two corners a short way apart, and then some of its walks arrive by way of the other corner: drawn, they share the last stretch into the spot. Two blue lines must never share that stretch, or they read as one line that runs straight past the stop. So each such walk is tagged with the corner it comes in by, and only one line may use each
STUB={}; DR=[(cl[i].get('sx',P[i][0]),cl[i].get('sy',P[i][1])) for i in range(N)]   # where each spot is drawn
for e in foot:
    if e not in geo: continue
    pts=geo[e][1]
    for n in e:
        q=min((pts[0],pts[-1]),key=lambda p:math.hypot(p[0]-DR[n][0],p[1]-DR[n][1]))
        if math.hypot(q[0]-DR[n][0],q[1]-DR[n][1])>60:
            k=next((k for (m,k) in STUB.values() if m==n and math.hypot(k[0]-q[0],k[1]-q[1])<25),(round(q[0]),round(q[1])))
            STUB[(n,e[0] if e[1]==n else e[1])]=(n,k)
print('walks that reach their spot by way of another corner',len(STUB),'shared by two or more',len(STUB)-len(set(STUB.values())))
def lay(stops):
    used=set(); rides={}; deg=collections.Counter(); stubs=set()
    for p in FORCED:   # the lines laid by hand go down first; the rest are fitted round them
        if any(n in stops for n in p[1:-1]) or p[0] not in stops or p[-1] not in stops: return {},collections.Counter()
        k=(min(p[0],p[-1]),max(p[0],p[-1])); rides[k]=p if p[0]<p[-1] else p[::-1]; used.update(p[1:-1]); deg[k[0]]+=1; deg[k[1]]+=1
        for x,y in zip(p,p[1:]):
            for t in ((x,y),(y,x)):
                if t in STUB: stubs.add(STUB[t])
    def reach(a,far=MAXRIDE):   # shortest ways from stop a to other stops, by roads no line has taken, passing no stop
        best={a:0}; pv={a:None}; h=[(0,a)]; out={}
        while h:
            dd,u=heapq.heappop(h)
            if dd>best[u] or dd>far: continue
            if u!=a and u in stops:
                p=[u]
                while pv[p[-1]] is not None: p.append(pv[p[-1]])
                out[u]=(dd,p[::-1]); continue
            for v in sg[u]:
                if v in used: continue
                if STUB.get((u,v)) in stubs or STUB.get((v,u)) in stubs or (pv[u] is not None and (u,v) in STUB and STUB[(u,v)]==STUB.get((u,pv[u]))): continue
                nd=dd+dist(u,v)
                if nd<best.get(v,1e18): best[v]=nd; pv[v]=u; heapq.heappush(h,(nd,v))
        return out
    # the trolley stops and campus gates get their two lines first, and may reach a little further for them: they cannot stop being stops
    # then the junctions: once the direct lines are down, a stop with room takes another line to a stop a little less directly placed, up to five in all, as long as the ride is still three walks or fewer
    sqleft=SQUARES
    for need in (True,False,None):
        while True:
            cand=[]
            for a in sorted(stops):
                cap=CAP+1 if need is None else CAP
                if deg[a]>=cap or (need and not (a in keepers and deg[a]<2)): continue
                for b,(dd,p) in reach(a,1700 if need else MAXRIDE).items():
                    k=(min(a,b),max(a,b))
                    if (not need and b<a) or deg[b]>=cap or k in rides or (a,b) in FOOT or len(p)<3 or len(p)>5 or (need is None and len(p)>4) or dd>(2 if need else 2.6 if need is None else 1.5)*dist(a,b)+150: continue
                    cand.append((dd,k,p if a<b else p[::-1]))
            if not cand: break
            pick=min(cand)
            if need is False and sqleft:   # squares: the board this takes after has more rings of four stops than a grid of shortest rides gives, so a few times a ride that closes one jumps the queue
                g=collections.defaultdict(set)
                for a,b in rides: g[a].add(b); g[b].add(a)
                sq=[c for c in cand if any(g[x]&g[c[1][1]]-{c[1][0]} for x in g[c[1][0]] if x!=c[1][1])]
                if sq and min(sq)!=pick and not any(g[x]&g[pick[1][1]]-{pick[1][0]} for x in g[pick[1][0]] if x!=pick[1][1]): pick=min(sq); sqleft-=1
            dd,k,p=pick; rides[k]=p; used.update(p[1:-1]); deg[k[0]]+=1; deg[k[1]]+=1
            for x,y in zip(p,p[1:]):
                for t in ((x,y),(y,x)):
                    if t in STUB: stubs.add(STUB[t])
    # mending: while two stops with a free road between them are four rides or more apart by bus, the pair furthest apart gets a line of its own, a longer or less direct one than the rules above allow
    while True:
        g=collections.defaultdict(list)
        for a,b in rides: g[a].append(b); g[b].append(a)
        cand=[]
        for a in sorted(stops):
            if deg[a]>=CAP+1: continue
            bd={a:0}; q=[a]
            for u in q:
                for v in g[u]:
                    if v not in bd: bd[v]=bd[u]+1; q.append(v)
            for b,(dd,p) in reach(a,1600).items():
                k=(min(a,b),max(a,b))
                if b<a or deg[b]>=CAP+1 or k in rides or (a,b) in FOOT or len(p)<3 or len(p)>5 or bd.get(b,99)<4: continue
                cand.append((-bd.get(b,99),dd,k,p))
        if not cand: break
        _,dd,k,p=min(cand); rides[k]=p; used.update(p[1:-1]); deg[k[0]]+=1; deg[k[1]]+=1
        for x,y in zip(p,p[1:]):
            for t in ((x,y),(y,x)):
                if t in STUB: stubs.add(STUB[t])
    return rides,deg
# things the laid-out lines did not give, put in by hand. A King Street bus from Duke Street to Pershing Avenue and on over the creek: downtown east of the creek had one way west by bus, through Continental Square and Central Market, and took three rides to cross water a few blocks off. And a stop at College and Hartley, so the bank by Bantz Park has a stop at all
_bm=near(48,915,'Boundary Avenue','Maple Street')
FORCED=[[at(227,104,'Duke and King'),at(63,169,'George and King'),at(-108,237,'Beaver and King'),at(-273,302,'King and Pershing')],
        [at(-273,302,'King and Pershing'),at(-532,407,'King and Newberry'),at(-596,251,'Market and Newberry'),at(-799,333,'Market and Penn')],
        [at(-885,904,'College and Hartley'),at(-613,793,'College and Penn'),at(-476,1120,'Kings Mill and Penn')],   # the Penn Street bridge, for the bank by Bantz Park
        [at(-149,607,'College and Pershing'),at(-83,769,'Kings Mill and Pershing'),_bm],[_bm,at(358,892,'George and Boundary')]]   # and a way into town from the south: College and Pershing, past Penn Park to Boundary and Maple, and one long block on to George Street, the only ride on the board of a single walk   # and on over the King Street bridge to Market and Penn, so the first line leads somewhere
assert all((a_,b_) in FOOT for p in FORCED for a_,b_ in zip(p,p[1:]))
HAND={at(-885,904,'College and Hartley')}|{n for p in FORCED for n in (p[0],p[-1])}; keepers|=HAND; bstops|=HAND; bstops-={n for p in FORCED for n in p[1:-1]}
bstops-={n for n in list(bstops) if n not in keepers and any((n,h) in FOOT for h in HAND)}   # no stop next door to one put in by hand
while True:
    rides,deg=lay(bstops)
    weak=[b for b in bstops if deg[b]<2 and b not in keepers]
    if not weak: break
    b=min(weak,key=lambda n:(deg[n],n)); bstops.discard(b); print('no longer a bus stop, fewer than two lines could reach it:',names[b])
# shorter hops: a bus ride should take you two or three spots along, not four or five. So more stops go in, each at a plain corner two walks from the stops around it (never next door to one: a ride is still at least two walks), most useful first, for as long as every stop keeps its two lines. A ride of four walks gets a stop in its middle
def hops(a,lim=2):
    dd={a:0}; q=[a]
    for u in q:
        if dd[u]<lim:
            for v in sg[u]:
                if v not in dd: dd[v]=dd[u]+1; q.append(v)
    return dd
MORE=int(os.environ.get('MORE','62')); no=set()
while len(bstops)<MORE:
    mid=[p[2] for p in rides.values() if len(p)==5 and p[2] not in no and not any((p[2],b) in FOOT for b in bstops)]
    cands=mid or [n for n in sg if n not in bstops and n not in no and not any((n,b) in FOOT for b in bstops)]
    if not cands: break
    n=cands[0] if mid else max(cands,key=lambda n:(sum(1 for b in hops(n) if b in bstops),-n))
    r2,d2=lay(bstops|{n})
    if all(d2[b]>=2 for b in bstops|{n}) and len(comps(bstops|{n},set(r2)))==1: bstops.add(n); rides,deg=r2,d2; print('bus stop added',names[n],'lines',d2[n])
    else: no.add(n)
# junctions: stops are nudged, added and taken away for as long as that leaves more of them with three lines or four. A stop one corner over often sits where four roads meet and its lines no longer get in each other's way. Trolley stops and campus gates stay where they are, every stop keeps two lines, the lines stay in one piece, and nowhere ends up more than two walks from a bus
import random
fg=collections.defaultdict(list)
for x,y in foot: fg[x].append(y); fg[y].append(x)
def covered(st):
    dd={b:0 for b in st}; q=list(st)
    for u in q:
        for v in fg[u]:
            if v not in dd: dd[v]=dd[u]+1; q.append(v)
    return max(dd.values())<=2 and len(dd)==len(P)
def stretched(st,r):   # pairs of stops under 900 m apart that are five bus rides or more from each other: the network is in one piece, but only just
    g=collections.defaultdict(list)
    for a,b in r: g[a].append(b); g[b].append(a)
    bad=0
    for a in st:
        dd={a:0}; q=[a]
        for u in q:
            for v in g[u]:
                if v not in dd: dd[v]=dd[u]+1; q.append(v)
        bad+=sum(1 for b in st if b>a and dist(a,b)<900 and dd.get(b,99)>=5)
    return bad
def worth(st):
    r,d=lay(st)
    if any(d[b]<2 for b in st) or len(comps(st,set(r)))!=1 or not covered(st): return None
    return (sum(min(d[b],4)-2 for b in st)+0.1*len(r)-5*stretched(st,r),r,d)
rng=random.Random(int(os.environ.get('SEED','4'))); cur=worth(bstops)
# the stops picked along the streets do not always make lines that can be laid (a stop left with one line, a corner too far from any stop). Then they are mended first: one stop added or dropped at a time, whichever leaves the least wrong, until nothing is
def _bad(st):
    r,d=lay(st); dd={b:0 for b in st}; q=list(st)
    for u in q:
        for v in fg[u]:
            if v not in dd: dd[v]=dd[u]+1; q.append(v)
    return sum(2-d[b] for b in st if d[b]<2)+5*(len(comps(st,set(r)))-1)+sum(1 for v in dd.values() if v>2)+(len(P)-len(dd))
for _ in range(40):
    if cur: break
    b0=_bad(bstops); best=min([bstops|{n} for n in sorted(sg) if n not in bstops and not any((n,o) in FOOT for o in bstops)]+[bstops-{b} for b in sorted(bstops) if b not in keepers]+[(bstops-{b})|{n} for b in sorted(bstops) if b not in keepers for n in sorted(sg[b]) if n not in bstops and not any((n,o) in FOOT for o in bstops-{b})],key=_bad)
    if _bad(best)>=b0:   # no single change helps: try two at once, round the stops still short of a line
        _d0=lay(bstops)[1]; low=[b for b in sorted(bstops) if _d0[b]<2]; near=sorted({n for b in low for n in sg if dist(n,b)<900 and n not in bstops}); drop=sorted({o for b in low for o in bstops if o not in keepers and 0<dist(o,b)<900})
        ok=lambda st:not any((x,y) in FOOT for x in st for y in st if x<y and (x not in bstops or y not in bstops))
        two=[bstops|{x,y} for x,y in itertools.combinations(near,2)]+[(bstops-{o})|{x} for o in drop for x in near]+[bstops-{o,p} for o,p in itertools.combinations(drop,2)]
        two=[st for st in two if ok(st)]; best=min(two,key=_bad) if two else bstops; print('two changes at once round',[names[b] for b in low],'tried',len(two))
        if _bad(best)>=b0: raise SystemExit('the bus lines cannot be laid')
    bstops=best; cur=worth(bstops); print('stops mended before the sweeps, still wrong:',_bad(bstops))
assert cur
for sweep in range(int(os.environ.get('SWEEPS','3'))):
    moved=0
    for b in rng.sample(sorted(bstops),len(bstops)):
        if b in keepers or b not in bstops: continue
        tries=[(bstops-{b})|{n} for n in sg[b] if n not in bstops and not any((n,o) in FOOT for o in bstops-{b})]+[bstops-{b}]
        best=None
        for st in tries:
            w=worth(st)
            if w and w[0]>cur[0]+1e-9 and (best is None or w[0]>best[0][0]): best=(w,st)
        if best: cur,bstops=best; moved+=1
    for n in rng.sample(sorted(sg),len(sg)):
        if len(bstops)>=MORE+2 or n in bstops or any((n,o) in FOOT for o in bstops): continue
        w=worth(bstops|{n})
        if w and w[0]>cur[0]+1e-9: cur=w; bstops=bstops|{n}; moved+=1
    print('junction sweep',sweep,'changes',moved,'score',round(cur[0],1),'stops',len(bstops))
    if not moved: break
_,rides,deg=cur
bus=set(rides); bvia=dict(rides)
print('walks per bus ride',sorted(collections.Counter(len(p)-1 for p in rides.values()).items()))
print('bus lines laid',len(bus),'stops',len(bstops),'rides per stop',sorted(collections.Counter(deg[b] for b in bstops).items()),'ends',[names[b] for b in bstops if deg[b]<2])
print('longest bus rides',sorted(round(plen(bvia[e])) for e in bus)[-5:])
print('bus parts after the last pass',[len(c) for c in comps({n for e in bus for n in e},bus)],'furthest corner from a bus',max(fsteps(i) for i in range(len(P))),'walks')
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
# only a handful of landings, and each row has to be worth a dark move: the next landing is a long way down the creek and at least four moves off by land, so the boat is never matched by one bus ride or a short walk. Of all the ways to pick them, the one whose shortest row is longest wins
arc=[0]
for p,q in zip(creek,creek[1:]): arc.append(arc[-1]+math.hypot(q[0]-p[0],q[1]-p[1]))
at_={i:arc[nearest_on(P[i])[1]] for i in land}
lg=collections.defaultdict(set)
for x,y in list(foot)+list(bus)+list(trolley): lg[x].add(y); lg[y].add(x)
def moves_(a):
    dd={a:0}; q=[a]
    for u in q:
        for v in lg[u]:
            if v not in dd: dd[v]=dd[u]+1; q.append(v)
    return dd
LM={i:moves_(i) for i in land}
best=None
for need,row in ((4,800),(3,800),(4,500),(3,500)):   # four landings, three long rows (with five the rows came out half as long). Long rows come first: 800 m or more and four moves off by land if the lines allow it, then three moves, then shorter rows
    for c in itertools.combinations(land,4):
        gaps=[at_[b]-at_[a] for a,b in zip(c,c[1:])]; mv=[LM[a][b] for a,b in zip(c,c[1:])]
        if min(mv)<need or min(gaps)<row: continue
        k=(4,min(gaps),at_[c[-1]]-at_[c[0]])
        if best is None or k>best[0]: best=(k,c)
    if best: break
assert best,'no set of landings is far enough apart'
land=list(best[1]); boat=set(); print('landings',[(names[i],round(at_[i])) for i in land],'moves by land between them',[LM[a][b] for a,b in zip(land,land[1:])])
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
# colour under the board: parks, woods, cemeteries, ponds, campuses, the hospital and the fairgrounds as their real shapes, and each borough or township as a filled shape
def cut(poly,b):
    # Sutherland-Hodgman: the part of a closed shape inside box b
    for ax,lim,sg in ((0,b[0],1),(0,b[2],-1),(1,b[1],1),(1,b[3],-1)):
        res=[]; ins=lambda p:(p[ax]-lim)*sg>=0
        for i in range(len(poly)):
            p,q=poly[i-1],poly[i]
            if ins(p)!=ins(q):
                t=(lim-p[ax])/(q[ax]-p[ax]); res.append((p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])))
            if ins(q): res.append(q)
        poly=res
        if len(poly)<3: return []
    return poly
def loop(p,tol):
    # simplify a closed shape (no repeated end point): split it at the corner farthest from the first, since simp needs two different ends
    k=max(range(len(p)),key=lambda i:math.hypot(p[i][0]-p[0][0],p[i][1]-p[0][1]))
    return simp(p[:k+1],tol)[:-1]+simp(p[k:]+p[:1],tol)[:-1]
area=lambda p:abs(sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p))))/2
def kind(t):
    if t.get('name')=='York Expo Center': return 'fair'
    if t.get('natural')=='water': return 'water'
    if t.get('natural')=='wood' or t.get('landuse')=='forest': return 'wood'
    if t.get('landuse')=='cemetery': return 'grave'
    if t.get('leisure') in ('park','golf_course','garden','nature_reserve','recreation_ground','stadium') or t.get('landuse')=='recreation_ground': return 'park'
    if t.get('amenity') in ('college','university'): return 'campus'
    if t.get('amenity')=='hospital': return 'hospital'
ORDER=['campus','hospital','fair','grave','park','wood','water']
lands=[]
for e in json.load(open(DATA('land.json')))['elements']:
    k=kind(e.get('tags',{}))
    if not k: continue
    for r in rings(e):
        p=cut(r[:-1],big)
        if len(p)>2 and area(p)>(600 if k=='water' else 2500): lands.append([ORDER.index(k),flat(loop(p,4))])
lands.sort(key=lambda l:l[0])
far=(big[0]-2500,big[1]-2500,big[2]+2500,big[3]+2500); fills=[]
for ti,e in enumerate(x for x in els if x['type']=='relation'):
    for r in rings(e):
        p=cut(r[:-1],far)
        if len(p)>2: fills.append((area(r),ti,flat(loop(p,10))))
for t in towns: t['fill']=[]
for a_,ti,f in sorted(fills,reverse=True): towns[ti]['fill'].append(f)
out={'box':list(big),'nodes':[[round(cl[i].get('sx',P[i][0])),round(cl[i].get('sy',P[i][1])),names[i]] for i in range(N)],'place':{str(i):k for k,i in lmn.items()},
 'foot':foot,'geo':[[round(v) for p in simp(geo[e][1],5) for v in p] if e in geo else [] for e in foot],'bus':sorted(bus),'trolley':sorted(trolley),'via':{k:[(bvia if k=='bus' else via).get(e,list(e)) for e in sorted(net)] for k,net in (('bus',bus),('trolley',trolley))},'creek':sorted(boat),'landings':land,
 'streets':streets,'water':[flat(simp(r,4)) for r in clip(creek)],'rail':[flat(simp(r,6)) for pts in rail for r in clip(pts)],'towns':towns,'land':lands,'kinds':ORDER}
s='// York street geometry: (c) OpenStreetMap contributors, ODbL. Built by a script from an Overpass extract; coordinates are metres east and south of Continental Square.\nconst RoseMap = '+json.dumps(out,separators=(',',':'))+';\nif (typeof module !== "undefined") module.exports = RoseMap;\n'
open(OUT,'w').write(s); print('map.js',len(s)//1024,'KB','towns',[(t['name'],len(t['fill'])) for t in towns],'land',collections.Counter(ORDER[l[0]] for l in lands))
print('LANDINGS',[(names[i],round(nearest_on(P[i])[0])) for i in land])
print('creek pts',len(creek),'span',round(min(p[0] for p in creek)),round(max(p[0] for p in creek)),round(min(p[1] for p in creek)),round(max(p[1] for p in creek)))

