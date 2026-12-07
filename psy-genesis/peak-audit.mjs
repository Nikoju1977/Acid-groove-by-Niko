// 4x windowed-sinc intersample peak estimate; not a certified BS.1770 meter.
export function createPeakAudit(){
 const radius=8,size=radius*2,L=new Float64Array(size),R=new Float64Array(size);
 const kernels=[.25,.5,.75].map(frac=>{const h=new Float64Array(size);let sum=0;for(let i=0;i<size;i++){const x=i-(radius-1)-frac;const w=Math.abs(x)>=radius?0:.42+.5*Math.cos(Math.PI*x/radius)+.08*Math.cos(2*Math.PI*x/radius);h[i]=(x===0?1:Math.sin(Math.PI*x)/(Math.PI*x))*w;sum+=h[i];}for(let i=0;i<size;i++)h[i]/=sum;return h;});
 let pos=0,peak=0,finished=false;
 function add(l,r){if(finished)throw Error('Peak audit already finalized');if(!Number.isFinite(l)||!Number.isFinite(r))throw Error('Nonfinite input');L[pos]=l;R[pos]=r;pos=(pos+1)%size;peak=Math.max(peak,Math.abs(l),Math.abs(r));for(const h of kernels){let a=0,b=0,k=pos;for(let i=0;i<size;i++){a+=h[i]*L[k];b+=h[i]*R[k];if(++k===size)k=0;}peak=Math.max(peak,Math.abs(a),Math.abs(b));}}
 return {add,finish(){if(!finished){for(let i=0;i<radius;i++)add(0,0);finished=true;}return peak;}};
}
