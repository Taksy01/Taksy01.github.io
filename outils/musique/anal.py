import glob,numpy as np,subprocess,re
from scipy.signal import fftconvolve
def lire(f,sr=48000):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout; return np.frombuffer(b,'f4').astype(float)
def haut(x,sr,att):      # hauteur autour de la note attendue, par autocorrélation
    x=x-x.mean(); n=len(x); a=fftconvolve(x,x[::-1])[n-1:]; f0=440*2**((att-69)/12); lo,hi=int(sr/f0/1.09),int(sr/f0*1.09)+2; k=lo+np.argmax(a[lo:hi]); y0,y1,y2=a[k-1:k+2]; p=k+.5*(y0-y2)/(y0-2*y1+y2); return 69+12*np.log2(sr/p/440)
N={'C':0,'Cs':1,'D':2,'Ds':3,'E':4,'F':5,'Fs':6,'G':7,'Gs':8,'A':9,'As':10,'B':11}
def midi(s): m=re.search(r'_([A-G]s?)(\d)_v',s); return 24+12*int(m[2])+N[m[1]]
if __name__=='__main__':
    for f in sorted(glob.glob('src/Sum*'))+sorted(glob.glob('src/BKC*rr1*')):
        x=lire(f); m=midi(f); e=np.abs(x); i=np.argmax(e>.1*e.max()); s=x[i+int(.15*48000):i+int(.75*48000)]
        rms=lambda a:20*np.log10(np.sqrt((a**2).mean())+1e-9); print(f"{f[4:]:46s} {m} {100*(haut(s,48000,m)-m):+6.0f}c  début {i/48000:.3f}s durée {len(x)/48000:.1f} rms {rms(s):.0f}")
