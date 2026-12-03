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
