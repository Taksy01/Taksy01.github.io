# une grille de standard en sol mineur (la mineur pour la trompette) : 32 mesures de contrebasse et de batterie, mixées en une piste qui boucle sans couture
import numpy as np, subprocess, glob, re, random
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
from anal import lire,haut,midi
SR=48000; random.seed(4); rg=np.random.default_rng(4); BPM=112; T=60/BPM; SW=.66; MES=32; L=int(round(MES*4*T*SR)); piste={k:np.zeros((2*L,2)) for k in('basse','ride','charley','caisse','stick')}
def st(f):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout; return np.frombuffer(b,'f4').reshape(-1,2).astype(float)
def deb(x,s=.06): e=np.abs(x if x.ndim==1 else x.mean(1)); i=np.argmax(e>s*e.max()); return x[max(0,i-int(.004*SR)):]
db=lambda d:10**(d/20)
def poser(p,x,t,g):                         # t en temps depuis le début ; tout ce qui dépasse la boucle revient au début
    i=int(round(t*T*SR))%L; x=x*g; n=min(len(x),L); piste[p][i:i+n]+=x[:n]
def filtre(x,*a): return sosfilt(butter(*a[:2],a[2],fs=SR,output='sos'),x,axis=0)
# --- contrebasse
B=[]
for f in sorted(glob.glob('src/BKC*')):
    m=midi(f); v=int(re.search(r'_v(\d)',f)[1])
    if v==1 and m in(28,30,31,34,36,40): continue
    x=deb(lire(f)); d=haut(x[int(.12*SR):int(.6*SR)],SR,m)-m; x=sosfilt(butter(3,3200,'low',fs=SR,output='sos'),sosfilt(butter(2,34,'high',fs=SR,output='sos'),x)); x/=np.sqrt((x[:int(.45*SR)]**2).mean()); B.append((m,d,x))
def basse(n,dur):
    k=min(abs(m-n) for m,_,_ in B); m,d,x=random.choice([b for b in B if abs(b[0]-n)==k]); r=2**((n-m-d)/12); q=np.arange(0,len(x)-1,r); y=np.interp(q,np.arange(len(x)),x); n_=min(len(y),int(dur*T*SR)); y=y[:n_].copy(); r_=int(.05*SR); y[-r_:]*=np.linspace(1,0,r_)**1.5; return np.stack([y,y],1)
# do m7, fa 7, si bémol maj7, mi bémol maj7, la m7 quinte bémol, ré 7, sol m7
A=[[36,38,39,40],[41,39,38,36],[34,38,41,40],[39,43,46,44],[45,43,39,37],[38,42,45,44],[43,41,38,41],[43,41,39,37],
   [36,39,43,42],[41,45,48,47],[46,45,43,41],[39,38,36,34],[33,36,39,37],[38,42,45,44],[43,46,50,46],[43,38,41,46],
   [45,48,45,39],[38,45,42,44],[43,46,45,43],[43,41,39,37],[36,38,39,40],[41,43,45,47],[46,43,41,40],[39,43,46,44],
   [45,43,39,37],[38,42,45,44],[43,38,42,37],[41,36,40,35],[39,43,46,39],[38,42,45,44],[43,46,50,46],[43,41,39,37]]
for b,l in enumerate(A):
    for k,n in enumerate(l):
        t=b*4+k; g=1.0 if k in(0,2) else .9; poser('basse',basse(n,1.02),t-.012+rg.normal(0,.006),g*rg.uniform(.92,1.05))
        if (b,k) in {(3,3),(7,1),(11,3),(14,1),(19,3),(22,2)}: poser('basse',basse(l[k],.3),t+SW,.55)          # une note rappelée en l'air
# --- batterie : oh = au-dessus des cymbales, room = la salle
S={}
def jeu(p,nom,mics,t,g):
    if nom not in S:
        x=[st(f'src/{m}_{nom}.flac')*gm for m,gm in mics]; n=max(map(len,x)); y=sum(np.pad(a,((0,n-len(a)),(0,0))) for a in x); y=filtre(y,2,180 if p!='caisse' else 35,'high'); S[nom]=y/np.sqrt((y[:int(.09*SR)]**2).mean())
    poser(p,S[nom],t,g)
rr=0; OH=[('oh',1.),('room',.7)]
for b in range(MES):
    for k in range(4):
        t=b*4+k; h=rg.normal(0,.007); rr=(rr+1)%4; fort=k in(1,3); jeu('ride',f'ride_ride_vl{2 if fort else (2 if rg.random()<.35 else 1)}_rr{rr+1}',OH,t+h,(1. if fort else .74)*rg.uniform(.92,1.06))
        if fort and rg.random()<.93 or (not fort and rg.random()<.06): rr=(rr+1)%4; jeu('ride',f'ride_ride_vl1_rr{rr+1}',OH,t+SW+rg.normal(0,.008),rg.uniform(.42,.58))
        if fort: jeu('charley',f'hh_pedal_vl2_rr{b%4+1}',[('mid',.5),('oh',1.)],t+rg.normal(0,.004),rg.uniform(.85,1.))
        jeu('caisse',f'kick_snoff_vl1_rr{(b+k)%4+1}',OH,t+rg.normal(0,.004),rg.uniform(.7,.9))
    for t,v in {3:[(3+SW,5)],7:[(1+SW,4),(3,6)],11:[(2+SW,5),(3+SW,7)],15:[(3+SW,5)],17:[(1+SW,4)],19:[(3,6)],23:[(1+SW,5),(3+SW,6)],27:[(3,5)],31:[(1+SW,5),(2+SW,6),(3+SW,8)]}.get(b,[]): jeu('stick',f'snare_crossstick_vl{v}',OH,b*4+t,.45+.08*v)
rms=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-12)
mix=np.zeros((L,2)); NIV={'basse':-17,'ride':-27,'charley':-34,'caisse':-31,'stick':-31}      # niveau d'un coup, en décibels
for k,x in piste.items():
    y=(x[:L]+x[L:])*db(NIV[k]); print(k,'moyenne',round(rms(y),1),'crête',round(20*np.log10(np.abs(y).max()),1)); mix+=y
# un petit club : réverbération courte et sombre, en boucle elle aussi
n=int(.9*SR); ri=rg.normal(size=(n,2))*np.exp(-np.arange(n)/SR/.16)[:,None]; ri=filtre(filtre(ri,2,2600,'low'),2,220,'high'); ri/=np.sqrt((ri**2).sum(0))
d=np.vstack([mix,mix]); mouille=np.stack([fftconvolve(d[:,c],ri[:,c])[L:2*L] for c in(0,1)],1); mix=mix+mouille*.10
mix=np.tanh(mix*db(1.5)/.9)*.9; print('mix',round(rms(mix),1),'crête',round(np.abs(mix).max(),2),'durée',L/SR)
# avant et après la boucle, sa propre suite : l'encodage peut décaler sans qu'on entende la couture
M=int(.5*SR); out=np.vstack([mix[-M:],mix,mix[:M]]); open('groupe.f32','wb').write(out.astype('f4').tobytes())
subprocess.run('ffmpeg -v error -y -f f32le -ar 48000 -ac 2 -i groupe.f32 -c:a libmp3lame -b:a 104k groupe.mp3',shell=True,check=True); print('boucle',.5,.5+L/SR)
