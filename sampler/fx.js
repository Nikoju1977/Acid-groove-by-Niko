/* SPDX-License-Identifier: MIT */
'use strict';
((root) => {
  const ranges={cutoff:[0,100,75],resonance:[0,100,15],drive:[0,100,0],delayMix:[0,70,0],delayTime:[40,750,250],feedback:[0,65,30]};
  const types=['off','lowpass','highpass','bandpass','notch'];
  function normalize(raw={}){
    const value={filterType:types.includes(raw?.filterType)?raw.filterType:'off'};
    for(const [key,[min,max,def]] of Object.entries(ranges)){
      const n=raw?.[key];value[key]=Number.isFinite(n)?Math.min(max,Math.max(min,Math.round(n))):def;
    }
    return value;
  }
  const cutoffHz=v=>Math.round(30*600**(v/100));
  const curves=new Map();
  function curve(n){
    if(!n)return null;
    if(!curves.has(n)){
      const k=1+n*.18, norm=Math.tanh(k);
      curves.set(n,Float32Array.from({length:1025},(_,i)=>Math.tanh(k*(i/512-1))/norm));
    }
    return curves.get(n);
  }
  function rack(c,out,settings){
    const input=c.createGain(), clean=c.createGain(), filter=c.createBiquadFilter(), filtered=c.createGain(),
      drive=c.createWaveShaper(), delay=c.createDelay(.8), loop=c.createGain(), wet=c.createGain();
    input.connect(clean).connect(drive);input.connect(filter).connect(filtered).connect(drive);
    drive.connect(out);drive.connect(delay);delay.connect(loop).connect(delay);delay.connect(wet).connect(out);
    let lastDrive=-1;
    function apply(raw,smooth=false){
      const p=normalize(raw);
      const put=(param,value)=>{
        if(smooth){param.setTargetAtTime(value,c.currentTime,.012);}
        else param.value=value;
      };
      if(p.filterType!=='off'&&filter.type!==p.filterType)filter.type=p.filterType;
      put(clean.gain,p.filterType==='off'?1:0);
      put(filtered.gain,p.filterType==='off'?0:1);
      put(filter.frequency,Math.min(c.sampleRate*.45,cutoffHz(p.cutoff)));
      put(filter.Q,p.filterType==='lowpass'||p.filterType==='highpass'?-3+p.resonance*.15:.7+p.resonance*.045);
      if(lastDrive!==p.drive){drive.curve=curve(p.drive);lastDrive=p.drive;}
      put(delay.delayTime,p.delayTime/1000);put(loop.gain,p.delayMix===0?0:p.feedback/100);
      put(wet.gain,p.delayMix/100);
    }
    apply(settings);
    return {input,apply,disconnect:()=>[input,clean,filter,filtered,drive,delay,loop,wet].forEach(n=>n.disconnect())};
  }
  const api={ranges,normalize,cutoffHz,rack};
  if(typeof module==='object')module.exports=api;else root.NikoPadFx=api;
})(globalThis);
