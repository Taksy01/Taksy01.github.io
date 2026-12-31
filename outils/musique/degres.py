# les sept accords de la gamme de do majeur (écrits pour trompette, ils sonnent un ton plus bas, comme la partition), au même piano que le groupe
import numpy as np, subprocess, glob, re
from scipy.signal import butter,sosfilt
from anal import lire,haut
SR=48000; PN={}
def deb(x,s=.03): e=np.abs(x); i=np.argmax(e>s*e.max()); return x[max(0,i-int(.004*SR)):]
for f in sorted(glob.glob('src/P2_0*.wav')):
    m=21+2*int(re.search(r'_0(\d+)',f)[1]); x=deb(lire(f)); d=haut(x[int(.1*SR):int(.8*SR)],SR,m)-m
    if abs(d)>1: print('écartée',f,m,d); continue
    x=sosfilt(butter(2,45,'high',fs=SR,output='sos'),x); PN[m]=(d,x/np.sqrt((x[:int(.35*SR)]**2).mean()))
print({m:(round(float(d),2),round(len(x)/SR,1)) for m,(d,x) in PN.items()})
D=3.4
def touche(n):
    m=min(PN,key=lambda a:abs(a-n)); d,x=PN[m]; q=np.arange(0,len(x)-1,2**((n-m-d)/12))[:int(D*SR)]; y=np.interp(q,np.arange(len(x)),x); r=int(1.1*SR); y[-r:]*=np.linspace(1,0,r)**1.8; y=np.pad(y,(0,int(D*SR)-len(y))); g=.5+.16*(n-58)/14; return np.stack([y*(1-g)**.5,y*g**.5],1)*1.4
V={1:(48,59,64,67),2:(50,60,65,69),3:(52,62,67,71),4:(53,60,64,69),5:(43,59,62,65),6:(45,60,64,67),7:(47,57,62,65)}
for k,v in V.items():
    x=np.zeros((int((D+.1)*SR),2))
    for i,n in enumerate(v): y=touche(n-2); a=int((.004+.009*i)*SR); x[a:a+len(y)]+=y*(.8 if i==0 else 1.05 if i==len(v)-1 else .85)
    x*=.105/np.sqrt((x[:int(.6*SR)]**2).mean()); print(k,'crête',round(float(np.abs(x).max()),2),'à 2,5 s',round(20*np.log10(np.sqrt((x[int(2.4*SR):int(2.6*SR)]**2).mean())/.105),1))
    subprocess.run(f'ffmpeg -v error -y -f f32le -ar 48000 -ac 2 -i - -c:a libmp3lame -b:a 96k /home/claude/src/public/musique/degre-{k}.mp3',shell=True,check=True,input=x.astype('f4').tobytes())
