# NEURAL PSY — external generative sound design
Experimental branch. The browser does not run a neural model. It imports original or authorized isolated WAV notes into the existing lead/stabs sampler, keeping the kick and bass synthesis unchanged. Source notes must be named by MIDI pitch, e.g. 48.wav, 60.wav, 72.wav. The model's pitch is not guaranteed by the prompt: verify and tune notes before loading. One to twelve per role, up to 5 seconds each. Stereo is converted to mono, DC removed, windowed sinc resampled to 24 kHz, fades applied and peak limited. Preview approval is invalidated on bank changes and uses the same PCM on export. Session-only banks; project JSON records note numbers but not audio.

Optional local generation: install torch, diffusers, transformers, accelerate, soundfile and dependencies appropriate to your machine; obtain a local Diffusers-format Stable Audio Open 1.0 model after reviewing its license. No automatic downloads or hosted calls from this adapter.
```sh
python engine/psy_neural_generate.py --model /path/to/local/model --out /path/to/notes --description "liquid FM squelch, analog resonant formants" --notes 48 60 72 --confirm-license
```
Then open the psytrance page on a local static server, load notes for lead or stabs, compose and preview before export. See https://huggingface.co/stabilityai/stable-audio-open-1.0 and https://huggingface.co/docs/diffusers/main/api/pipelines/stable_audio. ACE-Step can be used separately to create original material, but is not executed by this branch. No Suno model or output used. Full GPU inference, physical device performance, full 420-second rendering and listening tests not yet verified.

## ACE-Step 1.5 texture generator (local)
Install the official ACE-Step environment separately and review model licenses. Use its Python interpreter with existing local turbo and VAE checkpoints. See https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/INFERENCE.md.
```sh
python engine/psy_ace_texture.py --project /path/to/ACE-Step-1.5 --out /path/to/new-output --description "organic liquid FM resonance, evolving alien texture" --bpm 145 --key "F minor" --duration 15 --offset 2 --confirm-license
```
The script generates a candidate phrase, then extracts up to 5 seconds into texture.wav. Listen and reject candidates with percussion, bass, vocals or unwanted pitch: prompting is not stem separation. In NEURAL PSY, load texture.wav under ACE-Step, adjust intensity and preview again. The imported texture is mono-normalized and spatialized by the existing granular engine, not copied as a full song. Preview and export share the selected asset; the JSON records name and mix but not PCM. This is separate from the Stable Audio pitched note adapter. Inference and full render remain unverified. No cloud API or Suno model is invoked by this code.
