"""Local VST3/AU rendering bridge. No server, no ROM distribution."""
import argparse, json, math, pathlib

def sequence(notes, bpm, bars):
    if not notes or len(notes)>64 or any(type(n) is not int or not 0<=n<=127 for n in notes):
        raise ValueError("Invalid MIDI notes")
    if not math.isfinite(bpm) or not 60<=bpm<=220 or type(bars) is not int or not 1<=bars<=64:
        raise ValueError("Invalid tempo or bars")
    step=30/bpm
    events=[]
    for i in range(bars*8):
        n=notes[i%len(notes)]
        events.extend([(bytes([0x90,n,100]),i*step),(bytes([0x80,n,0]),(i+.8)*step)])
    return events,bars*8*step

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--plugin",type=pathlib.Path)
    p.add_argument("--effect",type=pathlib.Path,action="append",default=[])
    p.add_argument("--notes",default="36,36,43,48,36,39,46,43")
    p.add_argument("--bpm",type=float,default=128)
    p.add_argument("--bars",type=int,default=2)
    p.add_argument("--rate",type=int,choices=[44100,48000],default=44100)
    p.add_argument("--out",type=pathlib.Path,default=pathlib.Path("legendary-native.wav"))
    p.add_argument("--dry-run",action="store_true")
    a=p.parse_args()
    events,duration=sequence([int(n) for n in a.notes.split(",")],a.bpm,a.bars)
    if a.dry_run:
        print(json.dumps({"events":[[list(m),t] for m,t in events],"duration":duration}));return
    if not a.plugin or not a.plugin.exists(): p.error("Supply a locally installed, trusted VST3/AU plugin")
    if a.out.exists(): p.error("Refusing to overwrite an existing output")
    from pedalboard import load_plugin
    from pedalboard.io import AudioFile
    import numpy as np
    plugin=load_plugin(str(a.plugin))
    if not plugin.is_instrument: p.error("Selected plugin is not an instrument")
    audio=plugin(events,duration=duration+2,sample_rate=a.rate,num_channels=2)
    for path in a.effect:
        if not path.exists(): p.error("Effect not found: "+str(path))
        fx=load_plugin(str(path))
        if not fx.is_effect: p.error("Selected plugin is not an effect")
        audio=fx(audio,a.rate)
    if audio.ndim!=2 or audio.shape[0]!=2 or audio.size==0 or not np.isfinite(audio).all():
        raise SystemExit("Invalid audio returned by plugin")
    peak=float(np.max(np.abs(audio)))
    if peak<1e-6: raise SystemExit("Silent render: check firmware, preset and plugin initialization")
    if peak>.98: audio=audio*(.98/peak)
    with AudioFile(str(a.out),"w",a.rate,2) as f: f.write(audio)
    print("Rendered:",a.out,"seconds:",audio.shape[1]/a.rate)
if __name__=="__main__": main()
