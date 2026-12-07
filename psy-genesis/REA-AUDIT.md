# PsyGenesis × REA

Development-only investigation; no browser dependency, hosted inference, API key or deployment. Run locally on software you own or may analyze.

## REA

Official source: https://github.com/morluto/rea. From a trusted directory outside the checkout, with a compatible Node.js and npm, review the package version and run:

```sh
npm view rea-agents version engines
npx rea-agents@latest analyze-javascript-application /absolute/path/to/Acid-groove-by-Niko/psy-genesis --json > psygenesis-rea.json
```

For reproducibility, replace `latest` with the reviewed exact version. Review the installation prompt. Optional MCP registration: `npx rea-agents setup` (review proposed changes before approval). Static analysis maps modules and imports; it does not measure sound quality. Keep reports local; do not send private source to model providers without approval.

## DSP checks

From the repository root:

```sh
node --test psy-genesis/genesis.test.mjs psy-genesis/long-bridge.test.mjs
node psy-genesis/dsp-audit.mjs > psygenesis-dsp-report.json
```

The report compares stereo, stems, three loop variants and oversampling at three pitches. It is not a true-peak, LUFS or aliasing measurement and does not establish artistic quality.

## Investigation priorities

1. Trace synthNote, textureNote, createLongGenesis and track worker.
2. Compare decimation with a bandlimited FIR reference and measure alias residuals at multiple pitches.
3. Check phase, envelope and timing of rolling bass against kick.
4. Investigate note-cache reuse and phrase-dependent variation; bound memory and CPU.
5. Produce level-matched A/B comparisons before changing synthesis defaults.
6. Validate a full 420-second arrangement on physical target devices before merging.

No CI workflow or automatic deployment is added. REA runtime execution and auditory validation must be completed separately.
