# les prises de trompette : jouées doucement et sans vibrato, plus une série avec la sourdine Harmon. Le vibrato, l'attaque et les liaisons sont faits par src/musique/voix.js
import sys,os,numpy as np,subprocess
from anal import lire,haut
from scipy.signal import butter,sosfilt,sosfiltfilt
SR=48000; ici=os.path.dirname(os.path.abspath(__file__))
SERIES={'douce':('essais/sus/Sum_SHTrumpet_sus_{}_v1_rr1.wav',{53:'F2',57:'A2',60:'C3',63:'Ds3',67:'G3',70:'As3',74:'D4',77:'F4',81:'A4'}),
 'claire':('essais/sus/Sum_SHTrumpet_sus_{}_v3_rr1.wav',{57:'A2',60:'C3',63:'Ds3',67:'G3',70:'As3',74:'D4',77:'F4'}),
 'cuivree':('essais/r/ms-{}.wav',{m:m for m in(57,60,63,67,70,74,77)}),
 'ronde':('essais/tj/package/{}.mp3',{57:'A3',58:'As3',63:'Ds4',65:'F4',67:'G4',74:'D5',77:'F5'}),
 'sourdine':('src/Sum_SHTrumpet_harmonM-sus_{}_v3_rr1.wav',{58:'As2',60:'C3',63:'Ds3',68:'Gs3',70:'As3',74:'D4',77:'F4'})}
for nom in sys.argv[1:] or ('douce','sourdine'):
    f,N=SERIES[nom]
    for m,n in N.items():
        x=lire(f'{ici}/{f.format(n)}',SR); x=sosfilt(butter(2,100,'high',fs=SR,output='sos'),x); fond=np.sqrt((x[-int(.15*SR):]**2).mean())
        e=np.sqrt(np.convolve(x**2,np.ones(1440)/1440,'same')); med=np.median(e[int(.5*SR):int(2*SR)]); j=max(0,np.argmax(e>.35*med)-int(.01*SR)); x=x[j:]; e=e[j:]
        d=haut(x[int(.2*SR):int(1.2*SR)],SR,m)-m; fin=min(int(6.5*SR),np.where(e>.3*med)[0][-1]); x=x[:fin]; e=e[:fin]
        # la force est aplanie en douceur : c'est le jeu qui fait les nuances
        lent=np.maximum(sosfiltfilt(butter(1,1.6,'low',fs=SR,output='sos'),np.pad(e,SR,'edge'))[SR:-SR],.35*med); x=x*(med/lent)**.85
        q=np.arange(0,len(x)-1,2**(-d/12)); x=np.interp(q,np.arange(len(x)),x); k=int(.5*SR); x[-k:]*=np.linspace(1,0,k)**1.3; r=int(.004*SR); x[:r]*=np.linspace(0,1,r)
        x*=10**(-19/20)/np.sqrt((x[int(.2*SR):int(1.5*SR)]**2).mean()); c=np.abs(x).max()
        if c>.95: x=np.tanh(x/.95)*.95
        open('t.f32','wb').write(x.astype('f4').tobytes()); os.makedirs('sorties',exist_ok=True); subprocess.run(f'ffmpeg -v error -y -f f32le -ar {SR} -ac 1 -i t.f32 -ar 44100 -c:a libmp3lame -b:a 72k sorties/{nom}-{m}.mp3',shell=True,check=True); print(nom,m,f'{len(x)/SR:.1f}s crête {c:.2f} souffle {20*np.log10(fond/med+1e-9):.0f} dB')
