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
