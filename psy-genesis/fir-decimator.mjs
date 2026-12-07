// Experimental Blackman-windowed sinc FIR for oversampled DSP. No dependencies.
export function createFIR(os) {
  if (![2,4,8].includes(os)) throw Error('Unsupported oversampling factor');
  const delay=24*os, size=2*delay+1, cutoff=.44/os;
  const h=new Float64Array(size), ring=new Float64Array(size);
  let sum=0, pos=0;
  for(let i=0;i<size;i++){
    const d=i-delay, w=.42-.5*Math.cos(2*Math.PI*i/(size-1))+.08*Math.cos(4*Math.PI*i/(size-1));
    h[i]=(d===0?2*cutoff:Math.sin(2*Math.PI*cutoff*d)/(Math.PI*d))*w;
    sum+=h[i];
  }
  for(let i=0;i<size;i++)h[i]/=sum;
  return {delay, coefficients:h.slice(), push(x){ring[pos]=x;if(++pos===size)pos=0;}, read(){let s=0,k=pos;for(let i=0;i<size;i++){s+=h[i]*ring[k];if(++k===size)k=0;}return s;}};
}

export function runFIRChecks(){
  const results=[];
  for(const os of [2,4,8]){
    const f=createFIR(os),h=f.coefficients;
    const gain=hz=>{let re=0,im=0;for(let i=0;i<h.length;i++){const a=2*Math.PI*hz*i/(44100*os);re+=h[i]*Math.cos(a);im+=h[i]*Math.sin(a);}return 20*Math.log10(Math.max(1e-15,Math.hypot(re,im)));};
    const dc=h.reduce((a,b)=>a+b,0), pass=gain(15000),stop=gain(24000);
    let symmetry=0;for(let i=0;i<h.length;i++)symmetry=Math.max(symmetry,Math.abs(h[i]-h[h.length-1-i]));
    let impulseError=0;for(let i=0;i<h.length+2;i++){f.push(i===0?1:0);impulseError=Math.max(impulseError,Math.abs(f.read()-(h[i]||0)));}
    if(Math.abs(dc-1)>1e-12||Math.abs(pass)>.2||stop> -65||symmetry>1e-12||impulseError>1e-12)throw Error('FIR validation failed '+os);
    results.push({os,taps:h.length,delay:f.delay/os,dc,pass15kDb:pass,stop24kDb:stop,symmetry,impulseError});
  }
  return results;
}
