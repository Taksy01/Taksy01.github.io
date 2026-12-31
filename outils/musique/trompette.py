# la trompette : université de l'Iowa, une prise par demi-ton, jouée sans vibrato. On coupe le silence, on égalise la force, rien d'autre.
import os,numpy as np,subprocess
from anal import lire,haut
SR=48000; ici=os.path.dirname(os.path.abspath(__file__))+'/vraies/iowa/'; N=['C','Cs','D','Ds','E','F','Fs','G','Gs','A','As','B']; f=lambda d,m:f'{ici}{d}-{N[m%12]}{m//12-1}.wav'
os.makedirs('sorties',exist_ok=True)
def prise(d,m):
    x=lire(f(d,m),SR); e=np.sqrt(np.convolve(x**2,np.ones(480)/480,'same')); med=np.median(e[int(.5*SR):int(2*SR)]); i=np.argmax(e>.1*med); j=np.argmax(e>.7*med); return x[max(0,i-int(.004*SR)):],(j-i)/SR,med
for m in range(55,80):
    s={55:56,60:61,63:64}.get(m,m); c=[(prise(d,s),d) for d in('mf','ff')]; (x,att,med),d=c[0] if c[0][0][1]<.045 else min(c,key=lambda t:t[0][1])      # celle dont l'attaque est franche
    if s!=m: x=np.interp(np.arange(0,len(x)-1,2**((m-s)/12)),np.arange(len(x)),x)
    x=x[:int(4.2*SR)].copy(); k=int(.45*SR); x[-k:]*=np.linspace(1,0,k)**1.3; r=int(.002*SR); x[:r]*=np.linspace(0,1,r); x*=.16/med; print(m,d,f'{len(x)/SR:.1f}s attaque {att*1000:.0f}ms crête {np.abs(x).max():.2f} {100*(haut(x[14400:57600],SR,m)-m):+.0f}c')
    open('t.f32','wb').write(x.astype('f4').tobytes()); subprocess.run(f'ffmpeg -v error -y -f f32le -ar {SR} -ac 1 -i t.f32 -ar 44100 -c:a libmp3lame -b:a 96k sorties/trompette-{m}.mp3',shell=True,check=True)
