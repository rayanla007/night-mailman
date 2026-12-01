# ambience + sfx bed for POV tests: cabin hum, per-second timer beeps, whoosh, stinger
import sys, numpy as np, wave
dur=float(sys.argv[2]); out=sys.argv[1]; ev=[a.split(':') for a in sys.argv[3:]]
sr=44100; n=int(dur*sr); t=np.arange(n)/sr; rng=np.random.default_rng(3)
noise=rng.standard_normal(n); b=np.cumsum(noise); b-=np.convolve(b,np.ones(2000)/2000,'same'); hum=b/np.abs(b).max()*0.18
hum+=0.05*np.sin(2*np.pi*118*t)+0.03*np.sin(2*np.pi*236*t)
y=hum.copy()
def place(sig,at):
    i=int(at*sr); j=min(n,i+len(sig)); y[i:j]+=sig[:j-i]
for kind,*a in ev:
    at=float(a[0])
    if kind=='beeps':
        end=float(a[1])
        k=at
        while k<end:
            bt=np.arange(int(0.09*sr))/sr; place(0.22*np.sin(2*np.pi*1850*bt)*np.exp(-bt*25),k); k+=1
    elif kind=='whoosh':
        L=int(0.5*sr); w=rng.standard_normal(L); env=np.sin(np.linspace(0,np.pi,L))**2; w=np.convolve(w,np.ones(12)/12,'same'); place(0.5*w*env,at)
    elif kind=='hit':
        L=int(1.2*sr); bt=np.arange(L)/sr; s=0.6*np.sin(2*np.pi*(55+40*np.exp(-bt*8))*bt)*np.exp(-bt*3)+0.25*rng.standard_normal(L)*np.exp(-bt*12); place(s,at)
y=np.clip(y,-1,1); d=(y*32767*0.9).astype(np.int16); st=np.repeat(d[:,None],2,1)
with wave.open(out,'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(sr); f.writeframes(st.tobytes())
