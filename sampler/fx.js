/* SPDX-License-Identifier: MIT */
'use strict';
((root) => {
  const ranges={cutoff:[0,100,75],resonance:[0,100,15],eqGain:[-18,18,0],drive:[0,100,0],
    crush:[0,100,0],tremDepth:[0,100,0],tremRate:[10,160,50],
    delayMix:[0,70,0],delayTime:[40,750,250],feedback:[0,65,30],verbMix:[0,70,0]};
  const types=['off','lowpass','highpass','bandpass','notch','peaking','lowshelf','highshelf'];
  const spaces=['room','plate','hall'];
  const presets={
    dub:{filterType:'lowpass',cutoff:62,resonance:30,delayMix:38,delayTime:375,feedback:48,verbMix:17,verbType:'hall'},
    tape:{filterType:'highshelf',cutoff:71,eqGain:-8,drive:30,crush:29,verbMix:9,verbType:'room'},
    pulse:{filterType:'bandpass',cutoff:56,resonance:31,tremDepth:64,tremRate:80,verbMix:23,verbType:'plate'},
    lift:{filterType:'lowshelf',cutoff:35,eqGain:6,drive:18,verbMix:15,verbType:'room'}
  };
  function normalize(raw={}){
    const value={filterType:types.includes(raw?.filterType)?raw.filterType:'off',
      verbType:spaces.includes(raw?.verbType)?raw.verbType:'room'};
    for(const [key,[min,max,def]] of Object.entries(ranges)){
      const n=raw?.[key];value[key]=Number.isFinite(n)?Math.min(max,Math.max(min,Math.round(n))):def;
    }
    return value;
  }
  const cutoffHz=v=>Math.round(30*600**(v/100));
  const bits=n=>n===0?16:Math.max(4,Math.round(12-n*.08));
  const curves=new Map(), crushed=new Map(), impulses=new WeakMap();
  function curve(n){
    if(!n)return null;
    if(!curves.has(n)){
      const k=1+n*.18, norm=Math.tanh(k);
      curves.set(n,Float32Array.from({length:1025},(_,i)=>Math.tanh(k*(i/512-1))/norm));
    }
    return curves.get(n);
  }
  function crushCurve(n){
    if(!n)return null;
    const k=bits(n);
    if(!crushed.has(k)){
      const levels=2**(k-1)-1;
      crushed.set(k,Float32Array.from({length:4097},(_,i)=>Math.round((i/2048-1)*levels)/levels));
    }
    return crushed.get(k);
  }
  function impulse(c,space){
    if(!impulses.has(c))impulses.set(c,new Map());
    const cache=impulses.get(c);
    if(cache.has(space))return cache.get(space);
    const [dur,decay,mellow,seed]={
      room:[.46,7,.35,131],plate:[1.32,6,.46,137],hall:[2.15,7,.62,149]
    }[space], sr=c.sampleRate,n=Math.max(16,Math.floor(sr*dur)), b=c.createBuffer(2,n,sr);
    for(let i=0;i<2;i++){
      const ch=b.getChannelData(i);let z=seed+i*317,sm=0;
      const pre=Math.floor(sr*(.011+i*.003));
      for(let j=pre;j<n;j++){
        z^=z<<13;z^=z>>>17;z^=z<<5;
        const x=(z>>>0)/2147483648-1;
        sm=mellow*sm+(1-mellow)*x;
        ch[j]=sm*Math.exp(-(j-pre)/(n-pre)*decay)*Math.min(1,(j-pre)/(sr*.008));
      }
      for(const [t,g] of [[.023,.095],[.041,.067],[.067,-.057],[.096,.034]])ch[Math.round((t+i*.003)*sr)]+=g;
    }
    cache.set(space,b);return b;
  }
  function rack(c,out,settings){
    const input=c.createGain(), clean=c.createGain(), filter=c.createBiquadFilter(), filtered=c.createGain(),
      drive=c.createWaveShaper(), crusher=c.createWaveShaper(), amp=c.createGain(),
      delay=c.createDelay(.8), loop=c.createGain(), wet=c.createGain();
    input.connect(clean).connect(drive);input.connect(filter).connect(filtered).connect(drive);
    drive.connect(crusher).connect(amp);
    amp.connect(out);amp.connect(delay);delay.connect(loop).connect(delay);delay.connect(wet).connect(out);
    let lastDrive=-1,lastCrush=-1,lastVerb,verb,verbSend,verbWet,lfo,lfoGain;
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
      put(filter.gain,p.eqGain);
      if(lastDrive!==p.drive){drive.curve=curve(p.drive);lastDrive=p.drive;}
      if(lastCrush!==p.crush){crusher.curve=crushCurve(p.crush);lastCrush=p.crush;}
      const depth=p.tremDepth/100;
      if(depth&&!lfo){
        lfo=c.createOscillator();lfoGain=c.createGain();lfoGain.gain.value=0;
        lfo.connect(lfoGain).connect(amp.gain);lfo.start();
      }
      put(amp.gain,1-depth/2);
      if(lfo){put(lfo.frequency,p.tremRate/10);put(lfoGain.gain,depth/2);}
      put(delay.delayTime,p.delayTime/1000);put(loop.gain,p.delayMix===0?0:p.feedback/100);
      put(wet.gain,p.delayMix/100);
      if(p.verbMix&&!verb){
        verb=c.createConvolver();verbSend=c.createGain();verbWet=c.createGain();
        verbSend.gain.value=verbWet.gain.value=0;
        amp.connect(verbSend).connect(verb).connect(verbWet).connect(out);
      }
      if(verb){
        if(p.verbMix&&lastVerb!==p.verbType){verb.buffer=impulse(c,p.verbType);lastVerb=p.verbType;}
        put(verbSend.gain,p.verbMix?1:0);
        put(verbWet.gain,p.verbMix/100);
      }
    }
    apply(settings);
    return {input,apply,disconnect:()=>{
      if(lfo)try{lfo.stop();}catch{}
      [input,clean,filter,filtered,drive,crusher,amp,delay,loop,wet,verb,verbSend,verbWet,lfo,lfoGain].forEach(n=>n?.disconnect());
    }};
  }
  const api={ranges,normalize,cutoffHz,bits,presets,rack};
  if(typeof module==='object')module.exports=api;else root.NikoPadFx=api;
})(globalThis);
