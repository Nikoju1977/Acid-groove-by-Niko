/* SPDX-License-Identifier: MIT */
'use strict';
((root) => {
  const names = ['Kick','Snare','Clap','Hat fermé','Hat ouvert','Rim','Tom grave','Tom aigu',
    'Shaker','Ride','Crash','Sub','Pulse','Stab','Cowbell','Impact'];
  const keys = ['1','2','3','4','q','w','e','r','a','s','d','f','z','x','c','v'];
  const clamp = (n,l,h) => Math.min(h,Math.max(l,n));
  const step = bpm => 15/clamp(bpm,45,240);
  function timeFor(n,bpm,swing) { const dt=step(bpm); return dt*(n+(n%2===1?clamp(swing,0,55)/100:0)); }
  function blank(){return Array.from({length:16},()=>Array(16).fill(0));}
  function demo(){
    const m=blank(), data={0:[0,4,8,12],1:[4,12],2:[12],3:[2,6,10,14],4:[5,13],5:[3,11],8:[1,5,9,13],11:[2,6,10,14],13:[7,15]};
    for (const [pad,steps] of Object.entries(data)) for(const [i,t] of steps.entries()) m[pad][t]=i%2===0?1:0.72;
    return m;
  }
  function synth(i,sampleRate=44100){
    const sec=[.56,.26,.23,.077,.3,.11,.44,.28,.13,.53,.9,.42,.25,.36,.19,.61][i], n=Math.round(sec*sampleRate), a=new Float32Array(n);
    let z=(0x987141a9+i)>>>0, prev=0;
    for(let j=0;j<n;j++){
      z^=z<<13; z^=z>>>17; z^=z<<5;
      const noise=(z>>>0)/2147483648-1,high=(noise-prev)*.46, t=j/sampleRate, p=Math.PI*2*t;
      prev=noise;
      const wave=(f)=>Math.sin(p*f);
      let x;
      switch(i){
      case 0:x=(.90*Math.sin(2*Math.PI*(48*t+5*(1-Math.exp(-28*t))))*Math.exp(-10*t))+.17*high*Math.exp(-135*t);break;
      case 1:x=.57*noise*Math.exp(-23*t)+.43*wave(178)*Math.exp(-32*t);break;
      case 2:x=.63*high*(Math.exp(-110*t)+Math.exp(-110*Math.abs(t-.013))+.52*Math.exp(-28*Math.abs(t-.026)));break;
      case 3:case 4:case 9:case 10:{const rates={3:68,4:15,9:11,10:5}, tone=(wave(2751)+wave(3843)+wave(4379)+wave(5167))*.12;
        x=(high*.62+tone)*Math.exp(-rates[i]*t);break;}
      case 5:x=(wave(973)*.49+wave(1471)*.27+high*.23)*Math.exp(-57*t);break;
      case 6:case 7:{const f=i===6?99:159;x=.73*Math.sin(2*Math.PI*(f*t+1.9*(1-Math.exp(-13*t))))*Math.exp(-(i===6?11:15)*t)+.12*high*Math.exp(-80*t);break;}
      case 8:x=.66*high*Math.exp(-36*t) * (.66+.34*wave(21));break;
      case 11:x=(.77*wave(49)+.13*wave(98))*Math.exp(-6.3*t);break;
      case 12:x=Math.tanh(2.4*wave(127))*.43*Math.exp(-11*t);break;
      case 13:x=.59*Math.tanh(wave(164.8)+wave(195.99)+wave(246.94))*Math.exp(-10*t);break;
      case 14:x=.51*Math.tanh(wave(537)+wave(812))*Math.exp(-22*t);break;
      default:x=(.44*wave(43)+.49*noise*Math.exp(-5*t))*Math.exp(-7*t);
      }
      a[j]=clamp(x,-1,1)*Math.min(1,t/.0018,(sec-t)/.018);
    }
    return a;
  }
  function schedule(matrix,bpm,swing,bars){
    const events=[];
    for(let n=0;n<16*bars;n++) for(let p=0;p<16;p++){
      const vel=matrix[p][n%16];
      if(vel) events.push([timeFor(n,bpm,swing),p,vel]);
    }
    return events;
  }
  function pcmWav(channels,rate,artist='Niko Studio Design',peakLimit=.95){
    const n=channels[0].length, ch=channels.length, bytes=n*ch*2;
    const tag=artist.replace(/[^\x20-\x7e]/g,'')+'\0', pad=tag.length%2, info=12+tag.length+pad;
    const a=new ArrayBuffer(44+bytes+8+info),v=new DataView(a);
    const txt=(at,str)=>{for(let i=0;i<str.length;i++)v.setUint8(at+i,str.charCodeAt(i));};
    const u16=(at,value)=>v.setUint16(at,value,true),u32=(at,value)=>v.setUint32(at,value,true);
    txt(0,'RIFF');u32(4,a.byteLength-8);txt(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,ch);u32(24,rate);
    u32(28,rate*ch*2);u16(32,ch*2);u16(34,16);txt(36,'data');u32(40,bytes);
    let peak=0;for(const c of channels)for(const x of c)if(Number.isFinite(x))peak=Math.max(peak,Math.abs(x));
    const scale=peak>peakLimit?peakLimit/peak:1;
    for(let j=0;j<n;j++)for(let c=0;c<ch;c++){
      const x=channels[c][j], clean=Number.isFinite(x)?clamp(x*scale,-1,1):0;
      v.setInt16(44+2*(j*ch+c),Math.round(clean*(clean<0?32768:32767)),true);
    }
    const at=44+bytes;txt(at,'LIST');u32(at+4,info);txt(at+8,'INFOIART');u32(at+16,tag.length);txt(at+20,tag);
    return a;
  }
  // Build a capture WAV from interleaved little-endian PCM without a full-size edit buffer.
  function captureWavParts(chunks,rate,artist='Niko Studio Design'){
    const frames=chunks.reduce((n,b)=>n+b.byteLength/4,0), bytes=frames*4;
    const fade=Math.min(Math.floor(rate*.005),Math.floor(frames/2));
    function fadeEdge(reverse){
      let k=0;
      for(let i=0;i<chunks.length&&k<fade;i++){
        const view=new DataView(chunks[reverse?chunks.length-1-i:i]), n=view.byteLength/4;
        for(let j=0;j<n&&k<fade;j++,k++){
          const at=(reverse?n-1-j:j)*4, gain=k/fade;
          for(let c=0;c<4;c+=2)view.setInt16(at+c,Math.round(view.getInt16(at+c,true)*gain),true);
        }
      }
    }
    fadeEdge(false);fadeEdge(true);
    const template=pcmWav([[],[]],rate,artist);
    const header=template.slice(0,44),tag=template.slice(44),view=new DataView(header);
    view.setUint32(4,header.byteLength+bytes+tag.byteLength-8,true);
    view.setUint32(40,bytes,true);
    return [header,...chunks,tag];
  }
  const api={names,keys,clamp,step,timeFor,blank,demo,synth,schedule,pcmWav,captureWavParts};
  if(typeof module==='object')module.exports=api;
  else root.NikoPadCore=api;
})(typeof globalThis==='undefined'?this:globalThis);
