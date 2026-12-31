import numpy as np,subprocess
from anal import lire,haut
from scipy.signal import butter,sosfilt
SR=48000; CH={'ouverte':('susvib','v2',{57:'A2',60:'C3',63:'Ds3',65:'F3',67:'G3',70:'As3',74:'D4',77:'F4'}),'sourdine':('harmonM-sus','v3',{58:'As2',60:'C3',63:'Ds3',68:'Gs3',70:'As3',74:'D4',77:'F4'})}
for nom,(a,v,N) in CH.items():
    for m,n in N.items():
        x=lire(f'src/Sum_SHTrumpet_{a}_{n}_{v}_rr1.wav',SR); e=np.abs(x); i=np.argmax(e>.05*e.max()); x=x[max(0,i-int(.006*SR)):]; x=sosfilt(butter(2,110,'high',fs=SR,output='sos'),x)
        d=haut(x[int(.2*SR):int(.9*SR)],SR,m)-m; q=np.arange(0,len(x)-1,2**(-d/12)); x=np.interp(q,np.arange(len(x)),x)
        env=np.sqrt(np.convolve(x**2,np.ones(2400)/2400,'same')); fin=np.where(env>.18*env[:SR*2].max())[0][-1]; x=x[:min(fin,int(4.6*SR))]; fort=np.sqrt(np.convolve(x**2,np.ones(960)/960,'same')); j=max(0,np.argmax(fort>.42*np.median(fort[int(.3*SR):int(1.2*SR)]))-int(.012*SR)); x=x[j:]; r=int(.008*SR); x[:r]*=np.linspace(0,1,r); env=env[j:]; k=int(.35*SR); x[-k:]*=np.linspace(1,0,k)**1.4
        x/=np.sqrt((x[int(.1*SR):int(1.5*SR)]**2).mean()); x*=10**(-19/20); c=np.abs(x).max(); 
        if c>.95: x=np.tanh(x/.95)*.95
        open('t.f32','wb').write(x.astype('f4').tobytes()); f=f'sorties/{nom}-{m}.mp3'; subprocess.run(f'ffmpeg -v error -y -f f32le -ar {SR} -ac 1 -i t.f32 -c:a libmp3lame -b:a 80k {f}',shell=True,check=True)
        y=lire(f); j=np.argmax(np.abs(y)>.05*np.abs(y).max()); print(f, f'{len(x)/SR:.1f}s crête {c:.2f} attaque {1000*np.argmax(env>.6*env[:SR].max())/SR:.0f} ms, silence encodé {1000*j/SR:.0f} ms, justesse {100*(haut(y[int(.3*SR):int(1*SR)],SR,m)-m):+.0f}c')
