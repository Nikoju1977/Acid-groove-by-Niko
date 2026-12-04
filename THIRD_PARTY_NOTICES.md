# Third-party notices

## AfterBirth AB-3389 — 909 bass drum recipe
- Author: verytired
- Source: https://github.com/verytired/afterbirth/blob/7ea95d9676a757d240378e504446624c9d671cab/src/dsp/tr909.ts (BD recipe only)
- Adaptation: `afterBirth909Kick` in `track-worker.js`, selected by the **Circuit 909 (MIT)** bank. The circuit-inspired recipe uses mathematical oscillators and generated noise, not Roland samples, firmware, or the AfterBirth sample ROMs.
- Machine rack: `machine-dsp.js` also contains the transpiled pure DSP files `engine.ts`, `tr808.ts`, `tr606.ts`, and `tr909.ts` from the same commit, with a Studio Niko Design adapter. Metals in the 909 code are synthesized; no proprietary ROM content is included.
- This portion is distributed under the MIT license below. No endorsement or affiliation with Roland or AfterBirth is implied.

```text
MIT License

Copyright (c) 2026 verytired

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Signalsmith Stretch — pitch-preserving tempo alignment
- Copyright (c) 2022 Geraint Luff / Signalsmith Audio Ltd.
- Unmodified vendored WebAssembly/JS module from [upstream release](https://github.com/Signalsmith-Audio/signalsmith-stretch/blob/88061fd4eda56a2353c5d65c74aa3f4ccf76f9da/web/release/SignalsmithStretch.mjs), Git blob `7d5cae72e77a84143ed91ba12fc91b806dc4d9d1`.
- The original [MIT notice](sampler/vendor/SignalsmithStretch.LICENSE.txt) accompanies the module. The adapter does not use a remote audio service.
- Signalsmith Stretch’s upstream CMake declares [Signalsmith Linear 0.6.6](https://github.com/Signalsmith-Audio/linear/tree/0.6.6) for its transforms. Its [MIT notice](sampler/vendor/SignalsmithLinear.LICENSE.txt) is included separately.

## VCSL — recorded percussion (CC0-1.0)

Versilian Studios LLC / VCSL contributors: https://versilian-studios.com/vcsl/ ; [pinned CC0 dedication](https://github.com/sgossner/VCSL/blob/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/LICENSE). Individual hits, not loops or recordings of commercial tracks. Studio Niko Design adapted these WAVs to mono 24 kHz PCM16, aligned transients, trimmed tails with fades and adjusted peak levels.

- [Conga_HitN_v2_rr1_Sum.wav](https://github.com/sgossner/VCSL/blob/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/Membranophones/Struck%20Membranophones/Conga/Conga_HitN_v2_rr1_Sum.wav) · Git blob `9a0630a1212d56e838c98f87a8c6a68e9b4e9b9c`.
- [Conga_HitN_v2_rr2_Sum.wav](https://github.com/sgossner/VCSL/blob/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/Membranophones/Struck%20Membranophones/Conga/Conga_HitN_v2_rr2_Sum.wav) · Git blob `3e4fd53fc0836f0b1609b64ef090f3ed8ceecb91`.
- [Mid_ShakerHighFaster_Down_rr1.wav](https://github.com/sgossner/VCSL/blob/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/Idiophones/Struck%20Idiophones/Shaker%2C%20Small/Mid_ShakerHighFaster_Down_rr1.wav) · Git blob `d04a94860571471202fbf14cfcb4cc90a15ef873`.
- [Mid_ShakerHighFaster_Down_rr2.wav](https://github.com/sgossner/VCSL/blob/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/Idiophones/Struck%20Idiophones/Shaker%2C%20Small/Mid_ShakerHighFaster_Down_rr2.wav) · Git blob `45d0c9daa1e7891595c4134ae72ef9eedc0536eb`.
- [snare_f1.wav](https://github.com/sgossner/VCSL/blob/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/Membranophones/Struck%20Membranophones/Legacy%20Snares/OldSnare/snare_f1.wav) · Git blob `365a9a0e46a2753be2a7d2f829e928e7ff589f0a`.
- [snare_f2.wav](https://github.com/sgossner/VCSL/blob/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/Membranophones/Struck%20Membranophones/Legacy%20Snares/OldSnare/snare_f2.wav) · Git blob `9c2b1fa85a153ce59db110b4ca38eef27a33af99`.
- [Claves2_Hit_v1_rr1_Mid.wav](https://github.com/sgossner/VCSL/blob/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/Idiophones/Struck%20Idiophones/Claves/Claves2_Hit_v1_rr1_Mid.wav) · Git blob `9f0cd27df65f6c7b9d20204a962e06ceb7c4193c`.
- [claves_mf_2.wav](https://github.com/sgossner/VCSL/blob/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/Idiophones/Struck%20Idiophones/Claves/Legacy/claves_mf_2.wav) · Git blob `2f7487291a0237f872291f0755f5a62a69dcc007`.

## Niko Techno Essentials audio
- Phazite Sounds, August Byrne and listed contributors, CC0 1.0: https://github.com/august-byrne/phazite-sounds/blob/bd71faf5035e8aa278ebfe3f4dc68804ae7bc5ca/LICENSE.txt
- Original recipes and upstream sources (Phazite synthesis, FreePats, Versilian and Kenney): https://github.com/august-byrne/phazite-sounds/blob/bd71faf5035e8aa278ebfe3f4dc68804ae7bc5ca/recipes.json
- Fischer TR-808 sample set, Michael Fischer / Technopolis: https://github.com/tidalcycles/sounds-tr808-fischer/tree/85fbecf1bec32553395625ea659e2a56dfd7c0e1 (CC0 as distributed; original readme retained at source).
- CC0 legal code: https://creativecommons.org/publicdomain/zero/1.0/legalcode
- Only individual hits are embedded. Processing: mono at 24 kHz, onset trim, DC removal, normalization, edge fades and PCM16 encoding. No runtime network, proprietary sample pack or third-party code.

| Hit | Collection | Source path | Source SHA-256 |
| --- | --- | --- | --- |
| `kick-tight` | Phazite | `pack/Drums/Kicks/Kick Tight.flac` | `b5846e6b275f5ae9fe1f012efe558b6414c3ea2f70787238965fd48ef4dafebb` |
| `kick-punch` | Phazite | `pack/Drums/Kicks/Kick Punchy.flac` | `5691bb8d59b9cee7674e59f73be401170a69d3ce82f64d5169d10b6b79dda5a4` |
| `kick-deep` | Phazite | `pack/Drums/Kicks/Kick Deep.flac` | `6d2f9df1182107172e84fb75c0a69c2defe64a75235e322f6ac1e89a38e3f842` |
| `kick-hard` | Phazite | `pack/Drums/Kicks/Kick Electronic Hard.flac` | `f6d5d58b2a5ca3ca2bfc3fb5f65be9a26e7ab4e1a9ae310dd611ca98d9553003` |
| `kick-electronic` | Phazite | `pack/Drums/Kicks/Kick Electronic.flac` | `3a601daabca1c91289f8b45a4520252b09f15b8a392ce9b7a3a437fab3574c6a` |
| `kick-808` | Fischer | `bd8/BD2510.WAV` | `7ef0803c4dc34bef9740be40bc42d7a0bb98a6951be9c3e97e4d1b184eed3e78` |
| `tick` | Fischer | `ch8/CH.WAV` | `c9f30ff2b4d73b03f41960e504e03c54e9a59697af666fe4d155bab9cd1ccae6` |
| `hat-tight` | Phazite | `pack/Drums/Hats/Hat Closed Analog.flac` | `08772801109932aa5fed33702845d823a51166d02f895c3a4e3e92ee4ad83c5c` |
| `hat-electronic` | Phazite | `pack/Drums/Hats/Hat Closed Electronic.flac` | `51be1962919d4da5a4e80ff0060c7ac2d1ee2b74d98853a90500519694b834a3` |
| `hat-open` | Phazite | `pack/Drums/Hats/Hat Open Analog.flac` | `e155289858dc90d5bb5d24f8183f4e3d56ff13e6115a04e903c20e3c4d175b60` |
| `hat-open-electronic` | Phazite | `pack/Drums/Hats/Hat Open Electronic.flac` | `4fccea47865c6a2188649bfc405763a90bcba44ee284f11ab6a4cf894953a83d` |
| `hat-open-808` | Fischer | `oh8/OH50.WAV` | `84ae3220fab2396380fb6ba6032bcec7c55a6d3f621d30a13c11fdeaa099aff7` |
| `clap-808` | Fischer | `cp8/CP.WAV` | `376429bb81cb48d1f392a11cd066c32ffb7883d445b2488704ea52e46bb08286` |
| `clap-analog` | Phazite | `pack/Drums/Claps/Clap Analog.flac` | `307b8a85c2d31114215df1df2b6eab3f1c88473c56c8201c1f4e8466b60c586d` |
| `clap-electronic` | Phazite | `pack/Drums/Claps/Clap Electronic.flac` | `676506e61f34a242e34b5e7c1a8ad64cc51172f5769756578a26c2f0fc7bb780` |
| `snare-analog` | Phazite | `pack/Drums/Snares/Snare Analog.flac` | `fef753dc2445e10d07d83abe29838f4546a7f3975b43ac28f4ca26ba0d247a39` |
| `snare-electronic` | Phazite | `pack/Drums/Snares/Snare Electronic.flac` | `d1fa4121a6d9bd1e38c1c1f49e30cdd567df08504982804e8b29737dae5b63f1` |
| `rim` | Fischer | `rs8/RS.WAV` | `20d5cd385c0f8c3a24bbfe78c2e2747776841ede6185bc0fe93f97f0b455b89c` |
| `tom-808` | Fischer | `mt8/MT50.WAV` | `81bbc63110a21c5d1ff28572734f2969f96db9a2ca7e304e52b4f808de905927` |
| `tom-electronic` | Phazite | `pack/Drums/Toms/Tom Electronic.flac` | `5eb6f65b39bb7057056cb4a1baba1fa3fb499eb4c289d5ae3de8d5ab7f3533be` |
| `cowbell` | Phazite | `pack/Drums/Percussion/Cowbell Analog.flac` | `35a8c55f62c86e021f3e32b0c594281c63e6b96f9284a6b31e2a10f5f962a4fa` |
| `anvil` | Phazite | `pack/Foley/Anvil.flac` | `c84c73ab8a843513dcd57dcf75008747d8be4676f262e8f9abc1771463400d61` |
| `metal-hit` | Phazite | `pack/Foley/Metal Hit.flac` | `f750d64a8f200e61795bb4ef7280f5a77f3861c6fde764f6b37817867941eabd` |
| `metal-latch` | Phazite | `pack/Foley/Metal Latch.flac` | `5718264c05c9028c779e5ba2e2bc0f92e5bb6ddd6588f0fe0d4a92bbc6d5101b` |

## Pitched studio instruments — Versilian Community Sample Library
Piano, marimba and vibraphone performed notes from [VCSL (CC0 1.0)](https://versilian-studios.com/vcsl/). [Pinned source tree](https://github.com/sgossner/VCSL/tree/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e). Resampled to mono 24 kHz PCM16 with length bounded to 0.93 seconds, onset alignment, level normalization and fades. The app maps chromatic notes to the nearest recording and resamples to pitch. Files are provided as playable instrument tones, not music loops.

| Bank | MIDI note | VCSL path | Source Git blob |
| --- | ---: | --- | --- |
| piano | 60 | `Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_C4_v3_rr1_Player.wav` | `a8a644c488609ba0dbccc1eef9c1548c97fba4a3` |
| piano | 72 | `Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_C5_v3_rr1_Player.wav` | `b2c2002492e4bf9e2d58f6107a38b4ee1905b902` |
| piano | 84 | `Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_C6_v3_rr1_Player.wav` | `8faa2f2bc7b21702b6863db9843eff015969fc6c` |
| marimba | 60 | `Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_C4_med_01.wav` | `85c657dd0a8f58808efad5e9184d5b9124285512` |
| marimba | 67 | `Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_G4_med_01.wav` | `be84c27de4fea671b78c82591aa6d6f98c06619e` |
| marimba | 77 | `Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_F5_med_01.wav` | `215d4dfb83636c70a5997ac65cb3acf201c53dc5` |
| marimba | 84 | `Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_C6_med_01.wav` | `f5c95434f42f07fecdbd4f3e3a6a737d81cdd45a` |
| vibes | 59 | `Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_B3_v2_rr1_Main.wav` | `c2050a8979ad5673be81c0466833014736254977` |
| vibes | 65 | `Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_F4_v2_rr1_Main.wav` | `ec0b4f8a15407cf79e943c7e895a0292947e7de1` |
| vibes | 72 | `Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_C5_v2_rr1_Main.wav` | `7896c7155ca938445cf59e16c779c4504e911630` |
| vibes | 76 | `Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_E5_v2_rr1_Main.wav` | `db7d41afbd1212d374ff9ae1050dae58fced279c` |

## Techno multisamples (build-time)

CC0: VCSL TX81Z Clavisynth and FM Piano (hardware recordings), FreePats Lately Bass (software FM simulation). Source commits and exact Git blob hashes in [engine/techno_multisamples.json](engine/techno_multisamples.json). Conversion: mono 24 kHz PCM16, max 1.2 s, fades. https://github.com/sgossner/VCSL ; https://github.com/freepats/lately-bass.
