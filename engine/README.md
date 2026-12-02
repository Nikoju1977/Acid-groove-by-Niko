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
