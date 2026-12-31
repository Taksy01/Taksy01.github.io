# la trompette : université de l'Iowa, une prise par demi-ton, jouée à force moyenne et sans vibrato. On coupe le silence, on règle le volume, rien d'autre.
import os,numpy as np,subprocess
from anal import lire,haut
SR=48000; ici=os.path.dirname(os.path.abspath(__file__))+'/vraies/iowa/'; N=['C','Cs','D','Ds','E','F','Fs','G','Gs','A','As','B']; os.makedirs('sorties',exist_ok=True)
def oreille(x):          # la force telle qu'on l'entend : l'oreille est plus sensible dans l'aigu (pondération A)
    F=np.fft.rfft(x); f=np.maximum(np.fft.rfftfreq(len(x),1/SR),1); A=12194**2*f**4/((f**2+20.6**2)*np.sqrt((f**2+107.7**2)*(f**2+737.9**2))*(f**2+12194**2)); return np.sqrt((np.fft.irfft(F*A,len(x))**2).mean())
for m in range(55,80):
    s={55:56,60:61,63:64}.get(m,m); x=lire(f'{ici}mf-{N[s%12]}{s//12-1}.wav',SR); e=np.sqrt(np.convolve(x**2,np.ones(480)/480,'same')); med=np.median(e[int(.5*SR):int(2*SR)])
    i=max(np.argmax(e>.1*med),np.argmax(e>.7*med)-int(.035*SR)); x=x[max(0,i):]                                          # les montées lentes sont raccourcies : la note répond tout de suite
    if s!=m: x=np.interp(np.arange(0,len(x)-1,2**((m-s)/12)),np.arange(len(x)),x)
    x=x[:int(4.2*SR)].copy(); k=int(.6*SR); x[-k:]*=np.linspace(1,0,k)**1.3; r=int(.03*SR); x[:r]*=np.sin(np.linspace(0,np.pi/2,r))**2; x*=.10/oreille(x[int(.3*SR):int(2*SR)])
    e=np.sqrt(np.convolve(x**2,np.ones(480)/480,'same')); print(m,f'{len(x)/SR:.1f}s coup au début {20*np.log10(e[:int(.15*SR)].max()/np.median(e[int(.5*SR):int(2*SR)])):+.1f} dB, crête {np.abs(x).max():.2f}, {100*(haut(x[14400:57600],SR,m)-m):+.0f}c')
    open('t.f32','wb').write(x.astype('f4').tobytes()); subprocess.run(f'ffmpeg -v error -y -f f32le -ar {SR} -ac 1 -i t.f32 -ar 44100 -c:a libmp3lame -b:a 96k sorties/trompette-{m}.mp3',shell=True,check=True)
