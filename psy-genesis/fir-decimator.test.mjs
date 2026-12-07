import test from 'node:test';
import assert from 'node:assert/strict';
import {runFIRChecks} from './fir-decimator.mjs';
import {patch,synthNote} from './genesis.mjs';

test('FIR frequency response, DC, symmetry and impulse response',()=>{
  assert.equal(runFIRChecks().length,3);
});
test('FIR mode is optional, deterministic, finite and preserves note length',()=>{
  for(const index of [0,17,48,127]){
    const p=patch(index),opts={sr:44100,seconds:.15,hz:220};
    for(const oversample of [2,4,8]){
      const o={...opts,oversample};
      const legacy=synthNote(p,o),explicit=synthNote(p,{...o,decimation:'legacy'});
      assert.deepEqual(legacy,explicit);
      const fir=synthNote(p,{...o,decimation:'fir'});
      assert.equal(fir.length,legacy.length);
      assert.ok(fir.every(Number.isFinite));
      assert.ok(fir.some(x=>Math.abs(x)>.001));
      assert.notDeepEqual(fir,legacy);
      assert.deepEqual(fir,synthNote(p,{...o,decimation:'fir'}));
    }
    assert.deepEqual(synthNote(p,{...opts,oversample:1}),synthNote(p,{...opts,oversample:1,decimation:'fir'}));
  }
});
