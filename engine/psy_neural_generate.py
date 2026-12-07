"""Optional offline Stable Audio Open adapter. No installation/download on execution.
Use only locally obtained weights under their applicable license. Verify generated pitch."""
import argparse
import os
from pathlib import Path

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--model", required=True, type=Path, help="Local Diffusers model directory")
    p.add_argument("--out", required=True, type=Path)
    p.add_argument("--description", required=True)
    p.add_argument("--notes", nargs="+", type=int, default=[48,60,72])
    p.add_argument("--seed", type=int, default=1977)
    p.add_argument("--steps", type=int, default=50)
    p.add_argument("--device", choices=["cpu","cuda"], default="cuda")
    p.add_argument("--confirm-license", action="store_true")
    a = p.parse_args()
    if not a.confirm_license:
        p.error("Review model license first, then use --confirm-license.")
    if not (a.model / "model_index.json").is_file():
        p.error("Local Diffusers model_index.json missing; no automatic download.")
    if not 1 <= len(a.notes) <= 12 or len(set(a.notes)) != len(a.notes) or any(not 0 <= n <= 127 for n in a.notes):
        p.error("1 to 12 distinct MIDI notes in range 0-127 required.")
    if not 1 <= a.steps <= 200 or not 0 <= a.seed < 2**32 or not 1 <= len(a.description.strip()) <= 600:
        p.error("Invalid steps, seed or description.")
    if any((a.out / f"{n}.wav").exists() for n in a.notes):
        p.error("Output note already exists. Choose another directory.")
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["TRANSFORMERS_OFFLINE"] = "1"
    import torch
    import soundfile as sf
    from diffusers import StableAudioPipeline
    if a.device == "cuda" and not torch.cuda.is_available():
        p.error("CUDA unavailable; CPU inference is optional but can be very slow.")
    pipe = StableAudioPipeline.from_pretrained(
        str(a.model.resolve()), local_files_only=True,
        torch_dtype=torch.float16 if a.device == "cuda" else torch.float32,
    ).to(a.device)
    a.out.mkdir(parents=True, exist_ok=True)
    names = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"]
    for n in a.notes:
        pitch = names[n%12] + str(n//12-1)
        prompt = f"Single isolated psytrance synthesizer note {pitch}, MIDI {n}, {a.description}, dry clean attack and decay, no rhythm, no melody"
        with torch.inference_mode():
            audio = pipe(prompt, negative_prompt="drums, vocals, beat, chord, clipping, noise, reverb",
                audio_end_in_s=1.5, num_inference_steps=a.steps,
                generator=torch.Generator(device=a.device).manual_seed(a.seed+n)).audios[0]
        if not torch.isfinite(audio).all() or audio.abs().max().item() < 0.0005:
            raise RuntimeError(f"Invalid audio for note {n}")
        audio = audio.detach().float().cpu().numpy().T
        sf.write(a.out / f"{n}.wav", audio, pipe.vae.sampling_rate, subtype="PCM_24")
        print(f"{n}.wav generated: verify pitch and timbre before import.")
if __name__ == "__main__":
    main()
