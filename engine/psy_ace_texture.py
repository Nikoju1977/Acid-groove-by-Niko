"""ACE-Step 1.5 optional local texture generator (no hosted inference).
Run in an already installed ACE-Step environment with local checkpoints.
Generated phrases are not guaranteed to be isolated notes or tuned."""
import argparse
import os
from pathlib import Path
import math

def settings(a):
    if not 100 <= a.bpm <= 220 or not 10 <= a.duration <= 60:
        raise ValueError("BPM 100–220 and duration 10–60 seconds required.")
    if not 0 <= a.seed < 2**32 or not 1 <= a.steps <= 100:
        raise ValueError("Invalid seed or diffusion steps.")
    if not 1 <= len(a.description.strip()) <= 600:
        raise ValueError("Description must have 1–600 characters.")
    if not math.isfinite(a.offset) or not 0 <= a.offset <= a.duration-1:
        raise ValueError("Invalid texture start offset.")
    return dict(task_type="text2music", instrumental=True, lyrics="[Instrumental]",
        caption="Isolated psychedelic trance synth texture, no vocals, no drums, no kick or bass, no full song. "+a.description.strip(),
        bpm=a.bpm, keyscale=a.key, duration=a.duration, inference_steps=a.steps,
        seed=a.seed, thinking=False, use_cot_metas=False, use_cot_caption=False,
        use_cot_lyrics=False, use_cot_language=False, guidance_scale=1.0)

def extract_texture(source, dest, offset):
    import soundfile as sf
    with sf.SoundFile(source) as f:
        start=round(offset*f.samplerate)
        if start >= len(f): raise ValueError("Offset beyond generated audio.")
        f.seek(start)
        x=f.read(min(5*f.samplerate,len(f)-start),dtype="float32",always_2d=True)
        rate=f.samplerate
    import numpy as np
    if len(x)<rate*.05 or x.shape[1] not in (1,2) or not np.isfinite(x).all():
        raise ValueError("Invalid texture PCM.")
    if np.max(np.abs(x.mean(axis=1)))<.0005:
        raise ValueError("Texture silent or cancels in mono.")
    sf.write(dest,x,rate,subtype="PCM_24")

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--project",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True)
    p.add_argument("--description",required=True)
    p.add_argument("--model",default="acestep-v15-turbo",choices=["acestep-v15-turbo"])
    p.add_argument("--device",default="cuda",choices=["cuda","cpu","mps"])
    p.add_argument("--bpm",type=int,default=145)
    p.add_argument("--key",default="F minor")
    p.add_argument("--duration",type=int,default=15)
    p.add_argument("--offset",type=float,default=0)
    p.add_argument("--seed",type=int,default=1977)
    p.add_argument("--steps",type=int,default=8)
    p.add_argument("--confirm-license",action="store_true")
    a=p.parse_args()
    if not a.confirm_license: p.error("Review code and model license, then confirm.")
    try: kw=settings(a)
    except ValueError as e: p.error(str(e))
    model=a.project/"checkpoints"/a.model
    if not model.is_dir() or not (a.project/"checkpoints"/"vae").is_dir():
        p.error("Local ACE-Step checkpoints and VAE required; no automatic download intended.")
    if a.out.exists(): p.error("Output directory must not exist.")
    os.environ["HF_HUB_OFFLINE"]="1"
    os.environ["TRANSFORMERS_OFFLINE"]="1"
    from acestep.handler import AceStepHandler
    from acestep.llm_inference import LLMHandler
    from acestep.inference import GenerationParams,GenerationConfig,generate_music
    dit=AceStepHandler()
    llm=LLMHandler()
    dit.initialize_service(project_root=str(a.project.resolve()),config_path=a.model,device=a.device)
    a.out.mkdir(parents=True,exist_ok=False)
    result=generate_music(dit,llm,GenerationParams(**kw),
        GenerationConfig(batch_size=1,use_random_seed=False,seeds=[a.seed],audio_format="wav"),
        save_dir=str(a.out.resolve()))
    if not result.success or not result.audios:
        raise RuntimeError(str(result.error))
    source=Path(result.audios[0]["path"])
    extract_texture(source,a.out/"texture.wav",a.offset)
    print("Inspect texture.wav; import only if artistically suitable. Full candidate:",source)
if __name__=="__main__":
    main()
