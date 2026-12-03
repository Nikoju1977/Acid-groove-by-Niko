# NIKO → ACE-Step 1.5 → ACE-Step.cpp (experimental)
This branch adds a local sequential cover pipeline. Install the upstream ACE-Step 1.5 backend and start its native API on 127.0.0.1:8001, with local filesystem access to the bridge temporary files. Install ACE-Step.cpp with a compatible GGUF model and FFmpeg. Use the upstream setup instructions, and review model and dependency licences.
 
From the repository root:
```sh
python -m engine.neural_bridge --ace /absolute/path/ace-synth --models /absolute/path/models
```
Open http://127.0.0.1:8765. The public static Pages site cannot execute either model. Use WAV24 or Masterpiece PRO. The original NIKO render is preserved. Stage 2 generates a short cover from a real excerpt of the source audio using the ACE-Step 1.5 prompt; after listening and explicit validation it covers the full file. Stage 3 receives the exact full Stage 2 output, then runs its own preview and validated full cover using its separate prompt. All three masters remain accessible; the bridge rejects a changed source, stage or prompt without fresh approval. Rejection permits editing the prompt and retrying. Tickets and lineage are in-memory and expire; restart the chain after server restart or expiry. No cloud requests or payment are built in. Local compute, compatible models and installation are required. Model availability, duration preservation and actual audio quality are not yet certified; the test uses simulated processors and HTTP contract checks. The two neural models are variants of the same model family, not unrelated engines. 
API contract: https://ace-step.github.io/ACE-Step-1.5/en/API ; CPP implementation: https://github.com/ServeurpersoCom/acestep.cpp .

**Banques de style.** Deep Dub, Warehouse Raw et Tribal Organic ajoutent des textures de batterie synthétiques au moteur NIKO, sans changer l'arrangement ni la banque Studio par défaut. Les moteurs 2 et 3 ont chacun leurs propres exemples de prompts modifiables. Appliquer un profil à un moteur ne change pas l'autre. Après changement du prompt utilisé, une nouvelle préécoute est nécessaire. Le pont local utilise Python 3.12+ pour relire les WAV PCM extensibles produits par FFmpeg.

Use the optional `--model acestep-v15-turbo-Q8_0.gguf` to select an installed GGUF file explicitly. The bridge sends the exact filename, including its extension, to the current ACE-Step.cpp registry. Use **Vérifier les moteurs locaux** after starting the API: an HTTP 200 from ACE-Step 1.5 alone is not enough; the model must report that it has finished loading. Nothing is sent to a public audio service.


## SINGULARITY Acoustic Reference Lab (v1)

Both neural stages now use two-pass FFmpeg loudnorm, followed by a fresh measurement of the actual exported PCM file. Rejected outputs are not returned; the previous accepted master remains available. The lab records integrated loudness, true peak, LRA, duration, format and SHA-256 provenance, without pretending to assess musical taste. In the bridge the Club profile is used; other profiles are available from the CLI.

| Profile | Integrated target | True-peak target | Acceptance tolerance | Acceptance ceiling |
|---|---:|---:|---:|---:|
| Club | -12 LUFS | -1.5 dBTP | ±1 LU | -1 dBTP |
| Stream | -14 LUFS | -1.5 dBTP | ±1 LU | -1 dBTP |
| Dynamic | -18 LUFS | -2 dBTP | ±1 LU | -1.5 dBTP |
| Broadcast | -23 LUFS | -1.5 dBTP | ±0.5 LU | -1 dBTP |

The first three are NIKO house targets, not platform mandates. Broadcast is inspired by EBU R128; no independent compliance certification is claimed. LRA loss greater than 3 LU is a warning, not proof of artistic degradation. LRA is not equivalent to peak-to-RMS crest factor. Stereo, 48 kHz, PCM24 output is mandatory; duration must be preserved within the documented tolerance.

```sh
python -m engine.acoustic_lab original.wav --profile club
python -m engine.acoustic_lab original.wav --profile club --out master.wav > report.json
python -m unittest discover -s tests -p test_acoustic_lab.py -v
```

Requirements: Python 3.12+, FFmpeg and ffprobe on PATH. No additional Python package or network service. The export path must not already exist. The report concerns the supplied signal and does not guarantee audible superiority, lack of phase problems, musical key preservation, or model availability. Neural inference and listening comparisons remain mandatory before claiming professional artistic results.

References: ITU-R BS.1770 (https://www.itu.int/rec/R-REC-BS.1770), EBU R128 (https://tech.ebu.ch/publications/r128), EBU Tech 3341 and 3342, FFmpeg loudnorm (https://ffmpeg.org/ffmpeg-filters.html#loudnorm).


## SINGULARITY Granular v1
Optional real-time grain layer in the procedural worker, before mastering. Fixed 12-voice pool, seeded harmonic sources with harmonic-limited tables, Hann windows, independent pitch drift and equal-power stereo pan. Density 4–36 grains/s, length 30–180 ms, stereo spread and mix 0–100%, Deep/Wide/Air register. Lower octave is restricted to melodic voices above 360 Hz at trigger time to avoid sub-bass congestion. Settings are frozen with the approved preview. Legacy mode remains default. No imported-sample granulation, spectral freeze, or neural generation is implemented by this module. Tests check finite deterministic output, register differences and unchanged isolated kick.


## SINGULARITY Morph v1
Optional additive-modal voice in the melodic bus. Six harmonic-limited wavetable levels (up to 32 partials, constrained by sample rate and pitch), six damped sinusoidal resonances, seeded phase, and continuous equal-power timbre morph with slow modulation. The four UI parameters are harmonic richness, modal resonance, organic movement and mix. It can coexist with granular synthesis; both are off by default. This is modal approximation, not a full physical simulation or FFT spectral processor. No imported-sample freeze or convolution reverb is included. Tests check deterministic finite audio, audible-signal differences and isolated kick preservation; human listening is still required.


## SINGULARITY Spectral & Freeze v1
Optional melodic-bus processor: radix-2 FFT 1024 points, 256-sample hop, square-root Hann analysis/synthesis and overlap-add; frequency-dependent brightness shaping and a restricted frequency band. Spectral Freeze retains a captured complex spectrum and advances phase by hop; Granular Freeze captures 180 ms of actual generated melodic PCM, with two bounded capture buffers, six overlapping grain voices and seeded stereo placement. Hybrid Freeze combines them. Hold 1–8 seconds specifies the minimum interval before refreshing an active capture, not a hard maximum tail; silence retains the previous capture. Settings are frozen with the approved preview. Wet processing is delayed and can create phase coloration when mixed with dry audio. The effects are creative, not transparent restoration or independent acoustic certification. Tests cover FFT round-trip error, deterministic non-silent freeze tails and isolated kick preservation. Imported sample freeze and convolution reverb remain separate future work.


## SINGULARITY Acoustic Space v1
Optional stereo convolution reverb on the FX bus, with synthetic deterministic impulse responses (Studio, Warehouse, Hall, Cathedral), decay size, damping, width, pre-delay and mix. Uses 512-sample uniform partitions and 1024-point FFT overlap-add; buffers are bounded by impulse response length. Melodic send is high-passed near 180 Hz before convolution to reduce low-end accumulation. Kick and bass stems remain independent. These are modeled spaces, not measured impulse responses or binaural/HRTF 3D rendering. The convolution adds 512 samples of processing delay plus reflection/pre-delay and is intentionally optional. Longest settings cost more CPU and need device benchmarks. Real-room IR import and sample granulation remain future work.


## SINGULARITY Personal Assets v1
Import local RIFF WAV integer PCM (16/24/32-bit, mono/stereo, 8–96 kHz; conventional PCM format tag 1 only). Maximum 10 seconds for sample granulation and 2 seconds for impulse responses, with a byte cap before reading and duration checks before allocation. Files stay in memory and are not uploaded or persisted. Imported grains use 12 bounded voices, seeded sample positions, Hann envelopes, pitch offset ±12 semitones, stereo placement and a high-pass filter. The imported IR is resampled to render rate, width-adjusted, damped, normalized and optionally delayed; room size applies only to synthetic IRs. This is creative processing, not exact acoustic measurement or high-quality pitch correction. Linear interpolation and basic anti-alias filtering are a first implementation; full-band resampling and device benchmarks are pending. Imported settings are captured in the approved preview. Tests cover WAV parsing, finite PCM, deterministic grain changes and measured relative impulse arrival times.


## SINGULARITY Physical Waveguide v1
Three optional fractional-delay feedback models (plucked string, resonant metal, acoustic tube) follow the procedural melody. Three bounded resonant loops use deterministic noise excitation, loss filtering, fractional delay interpolation, feedback below unity, material brightness, decay and slow vibrato. The tube uses negative feedback and a half-period delay; metal uses inharmonic ratios. These are stylized digital waveguides, not calibrated physical instrument simulations. The melodic layer is high-pass filtered and mixed before spectral processing and mastering. Models remain disabled by default, with settings locked to the approved preview. Tests verify finite and reproducible signals, different timbres, decay and isolated kick/bass preservation. Exact tuning, device benchmarks, HRTF rendering and full psychoacoustic validation remain future work.


## SINGULARITY Perceptual Clarity v1
Optional four-band adaptive background attenuation using complementary one-pole filters near 240, 900 and 3000 Hz, foreground/background energy estimates, and bounded smoothed gains. The foreground lead, kick and bass are not processed by this module; pads and FX are attenuated when their bands overlap with foreground energy. Transient protection ducks ambience when the foreground envelope rises, and the depth control scales side attenuation when side energy dominates mid energy. This is a conservative signal-energy heuristic, not a validated auditory masking or critical-band model. It does not repair antiphase source material or claim HRTF/binaural audio. Default off; controls locked to approved preview. Tests measure background-energy reduction, stereo side guard and isolated foreground preservation. Oversampling and listening-panel validation remain future work.


## SINGULARITY Ultra Fidelity v1
Optional 2x/4x oversampling of the final tanh saturation stage only, with normalized polyphase Blackman-windowed sinc interpolation and FIR decimation. Fixed 24-base-sample processing delay; render duration is unchanged and the short final tail is truncated. Conservative FIR L1-norm headroom prevents filter overshoot exceeding the internal ceiling; the existing adaptive gain and limiter remain downstream. Standard mode is unchanged, and isolated stems bypass the module. A controlled 48 kHz, 10 kHz sinusoid at input amplitude 2 yielded an 18 kHz alias component of 0.188742 in standard mode, 0.00003685 at 2x and 0.00003829 at 4x (before headroom scaling). These are isolated stage measurements, not full-track quality scores or a guarantee of alias-free audio. The 4x setting is not necessarily better at every frequency. CPU cost, frequency-response tradeoffs, latency compensation and listening tests remain to be characterized. HRTF processing is not implemented.


## SINGULARITY Elite Sound Genetics v2
Opt-in local quality-diversity search, 12/24/48 evaluations with eight bounded genes (harmonic rolloff, even-harmonic gain, formant position/width, attack/release, relative phase, comb coloration). Mutation and crossover select parents from a 6×6 archive. The actual wavetable rendering voice is measured at 220, 440 and 880 Hz over 300 ms per register. RMS, crest, brightness proxy, persistence ratio and register balance drive a heuristic technical score; not a perceptual quality rating. Brightness and envelope targets rank the occupied cells. The worker deterministically repeats selection for the same seed/settings before preview and final render; there is no persisted artistic memory yet. Initial controlled test with seed 42, budget 24 occupied 13 cells; with budget 48, persistence targets 0 and 1 selected late/early energy ratios 0.00599 and 0.87628 respectively. These are isolated synthetic measurements, not guaranteed full-track results. Code Mode Elite CI invokes AutoCoder Code Mode X at a pinned commit for limited static audit, followed by syntax checks and PCM tests. No remote AI agents or provider calls. No publication before review.
