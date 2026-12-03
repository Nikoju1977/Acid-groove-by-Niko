/* AfterBirth AB-3389 DSP ports · Copyright (c) 2026 verytired · MIT · see THIRD_PARTY_NOTICES.md.
   Upstream 7ea95d9676a757d240378e504446624c9d671cab, transpiled with TypeScript 7.0.2 (ES2022, CommonJS). */
(()=>{
'use strict';
const engine=(()=>{const exports={};
"use strict";
// 303 voice DSP: PolyBLEP oscillator -> nonlinear 4-pole filter (TPT, ladder or diode ladder) -> VCA, with
// filter/amp envelopes, slide and accent sweep. Pure (no imports, no DOM, no Web Audio) so it runs in the
// AudioWorklet and in tests. assembly/index.ts is a line-by-line AssemblyScript port. Keep them in sync;
// engine.test.ts checks they match
Object.defineProperty(exports, "__esModule", { value: true });
exports.Voice303 = exports.DiodeLadder = exports.Ladder = exports.vegTau = exports.sweepTau = exports.slideTau = exports.attackTau = exports.accDecayTau = exports.DIODE_K = exports.LADDER_K = exports.P_SELF_OSC = exports.P_MUFFLER = exports.P_DRIVE = exports.P_TRACKING = exports.P_FILTER_FM = exports.P_SWEEP = exports.P_SLIDE_TIME = exports.P_SOFT_ATTACK = exports.P_VEG_DECAY = exports.P_ACC_DECAY = exports.P_FILTER = exports.P_WAVE = exports.P_ACCENT = exports.P_DECAY = exports.P_ENV = exports.P_RESO = exports.P_CUTOFF = void 0;
exports.decayTau = decayTau;
exports.P_CUTOFF = 0; // 0..1 knob
exports.P_RESO = 1; // 0..20 knob
exports.P_ENV = 2; // 0..1 knob
exports.P_DECAY = 3; // 0.05..1.5 knob, see decayTau
exports.P_ACCENT = 4; // 0..1 knob
exports.P_WAVE = 5; // 0 saw, 1 square
exports.P_FILTER = 6; // 0 ladder, 1 diode ladder
// MODS (Devil Fish style), all 0..1 knobs whose defaults reproduce the stock voice
exports.P_ACC_DECAY = 7; // accented notes' filter decay, default 0.5
exports.P_VEG_DECAY = 8; // volume decay while the note is held, default 1 = no decay
exports.P_SOFT_ATTACK = 9; // attack of non-accented notes, default 0.5
exports.P_SLIDE_TIME = 10; // default 0
exports.P_SWEEP = 11; // accent sweep speed, default 0.5
exports.P_FILTER_FM = 12; // cutoff modulated by the voice's own output, default 0
exports.P_TRACKING = 13; // cutoff follows the note, 1 = full, default 0
exports.P_DRIVE = 14; // filter input gain, default 0
exports.P_MUFFLER = 15; // output soft clip: 0 off, 1 soft, 2 hard
exports.P_SELF_OSC = 16; // 1 = RESO can push the filter into self-oscillation
const OS = 2; // oversampling factor
const SLIDE_TAU = 0.03;
const ATTACK_TAU = 0.002;
const RELEASE_TAU = 0.006;
const SWEEP_TAU = 0.4; // accent sweep capacitor discharge
const GAIN = 0.55;
exports.LADDER_K = 3.8; // feedback at RESO max (self-oscillates at 4)
exports.DIODE_K = 17; // feedback at RESO max (self-oscillates at about 18.5)
const LADDER_COMP = 0.5; // output make-up per unit of feedback (resonance thins the passband)
const DIODE_COMP = 0.6;
// DECAY knob -> filter envelope time constant: exponential 15 ms .. 600 ms, so the short, audible
// range gets most of the knob (a 16th at 128 BPM only sounds for about 65 ms)
// Above the default (0.9) it stretches to 3 s, and the max position holds (Devil Fish ranges)
const DECAY_09 = 0.015 * Math.pow(40, 0.85 / 1.45);
function decayTau(knob) {
    if (knob >= 1.5)
        return Infinity;
    if (knob <= 0.9)
        return 0.015 * Math.pow(40, (knob - 0.05) / 1.45);
    return DECAY_09 * Math.pow(3 / DECAY_09, (knob - 0.9) / 0.6);
}
// Knob -> time constant maps. Each returns exactly the stock value at its default position
const accDecayTau = (k) => // 16 ms .. 3 s, max = no decay
 k >= 1 ? Infinity : k < 0.5 ? 0.05 * Math.pow(0.32, (0.5 - k) * 2) : 0.05 * Math.pow(60, (k - 0.5) * 2);
exports.accDecayTau = accDecayTau;
const attackTau = (k) => ATTACK_TAU * Math.pow(10, (k - 0.5) * 2); // 0.2 ms .. 20 ms
exports.attackTau = attackTau;
const slideTau = (k) => SLIDE_TAU * Math.pow(5, k); // up to 5x the stock slide
exports.slideTau = slideTau;
const sweepTau = (k) => SWEEP_TAU * Math.pow(4, (k - 0.5) * 2); // 0.1 .. 1.6 s
exports.sweepTau = sweepTau;
const vegTau = (k) => 0.016 * Math.pow(200, k); // 16 ms .. 3.2 s, max = hold
exports.vegTau = vegTau;
function polyBlep(t, dt) {
    if (t < dt) {
        t /= dt;
        return t + t - t * t - 1;
    }
    if (t > 1 - dt) {
        t = (t - 1) / dt;
        return t * t + t + t + 1;
    }
    return 0;
}
// Transistor-style 4-pole ladder: four identical one-poles, feedback from the last.
// The linear loop is solved without delay, then its input is saturated
class Ladder {
    s1 = 0;
    s2 = 0;
    s3 = 0;
    s4 = 0;
    // g = tan(pi * fc / fs)
    tick(x, g, k) {
        const G = g / (1 + g);
        const sum = (((this.s1 * (1 - G)) * G + this.s2 * (1 - G)) * G + this.s3 * (1 - G)) * G + this.s4 * (1 - G);
        const G4 = G * G * G * G;
        const u = Math.tanh((x - k * sum) / (1 + k * G4));
        let v = G * (u - this.s1);
        const y1 = v + this.s1;
        this.s1 = y1 + v;
        v = G * (y1 - this.s2);
        const y2 = v + this.s2;
        this.s2 = y2 + v;
        v = G * (y2 - this.s3);
        const y3 = v + this.s3;
        this.s3 = y3 + v;
        v = G * (y3 - this.s4);
        const y4 = v + this.s4;
        this.s4 = y4 + v;
        return y4;
    }
}
exports.Ladder = Ladder;
// Diode ladder (TB-303 style): the stages are coupled, each capacitor also sees the next stage
//   y1' = w(u - 2y1 + y2), y2' = w(y1 - 2y2 + y3), y3' = w(y2 - 2y3 + y4), y4' = w(y3 - y4), u = x - k*y4
// Trapezoidal integration gives a tridiagonal system per sample, solved directly. Gentler slope near
// cutoff (about -12 to -18 dB/oct) than the ladder, and resonance thins the bass much more
class DiodeLadder {
    s1 = 0;
    s2 = 0;
    s3 = 0;
    s4 = 0;
    tick(x, g, k) {
        // forward elimination coefficients of (I - gA), which only depend on g
        const d = 1 + 2 * g;
        const c1 = -g / d;
        const m2 = d + g * c1;
        const c2 = -g / m2;
        const m3 = d + g * c2;
        const c3 = -g / m3;
        const m4 = 1 + g + g * c3;
        // y4 for the input x with no feedback (a4) and per unit of input (b4); then close the loop
        const p1 = (this.s1 + g * x) / d;
        const p2 = (this.s2 + g * p1) / m2;
        const p3 = (this.s3 + g * p2) / m3;
        const a4 = (this.s4 + g * p3) / m4;
        const b4 = g / d * g / m2 * g / m3 * g / m4;
        const u = Math.tanh(x - k * a4 / (1 + k * b4));
        // solve again with the saturated input
        const q1 = (this.s1 + g * u) / d;
        const q2 = (this.s2 + g * q1) / m2;
        const q3 = (this.s3 + g * q2) / m3;
        const y4 = (this.s4 + g * q3) / m4;
        const y3 = q3 - c3 * y4;
        const y2 = q2 - c2 * y3;
        const y1 = q1 - c1 * y2;
        this.s1 = 2 * y1 - this.s1;
        this.s2 = 2 * y2 - this.s2;
        this.s3 = 2 * y3 - this.s3;
        this.s4 = 2 * y4 - this.s4;
        return y4;
    }
}
exports.DiodeLadder = DiodeLadder;
class Voice303 {
    fs;
    // params
    cutoff = 0.3;
    reso = 12;
    env = 0.5;
    decay = 0.9;
    accent = 0.6;
    wave = 0;
    filter = 0;
    fm = 0;
    tracking = 0;
    drive = 1;
    muffler = 0;
    accDecay = 0.05;
    selfOsc = 0;
    // oscillator
    phase = 0;
    freq = 110;
    target = 110;
    sliding = false;
    // envelopes
    amp = 0;
    ampTarget = 0;
    veg = 1;
    vegK = 1;
    yPrev = 0;
    fenv = 0;
    fenvK = 0;
    envAmt = 0;
    sweep = 0;
    // filters
    ladder = new Ladder();
    diode = new DiodeLadder();
    // per-sample coefficients
    kSlide;
    kAtt;
    kRel;
    kSweep;
    constructor(sampleRate) {
        this.fs = sampleRate * OS;
        this.kSlide = 1 - Math.exp(-1 / (SLIDE_TAU * this.fs));
        this.kAtt = 1 - Math.exp(-1 / (ATTACK_TAU * this.fs));
        this.kRel = 1 - Math.exp(-1 / (RELEASE_TAU * this.fs));
        this.kSweep = Math.exp(-1 / (SWEEP_TAU * this.fs));
    }
    setParam(id, v) {
        if (id === exports.P_CUTOFF)
            this.cutoff = v;
        else if (id === exports.P_RESO)
            this.reso = v;
        else if (id === exports.P_ENV)
            this.env = v;
        else if (id === exports.P_DECAY)
            this.decay = v;
        else if (id === exports.P_ACCENT)
            this.accent = v;
        else if (id === exports.P_WAVE)
            this.wave = v;
        else if (id === exports.P_FILTER)
            this.filter = v;
        else if (id === exports.P_ACC_DECAY)
            this.accDecay = (0, exports.accDecayTau)(v);
        else if (id === exports.P_VEG_DECAY)
            this.vegK = v >= 1 ? 1 : Math.exp(-1 / ((0, exports.vegTau)(v) * this.fs));
        else if (id === exports.P_SOFT_ATTACK)
            this.kAtt = 1 - Math.exp(-1 / ((0, exports.attackTau)(v) * this.fs));
        else if (id === exports.P_SLIDE_TIME)
            this.kSlide = 1 - Math.exp(-1 / ((0, exports.slideTau)(v) * this.fs));
        else if (id === exports.P_SWEEP)
            this.kSweep = Math.exp(-1 / ((0, exports.sweepTau)(v) * this.fs));
        else if (id === exports.P_FILTER_FM)
            this.fm = v;
        else if (id === exports.P_TRACKING)
            this.tracking = v;
        else if (id === exports.P_DRIVE)
            this.drive = Math.pow(10, v * 1.8235); // up to x66.6
        else if (id === exports.P_MUFFLER)
            this.muffler = v;
        else if (id === exports.P_SELF_OSC)
            this.selfOsc = v;
    }
    // slide = 1: glide from the previous note without retriggering the envelopes (303 slide)
    noteOn(freq, acc, slide) {
        this.target = freq;
        if (slide !== 0) {
            this.sliding = true;
            return;
        }
        this.sliding = false;
        this.freq = freq;
        const a = acc !== 0 ? this.accent : 0;
        if (a > 0)
            this.sweep = Math.min(1, this.sweep + 0.5 * a); // consecutive accents open the filter further
        this.envAmt = this.env * 10 * (1 + a * (1 + this.sweep));
        this.fenv = 1;
        this.fenvK = Math.exp(-1 / ((a > 0 ? this.accDecay : decayTau(this.decay)) * this.fs)); // accented notes have their own decay
        this.veg = 1;
        this.ampTarget = 0.5 + 0.5 * a;
    }
    noteOff() { this.ampTarget = 0; }
    render(out, offset, n) {
        const diode = this.filter >= 0.5;
        const kStock = (diode ? exports.DIODE_K : exports.LADDER_K) * this.reso / 20;
        const k = this.selfOsc >= 0.5 ? kStock * 1.3 : kStock; // 1.3x reaches past self-oscillation for both filters
        const comp = 1 + kStock * (diode ? DIODE_COMP : LADDER_COMP);
        const base = 60 * Math.pow(100, this.cutoff);
        const maxFc = 0.45 * this.fs;
        for (let i = 0; i < n; i++) {
            let acc = 0;
            for (let o = 0; o < OS; o++) {
                // oscillator
                if (this.sliding)
                    this.freq += (this.target - this.freq) * this.kSlide;
                const dt = this.freq / this.fs;
                this.phase += dt;
                if (this.phase >= 1)
                    this.phase -= 1;
                let x;
                if (this.wave < 0.5) {
                    x = 2 * this.phase - 1 - polyBlep(this.phase, dt);
                }
                else {
                    let p2 = this.phase + 0.5;
                    if (p2 >= 1)
                        p2 -= 1;
                    x = (this.phase < 0.5 ? 1 : -1) + polyBlep(this.phase, dt) - polyBlep(p2, dt);
                }
                // envelopes
                this.fenv *= this.fenvK;
                this.sweep *= this.kSweep;
                this.amp += (this.ampTarget - this.amp) * (this.ampTarget > this.amp ? this.kAtt : this.kRel);
                this.veg *= this.vegK;
                // filter: envelope, key tracking, audio-rate FM from the previous output
                const mod = Math.pow(this.freq / 110, this.tracking) * Math.pow(2, this.fm * 8 * this.yPrev);
                const fc = Math.min(maxFc, Math.min(16000, base * (1 + this.envAmt * this.fenv) * mod));
                const g = Math.tan(Math.PI * fc / this.fs);
                x *= this.drive;
                const y = diode ? this.diode.tick(x, g, k) : this.ladder.tick(x, g, k);
                this.yPrev = y * (this.amp * this.veg);
                acc += this.yPrev;
            }
            let o = acc / OS * GAIN * comp; // decimate by averaging, make up resonance level loss
            if (this.muffler >= 0.5) {
                const m = this.muffler >= 1.5 ? 4 : 1.5;
                o = Math.tanh(o * m) / m;
            }
            out[offset + i] = o;
        }
    }
}
exports.Voice303 = Voice303;

return exports;})();
const tr808=(()=>{const exports={};
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Tr808 = exports.span = exports.KNOBS808 = exports.VOICES808 = exports.V808 = void 0;
// TR-808 voice engine: all sixteen voices, sample by sample. AssemblyScript twin: assembly/tr808.ts — keep the
// two in sync; src/dsp/tr808.test.ts renders both from the same events and checks they match.
// Numbers from the TR-808 Service Notes (1981) chart on p.14 (frequency, decay to 1/10 at SHORT / MID / LONG,
// normal / accented level) unless marked. Werner, Abel & Smith (DAFx-14) for the BD, Werner (ICMC 2014) for
// the six metal oscillators and band-passes. "unsourced" = picked by ear
exports.V808 = { BD: 0, SD: 1, LT: 2, MT: 3, HT: 4, LC: 5, MC: 6, HC: 7, RS: 8, CL: 9, CP: 10, MA: 11, CB: 12, CY: 13, OH: 14, CH: 15 };
exports.VOICES808 = Object.keys(exports.V808);
// Knobs each voice reads at hit time (p0, p1). Congas share the toms' TUNING knobs, as on the 808
exports.KNOBS808 = {
    BD: ['BDtone', 'BDdec'], SD: ['SDtone', 'SDsnap'], LT: ['LTtune'], MT: ['MTtune'], HT: ['HTtune'],
    LC: ['LTtune'], MC: ['MTtune'], HC: ['HTtune'], CY: ['CYtone', 'CYdec'], OH: ['OHdec'],
    RS: [], CL: [], CP: [], MA: [], CB: [], CH: [],
};
const LN10 = 2.302585092994046; // decay times are to 1/10, as in the Service Notes chart
const ATTACK = 0.0003;
const LP = 0, BP = 1, HP = 2;
const SAT = 2;
const sat = (x) => SAT * Math.tanh(x / SAT);
// Output level per voice, Vpp: normal, then accented with ACCENT at max (SN p.14; CP's printed 2 Vpp read as 9)
const ACC_N = [3.5, 3, 3.5, 3, 3.5, 3.5, 3, 3.5, 3, 2.5, 3, 3, 3.5, 3.5, 3.5, 3];
const ACC_X = [10, 10, 12, 11, 12, 12, 10, 12, 10, 8, 9, 5, 12, 7, 7, 6];
// Toms then congas: TUNING low / mid / high Hz, decay s (SN p.14)
const TOMS = [[80, 90, 100, 0.2], [120, 135, 160, 0.13], [165, 185, 220, 0.1], [165, 185, 220, 0.18], [250, 280, 310, 0.1], [370, 400, 455, 0.08]];
const TOM_NOISE = [400, 480, 720]; // pink-ish noise low-pass per tom (calc from the schematic; LT unsourced)
const METAL = [205.3, 304.4, 369.6, 522.7, 540, 800]; // Werner 2014; the last two are the cowbell's
const k20 = (fs, dec) => Math.exp(-LN10 / (dec * fs));
// Knob 0..1 through the chart's SHORT / MID / LONG (or low / mid / high) points, exponentially
const span = (p, a, b, c) => p < 0.5 ? a * Math.pow(b / a, 2 * p) : b * Math.pow(c / b, 2 * p - 1);
exports.span = span;
// Bridged-T: a two-pole resonator struck by the trigger. Linear, so a new hit adds to the ringing one.
// bend: extra pitch at the attack, dying with bendTau (BD). ad: pitch rises with the ring's level (the diodes
// across the toms' and BD's resonators: high while loud, falling as it dies)
class Res {
    fs;
    y1 = 0;
    y2 = 0;
    x = 0;
    r = 0;
    f = 100;
    bend = 0;
    bk = 0;
    ad = 0;
    lvl = 0;
    ref = 1;
    constructor(fs) {
        this.fs = fs;
    }
    strike(peak, f, dec, bend, bendTau, ad) {
        this.r = k20(this.fs, dec);
        this.f = f;
        this.bend = bend;
        this.bk = Math.exp(-1 / (bendTau * this.fs));
        this.ad = ad;
        this.lvl += peak;
        this.ref = this.lvl;
        this.x += peak * Math.sin(2 * Math.PI * f * (1 + bend + ad) / this.fs);
    }
    tick() {
        const w = 2 * Math.PI * this.f * (1 + this.bend + this.ad * this.lvl / this.ref) / this.fs;
        const y = 2 * this.r * Math.cos(w) * this.y1 - this.r * this.r * this.y2 + this.x;
        this.x = 0;
        this.y2 = this.y1;
        this.y1 = y;
        this.lvl *= this.r;
        this.bend *= this.bk;
        return y;
    }
}
// Exponential decay VCA with a short attack. cut(): the CH ending an OH (SN p.6: Q23 closes the OH decay)
class Env {
    fs;
    e = 0;
    h = 0;
    k = 1;
    a = 1;
    constructor(fs) {
        this.fs = fs;
    }
    trig(peak, dec, attack) { this.h = peak; this.k = k20(this.fs, dec); this.a = 1 - Math.exp(-1 / (attack * this.fs)); }
    cut() { this.h = 0; }
    tick() { this.h *= this.k; this.e += (this.h - this.e) * this.a; return this.e; }
}
// 2-pole state variable filter (TPT)
class Svf {
    mode;
    ic1 = 0;
    ic2 = 0;
    k;
    a1;
    a2;
    a3;
    constructor(fs, f, q, mode) {
        this.mode = mode;
        const g = Math.tan(Math.PI * f / fs);
        this.k = 1 / q;
        this.a1 = 1 / (1 + g * (g + this.k));
        this.a2 = g * this.a1;
        this.a3 = g * this.a2;
    }
    tick(x) {
        const v3 = x - this.ic2, v1 = this.a1 * this.ic1 + this.a2 * v3, v2 = this.ic2 + this.a2 * this.ic1 + this.a3 * v3;
        this.ic1 = 2 * v1 - this.ic1;
        this.ic2 = 2 * v2 - this.ic2;
        return this.mode === LP ? v2 : this.mode === BP ? v1 : x - this.k * v1 - v2;
    }
}
function blep(t, dt) {
    if (t < dt) {
        const u = t / dt;
        return u + u - u * u - 1;
    }
    if (t > 1 - dt) {
        const u = (t - 1) / dt;
        return u * u + u + u + 1;
    }
    return 0;
}
class Tr808 {
    fs;
    seed = 0x808808;
    bd;
    bdY = 0;
    bdG = 1;
    click = 0;
    clickN = 0;
    sdLo;
    sdHi;
    sdN;
    sdE;
    tom;
    tomN;
    tomE;
    rs1;
    rs2;
    cl;
    cpF;
    cpRev;
    cpN = -1;
    cpG = 0;
    cpPk = 0;
    cpK;
    cpGap;
    maF;
    maE;
    cbF;
    cbFast;
    cbSlow;
    loF;
    hiF;
    cyLoF;
    cyMidF;
    cyHiF;
    ohF;
    chF;
    cyLoE;
    cyMidE;
    cyHiE;
    ohE;
    chE;
    ph = new Float64Array(6);
    dt = new Float64Array(6);
    constructor(fs) {
        this.fs = fs;
        this.bd = new Res(fs);
        this.sdLo = new Res(fs);
        this.sdHi = new Res(fs);
        this.sdN = new Svf(fs, 2750, 0.73, HP);
        this.sdE = new Env(fs); // calc: C66/C67, R201/R202 Sallen-Key
        this.tom = [new Res(fs), new Res(fs), new Res(fs)]; // a conga is its tom with a capacitor switched (SW8-10)
        this.tomN = TOM_NOISE.map(f => new Svf(fs, f, 0.7, LP));
        this.tomE = [new Env(fs), new Env(fs), new Env(fs)];
        this.rs1 = new Res(fs);
        this.rs2 = new Res(fs);
        this.cl = new Res(fs);
        this.cpF = new Svf(fs, 1070, 2, BP);
        this.cpRev = new Env(fs); // calc 1.07 kHz; Q unsourced
        this.cpK = Math.exp(-1 / (0.0025 * fs));
        this.cpGap = Math.round(0.01 * fs); // three saws in 30 ms (SN Fig.13)
        this.maF = new Svf(fs, 7000, 0.7, HP);
        this.maE = new Env(fs); // corner: calc 5-10 kHz
        this.cbF = new Svf(fs, 900, 2, BP);
        this.cbFast = new Env(fs);
        this.cbSlow = new Env(fs); // band-pass unsourced
        this.loF = new Svf(fs, 3440, 1.5, BP);
        this.hiF = new Svf(fs, 7100, 1.5, BP); // Q unsourced
        this.cyLoF = new Svf(fs, 2500, 0.7, HP);
        this.cyMidF = new Svf(fs, 5000, 0.7, HP);
        this.cyHiF = new Svf(fs, 10500, 2, HP);
        this.ohF = new Svf(fs, 7800, 2.5, HP);
        this.chF = new Svf(fs, 11700, 2.5, HP); // calc
        this.cyLoE = new Env(fs);
        this.cyMidE = new Env(fs);
        this.cyHiE = new Env(fs);
        this.ohE = new Env(fs);
        this.chE = new Env(fs);
        for (let i = 0; i < 6; i++)
            this.dt[i] = METAL[i] / fs;
    }
    // l: LEVEL knob, a: ACCENT amount on accented steps (else 0), p0 / p1: the voice's KNOBS808
    trig(v, l, a, p0, p1) {
        const g = l * (ACC_N[v] + a * (ACC_X[v] - ACC_N[v])) / 10;
        if (g <= 0)
            return;
        if (v === 0) { // ~50 Hz (Werner; the chart says 56). Attack: >1 octave up for a few ms. TONE: 1-pole low-pass
            this.bd.strike(g, 50, (0, exports.span)(p1, 0.05, 0.3, 0.8), 1.6, 0.002, 0.06);
            this.click = g * 0.4;
            this.clickN = Math.round(0.001 * this.fs);
            this.bdG = 1 - Math.exp(-2 * Math.PI * (0, exports.span)(p0, 300, 1500, 7000) / this.fs);
        }
        else if (v === 1) { // 238 / 476 Hz, TONE mixes them, SNAPPY sets the noise (its decay unsourced)
            this.sdLo.strike(g * (1 - 0.6 * p0), 238, 0.06, 0, 0.001, 0.02);
            this.sdHi.strike(g * (0.15 + 0.6 * p0), 476, 0.06, 0, 0.001, 0.02);
            this.sdE.trig(g * 1.6 * p1, 0.15, ATTACK);
        }
        else if (v <= 7) { // toms and congas; pitch sweep depth unsourced
            const t = TOMS[v - 2], i = (v - 2) % 3;
            this.tom[i].strike(g, (0, exports.span)(p0, t[0], t[1], t[2]), t[3], 0, 0.001, 0.12);
            if (v <= 4)
                this.tomE[i].trig(g * 0.25, t[3] * 0.6, ATTACK);
        }
        else if (v === 8) {
            this.rs1.strike(g, 455, 0.01, 0, 0.001, 0);
            this.rs2.strike(g * 0.6, 1667, 0.01, 0, 0.001, 0);
        }
        else if (v === 9)
            this.cl.strike(g, 2500, 0.025, 0, 0.001, 0);
        else if (v === 10) {
            this.cpN = 0;
            this.cpPk = g * 2.5;
            this.cpRev.trig(g * 1.2, 0.12, 0.004);
        }
        else if (v === 11)
            this.maE.trig(g * 1.5, 0.03, 0.002);
        else if (v === 12) {
            this.cbFast.trig(g * 0.25, 0.02, ATTACK);
            this.cbSlow.trig(g * 0.1, 0.1, ATTACK);
        } // two-stage (SN p.6), 50 ms overall
        else if (v === 13) { // DECAY sets the low bands, the top band is short; TONE mostly that top band (Werner)
            const d = (0, exports.span)(p1, 0.35, 0.8, 1.2);
            this.cyLoE.trig(g * 0.5, d, ATTACK);
            this.cyMidE.trig(g * 0.5, d * 0.6, ATTACK);
            this.cyHiE.trig(g * (0.1 + 0.9 * p0), 0.15, ATTACK);
        }
        else if (v === 14)
            this.ohE.trig(g, (0, exports.span)(p0, 0.09, 0.45, 0.6), ATTACK);
        else {
            this.chE.trig(g * 2, 0.05, ATTACK);
            this.ohE.cut();
        }
    }
    render(out, off, n) {
        for (let i = 0; i < n; i++) {
            let s = this.seed;
            s ^= s << 13;
            s ^= s >>> 17;
            s ^= s << 5;
            this.seed = s;
            const nz = (s >>> 0) / 4294967296 * 2 - 1;
            let metal = 0, cb = 0;
            for (let j = 0; j < 6; j++) {
                const p = this.ph[j], dt = this.dt[j];
                let q = p + 0.5;
                if (q >= 1)
                    q -= 1;
                const sq = (p < 0.5 ? 1 : -1) + blep(p, dt) - blep(q, dt);
                metal += sq;
                if (j >= 4)
                    cb += sq;
                let np = p + dt;
                if (np >= 1)
                    np -= 1;
                this.ph[j] = np;
            }
            let x = this.bd.tick();
            if (this.clickN > 0) {
                x += this.click;
                this.clickN--;
            }
            this.bdY += (x - this.bdY) * this.bdG;
            let cpB = 0;
            if (this.cpN >= 0 && this.cpN < 3 * this.cpGap) {
                if (this.cpN % this.cpGap === 0)
                    this.cpG = this.cpPk;
                cpB = this.cpG;
                this.cpG *= this.cpK;
                this.cpN++;
            }
            const lo = this.loF.tick(metal), hi = this.hiF.tick(metal);
            out[off + i] = this.bdY
                + this.sdLo.tick() + this.sdHi.tick() + this.sdN.tick(nz) * this.sdE.tick()
                + this.tom[0].tick() + this.tom[1].tick() + this.tom[2].tick()
                + this.tomN[0].tick(nz) * this.tomE[0].tick() + this.tomN[1].tick(nz) * this.tomE[1].tick() + this.tomN[2].tick(nz) * this.tomE[2].tick()
                + Math.tanh(2 * (this.rs1.tick() + this.rs2.tick())) * 0.5 + this.cl.tick() // RS: the swing VCA's harmonics (SN p.6)
                + this.cpF.tick(nz) * (cpB + this.cpRev.tick()) + this.maF.tick(nz) * this.maE.tick()
                + this.cbF.tick(cb) * (this.cbFast.tick() + this.cbSlow.tick())
                + sat(this.cyLoF.tick(lo)) * this.cyLoE.tick() + sat(this.cyMidF.tick(hi)) * this.cyMidE.tick() + sat(this.cyHiF.tick(hi)) * this.cyHiE.tick()
                + sat(this.ohF.tick(hi)) * this.ohE.tick() + sat(this.chF.tick(hi)) * this.chE.tick();
        }
    }
}
exports.Tr808 = Tr808;

return exports;})();
const tr606=(()=>{const exports={};
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Tr606 = exports.OH = exports.CH = exports.CY = exports.HT = exports.LT = exports.SD = exports.BD = void 0;
// TR-606 voice engine: all seven parts, sample by sample. AssemblyScript twin: assembly/tr606.ts — keep the
// two in sync; src/dsp/tr606.test.ts renders both from the same events and checks they match.
// Circuit model: bridged-T resonators struck by the trigger (drums), white noise through 2-pole filters
// (snare, tom tails), six square oscillators mixed into one metal source (hats, cymbal), CH and OH on one VCA
exports.BD = 0, exports.SD = 1, exports.LT = 2, exports.HT = 3, exports.CY = 4, exports.CH = 5, exports.OH = 6;
const LN1000 = 6.907755278982137; // decay times are to -60dB
const ATTACK = 0.0003; // VCA attack time constant: no click when a hat retriggers (or chokes) mid-decay
// Metal path ceiling: the circuit cannot swing past its supply, so the needles where several square edges
// line up come out rounded instead of towering over the hat (and clipping 16-bit stems)
const SAT = 2; // ~3x the metal's RMS: ordinary waveforms pass, only the needles bend
const sat = (x) => SAT * Math.tanh(x / SAT);
const METAL = [245, 306, 365, 415, 437, 619];
const LP = 0, BP = 1, HP = 2;
const coef = (fs, dec) => Math.exp(-LN1000 / (dec * fs));
// Bridged-T: two-pole resonator. An impulse of peak * sin(w) rings as peak * sin, down 60dB after dec seconds
class Res {
    y1 = 0;
    y2 = 0;
    x = 0;
    a1;
    a2;
    s;
    constructor(fs, f, dec) {
        const r = coef(fs, dec), w = 2 * Math.PI * f / fs;
        this.a1 = 2 * r * Math.cos(w);
        this.a2 = r * r;
        this.s = Math.sin(w);
    }
    strike(peak) { this.x += peak * this.s; }
    tick() {
        const y = this.a1 * this.y1 - this.a2 * this.y2 + this.x;
        this.x = 0;
        this.y2 = this.y1;
        this.y1 = y;
        return y;
    }
}
// Exponential decay VCA with a short attack
class Env {
    fs;
    e = 0;
    h = 0;
    k = 1;
    a;
    constructor(fs) {
        this.fs = fs;
        this.a = 1 - Math.exp(-1 / (ATTACK * fs));
    }
    trig(peak, dec) { this.h = peak; this.k = coef(this.fs, dec); }
    tick() { this.h *= this.k; this.e += (this.h - this.e) * this.a; return this.e; }
}
// 2-pole state variable filter (TPT): same response as a bilinear (RBJ) biquad
class Svf {
    mode;
    ic1 = 0;
    ic2 = 0;
    k;
    a1;
    a2;
    a3;
    constructor(fs, f, q, mode) {
        this.mode = mode;
        const g = Math.tan(Math.PI * f / fs);
        this.k = 1 / q;
        this.a1 = 1 / (1 + g * (g + this.k));
        this.a2 = g * this.a1;
        this.a3 = g * this.a2;
    }
    tick(x) {
        const v3 = x - this.ic2, v1 = this.a1 * this.ic1 + this.a2 * v3, v2 = this.ic2 + this.a2 * this.ic1 + this.a3 * v3;
        this.ic1 = 2 * v1 - this.ic1;
        this.ic2 = 2 * v2 - this.ic2;
        return this.mode === LP ? v2 : this.mode === BP ? v1 : x - this.k * v1 - v2;
    }
}
// Band-limited square (polyBLEP): the hats sit above 7kHz, where a naive square would alias
function blep(t, dt) {
    if (t < dt) {
        const u = t / dt;
        return u + u - u * u - 1;
    }
    if (t > 1 - dt) {
        const u = (t - 1) / dt;
        return u * u + u + u + 1;
    }
    return 0;
}
class Tr606 {
    bd1;
    bd2;
    sd;
    lt;
    ht;
    sdN;
    ltN;
    htN;
    hatF;
    cyLoF;
    cyHiF;
    sdE;
    ltE;
    htE;
    hatE;
    cyLoE;
    cyHiE;
    ph = new Float64Array(6);
    dt = new Float64Array(6);
    seed = 0x12345678;
    constructor(fs) {
        this.bd1 = new Res(fs, 60, 0.32);
        this.bd2 = new Res(fs, 130, 0.05);
        this.sd = new Res(fs, 230, 0.07);
        this.lt = new Res(fs, 150, 0.25);
        this.ht = new Res(fs, 220, 0.2);
        this.sdN = new Svf(fs, 1500, 1, HP);
        this.ltN = new Svf(fs, 700, 1, LP);
        this.htN = new Svf(fs, 900, 1, LP);
        this.hatF = new Svf(fs, 7500, 1, HP);
        this.cyLoF = new Svf(fs, 3800, 1.2, BP);
        this.cyHiF = new Svf(fs, 7800, 1.2, BP);
        this.sdE = new Env(fs);
        this.ltE = new Env(fs);
        this.htE = new Env(fs);
        this.hatE = new Env(fs);
        this.cyLoE = new Env(fs);
        this.cyHiE = new Env(fs);
        for (let i = 0; i < 6; i++)
            this.dt[i] = METAL[i] / fs;
    }
    // l: level with accent applied. step: one 16th in seconds (the 606 derives OH decay from its clock)
    trig(v, l, step) {
        if (v === exports.BD) {
            this.bd1.strike(l * 0.85);
            this.bd2.strike(l * 0.35);
        }
        else if (v === exports.SD) {
            this.sd.strike(l * 0.45);
            this.sdE.trig(l * 0.6, 0.18);
        }
        else if (v === exports.LT) {
            this.lt.strike(l * 0.75);
            this.ltE.trig(l * 0.12, 0.3);
        }
        else if (v === exports.HT) {
            this.ht.strike(l * 0.75);
            this.htE.trig(l * 0.12, 0.25);
        }
        else if (v === exports.CY) {
            this.cyLoE.trig(l * 0.2, 0.3);
            this.cyHiE.trig(l * 0.25, 1.1);
        }
        else if (v === exports.CH)
            this.hatE.trig(l * 0.6, 0.04);
        else if (v === exports.OH)
            this.hatE.trig(l * 0.6, step * 2.4);
    }
    render(out, off, n) {
        for (let i = 0; i < n; i++) {
            let s = this.seed;
            s ^= s << 13;
            s ^= s >>> 17;
            s ^= s << 5;
            this.seed = s;
            const nz = (s >>> 0) / 4294967296 * 2 - 1;
            let metal = 0;
            for (let j = 0; j < 6; j++) {
                const p = this.ph[j], dt = this.dt[j];
                let q = p + 0.5;
                if (q >= 1)
                    q -= 1;
                metal += (p < 0.5 ? 1 : -1) + blep(p, dt) - blep(q, dt);
                let np = p + dt;
                if (np >= 1)
                    np -= 1;
                this.ph[j] = np;
            }
            out[off + i] = this.bd1.tick() + this.bd2.tick() + this.sd.tick() + this.lt.tick() + this.ht.tick()
                + this.sdN.tick(nz) * this.sdE.tick() + this.ltN.tick(nz) * this.ltE.tick() + this.htN.tick(nz) * this.htE.tick()
                + sat(this.hatF.tick(metal)) * this.hatE.tick()
                + sat(this.cyLoF.tick(metal)) * this.cyLoE.tick() + sat(this.cyHiF.tick(metal)) * this.cyHiE.tick();
        }
    }
}
exports.Tr606 = Tr606;

return exports;})();
const tr909=(()=>{const exports={};
"use strict";
// 909 drum DSP. Every hit becomes a few components (oscillator, filtered noise, or 6-bit ROM playback), each
// through its own envelope: recipe() turns a hit into components, Drum909 renders them. Pure (no imports,
// no DOM, no Web Audio) so it runs in the AudioWorklet and in tests. assembly/tr909.ts is a line-by-line
// AssemblyScript port of Drum909. Keep them in sync; tr909.test.ts checks they match.
// Filters use the Web Audio BiquadFilterNode formulas and envelopes its ramps, so the sound carries over
// from the node-graph version
Object.defineProperty(exports, "__esModule", { value: true });
exports.Drum909 = exports.MAX_COMPS = exports.E_BURST = exports.E_EXP = exports.F_BP = exports.F_HP = exports.F_LP = exports.F_NONE = exports.W_SQUARE = exports.W_SINE = exports.K_PCM = exports.K_NOISE = exports.K_OSC = exports.KNOBS = exports.VOICES = exports.PCM_RATE = void 0;
exports.recipe = recipe;
exports.makeRom = makeRom;
exports.PCM_RATE = 18000; // the cymbal ROMs' sample clock at TUNE = center
exports.VOICES = ['BD', 'SD', 'LT', 'MT', 'HT', 'RS', 'CP', 'CH', 'OH', 'CR', 'RD'];
// Knobs each voice reads at hit time, in the order recipe() takes them
exports.KNOBS = {
    BD: ['BDtune', 'BDatk', 'BDdec'], SD: ['SDtune', 'SDtone', 'SDsnap'],
    LT: ['LTtune', 'LTdec'], MT: ['MTtune', 'MTdec'], HT: ['HTtune', 'HTdec'], RS: [], CP: [],
    CH: ['CHtune', 'CHdec'], OH: ['OHtune', 'OHdec'], CR: ['CRtune'], RD: ['RDtune'],
};
exports.K_OSC = 0, exports.K_NOISE = 1, exports.K_PCM = 2;
exports.W_SINE = 0, exports.W_SQUARE = 1;
exports.F_NONE = 0, exports.F_LP = 1, exports.F_HP = 2, exports.F_BP = 3;
exports.E_EXP = 0, exports.E_BURST = 1;
exports.MAX_COMPS = 48;
const BURSTS = 4, BURST_GAP = 0.011, CHOKE_TAU = 0.005;
const comp = (c) => ({
    kind: 0, delay: 0, dur: 0, wave: 0, f0: 0, f1: 0, glide: 0, ft: 0, ff: 0, fq: 1, lp: 0, rom: 0, rate: 1, env: 0, peak: 0, dec: 0, group: 0, ...c,
});
const tuned = (v, oct) => 2 ** ((v - 0.5) * oct);
const osc = (f0, f1, glide, peak, dec, wave = exports.W_SINE) => comp({ kind: exports.K_OSC, wave, f0, f1, glide, peak, dec, dur: dec });
const noise = (ft, ff, dur, peak, dec, more = {}) => comp({ kind: exports.K_NOISE, ft, ff, dur, peak, dec, ...more });
const pcm = (rom, rate, peak, dec, group = 0) => comp({ kind: exports.K_PCM, rom, rate, peak, dec, dur: dec, group });
// A hit at level l (accent already applied) with the voice's KNOBS values p; a = accent amount (0 = none)
function recipe(v, l, p, a = 0) {
    switch (v) {
        case 'BD': { // near-sine with a pitch dive (time constant = TUNE), click of pulse + lowpassed noise (ATTACK)
            // Rest pitch about 56 Hz, set by R27 to +15 V on the original (circuit notes in HelveticaScenario/operator#169)
            // Accent also stretches the amp decay (on the original it changes EG1's level and decay; Sound On Sound)
            const d = (0.15 + 1.05 * p[2]) * (1 + 0.4 * a), atk = p[1];
            return [osc(246, 56, -(0.008 + 0.06 * p[0]), l, d), osc(1000, 1000, 0.001, l * 0.3 * atk, 0.002, exports.W_SQUARE),
                noise(exports.F_LP, 3000, 0.02, l * 0.5 * atk, 0.015)];
        }
        case 'SD': { // noise-led: attack crack, TONE opens the noise lowpass, SNAPPY sets its level
            const m = tuned(p[0], 0.6), tn = p[1];
            return [osc(300 * m, 190 * m, 0.02, l * 0.45, 0.07), osc(520 * m, 340 * m, 0.02, l * 0.2, 0.05),
                noise(exports.F_HP, 200, 0.02, l * 0.5, 0.015), noise(exports.F_HP, 500, 0.4, l * 1.1 * p[2], 0.16 + 0.14 * tn, { lp: 5000 + 13000 * tn })];
        }
        case 'LT':
        case 'MT':
        case 'HT': {
            const fr = { LT: 95, MT: 140, HT: 200 }[v] * tuned(p[0], 1), d = 0.15 + 0.7 * p[1];
            return [osc(fr * 1.6, fr, 0.08, l * 0.8, d), noise(exports.F_LP, fr * 8, 0.05, l * 0.12, 0.05)];
        }
        case 'RS': // two resonant pings (1 ms of noise into a Q 30 bandpass) and a tick
            return [noise(exports.F_BP, 500, 0.001, l * 24, 0.04, { fq: 30 }), noise(exports.F_BP, 1700, 0.001, l * 16, 0.025, { fq: 30 }),
                noise(exports.F_HP, 4000, 0.004, l * 0.3, 0.004)];
        case 'CP': // bandpassed noise hit four times 11 ms apart, then a reverb-like tail
            return [noise(exports.F_BP, 1140, 0.05, l * 4, 0.006, { fq: 2, env: exports.E_BURST }),
                noise(exports.F_BP, 1140, 0.3, l * 1.6, 0.25, { fq: 2, delay: 0.033 })];
        case 'CH': return [pcm(0, tuned(p[0], 1), l * 0.7, 0.03 + 0.12 * p[1], 1)];
        case 'OH': return [pcm(0, tuned(p[0], 1), l * 0.7, 0.15 + 0.75 * p[1], 1)];
        case 'CR': return [pcm(1, tuned(p[0], 1), l * 0.6, 2)];
        case 'RD': return [pcm(2, tuned(p[0], 1), l * 0.6, 1.8)];
    }
}
const METALS = [
    // 909 hats and ride have marked resonances between 3 and 5 kHz (DJ TechTools / Hannes Bieger)
    // HH is mostly noise: a recorded hi-hat is a 'shh' with a metallic tint, not a chord (audibly so on OH)
    { dur: 0.9, n: 200, lo: 2500, hi: 8800, ring: 0.3, bell: [3350, 4100, 4750], bellAmp: 1, noise: 1.6, hp: 2500 }, // HH
    { dur: 2, n: 90, lo: 450, hi: 8800, ring: 0.9, noise: 0.6, crash: 1.2, hp: 1800 }, // CR
    // RD keeps an audible ping (more tonal than the hats) over a wash
    { dur: 1.8, n: 150, lo: 2000, hi: 8800, ring: 0.6, bell: [3150, 3600, 4200, 4900], bellAmp: 1.5, noise: 0.6, hp: 1500 }, // RD
];
const hipass = (f, fs) => {
    const w = 2 * Math.PI * f / fs, al = Math.sin(w) / Math.SQRT2, c = Math.cos(w), a0 = 1 + al;
    const b0 = (1 + c) / 2 / a0, b1 = -(1 + c) / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    return (x) => { const y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
};
function metal({ dur, n: np, lo, hi, ring, bell = [], bellAmp = 3, noise, crash = 0, hp }) {
    let seed = 909;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const parts = [
        ...Array.from({ length: np }, () => { const f = lo * (hi / lo) ** rnd(); return [f, 0.5 + rnd(), ring * Math.sqrt(lo / f) * (0.6 + 0.8 * rnd())]; }),
        ...bell.map(f => [f, bellAmp, ring * 2]),
    ].map(([f, a, d]) => ({ w: 2 * Math.PI * f / exports.PCM_RATE, a, k: Math.exp(-1 / (d * exports.PCM_RATE)), ph: rnd() * 6.28 }));
    const n = dur * exports.PCM_RATE | 0, v = new Float64Array(n), h1 = hipass(hp, exports.PCM_RATE), h2 = hipass(hp, exports.PCM_RATE);
    let pk = 0;
    for (let i = 0; i < n; i++) {
        let m = 0;
        for (const p of parts) {
            m += p.a * Math.sin(p.w * i + p.ph);
            p.a *= p.k;
        }
        const t = i / exports.PCM_RATE, nz = (rnd() * 2 - 1) * (noise * Math.exp(-t / ring) + crash * Math.exp(-t / 0.04));
        v[i] = h2(h1(m / Math.sqrt(parts.length) + nz));
        pk = Math.max(pk, Math.abs(v[i]));
    }
    return Int8Array.from(v, x => Math.round(x / pk * 31));
}
// All three ROMs back to back, and each one's length
function makeRom() {
    const roms = METALS.map(metal), data = new Int8Array(roms.reduce((a, r) => a + r.length, 0));
    roms.reduce((off, r) => { data.set(r, off); return off + r.length; }, 0);
    return { data, lens: roms.map(r => r.length) };
}
// ---- Renderer ----
class Drum909 {
    fs;
    rom = new Int8Array(0);
    romOff = [0, 0, 0];
    romLen = [0, 0, 0];
    noiseState = 0x9091909;
    chokeK;
    // component slots (struct of arrays, like the AssemblyScript port)
    on = new Int32Array(exports.MAX_COMPS);
    kind = new Int32Array(exports.MAX_COMPS);
    n = new Int32Array(exports.MAX_COMPS);
    delay = new Int32Array(exports.MAX_COMPS);
    life = new Int32Array(exports.MAX_COMPS);
    src = new Int32Array(exports.MAX_COMPS);
    wave = new Int32Array(exports.MAX_COMPS);
    envMode = new Int32Array(exports.MAX_COMPS);
    group = new Int32Array(exports.MAX_COMPS);
    choking = new Int32Array(exports.MAX_COMPS);
    glideN = new Int32Array(exports.MAX_COMPS);
    hasLp = new Int32Array(exports.MAX_COMPS);
    romIdx = new Int32Array(exports.MAX_COMPS);
    burstGap = new Int32Array(exports.MAX_COMPS);
    freq = new Float64Array(exports.MAX_COMPS);
    f1 = new Float64Array(exports.MAX_COMPS);
    fMul = new Float64Array(exports.MAX_COMPS);
    fApp = new Float64Array(exports.MAX_COMPS);
    phase = new Float64Array(exports.MAX_COMPS);
    g = new Float64Array(exports.MAX_COMPS);
    gK = new Float64Array(exports.MAX_COMPS);
    peak = new Float64Array(exports.MAX_COMPS);
    pos = new Float64Array(exports.MAX_COMPS);
    step = new Float64Array(exports.MAX_COMPS);
    // two biquads per slot: coefficients b0 b1 b2 a1 a2 and state x1 x2 y1 y2
    bq = new Float64Array(exports.MAX_COMPS * 18);
    next = 0;
    constructor(sampleRate) {
        this.fs = sampleRate;
        this.chokeK = Math.exp(-1 / (CHOKE_TAU * sampleRate));
    }
    setRom(data, lens) {
        this.rom = data;
        let off = 0;
        for (let i = 0; i < 3; i++) {
            this.romOff[i] = off;
            this.romLen[i] = lens[i];
            off += lens[i];
        }
    }
    // Cut every ringing component of a group (the 909's hats share one voice)
    choke(group) {
        for (let s = 0; s < exports.MAX_COMPS; s++)
            if (this.on[s] !== 0 && this.group[s] === group)
                this.choking[s] = 1;
    }
    add(kind, delay, dur, wave, f0, f1, glide, ft, ff, fq, lp, rom, rate, env, peak, dec, group) {
        if (peak <= 0)
            return;
        const fs = this.fs;
        let s = -1;
        for (let i = 0; i < exports.MAX_COMPS; i++)
            if (this.on[i] === 0) {
                s = i;
                break;
            }
        if (s < 0) {
            s = this.next;
            this.next = (this.next + 1) % exports.MAX_COMPS;
        } // all busy: steal round-robin
        this.on[s] = 1;
        this.kind[s] = kind;
        this.n[s] = 0;
        this.group[s] = group;
        this.choking[s] = 0;
        this.delay[s] = Math.round(delay * fs);
        this.src[s] = Math.round(dur * fs);
        this.life[s] = Math.round(Math.max(dur, dec) * fs);
        this.wave[s] = wave;
        this.envMode[s] = env;
        this.peak[s] = peak;
        this.g[s] = peak;
        if (env === exports.E_BURST) {
            this.gK[s] = Math.exp(-1 / (dec * fs));
            this.burstGap[s] = Math.round(BURST_GAP * fs);
            this.life[s] = Math.round(dur * fs);
        }
        else
            this.gK[s] = Math.pow(0.001 / peak, 1 / (dec * fs));
        this.freq[s] = f0;
        this.f1[s] = f1;
        this.phase[s] = 0;
        if (glide > 0) {
            this.glideN[s] = Math.round(glide * fs);
            this.fMul[s] = Math.pow(f1 / f0, 1 / (glide * fs));
            this.fApp[s] = 0;
        }
        else {
            this.glideN[s] = 0;
            this.fMul[s] = 1;
            this.fApp[s] = glide < 0 ? 1 - Math.exp(1 / (glide * fs)) : 0;
        }
        this.romIdx[s] = rom;
        this.pos[s] = 0;
        this.step[s] = rate * exports.PCM_RATE / fs;
        this.setBiquad(s * 18, ft, ff, fq);
        this.hasLp[s] = lp > 0 ? 1 : 0;
        if (lp > 0)
            this.setBiquad(s * 18 + 9, exports.F_LP, lp, 1);
    }
    // BiquadFilterNode coefficients (Web Audio spec): lowpass / highpass Q in dB, bandpass Q linear
    setBiquad(o, type, f, q) {
        const b = this.bq;
        for (let i = 0; i < 9; i++)
            b[o + i] = 0;
        if (type === exports.F_NONE) {
            b[o] = 1;
            return;
        }
        const w = 2 * Math.PI * Math.min(f, this.fs / 2) / this.fs, c = Math.cos(w), sn = Math.sin(w);
        const al = type === exports.F_BP ? sn / (2 * q) : sn / (2 * Math.pow(10, q / 20));
        const a0 = 1 + al;
        if (type === exports.F_LP) {
            b[o] = (1 - c) / 2 / a0;
            b[o + 1] = (1 - c) / a0;
            b[o + 2] = (1 - c) / 2 / a0;
        }
        else if (type === exports.F_HP) {
            b[o] = (1 + c) / 2 / a0;
            b[o + 1] = -(1 + c) / a0;
            b[o + 2] = (1 + c) / 2 / a0;
        }
        else {
            b[o] = al / a0;
            b[o + 1] = 0;
            b[o + 2] = -al / a0;
        }
        b[o + 3] = -2 * c / a0;
        b[o + 4] = (1 - al) / a0;
    }
    biquad(o, x) {
        const b = this.bq;
        const y = b[o] * x + b[o + 1] * b[o + 5] + b[o + 2] * b[o + 6] - b[o + 3] * b[o + 7] - b[o + 4] * b[o + 8];
        b[o + 6] = b[o + 5];
        b[o + 5] = x;
        b[o + 8] = b[o + 7];
        b[o + 7] = y;
        return y;
    }
    // xorshift32 white noise in -1..1
    white() {
        let x = this.noiseState;
        x ^= x << 13;
        x ^= x >>> 17;
        x ^= x << 5;
        this.noiseState = x;
        return (x >>> 0) / 4294967296 * 2 - 1;
    }
    render(out, offset, n) {
        for (let i = 0; i < n; i++)
            out[offset + i] = 0;
        for (let s = 0; s < exports.MAX_COMPS; s++) {
            if (this.on[s] === 0)
                continue;
            for (let i = 0; i < n; i++) {
                if (this.delay[s] > 0) {
                    this.delay[s]--;
                    continue;
                }
                const k = this.n[s];
                let x = 0;
                if (this.kind[s] === exports.K_OSC) {
                    const dt = this.freq[s] / this.fs;
                    this.phase[s] += dt;
                    if (this.phase[s] >= 1)
                        this.phase[s] -= 1;
                    const ph = this.phase[s];
                    if (this.wave[s] === exports.W_SINE)
                        x = Math.sin(2 * Math.PI * ph);
                    else
                        x = (ph < 0.5 ? 1 : -1) + polyBlep(ph, dt) - polyBlep(ph + 0.5 >= 1 ? ph - 0.5 : ph + 0.5, dt);
                    if (this.glideN[s] > 0) {
                        this.freq[s] *= this.fMul[s];
                        if (--this.glideN[s] === 0)
                            this.freq[s] = this.f1[s];
                    }
                    else
                        this.freq[s] += (this.f1[s] - this.freq[s]) * this.fApp[s];
                }
                else if (this.kind[s] === exports.K_NOISE) {
                    x = this.biquad(s * 18, k < this.src[s] ? this.white() : 0);
                    if (this.hasLp[s] !== 0)
                        x = this.biquad(s * 18 + 9, x);
                }
                else {
                    const p = Math.floor(this.pos[s]);
                    if (p < this.romLen[this.romIdx[s]])
                        x = this.rom[this.romOff[this.romIdx[s]] + p] / 31;
                    this.pos[s] += this.step[s];
                }
                if (this.envMode[s] === exports.E_BURST && k > 0 && k % this.burstGap[s] === 0 && k / this.burstGap[s] < BURSTS)
                    this.g[s] = this.peak[s];
                out[offset + i] += x * this.g[s];
                this.g[s] *= this.choking[s] !== 0 ? this.chokeK : this.gK[s];
                this.n[s] = k + 1;
                if (k + 1 >= this.life[s]) {
                    this.on[s] = 0;
                    break;
                }
            }
        }
    }
}
exports.Drum909 = Drum909;
function polyBlep(t, dt) {
    if (t < dt) {
        t /= dt;
        return t + t - t * t - 1;
    }
    if (t > 1 - dt) {
        t = (t - 1) / dt;
        return t * t + t + t + 1;
    }
    return 0;
}

return exports;})();

// Studio Niko Design adapter. Each style has a stable voice trim/tuning fingerprint.
// Family defaults preserve genre-specific bass and kick where a circuit replacement is unsuitable.
const palette=Object.freeze({
 acid:       [909,true, true, .60,.50],
 techno:     [909,true, true, .46,.46],
 house:      [808,false,true, .32,.56],
 tribe:      [808,true, true, .46,.67],
 electro:    [808,false,true, .57,.41],
 jungle:     [606,false,false,.62,.48],
 dnb:        [909,false,false,.57,.45],
 bass:       [808,false,false,.36,.51],
 psy:        [606,false,false,.64,.36],
 trance:     [909,false,false,.46,.39],
 hardstyle:  [909,false,false,.49,.42],
 hardcore:   [909,true, false,.61,.49],
 industrial: [606,false,false,.44,.54],
 wave:       [808,false,true, .32,.63],
});
const manual=Object.freeze({
 'Circuit 808 (MIT)':[808,false,true,.45,.5],
 'Circuit 606 (MIT)':[606,false,true,.5,.5],
 'Circuit 303 + 909 (MIT)':[909,true,true,.56,.47],
});
const bound=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
function profile(style,family,choice){
 const p=manual[choice]??palette[family];
 if(!p)throw Error('Famille sonore inconnue');
 let hash=0x811c9dc5;
 for(const c of String(style))hash=Math.imul(hash^c.codePointAt(0),0x1000193)>>>0;
 const tone=bound(p[3]+((hash&0xfff)/4095-.5)*.24);
 const decay=bound(p[4]+(((hash>>>12)&0xfff)/4095-.5)*.16);
 return {style,family,circuit:p[0],acid:p[1],circuitKick:p[2],tone,decay,fingerprint:hash};
}
let metals;
function drum(p,sr,bpm,kind,v,c,d){
 const beat=60/bpm;
 const duration=kind==='kick'?Math.min(.6,beat*(.48+.38*c.kickTail)):
  kind==='hat'? (v===3?.22:.11) : kind==='snare'?.28:.18;
 const length=Math.max(16,Math.ceil(duration*sr)),out=new Float32Array(length);
 // Imported circuit resonators need a sufficient Nyquist margin. Render at 44.1 kHz
 // for low-rate unit/preview jobs and decimate with a short box filter.
 const rate=Math.max(44100,sr),count=Math.ceil(length*rate/sr);
 const pcm=rate===sr?out:new Float32Array(count);
 let voice;
 const tint=bound(p.tone+(v-1.5)*.02+(d?(d.drumTone-.5)*.5:0));
 const decay=bound((kind==='kick'?c.kickTail:p.decay)+(d?(d.drumDecay-.5)*.45:0));
 const level=kind==='kick'?.94:kind==='hat'?.28:kind==='snare'?.48:.31;
 if(p.circuit===808){
  voice=new tr808.Tr808(rate);
  const which=kind==='kick'?0:kind==='snare'?10:kind==='perc'?5+(v%3):v===3?14:15;
  voice.trig(which,level,v*.1,kind==='kick'?bound(tint+(c.kickPunch-.5)*.45):tint,decay);
 }else if(p.circuit===606){
  voice=new tr606.Tr606(rate);
  const which=kind==='kick'?tr606.BD:kind==='snare'?tr606.SD:kind==='perc'?(v%2?tr606.LT:tr606.HT):v===3?tr606.OH:tr606.CH;
  voice.trig(which,level*(.87+.09*v)*(kind==='kick'?(0.9+.2*c.kickPunch):1),beat*.25*(.72+.65*decay));
 }else{
  voice=new tr909.Drum909(rate);
  metals??=tr909.makeRom(); // synthesis in JS; no imported drum samples or firmware.
  voice.setRom(metals.data,metals.lens);
  const which=kind==='kick'?'BD':kind==='snare'?'CP':kind==='perc'?(v%2?'RS':'MT'):v===3?'OH':'CH';
  const params=kind==='kick'?[c.kickPitch,c.kickPunch,decay]:[tint,decay,.5];
  for(const z of tr909.recipe(which,level,params,v*.12)){
   voice.add(z.kind,z.delay,z.dur,z.wave,z.f0,z.f1,z.glide,z.ft,z.ff,z.fq,z.lp,z.rom,z.rate,z.env,z.peak,z.dec,z.group);
  }
 }
 voice.render(pcm,0,pcm.length);
 if(pcm!==out){
  for(let i=0;i<length;i++){
    const a=Math.floor(i*rate/sr),b=Math.min(count,Math.floor((i+1)*rate/sr));
    let sum=0;for(let j=a;j<b;j++)sum+=pcm[j];out[i]=sum/Math.max(1,b-a);
  }
 }
 const drive=kind==='kick'?(1.05+1.6*c.kickDrive):1.17;
 const body=kind==='kick'&&d?.kickBody!==undefined?(.4+1.2*d.kickBody):1;
 for(let i=0;i<length;i++)out[i]=Math.tanh(out[i]*drive)*body*Math.min(1,i/(sr*.001),(length-i)/(sr*.014))*.9;
 return out;
}
function bass303(sr,p){
 const v=new engine.Voice303(sr);
 v.setParam(engine.P_FILTER,1);
 v.setParam(engine.P_CUTOFF,p.tone);
 v.setParam(engine.P_RESO,11);
 v.setParam(engine.P_ENV,.44);
 v.setParam(engine.P_DECAY,.12+p.decay*.7);
 v.setParam(engine.P_ACCENT,.72);
 v.setParam(engine.P_WAVE,p.circuit===808?1:0);
 return v;
}
function note303(v,p,freq,gate,accent,held,motion,patch){
 v.setParam(engine.P_CUTOFF,patch?bound(Math.log(patch.cutoff/60)/Math.log(100)):bound(p.tone+motion*.25,.16,.85));
 if(patch){
  v.setParam(engine.P_WAVE,patch.wave==='Square'?1:0);
  v.setParam(engine.P_RESO,patch.res);
  v.setParam(engine.P_ENV,bound(patch.env/6000));
  v.setParam(engine.P_DECAY,.05+patch.decay/500);
  v.setParam(engine.P_DRIVE,bound(patch.drive/100));
 }
 if(gate)v.noteOn(bound(freq,30,1600),accent?1:0,held?1:0);else v.noteOff();
}
globalThis.NikoMachineDSP=Object.freeze({profile,drum,bass303,note303});
})();
