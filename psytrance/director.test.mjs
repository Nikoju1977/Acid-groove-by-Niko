import test from 'node:test';
import assert from 'node:assert/strict';
import {planSet,reviseTrack,styles} from './director.mjs';
test('all seven genres map to existing NIKO worker style keys',()=>{for(const style of Object.keys(styles)){const p=planSet({style});assert.equal(p.tracks.length,4);assert.ok(p.tracks.every(t=>t.opts.style===style&&t.opts.masterpiece&&t.opts.masterX&&t.opts.adaptiveMix));}});
test('determinism and isolated revisions',()=>{const s=planSet({seed:99,count:7});assert.deepEqual(s,planSet({seed:99,count:7}));const n=reviseTrack(s,3);for(let i=0;i<7;i++){if(i===3){assert.notEqual(s.tracks[i].opts.seed,n.tracks[i].opts.seed);assert.equal(n.tracks[i].opts.bpm,s.tracks[i].opts.bpm);}else assert.deepEqual(s.tracks[i],n.tracks[i]);}});
test('arc, metadata, bounded duration',()=>{const s=planSet({arc:'rise',count:5,minutes:7,artist:'Niko',title:'Night'});assert.equal(s.artist,'Niko');assert.equal(s.label,'Studio Niko');assert.ok(s.tracks.every(t=>t.opts.seconds===420&&t.opts.energy===Math.round(t.energy*100)&&t.opts.key>=0&&t.opts.key<12));assert.ok(s.tracks[0].energy<s.tracks[4].energy);assert.equal(s.tracks[0].title,'Night 01');});
test('reject invalid configuration',()=>{for(const x of [{style:'invalid'},{count:25},{seed:-1},{minutes:11},{arc:'bad'}])assert.throws(()=>planSet(x));assert.throws(()=>reviseTrack(planSet(),4));});
