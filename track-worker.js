if(typeof importScripts==='function'){try{importScripts('./machine-dsp.js');}catch{};importScripts('./singularity-elite.js');}
if(typeof importScripts==='function'){try{importScripts('./recorded-conga.js','./recorded-shaker.js','./recorded-snare.js','./recorded-clave.js');}catch{globalThis.NikoRecordedDrumData=null;}}
'use strict';
// Original procedural arrangement engine with optional local CC0 drum hits.
const STYLES={
'Acid House':[125,0,0.28,0.5,0.12], 'Acid Techno':[145,0,0.52,0.8,0.08],
'Acidcore':[175,0,0.9,0.92,0.04], 'Hard Techno':[155,0,0.82,0.8,0.04],
'Hard Tekno':[170,0,0.86,0.83,0.07], 'Tribe':[160,0,0.65,0.78,0.16],
'Free Tekno':[180,0,0.85,0.85,0.1], 'Mental Tekno':[170,0,0.72,0.86,0.15],
'Hardcore':[190,0,0.96,0.65,0.03], 'Gabber':[185,0,0.97,0.65,0.04],
'Industrial Hardcore':[195,0,0.98,0.78,0.03], 'Frenchcore':[200,0,0.95,0.87,0.02],
'Uptempo Hardcore':[220,0,0.99,0.91,0.02], 'Speedcore':[270,0,0.99,0.74,0],
'Breakbeat Rave':[145,1,0.5,0.65,0.14], 'Jungle':[165,1,0.36,0.65,0.16],
'Drum and Bass':[174,1,0.58,0.75,0.08], 'Neurofunk':[174,1,0.84,0.86,0.06],
'Goa Trance':[145,2,0.35,0.9,0.02], 'Psytrance':[148,2,0.48,0.94,0.01],
'Dark Psy':[160,2,0.72,0.97,0.01], 'Hi-Tech Psy':[185,2,0.86,0.98,0.01],
'Hard Trance':[150,0,0.55,0.82,0.03], 'Hardstyle':[150,3,0.88,0.75,0.03],
'Rawstyle':[155,3,0.98,0.85,0.02], 'EBM':[125,0,0.62,0.75,0.13],
'Oldschool Rave':[140,1,0.46,0.68,0.12], 'Acid Breaks':[135,1,0.63,0.8,0.13],
"Chicago Acid":[120,0,0.24,0.68,0.18],
"Acid Jack":[128,0,0.46,0.74,0.21],
"Deep Acid":[120,0,0.2,0.56,0.16],
"Minimal Acid":[130,0,0.35,0.42,0.09],
"Acid Trance":[140,2,0.48,0.88,0.04],
"Acid Rave":[150,0,0.74,0.86,0.06],
"Acid Tekno":[165,0,0.85,0.9,0.09],
"Acid Tribe":[165,0,0.78,0.88,0.18],
"Acid Hardcore":[195,0,0.98,0.92,0.03],
"Acid Gabber":[190,0,0.99,0.86,0.04],
"Acid Frenchcore":[205,0,0.98,0.95,0.02],
"Acid Industrial":[155,0,0.92,0.74,0.04],
"Acid EBM":[130,0,0.72,0.68,0.15],
"Acid Electro":[128,1,0.48,0.65,0.15],
"Detroit Techno":[135,0,0.34,0.62,0.08],
"Industrial Techno":[150,0,0.9,0.66,0.03],
"Schranz":[160,0,0.96,0.78,0.02],
"Peak Time Techno":[138,0,0.61,0.76,0.04],
"Dub Techno":[124,0,0.22,0.38,0.12],
"Hypnotic Techno":[142,0,0.47,0.77,0.07],
"Hardgroove":[148,0,0.54,0.73,0.19],
"Tribal Techno":[140,0,0.49,0.62,0.2],
"Spiral Tekno":[170,0,0.79,0.85,0.16],
"Freetekno 23":[185,0,0.89,0.87,0.13],
"Tribe Mental":[165,0,0.76,0.91,0.14],
"Tribe Hardcore":[190,0,0.94,0.88,0.12],
"Raggatek":[185,1,0.81,0.76,0.16],
"Jungletek":[180,1,0.84,0.83,0.15],
"Hardtek Breaks":[175,1,0.86,0.81,0.1],
"Crossbreed":[180,1,0.96,0.82,0.04],
"Breakcore":[195,1,0.96,0.9,0.06],
"Darkstep":[175,1,0.93,0.8,0.05],
"Techstep":[172,1,0.81,0.7,0.07],
"Jump Up DnB":[175,1,0.73,0.66,0.11],
"Liquid DnB":[174,1,0.29,0.62,0.11],
"Happy Hardcore":[175,3,0.65,0.8,0.07],
"UK Hardcore":[170,3,0.67,0.85,0.05],
"Bouncy Techno":[160,0,0.72,0.65,0.12],
"Early Hardcore":[170,0,0.87,0.63,0.1],
"Terrorcore":[245,0,0.99,0.9,0.01],
"Splittercore 300":[300,0,1,0.92,0],
"Hardcore Breaks":[160,1,0.75,0.76,0.11],
"UK Garage":[132,1,0.24,0.55,0.23],
"Bassline House":[138,1,0.49,0.75,0.18],
"Electro Breaks":[130,1,0.52,0.67,0.12],
"Big Beat":[130,1,0.68,0.59,0.19],
"Rave Jungle":[160,1,0.51,0.73,0.2],
"Full On Psy":[145,2,0.54,0.98,0.02],
"Forest Psy":[152,2,0.67,0.89,0.03],
"Progressive Psy":[137,2,0.27,0.87,0.03],
"Psycore":[195,2,0.94,0.99,0.01],
"Twilight Psy":[150,2,0.63,0.95,0.02],
"Suomisaundi":[145,2,0.47,0.85,0.13],
"Neo Goa":[148,2,0.38,0.94,0.01],
"Hard Goa":[155,2,0.75,0.95,0.02],
"Psytek":[175,2,0.88,0.97,0.06],
"Euro Trance":[138,3,0.37,0.76,0.03],
"Hard Dance":[145,3,0.68,0.73,0.04],
"Jumpstyle":[145,3,0.83,0.66,0.08],
"Reverse Bass":[150,3,0.81,0.7,0.04],
"Euphoric Hardstyle":[150,3,0.77,0.82,0.02],
"Extra Raw":[160,3,0.99,0.91,0.01],
"Donk":[150,3,0.67,0.76,0.14],
"New Beat":[108,0,0.54,0.55,0.16],
"Dark Electro":[125,1,0.71,0.64,0.12],
"Industrial EBM":[130,0,0.83,0.61,0.09],
"Belgian Rave":[135,0,0.64,0.69,0.1],
"Warehouse Rave":[145,0,0.67,0.82,0.11],
"Acid Berlin":[140,0,0.68,0.78,0.06],
"Acid Warehouse":[152,0,0.79,0.87,0.07],
"Acid Detroit":[132,0,0.42,0.71,0.12],
"Acid Dub":[126,0,0.28,0.46,0.11],
"Acid Minimal Techno":[138,0,0.37,0.53,0.06],
"Acid Microhouse":[122,0,0.23,0.49,0.21],
"Acid Electroclash":[130,1,0.65,0.68,0.16],
"Acid Italo":[126,0,0.32,0.72,0.1],
"Acid Disco":[123,0,0.26,0.62,0.18],
"Acid UK Rave":[145,1,0.63,0.78,0.16],
"Acid Jungle":[170,1,0.71,0.87,0.13],
"Acid Neurofunk":[174,1,0.88,0.92,0.07],
"Acid Psy":[150,2,0.73,0.96,0.01],
"Acid Forest":[155,2,0.8,0.89,0.02],
"Acid Hi-Tech":[190,2,0.91,0.98,0.01],
"Acid Darkpsy":[170,2,0.87,0.94,0.02],
"Acid Rawstyle":[157,3,0.98,0.91,0.02],
"Acid Hardstyle":[150,3,0.88,0.87,0.03],
"Acid Terror":[235,0,0.99,0.96,0.01],
"Acid Speedcore":[285,0,0.99,0.91,0],
"Acid Breakcore":[200,1,0.97,0.94,0.09],
"Acid Raggatek":[188,1,0.88,0.84,0.17],
"Acid Jungletek":[183,1,0.9,0.88,0.14],
"Acid Spiral":[172,0,0.83,0.94,0.16],
"Hard Acid Groove":[154,0,0.81,0.76,0.14],
"Funky Techno":[138,0,0.46,0.62,0.23],
"Birmingham Techno":[144,0,0.8,0.6,0.05],
"Bleep Techno":[132,0,0.35,0.55,0.13],
"Detroit Electro":[128,1,0.43,0.65,0.15],
"Electro Techno":[136,1,0.57,0.72,0.11],
"Electro Industrial":[138,1,0.83,0.74,0.08],
"Hypnotic Hard Techno":[153,0,0.74,0.79,0.05],
"Groove Techno":[142,0,0.55,0.67,0.2],
"Driving Techno":[146,0,0.69,0.8,0.05],
"Dark Techno":[143,0,0.72,0.67,0.06],
"Hard Minimal":[146,0,0.72,0.43,0.04],
"Tribal House":[126,0,0.25,0.5,0.24],
"Hard House":[145,0,0.69,0.76,0.12],
"UK Hard House":[147,3,0.73,0.75,0.11],
"Nu NRG":[150,3,0.67,0.8,0.06],
"Tech Trance":[142,3,0.53,0.86,0.04],
"Uplifting Trance":[138,2,0.24,0.8,0.01],
"Dark Trance":[145,2,0.68,0.84,0.02],
"Psychedelic Techno":[136,2,0.51,0.77,0.07],
"Zenonesque":[138,2,0.48,0.89,0.04],
"Minimal Psy":[136,2,0.3,0.78,0.04],
"Psy Progressive Dark":[142,2,0.63,0.89,0.03],
"Psy DnB":[175,1,0.67,0.91,0.05],
"Halftime DnB":[170,1,0.74,0.65,0.04],
"Minimal DnB":[172,1,0.38,0.53,0.08],
"Atmospheric Jungle":[165,1,0.29,0.62,0.18],
"Ragga Jungle":[168,1,0.53,0.78,0.19],
"Dark Jungle":[170,1,0.76,0.73,0.13],
"Future Jungle":[150,1,0.58,0.76,0.12],
"Footwork":[160,1,0.48,0.71,0.16],
"Juke":[155,1,0.45,0.66,0.18],
"Baltimore Club":[132,1,0.47,0.61,0.21],
"Breaks Techno":[140,1,0.63,0.68,0.11],
"Hardcore Industrial Tekno":[195,0,0.98,0.86,0.07],
"Doomcore":[132,0,0.96,0.57,0.03],
"Millennium Hardcore":[172,0,0.92,0.69,0.04],
"Mainstream Hardcore":[180,0,0.9,0.79,0.03],
"French Tek":[170,3,0.82,0.83,0.11],
"Hardstyle Classics":[145,3,0.75,0.72,0.08],
"Deep House":[122,0,0.18,0.52,0.18],
"Tech House":[128,0,0.37,0.65,0.19],
"Progressive House":[126,0,0.25,0.68,0.07],
"Afro House":[122,0,0.23,0.58,0.21],
"Melodic House":[124,0,0.24,0.68,0.09],
"Melodic Techno":[130,0,0.42,0.76,0.06],
"Chicago House":[124,0,0.24,0.64,0.2],
"Garage House":[128,1,0.29,0.62,0.22],
"French House":[126,0,0.35,0.72,0.16],
"Disco House":[124,0,0.22,0.59,0.19],
"Classic Trance":[138,2,0.29,0.82,0.02],
"Progressive Trance":[132,2,0.25,0.72,0.02],
"Dream Trance":[136,2,0.24,0.76,0.02],
"Eurodance":[142,3,0.43,0.75,0.05],
"Hands Up":[145,3,0.48,0.8,0.04],
"Hard NRG":[150,3,0.68,0.77,0.07],
"Techstep Acid":[174,1,0.82,0.86,0.06],
"Dancefloor DnB":[174,1,0.53,0.74,0.07],
"Rollers DnB":[172,1,0.58,0.82,0.08],
"Deep DnB":[172,1,0.38,0.64,0.09],
"Dubstep":[140,1,0.68,0.66,0.03],
"Riddim Dubstep":[140,1,0.86,0.76,0.04],
"Melodic Dubstep":[140,1,0.48,0.68,0.03],
"Brostep":[145,1,0.89,0.73,0.02],
"UK Bass":[135,1,0.48,0.66,0.17],
"Grime":[140,1,0.58,0.56,0.11],
"Trap Rave":[150,1,0.67,0.67,0.12],
"Future Bass":[150,1,0.38,0.71,0.08],
"Synthwave":[112,0,0.27,0.54,0.11],
"Darkwave":[118,0,0.53,0.64,0.12],
"Electroclash":[130,1,0.56,0.67,0.14],
"EBM Oldschool":[125,0,0.67,0.74,0.13],
"Detroit Acid House":[126,0,0.37,0.7,0.19],
"Acid Dub Techno":[128,0,0.34,0.58,0.12],
"Acid Hardgroove Techno":[150,0,0.72,0.83,0.21],
"Acid Warehouse Tekno":[168,0,0.85,0.86,0.15],
"Mental Spiral Tekno":[174,0,0.78,0.92,0.17],
"Tribe Acidcore":[182,0,0.93,0.95,0.16],
"Raw Industrial Hardcore":[201,0,0.99,0.82,0.02],
"Early Gabber":[180,0,0.91,0.66,0.05],
"Doom Industrial Hardcore":[145,0,0.96,0.53,0.02],
"Acid Reverse Bass Hardstyle":[152,3,0.87,0.91,0.04],
"Rawstyle Industrial":[158,3,0.98,0.85,0.02],
"Psychedelic Hard Trance":[148,2,0.61,0.9,0.04],
"Forest Dark Psy":[158,2,0.79,0.96,0.02],
"Goa Acid Trance":[145,2,0.51,0.95,0.03],
"Twilight Hi-Tech Psy":[180,2,0.86,0.99,0.02],
"Minimal Neurofunk DnB":[174,1,0.65,0.76,0.06],
"Industrial Crossbreed DnB":[180,1,0.95,0.85,0.04],
"Atmospheric Acid Jungle":[166,1,0.46,0.78,0.17],
"Oldschool Rave Breaks":[142,1,0.5,0.73,0.23],
"Acid UK Garage":[136,1,0.42,0.76,0.25],
"Organic Afro House":[122,0,0.2,0.63,0.24],
"Deep Organic House":[120,0,0.16,0.47,0.23],
"Cinematic Melodic Techno":[128,0,0.39,0.79,0.05],
"Dark Industrial EBM":[128,0,0.81,0.72,0.13]
};

// Production profiles: kick frequency/pitch sweep/decay, drive, hats, snare,
// sub level, lead level, stereo echo, and rhythmic identity.
const KITS={
 acid:[52,150,15,2.4,.11,.13,.09,.65,.19,[0,4,8,12]],
 techno:[49,130,11,3,.12,.10,.12,.35,.28,[0,4,8,12]],
 tribe:[55,155,13,3.3,.12,.12,.09,.50,.24,[0,4,8,12]],
 hardcore:[46,205,8,6.5,.10,.11,.035,.55,.12,[0,4,8,12]],
 hardstyle:[48,210,7.5,5.5,.09,.13,.045,1,.28,[0,4,8,12]],
 psy:[55,115,24,1.6,.095,.11,.13,.85,.32,[0,4,8,12]],
 dnb:[52,145,22,2,.135,.25,.17,.65,.21,[0,6,10]],
 jungle:[57,135,23,1.9,.16,.24,.13,.50,.27,[0,6,10,14]],
 bass:[49,160,18,2.6,.11,.25,.18,.8,.22,[0,10]],
 house:[52,105,15,1.4,.12,.13,.1,.8,.24,[0,4,8,12]],
 trance:[53,130,17,1.8,.11,.13,.1,1.15,.42,[0,4,8,12]],
 industrial:[48,185,12,4,.10,.2,.11,.65,.16,[0,4,8,12]],
 electro:[54,120,21,1.8,.13,.18,.10,.8,.23,[0,6,10]],
 wave:[55,105,18,1.2,.09,.2,.08,1,.38,[0,8]]
};
function family(style,mode){
 const n=String(style||'');
 if(/Hardstyle|Rawstyle|Reverse Bass|Extra Raw|Jumpstyle|Donk|Hard NRG|Hands Up|Hard Dance|Eurodance|French Tek/i.test(n))return 'hardstyle';
 if(/Hardcore|Gabber|Frenchcore|Speedcore|Terrorcore|Splittercore|Acidcore|Acid Terror|Acid Speedcore|Doomcore/i.test(n))return 'hardcore';
 if(/Psy|Goa|Zenonesque|Suomisaundi/i.test(n))return /Psy DnB/i.test(n)?'dnb':'psy';
 if(/Trance|Nu NRG/i.test(n))return 'trance';
 if(/Jungle|Breakcore|Raggatek|Jungletek|Crossbreed/i.test(n))return 'jungle';
 if(/DnB|Drum and Bass|Neurofunk|Techstep|Darkstep/i.test(n))return 'dnb';
 if(/Dubstep|Brostep|Grime|Trap|Future Bass|UK Bass|Footwork|Juke/i.test(n))return 'bass';
 if(/EBM|Industrial|Schranz|Birmingham/i.test(n))return 'industrial';
 if(/Synthwave|Darkwave/i.test(n))return 'wave';
 if(/Tribe|Tribal|Spiral|Tekno|Hardtek|Tek 23/i.test(n))return 'tribe';
 if(/Electro|Breaks|Breakbeat|Big Beat|Garage|Oldschool Rave/i.test(n))return 'electro';
 if(/House|Disco|Italo|Acid Jack/i.test(n))return /Acid/i.test(n)?'acid':'house';
 if(/Acid/i.test(n))return 'acid';
 if(/Techno|Warehouse/i.test(n))return 'techno';
 return mode===1?'electro':mode===2?'psy':mode===3?'hardstyle':'techno';
}

const STEMS=['kick','drums','bass','acid','lead','pads','fx','premaster'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), tau=2*Math.PI;
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296}}
const SCALES={Minor:[0,2,3,5,7,8,10],Dorian:[0,2,3,5,7,9,10],Phrygian:[0,1,3,5,7,8,10],Harmonic:[0,2,3,5,7,8,11],Major:[0,2,4,5,7,9,11],Pentatonic:[0,3,5,7,10],Hijaz:[0,1,4,5,7,8,10],Locrian:[0,1,3,5,6,8,10]};
const RHYTHMS=['Four','Broken','Rolling','Tribal','Syncopated','Half','Gallop','Double'],TIMBRES=['Saw','Square','Pulse','FM','Reese','Soft','Metal','Fold'],FORMS={Club:[0,.12,.27,.39,.61,.72,.90,1],Festival:[0,.08,.20,.32,.56,.67,.94,1],Hypnotic:[0,.16,.34,.45,.66,.73,.94,1],Cinematic:[0,.18,.28,.42,.57,.77,.94,1]};
// Genre-aware phrase planner. The seed varies boundaries inside the chosen form.
function arrangement(bars,form,seed=1,fam='acid',pro=false){
 const cuts=(FORMS[form]||FORMS.Club).slice(),names=['Intro','Groove','Build','Drop I','Break','Drop II','Outro'];
 if(bars<7)return names.map((name,i)=>({name,start:Math.floor(cuts[i]*bars),end:Math.floor(cuts[i+1]*bars)})).filter(s=>s.end>s.start);
 const unit=bars>=112?8:bars>=56?4:bars>=28?2:1,edges=[0],r=rng(seed^0xb79f4d25);
 const offsets={acid:[0,.015,0,.015,-.015,0],techno:[.025,.035,.01,.025,-.025,-.02],tribe:[.01,.04,.025,.02,-.025,-.01],hardcore:[-.025,-.015,-.02,.015,-.02,.015],hardstyle:[-.02,-.02,-.01,0,.025,.01],psy:[.02,.025,.01,.025,-.005,.005],dnb:[-.02,-.01,-.015,.01,.01,.015],jungle:[.01,.02,0,.015,-.015,.01],bass:[-.025,-.02,-.02,-.01,.015,.02],house:[.02,.025,.02,.025,-.005,-.015],trance:[.01,-.015,-.015,-.02,.055,.005],industrial:[.015,.015,0,.02,-.015,0],electro:[0,.015,0,.01,0,0],wave:[-.015,-.01,-.01,-.01,.02,.01]};
 for(let i=1;i<cuts.length-1;i++){const perturb=pro?((offsets[fam]||offsets.acid)[i-1]+(r()-.5)*.045):0;const edge=Math.round((cuts[i]+perturb)*bars/unit)*unit;edges.push(clamp(edge,edges[i-1]+unit,bars-(cuts.length-1-i)*unit));}
 edges.push(bars);return names.map((name,i)=>({name,start:edges[i],end:edges[i+1]})).filter(s=>s.end>s.start);
}
const MASTER_DEFAULTS={energy:85,complexity:80,emotion:70,analog:90,variations:75,master:'Club'};
function settings(opts){if(!opts.masterpiece)return null;const p={};for(const k of ['energy','complexity','emotion','analog','variations']){let n=Number(opts[k]??MASTER_DEFAULTS[k]);p[k]=clamp(Number.isFinite(n)?n:MASTER_DEFAULTS[k],0,100)/100}p.master=['Club','Dynamic','Streaming'].includes(opts.master)?opts.master:'Club';return p}
function plan(opts){const a=Object.hasOwn(STYLES,opts.style)?STYLES[opts.style]:STYLES['Acid Techno'],fusion=Object.hasOwn(STYLES,opts.fusion)&&opts.fusion!==opts.style?opts.fusion:null,b=fusion?STYLES[fusion]:a,mix=fusion?clamp(Number(opts.blend)||0,0,100)/100:0,p=a.map((v,i)=>i===1?(mix>=.5?b[i]:v):v*(1-mix)+b[i]*mix),bpm=clamp(Number(opts.bpm)||p[0],90,300),seconds=clamp(Number(opts.seconds)||180,10,600),exact=opts.exactDuration===true,bars=Math.max(4,(exact?Math.ceil:Math.round)(seconds*bpm/240)),seed=(Number(opts.seed)>>>0)||1;return {p,bpm,bars,seconds:exact?seconds:bars*240/bpm,seed,sections:arrangement(bars,opts.form,seed,family(mix>=.5&&fusion?fusion:opts.style,p[1]),!!opts.masterpiece),style:Object.hasOwn(STYLES,opts.style)?opts.style:'Acid Techno',fusion,mix,key:Number.isInteger(Number(opts.key))&&Number(opts.key)>=0&&Number(opts.key)<12&&opts.key!==''?Number(opts.key):null,scaleName:Object.hasOwn(SCALES,opts.scale)?opts.scale:null,rhythm:RHYTHMS.includes(opts.rhythm)?opts.rhythm:'Auto',timbre:TIMBRES.includes(opts.timbre)?opts.timbre:'Auto',form:Object.hasOwn(FORMS,opts.form)?opts.form:'Club',masterpiece:settings(opts)}}

// Deterministic two-bar theme, constrained to scale degrees, with rhythmic
// rests, antecedent/consequent structure and a separate countervoice.
function composeTheme(seed,scale,fam,root){
 const r=rng(seed^0x9b713a2d),len=scale.length;
 const templates={hardcore:[0,3,6,8,11,14,16,19,22,24,27,30],acid:[0,2,5,7,10,12,16,18,21,23,26,28,30],techno:[0,6,10,14,16,22,26,30],tribe:[0,3,7,10,13,16,19,23,26,29],psy:[0,2,4,7,8,10,12,15,16,18,20,23,24,26,28,31],trance:[0,3,6,10,12,16,19,22,26,28],hardstyle:[0,4,7,8,12,16,20,23,24,28],house:[0,3,7,10,14,16,19,23,26,30],dnb:[0,3,6,11,14,16,19,22,27,30],jungle:[0,3,7,10,14,16,19,23,26,30],bass:[0,6,9,14,16,22,25,30],industrial:[0,4,6,10,12,16,20,22,26,28],electro:[0,3,7,12,16,19,23,28],wave:[0,4,8,12,16,20,24,28]};
 const hits=templates[fam]||templates.techno,theme=Array(32).fill(null),degrees=[0,1,2,3,4,5].filter(x=>x<len),shape=[0,1,2,1,3,2,1,0],offset=Math.floor(r()*2),pitch=d=>scale[((d%len)+len)%len]+12*Math.floor(d/len);
 const first=hits.filter(i=>i<16),contours=[[0,1,2,1,3,2,1,0],[0,2,1,3,2,4,2,1],[0,3,2,1,2,1,4,2],[0,1,0,2,3,2,4,1],[0,2,3,2,1,3,2,0],[0,4,3,2,3,1,2,0]];const contour=contours[Math.floor(r()*contours.length)];let notes=first.map((_,i)=>{let d=contour[(i+offset)%contour.length];if(i>1&&i%3===0&&r()<.32)d+=r()<.5?-1:1;return i===0?0:degrees[clamp(d,0,degrees.length-1)]});
 for(let i=0;i<hits.length;i++){const st=hits[i],j=i%first.length;let d=notes[j];if(st>=16&&j>=Math.max(1,first.length-2))d=i===hits.length-1?0:clamp(d+(seed%2?1:-1),0,len-1);if(i===hits.length-1)d=0;theme[st]={degree:d,note:root+24+pitch(d),length:Math.max(1,Math.min(4,(hits[i+1]??32)-st)),velocity:i%3===0?1:.74+r()*.16}}
 // Preserve the two-bar identity, but avoid flat contours and introduce a rhythmic answer.
 const melodic=['trance','house','wave','hardstyle','psy','dnb','electro'].includes(fam);
 if(melodic){const answer=hits.filter(i=>i>=16);for(let j=1;j<answer.length-1;j++){const st=answer[j],ev=theme[st];if(j%3===2){ev.degree=clamp(ev.degree+(seed%2?1:-1),0,len-1);ev.note=root+24+pitch(ev.degree);ev.velocity*=.92;}}}
 return {theme,scale,root};
}


// Seven stereo production buses with independent EQ, linked dynamics and trim.
// The processed bus sum feeds both the premaster and the master chain.
const MIX_CHANNELS=['kick','drums','bass','acid','lead','pads','fx'];
const MIX_EQ=[[24,140,0,-.8,.34,2],[100,3600,-1.2,.6,.16,2],[28,160,.8,-1.2,.17,2.4],[100,2200,-.7,.5,.13,2],[160,3000,-.6,.7,.13,2],[140,2500,-.8,-.4,.11,1.8],[160,4200,-1,-.8,.13,2]];
// NIKO PSY BEAUTIFIER: parallel harmonic color, dynamic presence control and
// high-passed stereo reflections. The kick and bass never enter this processor.
function psyBeautifier(sr,bpm,controls={},role='lead'){
 const pct=(k,d)=>Number.isFinite(controls[k])?clamp(controls[k],0,100)/100:d;
 const amount=pct('amount',.65),warm=pct('warmth',.55),air=pct('air',.45),space=pct('space',.55),smooth=pct('smoothness',.65);
 const roleGain=role==='acid'?.65:role==='pads'?.85:1;
 const coef=hz=>1-Math.exp(-tau*Math.min(hz,sr*.4)/sr);
 const low=coef(230),presence=coef(2600),high=coef(6800),attack=1-Math.exp(-1/(sr*.008)),release=1-Math.exp(-1/(sr*.11));
 const beat=60/bpm,dl=new Float32Array(Math.max(2,Math.round(sr*beat*.375))),dr=new Float32Array(Math.max(2,Math.round(sr*beat*.5)));
 let il=0,ir=0,loL=0,loR=0,pL=0,pR=0,hL=0,hR=0,env=0,wetL=0,wetR=0;
 const drive=1+2*warm;
 function color(x){return Math.tanh(x*drive)/drive-x;}
 return {l:0,r:0,run(l,r,energy=1){
  if(amount===0){this.l=l;this.r=r;return;}
  loL+=(l-loL)*low;loR+=(r-loR)*low;
  const ml=l-loL,mr=r-loR;
  pL+=(ml-pL)*presence;pR+=(mr-pR)*presence;
  hL+=(ml-hL)*high;hR+=(mr-hR)*high;
  const bandL=hL-pL,bandR=hR-pR,level=Math.max(Math.abs(bandL),Math.abs(bandR));
  env+=(level-env)*(level>env?attack:release);
  const a=amount*roleGain,cut=a*smooth*.42*clamp((env-.025)/.16,0,1);
  const x=l+a*warm*.23*color(ml)-cut*bandL+a*air*.10*(ml-hL);
  const y=r+a*warm*.23*color(mr)-cut*bandR+a*air*.10*(mr-hR);
  const tapL=dl[il],tapR=dr[ir];
  wetL+=(tapL-wetL)*presence;wetR+=(tapR-wetR)*presence;
  dl[il]=clamp(pR+wetR*.22,-1,1);dr[ir]=clamp(pL+wetL*.22,-1,1);
  il=(il+1)%dl.length;ir=(ir+1)%dr.length;
  const width=a*space*.24*(1-.45*clamp(energy,0,1));
  this.l=x+wetL*width;this.r=y+wetR*width;
 }};
}
// MASTERPIECE X: role-specific adaptive harmonic texture, moving all-pass
// diffusion, transient-sensitive dynamic presence and bounded stereo field.
// No gain-normalization claim: the existing mix/master stages remain in charge.
function psyMasterpieceX(sr,bpm,controls={},role='lead'){
 const base=psyBeautifier(sr,bpm,controls,role);
 const pct=(k,d)=>Number.isFinite(controls[k])?clamp(controls[k],0,100)/100:d;
 const amount=pct('amount',.8),rich=pct('richness',.8),motion=pct('motion',.8),depth=pct('depth',.75);
 const weight=role==='acid'?.55:role==='pads'?.85:role==='fx'?.65:1;
 const a=amount*weight,coef=hz=>1-Math.exp(-tau*Math.min(hz,sr*.4)/sr);
 const low=coef(420),mid=coef(3400),fast=coef(35),slow=coef(4),slew=coef(3);
 const delay=Math.max(8,Math.round(sr*(role==='pads'?.017:.011)));
 const ringL=new Float32Array(delay*2),ringR=new Float32Array(delay*2);
 let ix=0,loL=0,loR=0,bL=0,bR=0,ef=0,es=0,phase=0,midPower=0,sidePower=0;
 const inc=tau*bpm/(60*16*sr);
 function read(buf,d){const t=(ix+buf.length-d)%buf.length,k=Math.floor(t);return buf[k]+(buf[(k+1)%buf.length]-buf[k])*(t-k);}
 return {l:0,r:0,run(l,r,energy=1){
  if(!a){this.l=l;this.r=r;return;}
  base.run(l,r,energy);l=base.l;r=base.r;
  loL+=(l-loL)*low;loR+=(r-loR)*low;
  const hL=l-loL,hR=r-loR;
  bL+=(hL-bL)*mid;bR+=(hR-bR)*mid;
  const e=Math.max(Math.abs(hL),Math.abs(hR));ef+=(e-ef)*fast;es+=(e-es)*slow;
  const onset=clamp((ef-es)*7,0,1),tension=clamp(energy,0,1);
  phase+=inc;if(phase>=tau)phase-=tau;
  const mod=Math.sin(phase),mod2=Math.cos(phase);
  // Odd harmonics blended in parallel; bounded cubic avoids hard clipping.
  const sh=x=>{const z=clamp(x,-.8,.8);return z*(1-2*z*z);};
  const sat=a*rich*(.045+.035*tension)*(1-.55*onset);
  const tilt=a*motion*.10*mod*(1-.5*onset);
  const x=l+sat*(sh(bL)-bL)+tilt*(hL-bL);
  const y=r+sat*(sh(bR)-bR)+tilt*(hR-bR);
  // Short independently modulated reflections, fed only by upper harmonics.
  const dl=read(ringL,delay*(.72+.12*motion*mod)),dr=read(ringR,delay*(1.12+.12*motion*mod2));
  ringL[ix]=clamp(bL*.75+dr*.18,-1,1);ringR[ix]=clamp(bR*.75+dl*.18,-1,1);ix=(ix+1)%ringL.length;
  const wet=a*depth*(.09+.10*(1-tension))*(1-.65*onset);
  const m=(x+y)*.5,side=(x-y)*.5+(dl-dr)*wet;
  midPower+=(m*m-midPower)*slew;sidePower+=(side*side-sidePower)*slew;
  const cap=sidePower>midPower*.70?Math.sqrt((midPower*.70+1e-10)/(sidePower+1e-10)):1;
  this.l=m+side*cap;this.r=m-side*cap;
 }};
}
function productionBus(sr,index,trim=0,correction=null){
 const [hpHz,split,lowDb,highDb,threshold,ratio]=MIX_EQ[index],hp=1-Math.exp(-tau*hpHz/sr),lp=1-Math.exp(-tau*Math.min(split,sr*.4)/sr),attack=1-Math.exp(-1/(.008*sr)),release=1-Math.exp(-1/(.12*sr)),lowGain=10**(lowDb/20),highGain=10**(highDb/20),gain=10**(clamp(Number.isFinite(+trim)?+trim:0,-18,6)/20);
 let dcL=0,dcR=0,loL=0,loR=0,env=0,comp=1,auto=1,eqL=0,eqR=0;const eqCoef=1-Math.exp(-tau*180/sr),cut=10**(clamp(Number(correction?.lowDb)||0,-3,0)/20),trimGain=10**(clamp(Number(correction?.gainDb)||0,-4,3)/20);
 return {l:0,r:0,run(l,r,target=1){dcL+=(l-dcL)*hp;dcR+=(r-dcR)*hp;l-=dcL;r-=dcR;loL+=(l-loL)*lp;loR+=(r-loR)*lp;l=loL*lowGain+(l-loL)*highGain;r=loR*lowGain+(r-loR)*highGain;let peak=Math.max(Math.abs(l),Math.abs(r));env+=(peak-env)*(peak>env?attack:release);let wanted=env>threshold?(threshold/env)**(1-1/ratio):1;comp+=(wanted-comp)*(wanted<comp?attack:release);auto+=(target-auto)*Math.min(1,18/sr);eqL+=(l-eqL)*eqCoef;eqR+=(r-eqR)*eqCoef;this.l=(l+(cut-1)*eqL)*comp*gain*auto*trimGain;this.r=(r+(cut-1)*eqR)*comp*gain*auto*trimGain}};
}
function macroArrangement(bar,section,variation,seed=1){
 const local=bar-section.start,phrase=local%32,cycle=Math.floor(local/32)%2,amount=clamp(variation,0,1),stage=Math.floor(phrase/8),end=section.end-bar,pos=local/Math.max(1,section.end-section.start),last=end===1;
 const curves={
 Intro:[.15+.85*pos,.1+.55*pos,.03+.36*pos,.24+.65*pos,.4+.6*pos,.5],
 Groove:[1,.62+.35*pos,.55+.3*pos,.65+.25*pos,1,.65],
 Build:[.95-.4*pos,.65+.4*pos,.60+.6*pos,.75+.4*pos,1,.65+.65*pos],
 'Drop I':[1,1,.82,.72,1,1],
 Break:[.16,.5,.95,1.3,.22,.85],
 'Drop II':[1.05,1.04,1.2,1.08,1.04,1.1],
 Outro:[Math.max(0,1-1.6*pos),Math.max(0,.8-1.5*pos),Math.max(0,.6-1.5*pos),Math.max(0,.65-pos),1-.4*pos,.8-.6*pos]};
 const base=curves[section.name]||curves.Groove,active=['Drop I','Drop II','Groove'].includes(section.name),profiles=[[[1,.68,.78,.85,1,.65],[1,1,.85,1,1,.75],[.91,1.05,1.12,1,1.05,.8],[1,.85,1.15,.85,.85,1.15]],[[1,.85,1.1,1.1,.92,.75],[.92,1.13,.85,.75,1,1],[1.04,.8,1.2,1.1,1.08,.9],[.95,1.15,.95,1,.9,1.2]]],p=active?profiles[(cycle+(seed&1))%2][stage]:[1,1,1,1,1,1],g=i=>base[i]*(1+(p[i]-1)*amount);
 return {bass:g(0),acid:g(1),lead:g(2),pads:g(3),drums:g(4),fx:g(5),shift:section.name==='Drop II'?(stage%2?12:7):stage===3?5:0,answer:active&&(stage===2||cycle===1&&stage===1||section.name==='Drop II'&&stage===1),fill:amount>.4&&((local%8===7&&end>1)||(last&&section.name==='Build')),stage,pos,last,local};
}
const BANK_PROFILES={Studio:[1,1,1],"Circuit 909 (MIT)":[1,1,1],Vintage:[.82,1.12,.8],Industrial:[1.55,.95,1.22],Acoustic:[.55,.85,1.1],"Deep Dub":[.68,1.34,.66],"Warehouse Raw":[1.72,.80,1.32],"Tribal Organic":[.71,1.05,1.24],...{"Acid Analog":[1.19,0.88,1.08],"Warehouse Rumble":[1.36,1.29,0.87],"Tribe Percussion":[1.24,0.94,1.38],"Gabber Punch":[1.8,1.06,1.47],"Rawstyle Tail":[1.69,1.28,1.18],"Psy Precision":[0.86,0.64,1.18],"Neuro Metallic":[1.43,0.78,1.49],"Jungle Breaks":[0.87,0.82,1.36],"UK Bass":[1.21,0.83,1.23],"Afro Organic":[0.67,1.04,0.92],"Deep Warm":[0.72,1.23,0.72],"Melodic Wide":[0.92,1.16,0.94],"EBM Machine":[1.48,0.76,1.15],"Electro 808":[0.78,1.32,1.06],"Dub Space":[0.62,1.36,0.63],"Rave 90s":[1.11,1.04,1.31]}};
const BANK_NAMES=Object.keys(BANK_PROFILES);
// Profiles: kick body Hz, tail seconds, sweep Hz, sweep rate, distortion,
// bass synthesis, envelope rate, bass drive, level, bass gate rhythm.
const LOW_END={
 acid:[51,.29,155,57,2.4,'acid',7,2.3,.22,'seq'],
 techno:[49,.37,135,58,2.7,'rumble',13,1.9,.23,'off'],
 tribe:[55,.34,162,55,3.3,'tribal',8,2.8,.22,'tribal'],
 hardcore:[46,.57,205,45,7,'distorted',4,4,.17,'seq'],
 hardstyle:[48,.60,220,40,6.8,'reverse',7,3.6,.21,'off'],
 psy:[57,.19,115,91,1.3,'rolling',23,1.6,.25,'rolling'],
 dnb:[53,.22,148,76,1.9,'reese',5,2.1,.25,'seq'],
 jungle:[58,.24,137,69,1.5,'dub',9,1.5,.23,'sync'],
 bass:[48,.30,170,60,2.8,'wobble',5,3.2,.25,'half'],
 house:[52,.32,106,65,1.4,'pluck',12,1.4,.23,'sync'],
 trance:[54,.26,130,72,1.8,'rolling',15,1.7,.22,'rolling'],
 industrial:[48,.38,188,47,5,'fm',6,3.8,.22,'seq'],
 electro:[54,.24,120,72,1.8,'pulse',11,2,.22,'sync'],
 wave:[50,.36,110,56,1.2,'analog',6,1.6,.22,'seq']
};

// User controls are offsets around the genre profile; default 50 preserves it.
const LOW_CONTROLS={kickPitch:50,kickTail:50,kickDrive:50,kickPunch:50,bassTone:50,bassDecay:50,bassDrive:50,bassSub:50,duckDepth:60,motion:50};
function lowSettings(opts){return Object.fromEntries(Object.entries(LOW_CONTROLS).map(([k,v])=>[k,clamp(Number.isFinite(Number(opts?.[k]))&&opts?.[k]!=null?Number(opts[k]):v,0,100)/100]))}
// Timing in seconds; separate sub and higher harmonics so the acid line stays readable.
const TECHNO_MIX={
 'Niko Techno · Hypnotic':{duck:.88,release:.102,detector:.047,room:.98,highPass:32,lowPass:105,feedback:1.04,reveal:.060,kickHP:112,kickFade:1.05},
 'Niko Techno · Acid':{duck:.75,release:.060,detector:.033,room:.42,highPass:40,lowPass:104,feedback:.81,reveal:.047,kickHP:150,kickFade:1.21},
 'Niko Techno · Hard':{duck:.94,release:.083,detector:.039,room:.84,highPass:38,lowPass:124,feedback:.92,reveal:.057,kickHP:119,kickFade:.83}
};
function lowEndProcessor(sr,c,tech=null){
 const split=1-Math.exp(-tau*125/sr),atk=1-Math.exp(-1/(sr*.003)),rel=1-Math.exp(-1/(sr*(tech?.release??.075))),det=tech?1-Math.exp(-1/(sr*tech.detector)):rel,slew=1-Math.exp(-1/(sr*.012));let kl=0,bl=0,ks=0,g=1,bg=1;
 return {bass:0,sub:0,duck:1,run(k,b,s){kl+=(k-kl)*split;bl+=(b-bl)*split;const e=Math.abs(kl);ks+=(e-ks)*(e>ks?atk:det);let target=1-c.duckDepth*(tech?.duck??.82)*clamp(ks/.23,0,1);g+=(target-g)*(target<g?atk:rel);bg+=(1-c.duckDepth*.22*clamp(ks/.23,0,1)-bg)*slew;this.bass=bl*g+(b-bl)*bg;this.sub=s*g;this.duck=g;}};
}

function soundPatch(p){if(!p||typeof p!=='object')return null;const n=(k,a,b,d)=>typeof p[k]==='number'&&Number.isFinite(p[k])?clamp(p[k],a,b):d;return {wave:p.wave==='square'?'Square':'Saw',cutoff:n('cutoff',100,5000,850),res:n('res',0,18,8),env:n('env',0,6000,2200),decay:n('decay',40,500,160),drive:n('drive',0,100,25),level:n('level',0,100,65)};}
function designControls(p){if(!p||typeof p!=='object')return null;return Object.fromEntries(['kickBody','kickClick','kickSweep','drumTone','drumDecay','leadTone','padTone','fxTone','motion'].map(k=>[k,typeof p[k]==='number'&&Number.isFinite(p[k])?clamp(p[k],0,100)/100:.5]));}
// Techno uses a short synthesized body and an independent transient. No sample or external code.
function technoKick(sr,bpm,{hz,tail,drive,click,sweep,body},seed){
 const len=Math.max(1,Math.ceil(tail*sr)),out=new Float32Array(len),r=rng(seed);
 const coeff=1-Math.exp(-tau*1700/sr);let ph=0,lo=0;
 for(let i=0;i<len;i++){
  const t=i/sr,n=r()*2-1;
  lo+=(n-lo)*coeff;
  ph+=tau*(hz+(66*Math.exp(-t*48)+75*Math.exp(-t*165))*sweep)/sr;
  const env=Math.exp(-t/(tail*.28))*Math.min(1,t*1050,(len-i)/(sr*.018));
  const low=Math.sin(ph)+.12*Math.sin(2*ph)*Math.exp(-t*30);
  const mid=Math.sin(tau*(830*t+2.6*(1-Math.exp(-t*240))))*.14+(n-lo)*.125;
  out[i]=Math.tanh(low*drive)*env*body*.78+mid*click*Math.exp(-t*182)*Math.min(1,t*2300);
 }
 return out;
}
// Original kick and rumble synthesis, opt-in and deterministic.
const KICK_X_PRESETS={
 punch:[53,.58,155,.014,1.35,.20,.10],
 deep:[43,.85,100,.020,1.1,.10,.06],
 hard:[55,.81,220,.012,3.8,.24,.25],
 acid:[49,.65,170,.018,2.1,.18,.16],
 industrial:[51,.78,280,.009,3.2,.35,.32],
 dry:[58,.43,190,.008,1.25,.25,.04],
 hypnotic:[46,.72,125,.025,1.5,.12,.10],
 gabber:[56,.92,240,.016,5.2,.20,.42]
};
function tunedLowHz(root,reference){
 let hz=440*2**((root-69)/12);
 if(!Number.isFinite(hz)||hz<=0)return reference;
 while(hz<reference/Math.SQRT2)hz*=2;
 while(hz>reference*Math.SQRT2)hz*=.5;
 return hz;
}
function kickDesignerX(sr,bpm,root,seed,opts){
 if(!Object.hasOwn(KICK_X_PRESETS,opts?.preset))return null;
 const [base,duration,sweep,sweepTime,baseDrive,click,harm]=KICK_X_PRESETS[opts.preset];
 const get=(k,d)=>typeof opts[k]==='number'&&Number.isFinite(opts[k])?clamp(opts[k],0,100)/100:d;
 const target=base*2**((get('pitch',.5)-.5)*.8),hz=opts.tune===true?tunedLowHz(root,target):target;
 const beat=60/clamp(bpm,90,300),tail=clamp(duration*beat*2**((get('tail',.5)-.5)*1.6),.07,beat*.96);
 const n=Math.max(2,Math.round(sr*tail)),out=new Float32Array(n),rand=rng(seed),drive=baseDrive*2**((get('drive',.5)-.5)*2),trans=click*get('click',.5)*2;
 const attack=1-Math.exp(-tau*Math.min(1700,sr*.2)/sr);
 let ph=0,lo=0,peak=0;
 for(let i=0;i<n;i++){
  const t=i/sr;
  ph=(ph+tau*(hz+sweep*2**((get('sweep',.5)-.5)*2)*Math.exp(-t/sweepTime))/sr)%tau;
  const noise=rand()*2-1;lo+=(noise-lo)*attack;
  const env=Math.exp(-t/(tail*.30)),fade=Math.min(1,t/.0015,(n-1-i)/Math.max(1,sr*.014));
  const body=Math.sin(ph)+harm*Math.sin(2*ph)*Math.exp(-t*14);
  const x=(Math.tanh(body*drive)/Math.tanh(drive)*env*.83+(noise-lo)*trans*Math.exp(-t*190))*fade;
  out[i]=x;peak=Math.max(peak,Math.abs(x));
 }
 const scale=.86/Math.max(.86,peak);for(let i=0;i<n;i++)out[i]*=scale;
 return out;
}
const RUMBLE_X_PRESETS={deep:[.19,.66,110,1.5],warehouse:[.28,.73,132,2.3],tight:[.125,.48,96,1.2],industrial:[.25,.68,155,3.1],hypnotic:[.375,.60,116,1.7],dub:[.5,.70,100,1.3]};
function rumbleFactory(sr,bpm,root,opts){
 if(!Object.hasOwn(RUMBLE_X_PRESETS,opts?.preset))return null;
 const [delay,feedback,cut,drive]=RUMBLE_X_PRESETS[opts.preset];
 const get=(k,d)=>typeof opts[k]==='number'&&Number.isFinite(opts[k])?clamp(opts[k],0,100)/100:d;
 const hz=clamp(tunedLowHz(root,54),36,82),n=Math.max(1,Math.round(sr*60/bpm*delay));
 const line=new Float32Array(n),g=Math.min(.86,feedback*(.6+.55*get('decay',.6)));
 const hp=1-Math.exp(-tau*29/sr),lp=1-Math.exp(-tau*Math.min(cut*(.65+.7*get('tone',.5)),sr*.35)/sr);
 const r=Math.exp(-tau*hz/(sr*2.7)),a=2*r*Math.cos(tau*hz/sr),b=-r*r;
 let pos=0,lo=0,dc=0,y1=0,y2=0;
 const mix=get('mix',.55),duckDepth=get('duck',.75);
 let detector=0,duck=1;
 const atk=1-Math.exp(-1/(sr*.003)),rel=1-Math.exp(-1/(sr*.085));
 return function(kick){
  const delayed=line[pos];line[pos]=kick*.35+delayed*g;pos=(pos+1)%n;
  lo+=(delayed-lo)*lp;dc+=(lo-dc)*hp;
  const v=(lo-dc)*(1-r)+a*y1+b*y2;y2=y1;y1=v;
  const abs=Math.abs(kick);detector+=(abs-detector)*(abs>detector?atk:rel);
  const target=1-duckDepth*clamp(detector/.25,0,1);duck+=(target-duck)*(target<duck?atk:rel);
  return Math.tanh(v*drive)*.26*mix*duck;
 };
}

// The engine catalog is optional. Refuse an explicit machine bank if its code is missing:
 // never render native sounds while labeling them as a circuit instrument.
function resolveMachineBank(q,opts){
 if(!q.masterpiece||opts.captureMidi)return null;
 const choice=opts.soundBank;
 if(!['Machines par style','Circuit 808 (MIT)','Circuit 606 (MIT)','Circuit 303 + 909 (MIT)'].includes(choice))return null;
 const bank=globalThis.NikoMachineDSP;
 if(!bank)throw Error('Banque Machines indisponible : recharge la page et réessaie.');
 return bank.profile(q.style,family(q.mix>=.5&&q.fusion?q.fusion:q.style,q.p[1]),choice);
}
// Based on AfterBirth AB-3389's 909 BD recipe (MIT); see THIRD_PARTY_NOTICES.md.
// Ported to a bounded, precomputed mono voice; click is bandlimited and all noise is seeded.
function afterBirth909Kick(sr,bpm,controls,design,seed,accent){
 const tune=controls.kickPitch,attack=controls.kickPunch*(design?2*design.kickClick:1);
 const decay=(.15+1.05*controls.kickTail)*(1+.4*accent);
 const tail=Math.min(decay,60/bpm*.92),hz=56*2**((tune-.5)*.8);
 const tc=(.008+.06*tune)*(design?2**(1-2*design.kickSweep):1);
 const count=Math.ceil(sr*tail),out=new Float32Array(count),rand=rng(seed);
 const coeff=1-Math.exp(-tau*Math.min(3000,sr*.3)/sr);
 const drive=1+1.8*controls.kickDrive,body=design?(.4+1.2*design.kickBody):1;
 let phase=0,lo=0;
 for(let i=0;i<count;i++){
  const t=i/sr;
  phase+=tau*(hz+(246-hz)*Math.exp(-t/tc))/sr;
  lo+=(rand()*2-1-lo)*coeff;
  let tick=0;
  if(t<.002)for(let h=1;h<=9&&h*1000<sr*.42;h+=2)tick+=Math.sin(tau*h*1000*t)/h;
  const x=Math.sin(phase)*Math.pow(.001,t/decay)*body;
  const transient=attack*(.3*tick*Math.pow(.001,t/.002)+.5*lo*Math.pow(.001,t/.015));
  out[i]=Math.tanh((x+transient)*drive)*.82*Math.min(1,t*1700,(count-i)/(sr*.016));
 }
 return out;
}
// Eight-bar phrase: the familiar offbeat stays; the reply avoids each downbeat.
function technoBassStep(step,local,amount,isDrop){
 return step%4===2||(amount>.52&&isDrop&&local%8===7&&[7,15].includes(step));
}
function technoPercStep(step,local,amount){
 return (local%4<2?[3,11]:[3,7,14]).includes(step)||(amount>.55&&local%8===7&&step===15);
}
// CC0 individual recorded hits; kick and low end keep their genre-specific DSP.
function recordedKit(style){
 if(!globalThis.NikoRecordedDrumData)return null;
 if(/Afro House|Organic House/i.test(style))return {hat:['shaker',.15],perc:['conga',.23]};
 if(/Tribal House|Tribal Techno/i.test(style))return {hat:['shaker',.12],perc:['clave',.17]};
 if(/Jungle|Breakbeat|Big Beat|Liquid (?:DnB|Drum and Bass)/i.test(style))return {hat:['shaker',.08],snare:['snare',.34]};
 if(/UK Garage|Garage House/i.test(style))return {snare:['snare',.24],perc:['clave',.13]};
 return null;
}

// Four fixed variations per voice: v=3 is the open hat. Keep the existing tuned kick body.
const TECHNO_BANKS={
 "Niko Techno · Hypnotic":{kick:[0.6,"kick-deep","kick-808","kick-deep","kick-punch"],hat:[0.25,"hat-tight","tick","hat-electronic","hat-open-808"],snare:[0.33,"clap-808","snare-analog","clap-808","clap-analog"],perc:[0.23,"rim","tom-808","cowbell","metal-latch"]},
 "Niko Techno · Acid":{kick:[0.64,"kick-tight","kick-electronic","kick-tight","kick-punch"],hat:[0.24,"hat-electronic","tick","hat-tight","hat-open"],snare:[0.32,"clap-analog","clap-808","snare-analog","clap-electronic"],perc:[0.23,"tom-electronic","cowbell","rim","metal-hit"]},
 "Niko Techno · Hard":{kick:[0.78,"kick-hard","kick-punch","kick-hard","kick-electronic"],hat:[0.26,"hat-electronic","hat-tight","tick","hat-open-electronic"],snare:[0.37,"clap-electronic","snare-electronic","clap-electronic","snare-analog"],perc:[0.28,"anvil","metal-hit","metal-latch","tom-electronic"]},
};
function technoBank(mode){
 if(!Object.hasOwn(TECHNO_BANKS,mode))return null;
 if(!globalThis.NikoTechnoHits&&typeof importScripts==='function'){
  try{importScripts('./recorded-techno.js');}catch{}
 }
 if(!globalThis.NikoTechnoHits)throw Error('Banque Niko Techno indisponible : recharge la page.');
 return TECHNO_BANKS[mode];
}

const recordedPCM=new Map();
function recordedHit(slot,sr,variant){
 const [id,level]=slot,choose=variant%2,key=id+choose;
 return pcmHit(key,globalThis.NikoRecordedDrumData?.[id]?.[choose],sr,level*(.65+.11*variant));
}
function pcmHit(key,payload,sr,gain){
 let src=recordedPCM.get(key);
 if(!src){
  if(!payload)return null;
  const bytes=atob(payload);
  src=new Float32Array(bytes.length/2);
  for(let i=0;i<src.length;i++)src[i]=((bytes.charCodeAt(2*i+1)<<24>>16)|bytes.charCodeAt(2*i))/32768;
  recordedPCM.set(key,src);
 }
 const ratio=24000/sr;
 const out=new Float32Array(Math.max(1,Math.floor((src.length-1)/ratio)));
 for(let i=0;i<out.length;i++){
  const t=i*ratio,j=Math.floor(t);out[i]=(src[j]+(src[j+1]-src[j])*(t-j))*gain;
 }
 return out;
}
// Modal percussion: a finite bank of exponentially damped resonances plus a seeded strike.
// All voices are generated locally, with no samples or external DSP dependencies.
const INDUSTRIAL_X={"ix-0":[340,[1,1.58,2.14,2.76,3.8,5.1],0.22,0.16],"ix-1":[220,[1,1.41,2.31,3.07,4.31,6.1],0.34,0.1],"ix-2":[410,[1,2.05,3.02,4.15,5.23,6.9],0.25,0.07],"ix-3":[590,[1,1.31,1.92,2.74,4.02,6.2],0.14,0.28],"ix-4":[145,[1,1.46,2.17,3.2,5.1,7.2],0.19,0.4],"ix-5":[440,[1,1.2,1.5,2.05,2.83,4.9],0.52,0.04],"ix-6":[860,[1,1.38,2.51,3.4,4.25,5.7],0.07,0.35],"ix-7":[680,[1,1.63,2.3,3.63,4.21,6.8],0.12,0.38],"ix-8":[1100,[1,1.33,1.74,2.26,3.13,4.8],0.09,0.65],"ix-9":[260,[1,1.83,2.29,3.43,4.47,6.5],0.42,0.09],"ix-10":[360,[1,1.09,2.4,2.6,4.31,6.3],0.21,0.47],"ix-11":[174,[1,1.48,2.08,2.91,4.12,5.77],0.65,0.12],"ix-12":[760,[1,1.21,1.86,2.95,4.37,5.4],0.17,0.72],"ix-13":[950,[1,1.41,1.92,2.52,3.64,4.87],0.08,0.12],"ix-14":[290,[1,1.27,1.89,2.95,4.02,6.2],0.38,0.22],"ix-15":[530,[1,1.72,2.45,3.15,4.75,6.5],0.15,0.42]};
function industrialHit(sr,bpm,seed,opts,variant=0){
 if(!Object.hasOwn(INDUSTRIAL_X,opts?.preset))return null;
 const [base,ratios,decay,noiseAmount]=INDUSTRIAL_X[opts.preset];
 const get=(k,d)=>typeof opts[k]==='number'&&Number.isFinite(opts[k])?clamp(opts[k],0,100)/100:d;
 const pitch=get('pitch',.5),material=get('material',.5),damp=get('damp',.5),drive=get('drive',.35);
 const strength=get('strike',.65),mix=get('mix',.65),beat=60/clamp(bpm,90,300);
 const duration=clamp(decay*2**((.5-damp)*2),.045,Math.min(1.2,beat*1.6));
 const n=Math.max(2,Math.round(duration*sr)),out=new Float32Array(n),random=rng(seed^0x73c2fa^variant);
 const modes=[];
 for(let h=0;h<ratios.length;h++){
  const hz=base*2**((pitch-.5)*2)*ratios[h]*(1+(.5-material)*.04*h)*(1+(variant-1.5)*.004);
  if(hz>=sr*.43)continue;
  const radius=Math.exp(-1/(sr*duration*(.20+.22/(1+h*.28))*(.75+.5*material)));
  const theta=tau*hz/sr;
  modes.push({c:2*radius*Math.cos(theta),r2:radius*radius,a:Math.sin(theta)*(1+random()*.2)/(1+h*.6),b:0});
 }
 const lp=1-Math.exp(-tau*Math.min(1400+material*3900,sr*.4)/sr);
 const hp=1-Math.exp(-tau*180/sr),sat=1+3*drive,inv=1/Math.tanh(sat);
 let z=0,dc=0,peak=0;
 for(let i=0;i<n;i++){
  const t=i/sr,noise=random()*2-1;z+=(noise-z)*lp;
  let y=0;for(const m of modes){const v=m.c*m.a-m.r2*m.b;m.b=m.a;m.a=v;y+=v;}
  y=y/Math.max(1,modes.length*.55)+z*noiseAmount*Math.exp(-t*(65+140*damp));
  dc+=(y-dc)*hp;
  const x=Math.tanh((y-dc)*sat)*inv*Math.min(1,t/.001,(n-1-i)/Math.max(1,sr*.012))*(.3+.7*strength);
  out[i]=x;peak=Math.max(peak,Math.abs(x));
 }
 const scale=.32*mix/Math.max(.32,peak);for(let i=0;i<n;i++)out[i]*=scale;
 return out;
}
function blendIndustrialHit(original,texture,mix){
 const amount=clamp(Number.isFinite(mix)?mix/100:.65,0,1);
 if(!texture||amount===0)return original;
 const out=new Float32Array(Math.max(original.length,texture.length));
 for(let i=0;i<out.length;i++)out[i]=(original[i]||0)*(1-amount*.65)+(texture[i]||0);
 return out;
}

function drumBank(sr,seed,fam,kit,mode='Studio',bpm=140,root=36,controls=lowSettings({}),design=null,machine=null,kickX=null,industrialX=null){
 const techno=technoBank(mode);
 const recordings=mode==='Machines par style'&&machine?recordedKit(machine.style):null;
 const r=rng(seed^0x6f35e291),p=LOW_END[fam],shape=BANK_PROFILES[BANK_NAMES.includes(mode)?mode:'Studio'];
 const heavy=fam==='hardcore'||fam==='hardstyle',tribal=fam==='tribe'||fam==='house';
 const nearest=(hz)=>{let f=440*2**((root-69)/12);while(f<hz*.75)f*=2;while(f>hz*1.5)f/=2;return f};
 function native(kind,v){
 if(recordings?.[kind]){
  const hit=recordedHit(recordings[kind],sr,v);
  if(hit)return hit;
 }
 if(machine&&(kind!=='kick'||machine.circuitKick)){
  const out=globalThis.NikoMachineDSP.drum(machine,sr,bpm,kind,v,controls,design);
  return out;
 }
 if(mode==='Circuit 909 (MIT)'&&kind==='kick')
  return afterBirth909Kick(sr,bpm,controls,design,(seed^0x3c9c4a23^v)>>>0,v*.11);
 if(fam==='techno'&&kind==='kick'){
  const beat=60/bpm;
  return technoKick(sr,bpm,{
   hz:p[0]*2**(controls.kickPitch-.5)*(1+v*.003),
   tail:clamp(beat*.67*shape[1]*2**((controls.kickTail-.5)*1.5),beat*.40,beat*.91),
   drive:1.75*shape[0]*2**((controls.kickDrive-.5)*1.5),
   click:(.38+1.25*controls.kickPunch)*shape[2]*(design?2*design.kickClick:1),
   sweep:design?2**(2*(design.kickSweep-.5)):1,
   body:design?(.4+1.2*design.kickBody):1,
  },(seed^0x946eb73a^v)>>>0);
 }
 let dur=kind==='kick'?Math.min(p[1]*shape[1]*2**((controls.kickTail-.5)*2),heavy?Math.max(.15,60/bpm*.96):.8):(kind==='hat'?.22:kind==='snare'?.30:.23)*(design?2**(2*(design.drumDecay-.5)):1),a=new Float32Array(Math.ceil(dur*sr)),phase=0,punchPhase=0,lo=0,hi=0,body=0,membrane=0,metalPh=[0,0,0,0,0,0];
 const tone=1-Math.exp(-tau*Math.min(4500*(design?2**(2*(design.drumTone-.5)):1),sr*.3)/sr),bass=1-Math.exp(-tau*180/sr),high=1-Math.exp(-tau*1000/sr),base=heavy?nearest(p[0]):p[0],rootHz=base*2**((controls.kickPitch-.5)*12/12)*(heavy?1:.985+.01*v);
 for(let i=0;i<a.length;i++){let t=i/sr,n=r()*2-1;lo+=(n-lo)*tone;hi+=(lo-hi)*high;const band=lo-hi,attack=Math.min(1,t*1200),tail=Math.min(1,(a.length-i)/(sr*.008));let y=0;
 if(kind==='kick'){phase+=tau*(rootHz+p[2]*(design?2**(2*(design.kickSweep-.5)):1)*Math.exp(-t*p[3]))/sr;let x=Math.sin(phase),sat=Math.tanh((x+.12*Math.sin(phase*2))*p[4]*shape[0]*2**((controls.kickDrive-.5)*2));body+=(sat-body)*bass;let env=Math.exp(-t/(dur*.31)),click=(band*.13+Math.sin(tau*Math.min(1850,sr*.2)*t)*.035)*Math.exp(-t*190)*shape[2]*(.3+1.4*controls.kickPunch);if(design)click*=2*design.kickClick;if(heavy){punchPhase+=tau*(rootHz*1.6+p[2]*1.4*Math.exp(-t*82))/sr;const punch=Math.tanh(Math.sin(punchPhase)*3.2)*Math.exp(-t*48)*(.25+.35*controls.kickPunch),tailEnv=(1-Math.exp(-t*85))*Math.exp(-t/(dur*.60)),tailTone=Math.tanh((Math.sin(phase)+.25*Math.sin(phase*3))*p[4]*shape[0]);y=punch+tailTone*tailEnv*.62*(design?2*design.kickBody:1)+click;}else y=(sat*.57+body*.28)*env*.83*(design?2*design.kickBody:1)+click;}
 else if(kind==='hat'){phase+=tau*Math.min(4100+v*113,sr*.25)/sr;let metal=0;for(let k=0;k<6;k++){const hz=Math.min(sr*.43,(2173+v*37)*[1,1.31,1.67,1.92,2.38,2.73][k]);metalPh[k]=(metalPh[k]+hz/sr)%1;metal+=Math.sin(tau*metalPh[k])*Math.exp(-t*(17+k*5))/6;}let air=(n-lo)*Math.exp(-t*(v===3?16:65));y=(band*.62*Math.exp(-t*(v===3?19:48+v*8)/shape[1])+metal*.37+air*.22)*kit[4]*shape[2];}
 else if(kind==='snare'){phase+=tau*(165+v*11+45*Math.exp(-t*60))/sr;membrane+=tau*(290+v*17+60*Math.exp(-t*85))/sr;let thump=(Math.sin(phase)+.28*Math.sin(membrane))*Math.exp(-t*33),clap=(Math.exp(-Math.abs(t-.007)*350)+.65*Math.exp(-Math.abs(t-.018)*300)+.45*Math.exp(-Math.abs(t-.029)*250));y=(band*(.8+.6*clap)*Math.exp(-t*22/shape[1])*1.4+thump*.45+(n-lo)*clap*.28)*kit[5]*shape[2];}
 else{phase+=tau*((tribal?210:330)+v*53+180*Math.exp(-t*45))/sr;y=((Math.sin(phase)+.33*Math.sin(phase*1.593))*Math.exp(-t*24/shape[1])+.18*band*Math.exp(-t*55))*(tribal?.085:.055);}
 a[i]=y*attack*tail*(.94+.025*v);
 }return a;}
 function makeBase(kind,v){
  if(kind==='kick'&&kickX){const custom=kickDesignerX(sr,bpm,root,seed^0x51ac9b^v,kickX);if(custom)return custom;}
  if(!techno)return native(kind,v);
  const [level,...ids]=techno[kind],id=ids[v];
  const hit=pcmHit('techno:'+id,globalThis.NikoTechnoHits[id],sr,level*(.85+.05*v));
  if(!hit)throw Error('Banque Niko Techno indisponible : recharge la page.');
  if(kind!=='kick')return hit;
  // High-pass the recorded layer: the native kick remains the tuning, tail and sub anchor.
  const body=native(kind,v),out=new Float32Array(Math.max(body.length,hit.length));
  const mix=TECHNO_MIX[mode];
  const lp=1-Math.exp(-tau*mix.kickHP/sr),decay=(18+18*(1-controls.kickPunch))*mix.kickFade;
  let low=0;
  for(let i=0;i<out.length;i++){
   const h=hit[i]||0;low+=(h-low)*lp;
   out[i]=(body[i]||0)*.82+(h-low)*Math.exp(-i/sr*decay);
  }
  return out;
 }
 return Object.fromEntries(['kick','hat','snare','perc'].map(k=>[k,Array.from({length:4},(_,v)=>{const a=makeBase(k,v);if(!industrialX||!(k==='perc'||(industrialX.target==='all'&&(k==='hat'||k==='snare'))))return a;return blendIndustrialHit(a,industrialHit(sr,bpm,seed,industrialX,v+(k==='hat'?4:k==='snare'?8:0)),industrialX.mix);})]));
}


 // Causal filtered feedback room for kick-derived techno rumble. Mono by design.
function rumbleRoom(sr,bpm,tech=null){
 const lengths=[.15,.24,.39].map(t=>Math.max(1,Math.round(t*sr*60/bpm))),lines=lengths.map((n,i)=>({x:new Float32Array(n),i:0,z:0,g:(.48+i*.043)*(tech?.feedback??1)})),hp=1-Math.exp(-tau*(tech?.highPass??33)/sr),lp=1-Math.exp(-tau*(tech?.lowPass??113)/sr),damp=1-Math.exp(-tau*187/sr);let lo=0,dc=0;
 return function(kick){let wet=0;for(const d of lines){const v=d.x[d.i];d.z+=(v-d.z)*damp;d.x[d.i]=kick*.28+d.z*d.g;d.i=(d.i+1)%d.x.length;wet+=d.z;}lo+=(wet-lo)*lp;dc+=(lo-dc)*hp;return Math.tanh((lo-dc)*2)*.34;};
}
function neuroBand(sr){const a=1-Math.exp(-tau*155/sr),b=1-Math.exp(-tau*Math.min(1800,sr*.3)/sr);let lo=0,mid=0;return (x,lfo,drive)=>{lo+=(x-lo)*a;mid+=(x-mid)*b;const band=mid-lo,hi=x-mid;return lo*.9+Math.tanh(band*(1.5+drive*3+lfo*2))*(.45+.35*lfo)+hi*(.14+.24*(1-lfo));}}
function themeQuality(theme){const notes=theme.map((n,i)=>n?{...n,i}:null).filter(Boolean);if(notes.length<4)return {score:0,recurrence:0,stepwise:0,diversity:0};let shared=0,possible=0,steps=0;for(const n of notes){if(n.i<16){const q=theme[n.i+16];if(q){possible++;if(n.degree===q.degree)shared++;}}}for(let i=1;i<notes.length;i++)if(Math.abs(notes[i].note-notes[i-1].note)<=5)steps++;const recurrence=shared/Math.max(1,possible),stepwise=steps/(notes.length-1),diversity=new Set(notes.map(n=>n.degree)).size,ending=notes[notes.length-1].degree===0?1:0;return {score:100*(.35*recurrence+.30*stepwise+.20*Math.min(1,diversity/4)+.15*ending),recurrence,stepwise,diversity};}


 // Scale-constrained functional harmony with seeded progressions and smooth voicings.
function harmonyDirector(seed,scale,fam,root){
 const r=rng(seed^0x5ca7a9b1),n=scale.length,melodic=['trance','house','wave','hardstyle','psy','dnb','electro'].includes(fam);
 const progressions=melodic?[[0,5,2,6],[0,3,5,4],[0,2,3,4],[0,5,3,4],[0,2,5,3]]:[[0,0,3,0],[0,3,0,4],[0,0,1,0],[0,2,0,3]];
 const pattern=progressions[Math.floor(r()*progressions.length)].map(d=>d%n);
 const pitch=d=>scale[((d%n)+n)%n]+12*Math.floor(d/n);
 return {at(bar,sec){const local=bar-sec.start,remaining=sec.end-bar,name=sec.name,span=melodic?(name==='Break'?2:4):8;let degree=pattern[Math.floor(local/span)%4];
 if(name==='Intro'||name==='Outro')degree=0;
 if(name==='Break'&&remaining<=Math.min(4,span))degree=pattern[3];
 if(name==='Drop II'&&local===0)degree=0;
 if(name==='Build'&&remaining<=2)degree=pattern[3];
 const extended=melodic&&(name==='Break'||name==='Drop II'),intervals=extended?[0,2,4,6]:[0,2,4,7],notes=intervals.map((d,i)=>root+24+pitch(degree+d));
 return {degree,shift:pitch(degree),notes,extended};}};
}
function voiceLead(notes,previous){
 if(!previous||!previous.length)return notes.slice().sort((a,b)=>a-b);
 let best=notes,bestCost=Infinity;
 for(let inversion=0;inversion<notes.length;inversion++){let v=notes.slice(inversion).concat(notes.slice(0,inversion).map(x=>x+12));
 for(let octave=-1;octave<=1;octave++){const candidate=v.map(x=>x+12*octave).sort((a,b)=>a-b);if(candidate.some(x=>x<48||x>85))continue;const cost=candidate.reduce((sum,x,i)=>sum+Math.abs(x-previous[i])+Math.max(0,Math.abs(x-previous[i])-7)*2,0);if(cost<bestCost){bestCost=cost;best=candidate;}}}
 return best;
}


// Long-form motivic development, not independent random melodies.
function orchestrationAt(bar,sec,seed,fam,amount){
 const phase=Math.floor(bar/16)%8,local=bar-sec.start,pos=local/Math.max(1,sec.end-sec.start),drop=sec.name==='Drop I'||sec.name==='Drop II',melodic=['trance','house','wave','hardstyle','psy','dnb','electro'].includes(fam),p=(phase+(seed%3))%8;
 const modes=['original','answer','sparse','octave','original','inversion','answer','resolution'];
 const mode=local%16>=12&&local%32>=16?'answer':modes[p],arp=sec.name==='Break'?.65:sec.name==='Build'?.5+.4*pos:drop?(melodic?.8:.38):sec.name==='Groove'&&pos>.5?.35:0;
 return {mode,arp:arp*amount,texture:(sec.name==='Break'?.95:sec.name==='Build'?.4+.4*pos:drop?.38:.18)*amount,echo:sec.name==='Break'?.65:sec.name==='Build'?.4+.18*pos:drop?.32:.25,phase};
}
function developNote(event,scale,root,state,local){
 const n=scale.length,pitch=d=>scale[((d%n)+n)%n]+12*Math.floor(d/n);let d=event.degree,oct=0;
 if(state.mode==='inversion'&&local>=16)d=Math.max(0,4-d);
 if(state.mode==='answer'&&local>=24)d=Math.min(n-1,d+1);
 if(state.mode==='octave'&&local>=16)oct=12;
 if(state.mode==='resolution'&&local>=28)d=0;if(state.mode==='answer'&&local===16)d=0;
 if(state.mode==='sparse'&&local%4!==0)return null;
 return root+24+pitch(d)+oct;
}
function arpNotes(voicing,step,state,fam){
 if(!voicing||!voicing.length||state.arp<=0)return [];
 const order=fam==='psy'||fam==='dnb'?[0,2,1,3,2,0,3,1]:[0,1,2,3,2,1,3,2],idx=order[(step+(state.phase%2)*2)%8]%voicing.length;
 const lead=voicing[idx]+12;return step%8===6&&state.arp>.50?[lead,voicing[(idx+2)%voicing.length]]:[lead];
}


// Performance changes do not replace the harmonic composition or the seed.
const INTERPRETATIONS=['Signature','Hypnotic','Emotional','Peak Time'];
function artisticIdentity(seed,fam,interpretation='Signature'){
 const r=rng(seed^0x37a2fe19),name=INTERPRETATIONS.includes(interpretation)?interpretation:'Signature',p={Signature:[1,1,1,1],Hypnotic:[.7,.8,1.35,.8],Emotional:[.9,1.35,1.15,.85],'Peak Time':[1.25,1.05,.75,1.25]}[name];
 return {name,detune:.0025+r()*.006,brightness:(.75+r()*.5)*p[0],space:p[2]*(.82+r()*.36),melodic:p[1],drive:p[3],pulse:.26+r()*.18,accent:.85+r()*.3,pan:.08+r()*.16};
}
function phraseRevision(bar,sec,seed,amount){
 const local=bar-sec.start,group=Math.floor(local/4),phase=group%4,active=['Drop I','Drop II','Groove','Build'].includes(sec.name);
 if(!active||amount<.2)return {mode:'retain',phase};
 // Keep the first half stable, revise the answer and cadence, never randomize all notes.
 return {mode:phase===0?'retain':phase===1?'retain':phase===2?((group+seed)%2?'rhythm':'register'):'cadence',phase};
}

// Distinct lead voicings: band-limited saw, FM and soft harmonics.
// NIKO Psy Motion: bounded additive formant movement, indexed by musical time.
// NIKO Psy Dialogue: scale-degree answers derived from the latest lead note.
function psyReplyNote(note,root,scale,bar,step){
 const base=root+24,rel=note-base,oct=Math.floor(rel/12),pc=((rel%12)+12)%12;
 let i=scale.indexOf(pc);if(i<0)i=0;
 const shift=bar%4<2?2:-2,degree=i+shift+(step===15?1:0);
 const target=base+12*(oct+Math.floor(degree/scale.length))+scale[((degree%scale.length)+scale.length)%scale.length];
 return clamp(target,root+12,root+48);
}
// Bounded two-operator phase modulation with conservative high-note index reduction.
function psyFMVoice(sr,bpm,seed,controls={}){
 const pct=(v,d)=>Number.isFinite(v)?clamp(v,0,100)/100:d;
 const amount=pct(controls.amount,.6),motion=pct(controls.motion,.7),mix=pct(controls.mix,.3);
 const ratio=[1,2,3,4][(seed>>>0)%4];let mod=0,carrier=0;
 return {mix,run(hz,age,time,energy){
  hz=clamp(Number.isFinite(hz)?hz:220,20,sr*.4);
  const mhz=Math.min(hz*ratio,sr*.4);
  carrier=(carrier+hz/sr)%1;mod=(mod+mhz/sr)%1;
  const cycle=.5+.5*Math.sin(tau*time*bpm/(60*16));
  const index=Math.max(0,Math.min(2.2*amount*(.35+.65*energy)*(.45+.55*motion*cycle)*Math.exp(-Math.max(0,age)*2),(.38*sr-hz)/Math.max(1,mhz)-1));
  return Math.sin(tau*carrier+index*Math.sin(tau*mod));
 }};
}
// Original PSY SONIC DNA: ten harmonic families with band-limited morph tables.
const PSY_DNA_FAMILIES=['Liquid Squelch','Alien Voice','Cosmic Lead','Psy Laser','Organic Jungle','Shamanic Pad','Metallic Arp','Fractal Glitch','Hypnotic Acid','Ethereal Atmosphere'];
function psyDNAVoice(sr,bpm,seed,controls={},role='lead'){
 const pct=(k,d)=>Number.isFinite(controls[k])?clamp(controls[k],0,100)/100:d;
 const mix=pct('mix',.62),motion=pct('motion',.8),color=pct('color',.65);
 const idx=PSY_DNA_FAMILIES.indexOf(controls[role]);const id=idx>=0?idx:(seed>>>0)%10;
 const N=256,limits=[1,2,4,8,16,24],random=rng((seed^Math.imul(id+1,0x9e3779b1))>>>0);
 const phaseOffsets=Array.from({length:25},()=>random()*tau);
 function weight(h,variant){
  const center=variant?6.5:2.5,g=(c,w)=>Math.exp(-((h-c)**2)/(2*w*w));
  switch(id){
   case 0:return .35/h+.9*g(center,1.4);
   case 1:return .15/h+.8*g(center,1)+.55*g(center+5,1.8);
   case 2:return (h%2?.8:.45)/h**.8*(variant?.7+.3*Math.cos(h*.8):1);
   case 3:return .3/h+.7*g(variant?9:3,2);
   case 4:return (.3+.7*Math.abs(Math.sin(h*1.73)))/h**1.25*(variant?1+.4*Math.cos(h):1);
   case 5:return (h===1?1:.75/h**1.45)*(variant?1+.25*Math.sin(h):1);
   case 6:return .22/h+.85*g(variant?11:5,1.2);
   case 7:return (h%3===1?1:.18)/Math.sqrt(h)*(variant?Math.abs(Math.cos(h)):1);
   case 8:return .5/h+.65*g(center,1.7);
   default:return (h===1?1:.5/h**1.7)*(variant?1+.4*Math.cos(h):1);
  }
 }
 const tables=[0,1].map(v=>limits.map(max=>{const t=new Float32Array(N);let norm=0;for(let h=1;h<=max;h++){const w=weight(h,v),p=(id===4||id===7)?phaseOffsets[h]*.3:0;norm+=Math.abs(w);for(let n=0;n<N;n++)t[n]+=w*Math.sin(tau*h*n/N+p);}for(let n=0;n<N;n++)t[n]/=Math.max(1,norm);return t;}));
 let phase=0,mod=0,z=0;
 function read(t,p){const x=(p-Math.floor(p))*N,i=Math.floor(x);return t[i]+(t[(i+1)%N]-t[i])*(x-i);}
 return {mix,family:PSY_DNA_FAMILIES[id],run(hz,age,time,energy){
  hz=clamp(hz,20,sr*.35);const beat=time*bpm/60;
  const slow=.5+.5*Math.sin(tau*(beat/32+(seed>>>0)/4294967296)),fast=.5+.5*Math.sin(tau*beat/8);
  const env=Math.exp(-Math.max(0,age)*(id===3?19:id===6?8:3));
  const sweep=id===3?.015*env:0;phase=(phase+hz*(1+sweep)/sr)%1;
  mod=(mod+Math.min(hz*(id===6?3:2),sr*.35)/sr)%1;
  const pm=(id===0||id===1||id===6||id===8)?.035*motion*env*Math.sin(tau*mod):0;
  let band=0;const max=sr*.32/hz;while(band<limits.length-1&&limits[band+1]<=max)band++;
  const morph=clamp(.15+.45*motion*slow+.25*env+.12*fast*color,0,1);
  const p=phase+pm,x=read(tables[0][band],p)*(1-morph)+read(tables[1][band],p)*morph;
  const cutoff=Math.min(sr*.38,700+color*3300+energy*2200+env*1800);
  z+=(x-z)*Math.min(1,tau*cutoff/sr);
  return clamp(z,-1,1);
 }};
}
function psyMotionVoice(sr,bpm,seed,controls={}){
 const pct=(v,d)=>Number.isFinite(v)?clamp(v,0,100)/100:d;
 const motion=pct(controls.motion,.65),color=pct(controls.color,.55),mix=pct(controls.mix,.3);
 const offset=(seed>>>0)/4294967296,beat=60/bpm;
 let z=0,previous=0;
 return {mix,run(phase,hz,age,time,energy){
  const u=time/(beat*8),v=time/(beat*32);
  const center=2+5*(.5+.5*Math.sin(tau*(u+offset)))*motion+3*color;
  const max=Math.min(12,Math.floor(sr*.40/Math.max(20,hz)));
  let x=0,norm=0;
  for(let k=1;k<=max;k++){
   const w=(.22/k+.68*Math.exp(-((k-center)**2)/(2*(1.1+color)**2))/Math.sqrt(k))*(k===1?1:.75+.25*Math.cos(tau*(v+k*.13)));
   x+=w*Math.sin(tau*k*phase);norm+=w;
  }
  x/=Math.max(1,norm);
  const attack=Math.min(1,Math.max(0,age)*200),cut=Math.min(sr*.35,650+energy*3800+color*1800);
  z+=(x-z)*(1-Math.exp(-tau*cut/sr));previous+=(z-previous)*Math.min(1,140/sr);
  return clamp((z-previous*.35)*attack,-1,1);
 }};
}
function hookPatch(fam){return ({
 trance:[.72,.22,.06,1.05],hardstyle:[.82,.12,.06,1.25],psy:[.35,.55,.10,1.6],house:[.24,.15,.61,.8],wave:[.44,.12,.44,.7],dnb:[.38,.50,.12,1.4],electro:[.30,.60,.10,1.2],acid:[.50,.32,.18,1.2],techno:[.25,.48,.27,.85],tribe:[.22,.55,.23,1.1],hardcore:[.70,.25,.05,1.8],jungle:[.20,.33,.47,.8],bass:[.35,.55,.10,1.5],industrial:[.40,.56,.04,1.9]})[fam]||[.4,.3,.3,1];}
function hookSaw(p,dt){dt=clamp(dt,.000001,.49);let b=0;if(p<dt){let t=p/dt;b=t+t-t*t-1;}else if(p>1-dt){let t=(p-1)/dt;b=t*t+t+t+1;}return 2*p-1-b;}
function synthHook(p,p2,p3,hz,sr,detune,patch,age,velocity){
 const dt=hz/sr,sa=.42*hookSaw(p,dt)+.29*hookSaw(p2,dt*(1+detune))+.29*hookSaw(p3,dt*(1-detune));
 const fm=Math.sin(tau*p+(1.1+.8*velocity)*Math.exp(-age*3)*Math.sin(tau*p2*2)),soft=.72*Math.sin(tau*p)+.28*Math.sin(tau*p*2);
 return Math.tanh((patch[0]*sa+patch[1]*fm+patch[2]*soft)*patch[3])/Math.tanh(patch[3]);
}
// Original bounded modular voice: mipmapped additive tables, FM, morph, LFO and resonant TPT lowpass.
const MODULAR_PRESETS={"mod-0":[0,2,0.75,0.45,1.3,1,0.1,0.19],"mod-1":[2,3,0.6,0.85,2.1,2,0.03,0.13],"mod-2":[1,3,0.4,0.32,1.6,1,0.05,0.22],"mod-3":[0,1,0.55,0.12,0.8,1,0.4,0.65],"mod-4":[1,2,0.85,0.25,1.4,1,0.08,0.28],"mod-5":[0,3,0.68,0.95,2.2,3,0.03,0.12],"mod-6":[2,1,0.55,0.4,1.1,2,0.12,0.4],"mod-7":[0,2,0.35,0.32,0.9,2,0.15,0.35],"mod-8":[3,1,0.85,0.65,2.4,1,0.02,0.15],"mod-9":[2,0,0.4,0.25,1.2,3,0.07,0.22],"mod-10":[3,0,0.25,0.5,1.4,1,0.7,0.85],"mod-11":[1,2,0.45,0.6,1.3,2,0.02,0.08]};
function modularVoice(sr,opts={}){
 const config=MODULAR_PRESETS[opts.preset];if(!config)return null;
 const [wa,wb,baseMorph,baseFM,baseDrive,ratio,attack,release]=config;
 const get=(k,d)=>typeof opts[k]==='number'&&Number.isFinite(opts[k])?clamp(opts[k],0,100)/100:d;
 const morph=get('morph',.5),fm=get('fm',.5),motion=get('motion',.5),res=get('resonance',.35),mix=get('mix',.5),tone=get('tone',.55),gain=get('drive',.5);
 const N=512,limits=[1,2,4,8,16,32],tables=[];
 for(const shape of [wa,wb]){
  const levels=[];for(const max of limits){const a=new Float32Array(N);let norm=0;
   for(let h=1;h<=max;h++){
    let weight=shape===0?(h===1?1:.12/h**2):shape===1?(h%2?1/h:0):shape===2?1/h:Math.sin(h*Math.PI*.23)/h;
    norm+=Math.abs(weight);for(let i=0;i<N;i++)a[i]+=weight*Math.sin(tau*h*i/N);
   }
   for(let i=0;i<N;i++)a[i]/=Math.max(1,norm);levels.push(a);
  }tables.push(levels);
 }
 let ph=0,mod=0,lfo=0,env=0,z1=0,z2=0,cut=0,coef=0,k=2-1.6*res,tick=0;
 const a=1-Math.exp(-1/(sr*(.002+attack*.08))),r=1-Math.exp(-1/(sr*(.02+release*.4))),drive=baseDrive*(.5+gain),inv=1/Math.tanh(drive);
 function read(t,p){const x=(p-Math.floor(p))*N,i=Math.floor(x),frac=x-i;return t[i]+(t[(i+1)%N]-t[i])*frac;}
 return {mix,run(hz,amp,bpm=140){
  hz=clamp(Number.isFinite(hz)?hz:220,20,sr*.3);amp=clamp(Number.isFinite(amp)?amp:0,0,.25);
  env+=(amp-env)*(amp>env?a:r);ph=(ph+hz/sr)%1;mod=(mod+Math.min(hz*ratio,sr*.4)/sr)%1;lfo=(lfo+(.06+motion*1.6)*bpm/120/sr)%1;
  const motionValue=Math.sin(tau*lfo),position=clamp(baseMorph+(morph-.5)*.8+motionValue*motion*.22,0,1);
  // Restrict table harmonics further when phase modulation is deep; not a claim of alias-free FM.
  const index=clamp(baseFM*fm*1.5,0,1.3),p=ph+index*Math.sin(tau*mod)/tau,level=clamp(Math.floor(Math.log2(sr*.40/(hz*(1+ratio*index*2)))),0,5);
  const x=read(tables[0][level],p)*(1-position)+read(tables[1][level],p)*position;
  if((tick++&15)===0){const target=clamp(170+tone*tone*6400+env*6000+motionValue*motion*420,60,sr*.4);cut=cut?cut+(target-cut)*.22:target;coef=Math.tan(Math.PI*cut/sr);}
  const v1=(z1+coef*(x-z2))/(1+coef*(coef+k)),v2=z2+coef*v1;z1=2*v1-z1;z2=2*v2-z2;
  return Math.tanh(v2*drive)*inv*env;
 }};
}

// Optional instruments. Drums are selected separately.
const NOTE_BANKS={
 warehouse:{hook:[.09,.77,.14,1.15],bass:'dub',pad:[.51,.14,.35],leadNote:'FM'},
 acid:{hook:[.53,.39,.08,1.4],bass:'pulse',pad:[.73,.14,.13],circuit:true},
 psy:{hook:[.68,.29,.03,1.16],bass:'rolling',pad:[.52,.40,.08]},
 piano:{sample:'piano'},marimba:{sample:'marimba'},vibes:{sample:'vibes'},txclavi:{sample:'txclavi'},txpiano:{sample:'txpiano'},latelybass:{bassSample:'latelybass',bass:'fm'}
};
const TECHNO_INSTRUMENTS={"tech-acid-0":{"hook":[0.6,0.26,0.14,1.4],"bass":"pulse","leadNote":"Square","pad":[0.65,0.2,0.15],"chord":[0.12,0.22,0.7]},"tech-acid-1":{"hook":[0.67,0.2285,0.1015,1.568],"bass":"pulse","leadNote":"Square","pad":[0.61,0.225,0.165],"chord":[0.16499999999999998,0.22,0.9199999999999999]},"tech-acid-2":{"hook":[0.54,0.287,0.173,1.736],"bass":"pulse","leadNote":"Square","pad":[0.57,0.25,0.18],"chord":[0.21,0.22,1.14]},"tech-acid-3":{"hook":[0.72,0.206,0.074,1.904],"bass":"pulse","leadNote":"Square","pad":[0.53,0.275,0.195],"chord":[0.255,0.22,1.3599999999999999]},"tech-industrial-0":{"hook":[0.14,0.78,0.08,1.5],"bass":"fm","leadNote":"FM","pad":[0.45,0.1,0.45],"chord":[0.12,0.22,0.7]},"tech-industrial-1":{"hook":[0.21,0.7485,0.0415,1.68],"bass":"fm","leadNote":"FM","pad":[0.41,0.125,0.465],"chord":[0.16499999999999998,0.22,0.9199999999999999]},"tech-industrial-2":{"hook":[0.08,0.807,0.113,1.86],"bass":"fm","leadNote":"FM","pad":[0.37,0.15,0.48],"chord":[0.21,0.22,1.14]},"tech-industrial-3":{"hook":[0.26,0.726,0.014,2.04],"bass":"fm","leadNote":"FM","pad":[0.33,0.175,0.495],"chord":[0.255,0.22,1.3599999999999999]},"tech-rumble-0":{"hook":[0.12,0.28,0.6,0.9],"bass":"rumble","leadNote":"Soft","pad":[0.75,0.15,0.1],"chord":[0.12,0.22,0.7]},"tech-rumble-1":{"hook":[0.19,0.2485,0.5615,1.008],"bass":"rumble","leadNote":"Soft","pad":[0.71,0.175,0.115],"chord":[0.16499999999999998,0.22,0.9199999999999999]},"tech-rumble-2":{"hook":[0.06,0.307,0.633,1.116],"bass":"rumble","leadNote":"Soft","pad":[0.67,0.2,0.13],"chord":[0.21,0.22,1.14]},"tech-rumble-3":{"hook":[0.24,0.226,0.534,1.224],"bass":"rumble","leadNote":"Soft","pad":[0.63,0.225,0.145],"chord":[0.255,0.22,1.3599999999999999]},"tech-dub-0":{"hook":[0.22,0.13,0.65,0.85],"bass":"dub","leadNote":"Soft","pad":[0.67,0.22,0.11],"chord":[0.12,0.22,0.7]},"tech-dub-1":{"hook":[0.29,0.0985,0.6115,0.952],"bass":"dub","leadNote":"Soft","pad":[0.63,0.245,0.125],"chord":[0.16499999999999998,0.22,0.9199999999999999]},"tech-dub-2":{"hook":[0.16,0.157,0.683,1.054],"bass":"dub","leadNote":"Soft","pad":[0.59,0.27,0.14],"chord":[0.21,0.22,1.14]},"tech-dub-3":{"hook":[0.34,0.076,0.584,1.156],"bass":"dub","leadNote":"Soft","pad":[0.55,0.295,0.155],"chord":[0.255,0.22,1.3599999999999999]},"tech-rave-0":{"hook":[0.68,0.22,0.1,1.25],"bass":"pluck","leadNote":"Saw","pad":[0.38,0.42,0.2],"chord":[0.12,0.45999999999999996,0.7]},"tech-rave-1":{"hook":[0.75,0.1885,0.0615,1.4],"bass":"pluck","leadNote":"Saw","pad":[0.34,0.445,0.215],"chord":[0.16499999999999998,0.45999999999999996,0.9199999999999999]},"tech-rave-2":{"hook":[0.62,0.247,0.133,1.55],"bass":"pluck","leadNote":"Saw","pad":[0.3,0.47,0.23],"chord":[0.21,0.45999999999999996,1.14]},"tech-rave-3":{"hook":[0.8,0.166,0.034,1.7],"bass":"pluck","leadNote":"Saw","pad":[0.26,0.495,0.245],"chord":[0.255,0.45999999999999996,1.3599999999999999]},"tech-hypnotic-0":{"hook":[0.38,0.4,0.22,1],"bass":"analog","leadNote":"Pulse","pad":[0.55,0.32,0.13],"chord":[0.12,0.22,0.7]},"tech-hypnotic-1":{"hook":[0.45,0.3685,0.1815,1.12],"bass":"analog","leadNote":"Pulse","pad":[0.51,0.345,0.145],"chord":[0.16499999999999998,0.22,0.9199999999999999]},"tech-hypnotic-2":{"hook":[0.32,0.427,0.253,1.24],"bass":"analog","leadNote":"Pulse","pad":[0.47,0.37,0.16],"chord":[0.21,0.22,1.14]},"tech-hypnotic-3":{"hook":[0.5,0.346,0.154,1.36],"bass":"analog","leadNote":"Pulse","pad":[0.43,0.395,0.175],"chord":[0.255,0.22,1.3599999999999999]},"tech-hard-0":{"hook":[0.64,0.32,0.04,1.8],"bass":"distorted","leadNote":"Fold","pad":[0.45,0.12,0.43],"chord":[0.12,0.22,0.7]},"tech-hard-1":{"hook":[0.704,0.2861,0.0099,2.016],"bass":"distorted","leadNote":"Fold","pad":[0.41,0.145,0.445],"chord":[0.16499999999999998,0.22,0.9199999999999999]},"tech-hard-2":{"hook":[0.58,0.347,0.073,2.232],"bass":"distorted","leadNote":"Fold","pad":[0.37,0.17,0.46],"chord":[0.21,0.22,1.14]},"tech-hard-3":{"hook":[0.7336,0.2568,0.0097,2.448],"bass":"distorted","leadNote":"Fold","pad":[0.33,0.195,0.475],"chord":[0.255,0.22,1.3599999999999999]},"tech-tribal-0":{"hook":[0.1,0.68,0.22,1.15],"bass":"tribal","leadNote":"Metal","pad":[0.43,0.2,0.37],"chord":[0.12,0.22,0.7]},"tech-tribal-1":{"hook":[0.17,0.6485,0.1815,1.288],"bass":"tribal","leadNote":"Metal","pad":[0.39,0.225,0.385],"chord":[0.16499999999999998,0.22,0.9199999999999999]},"tech-tribal-2":{"hook":[0.04,0.707,0.253,1.426],"bass":"tribal","leadNote":"Metal","pad":[0.35,0.25,0.4],"chord":[0.21,0.22,1.14]},"tech-tribal-3":{"hook":[0.22,0.626,0.154,1.564],"bass":"tribal","leadNote":"Metal","pad":[0.31,0.275,0.415],"chord":[0.255,0.22,1.3599999999999999]},"tech-reese-0":{"hook":[0.55,0.39,0.06,1.25],"bass":"wobble","leadNote":"Reese","pad":[0.48,0.33,0.19],"chord":[0.12,0.22,0.7]},"tech-reese-1":{"hook":[0.62,0.3585,0.0215,1.4],"bass":"wobble","leadNote":"Reese","pad":[0.44,0.355,0.205],"chord":[0.16499999999999998,0.22,0.9199999999999999]},"tech-reese-2":{"hook":[0.49,0.417,0.093,1.55],"bass":"wobble","leadNote":"Reese","pad":[0.4,0.38,0.22],"chord":[0.21,0.22,1.14]},"tech-reese-3":{"hook":[0.6594,0.3307,0.0098,1.7],"bass":"wobble","leadNote":"Reese","pad":[0.36,0.405,0.235],"chord":[0.255,0.22,1.3599999999999999]},"tech-melodic-0":{"hook":[0.53,0.17,0.3,0.85],"bass":"rolling","leadNote":"Saw","pad":[0.55,0.35,0.1],"chord":[0.12,0.22,0.7]},"tech-melodic-1":{"hook":[0.6,0.1385,0.2615,0.952],"bass":"rolling","leadNote":"Saw","pad":[0.51,0.375,0.115],"chord":[0.16499999999999998,0.22,0.9199999999999999]},"tech-melodic-2":{"hook":[0.47,0.197,0.333,1.054],"bass":"rolling","leadNote":"Saw","pad":[0.47,0.4,0.13],"chord":[0.21,0.22,1.14]},"tech-melodic-3":{"hook":[0.65,0.116,0.234,1.156],"bass":"rolling","leadNote":"Saw","pad":[0.43,0.425,0.145],"chord":[0.255,0.22,1.3599999999999999]},"tech-ambient-0":{"hook":[0.12,0.14,0.74,0.72],"bass":"dub","leadNote":"Soft","pad":[0.54,0.4,0.06],"chord":[0.12,0.22,0.7]},"tech-ambient-1":{"hook":[0.19,0.1085,0.7015,0.806],"bass":"dub","leadNote":"Soft","pad":[0.5,0.425,0.075],"chord":[0.16499999999999998,0.22,0.9199999999999999]},"tech-ambient-2":{"hook":[0.06,0.167,0.773,0.893],"bass":"dub","leadNote":"Soft","pad":[0.46,0.45,0.09],"chord":[0.21,0.22,1.14]},"tech-ambient-3":{"hook":[0.24,0.086,0.674,0.979],"bass":"dub","leadNote":"Soft","pad":[0.42,0.475,0.105],"chord":[0.255,0.22,1.3599999999999999]},"tech-retro-0":{"hook":[0.41,0.4,0.19,1.1],"bass":"analog","leadNote":"Square","pad":[0.61,0.18,0.21],"chord":[0.12,0.22,0.7]},"tech-retro-1":{"hook":[0.48,0.3685,0.1515,1.232],"bass":"analog","leadNote":"Square","pad":[0.57,0.205,0.225],"chord":[0.16499999999999998,0.22,0.9199999999999999]},"tech-retro-2":{"hook":[0.35,0.427,0.223,1.364],"bass":"analog","leadNote":"Square","pad":[0.53,0.23,0.24],"chord":[0.21,0.22,1.14]},"tech-retro-3":{"hook":[0.53,0.346,0.124,1.496],"bass":"analog","leadNote":"Square","pad":[0.49,0.255,0.255],"chord":[0.255,0.22,1.3599999999999999]}};
function noteBank(opts){
 return Object.hasOwn(TECHNO_INSTRUMENTS,opts.instrumentBank)?TECHNO_INSTRUMENTS[opts.instrumentBank]:Object.hasOwn(NOTE_BANKS,opts.instrumentBank)?NOTE_BANKS[opts.instrumentBank]:null;
}
// Independent layer choices; Auto preserves the historical instrument profile.
const TECHNO_BASS_LAYERS=['rolling','pluck','rumble','reverse','distorted','tribal','dub','wobble','fm','pulse','analog','latelybass'];
const TECHNO_STAB_LAYERS=['piano','marimba','vibes','txclavi','txpiano','tech-import','synth'];
function resolveInstrumentLayers(opts){
 const base=noteBank(opts),bass=TECHNO_BASS_LAYERS.includes(opts.bassLayer)?opts.bassLayer:null,stab=TECHNO_STAB_LAYERS.includes(opts.stabLayer)?opts.stabLayer:null;
 if(!bass&&!stab)return base;
 const p={...base};
 if(bass){p.bass=bass==='latelybass'?'fm':bass;delete p.bassSample;if(bass==='latelybass')p.bassSample='latelybass';}
 if(stab){delete p.sample;p.externalStab=stab==='tech-import';if(stab==='synth')p.chord=p.chord||[.25,.36,1.2];else if(!p.externalStab)p.sample=stab;}
 return p;
}
const SAMPLE_BANK_IDS=['piano','marimba','vibes','txclavi','txpiano','latelybass'];
function loadSampleBank(id){if(!SAMPLE_BANK_IDS.includes(id))return false;if(!globalThis.NikoInstrumentPCM?.[id]&&typeof importScripts==='function'){try{importScripts('./instrument-'+id+'.js');}catch{}}return !!globalThis.NikoInstrumentPCM?.[id]?.length;}
function studioVoices(id,sr,external=null,bassMode=false){
 if(!external)loadSampleBank(id);
 const roots=external?external.roots:globalThis.NikoInstrumentPCM?.[id];
 if(!roots?.length||(external&&(roots.length>12)))throw Error('Banque '+id+' indisponible. Choisis une autre banque instrumentale.');
 const samples=external?roots.map(r=>{if(!Number.isInteger(r.note)||r.note<0||r.note>127||!(r.data instanceof Float32Array)||r.data.length<2||r.data.length>120000||!r.data.every(Number.isFinite))throw Error('Banque WAV invalide');return {note:r.note,data:r.data};}):roots.map(([note,payload])=>{
  const key='instrument:'+id+':'+note;
  let data=recordedPCM.get(key);
  if(!data){
   const b=atob(payload);
   data=new Float32Array(b.length/2);
   for(let i=0;i<data.length;i++)data[i]=((b.charCodeAt(2*i+1)<<24>>16)|b.charCodeAt(2*i))/32768;
   recordedPCM.set(key,data);
  }
  return {note,data};
 });
 const voices=Array.from({length:8},()=>({src:null,pos:0,speed:1,amp:0,fade:0}));
 let group=0;
 const tail=Math.max(1,Math.round(sr*.016)), pre=Math.max(1,Math.round(sr*.002));
 return {
  attack(frequencies,velocity){
   const previous=group;group=1-group;
   for(let i=previous*4;i<previous*4+4;i++)if(voices[i].src&&voices[i].fade===0)voices[i].fade=tail;
   for(let i=0;i<Math.min(4,frequencies.length);i++){
    let note=69+12*Math.log2(frequencies[i]/440);
    if(!bassMode){while(note>86)note-=12;while(note<56)note+=12;}
    const root=samples.reduce((near,cur)=>Math.abs(cur.note-note)<Math.abs(near.note-note)?cur:near);
    Object.assign(voices[group*4+i],{src:root.data,pos:0,speed:(24000/sr)*2**((note-root.note)/12),amp:velocity,fade:0,age:0});
   }
  },
  run(){
   let y=0;
   for(const v of voices)if(v.src){
    const j=Math.floor(v.pos),p=v.pos-j;
    if(j+1>=v.src.length){v.src=null;continue;}
    const fade=v.fade>0?v.fade/tail:1;
    y+=(v.src[j]+(v.src[j+1]-v.src[j])*p)*v.amp*fade*Math.min(1,v.age++/pre);
    v.pos+=v.speed;
    if(v.fade>0&&--v.fade===0)v.src=null;
   }
   return y*(bassMode?1:.25);
  }
 };
}
// Stereo difference signal is high-passed, preserving centered lows and mono sum.
// ACOUSTIC 4D: moving mid/side field and distance cues, not binaural/HRTF.
const ACOUSTIC_4D={orbit:[.5,.75,.45],warehouse:[.25,.85,.7],intimate:[.125,.3,.2],cinematic:[.125,.65,.85],hypnotic:[1,.8,.55],dub:[.25,.45,.95]};
function acoustic4D(sr,bpm,opts,offset=0){
 if(!Object.hasOwn(ACOUSTIC_4D,opts?.preset))return null;
 const get=(k,d)=>typeof opts[k]==='number'&&Number.isFinite(opts[k])?clamp(opts[k],0,100)/100:d;
 const mix=get('mix',.5);if(mix===0)return null;
 const [speed,spread,room]=ACOUSTIC_4D[opts.preset],motion=get('motion',.6),depth=get('depth',.55),width=get('width',.65),reflect=get('reflection',.4);
 const N=Math.ceil(sr*.09)+4,delay=new Float32Array(N);
 const hp=1-Math.exp(-tau*240/sr),lp=1-Math.exp(-tau*Math.min(7000,sr*.4)/sr);
 const smooth=1-Math.exp(-1/(sr*.06)),step=1/Math.max(1,sr*60/clamp(bpm,90,300));
 let write=0,phase=offset%1,lo=0,sideLo=0,sideLP=0,far=0,dist=0,pan=0,midEnv=0,sideEnv=0;
 function tap(n){const p=(write-n+N)%N,i=Math.floor(p),t=p-i;return delay[i]*(1-t)+delay[(i+1)%N]*t;}
 return {left:0,right:0,run(l,r,energy=1,scene=1){
  const mid=(l+r)*.5,original=(l-r)*.5;
  phase=(phase+step*speed*(.25+motion*.75))%1;
  const angle=tau*phase,e=clamp(Number.isFinite(energy)?energy:0,0,1),s=clamp(Number.isFinite(scene)?scene:0,0,1.3);
  const target=depth*room*(.35+.65*(.5+.5*Math.cos(angle*.999+offset)))*(.8+.2*(1-e));
  dist+=(target-dist)*smooth;pan+=(Math.sin(angle)*motion*spread*width*(.65+.35*Math.min(1,s))-pan)*smooth;
  lo+=(mid-lo)*hp;const high=mid-lo;
  const damp=1-Math.exp(-tau*Math.min(2200+4800*(1-dist),sr*.4)/sr);
  far+=(high-far)*damp;
  // Retain original mono mid; distance only colors the moving side/reflections.
  delay[write]=high;const early=tap(sr*(.012+.012*dist))*.55-tap(sr*(.027+.019*dist))*.30;
  write=(write+1)%N;
  const wanted=far*pan*.68+early*reflect*room*(.25+.75*dist)*Math.cos(angle)*.55;
  sideLo+=(wanted-sideLo)*hp;sideLP+=((wanted-sideLo)-sideLP)*lp;
  const m=1-Math.exp(-1/(sr*.035));midEnv+=(mid*mid-midEnv)*m;sideEnv+=(sideLP*sideLP-sideEnv)*m;
  // Bound added side energy against current mid energy. Existing stereo is untouched.
  const guard=Math.min(1,Math.sqrt((midEnv+1e-12)/(sideEnv+1e-12))*.65);
  const side=original+sideLP*mix*guard;
  this.left=mid+side;this.right=mid-side;
 }};
}

function stereoStage(sr,cut=220){const a=1-Math.exp(-tau*cut/sr),b=1-Math.exp(-tau*Math.min(7000,sr*.4)/sr);let lo=0,hi=0;return {l:0,r:0,run(mid,side,width){lo+=(side-lo)*a;hi+=((side-lo)-hi)*b;const d=hi*clamp(width,0,.8);this.l=mid+d;this.r=mid-d;}};}
// PAD exports already have a soft loop boundary. Map each cycle to the beat clock
// rather than repeating rounded sample lengths (which would slowly drift).
function patchWindows(placement,q,sr,total){
 const match=placement==='drops'?name=>name==='Drop I'||name==='Drop II':
   placement==='breaks'?name=>name==='Break':null;
 if(!match)return null;
 return q.sections.filter(s=>match(s.name)).map(s=>({name:s.name,
   first:Math.round(s.start*sr*240/q.bpm),last:Math.min(total,Math.round(s.end*sr*240/q.bpm))}))
   .filter(s=>s.first<s.last);
}
function patchLoop(raw,q,sr,total){
 const bpm=q.bpm;
 if(!raw||raw.bpm!==bpm||![1,2,4].includes(raw.bars)||!(raw.pcm instanceof Int16Array))return null;
 const cycle=sr*240*raw.bars/bpm, count=raw.pcm.length/2,expected=Math.ceil(44100*240*raw.bars/bpm);
 if(count<2||Math.abs(count-expected)>1||!Number.isInteger(count))return null;
 const gain=clamp(Number(raw.level)||0,0,60)/100/32768;
 if(!gain)return null;
 const windows=patchWindows(raw.placement,q,sr,total);
 if(windows&&!windows.length)throw Error('Aucun passage de ce type. Choisis une durée plus longue ou Tout le morceau.');
 return {pcm:raw.pcm,count,cycle,gain,windows,index:0,fade:Math.max(1,Math.round(sr*.012))};
}

// SINGULARITY: seeded granular synthesis from a generated harmonic source.
// A fixed-size grain pool bounds memory. Each grain has an independent phase,
// pitch drift, Hann envelope and equal-power stereo pan.
// Causal granular resampling of the actual instrument PCM, not a second oscillator.
const FUSION_X={"fx-0":[0.1,8,0.08,0],"fx-1":[0.12,12,0.9,0],"fx-2":[0.045,16,0.22,12],"fx-3":[0.18,4,0.15,0],"fx-4":[0.14,8,0.4,-12],"fx-5":[0.035,16,0.1,0],"fx-6":[0.2,6,0.35,7],"fx-7":[0.065,12,0.6,0]};
function neuroGranularFusion(sr,bpm,seed,opts){
 if(!Object.hasOwn(FUSION_X,opts?.preset))return null;
 const [baseLength,divisions,reverse,shift]=FUSION_X[opts.preset];
 const get=(k,d)=>typeof opts[k]==='number'&&Number.isFinite(opts[k])?clamp(opts[k],0,100)/100:d;
 const amount=get('mix',.35);if(amount===0)return null;
 const size=get('size',.5),density=get('density',.5),scatter=get('scatter',.5),color=get('color',.5),motion=get('motion',.6),width=get('width',.7);
 const source=['lead','pads','perc','acid','hybrid'].includes(opts.source)?opts.source:'lead';
 const random=rng(seed^0x7f31af98),N=Math.ceil(sr*2),buffer=new Float32Array(N);
 const voices=Array.from({length:16},()=>({age:0,len:0,at:0,rate:1,l:0,r:0}));
 const beat=60/clamp(bpm,90,300),hop=sr*beat/(divisions*(.5+density));
 const hp=1-Math.exp(-tau*180/sr),lp=1-Math.exp(-tau*Math.min(1400+color*7000,sr*.37)/sr);
 const pre=1-Math.exp(-tau*Math.min(3500,sr*.28)/sr);
 let write=0,frames=0,next=0,inputLP=0,env=0,loL=0,loR=0,dcL=0,dcR=0,wetGain=0;
 const smooth=1-Math.exp(-1/(sr*.035));
 const level=1/Math.max(1,baseLength*sr/hop*.75);
 return {source,left:0,right:0,run(input,energy=1,sectionMotion=1){
  input=Number.isFinite(input)?clamp(input,-1,1):0;energy=clamp(Number.isFinite(energy)?energy:0,0,1);sectionMotion=clamp(Number.isFinite(sectionMotion)?sectionMotion:0,0,1);
  inputLP+=(input-inputLP)*pre;buffer[write]=inputLP;write=(write+1)%N;frames++;
  env+=(Math.abs(inputLP)-env)*smooth;
  wetGain+=(amount*(.35+.65*energy)*(.5+.5*sectionMotion)-wetGain)*smooth;
  if(--next<=0){next=Math.max(1,Math.round(hop*(1+(random()*2-1)*motion*.14)));
   if(frames>sr*.75&&env>.0003){const g=voices.find(v=>v.age>=v.len);
    if(g){g.age=0;g.len=Math.round(sr*clamp(baseLength*(.55+size*.9)*(.85+random()*.3),.02,.28));
     const rate=clamp(2**((shift+(random()*2-1)*scatter*2)/12),.45,2);
     g.rate=random()<reverse?-rate:rate;
     // Keep the entire grain in previously written audio. Its distance from the advancing head
     // stays between roughly 20 ms and 1.8 s, including reverse and double-speed playback.
     const lag=Math.round(sr*(.36+scatter*random()*.25));
     g.at=(write-lag+N)%N;
     const pan=(random()*2-1)*width;g.l=Math.sqrt((1-pan)*.5);g.r=Math.sqrt((1+pan)*.5);
    }
   }
  }
  let l=0,r=0;
  for(const g of voices){if(g.age>=g.len)continue;const i=Math.floor(g.at),frac=g.at-i,w=.5-.5*Math.cos(tau*g.age/g.len),sample=(buffer[i]+(buffer[(i+1)%N]-buffer[i])*frac)*w;
   l+=sample*g.l;r+=sample*g.r;g.at=(g.at+g.rate+N)%N;g.age++;
  }
  loL+=(l-loL)*lp;loR+=(r-loR)*lp;dcL+=(loL-dcL)*hp;dcR+=(loR-dcR)*hp;
  this.left=clamp((loL-dcL)*level*wetGain,-.22,.22);this.right=clamp((loR-dcR)*level*wetGain,-.22,.22);
 }};
}

function singularityGranular(sr,seed,controls={}){
 const random=rng(seed^0x9feae451),bound=(v,a,b,d)=>Number.isFinite(+v)?clamp(+v,a,b):d;
 const density=bound(controls.density,4,36,16),ms=bound(controls.ms,30,180,90),spread=bound(controls.spread,0,100,65)/100;
 const mix=bound(controls.mix,0,100,35)/100,register=['Deep','Wide','Air'].includes(controls.register)?controls.register:'Wide';
 const pool=Array.from({length:12},()=>({age:0,length:0,phase:0,hz:0,l:0,r:0,harmonics:1}));
 const N=1024,levels=[1,2,4,8,16,32];
 const tables=levels.map(n=>{const t=new Float32Array(N);let norm=0;for(let h=1;h<=n;h++)norm+=1/h**1.45;for(let i=0;i<N;i++){let x=0;for(let h=1;h<=n;h++)x+=Math.sin(tau*h*i/N)/h**1.45;t[i]=x/norm;}return t;});
 let until=0,cursor=0;
 const read=(table,p)=>{const a=p*N,i=Math.floor(a),f=a-i;return table[i%N]+(table[(i+1)%N]-table[i%N])*f;};
 const voice={left:0,right:0,mix,run(hz,amp){
   if(--until<=0){
    until=Math.max(1,Math.round(sr/density*(.8+.4*random())));
    if(amp>1e-5&&Number.isFinite(hz)&&hz>0){
     let g=pool.find(x=>x.age>=x.length);
     if(g){
      const pan=(random()*2-1)*spread,roll=random(),oct=register==='Air'?(roll<.65?2:1):register==='Deep'?(roll<.5&&hz>=360?.5:1):(roll<.22&&hz>=360?.5:roll>.74?2:1);
      const f=clamp(hz*oct*2**((random()*2-1)*spread*.12),140,sr*.3);
      g.age=0;g.length=Math.max(1,Math.round(sr*ms/1000*(.8+.4*random())));g.phase=random();g.hz=f;
      g.harmonics=clamp(Math.floor(Math.log2(sr*.4/f)),0,5);
      g.l=Math.sqrt((1-pan)*.5)*amp;g.r=Math.sqrt((1+pan)*.5)*amp;
     }
    }
   }
   let l=0,r=0;
   for(const g of pool){if(g.age>=g.length)continue;const w=.5-.5*Math.cos(tau*g.age/g.length),v=read(tables[g.harmonics],g.phase)*w;g.phase=(g.phase+g.hz/sr)%1;g.age++;l+=v*g.l;r+=v*g.r;}
   const scale=1/Math.max(1,density*ms/1000*.7);
   this.left=l*scale;this.right=r*scale;
 }};
 return voice;
}


// Bounded hybrid timbre voice: additive harmonic spectrum, damped modal resonators,
// and continuous equal-power morph. No per-sample allocations.
function singularityMorph(sr,seed,controls={}){
 const pct=(v,d)=>Number.isFinite(+v)?clamp(+v,0,100)/100:d;
 const richness=pct(controls.richness,.7),material=pct(controls.material,.5),motion=pct(controls.motion,.5),mix=pct(controls.mix,.3);
 const random=rng(seed^0x6abcf43d),n=2048,levels=[1,2,4,8,16,32];
 const tables=levels.map(count=>{const a=new Float32Array(n);let norm=0;for(let h=1;h<=count;h++)norm+=h**(-2.2+richness*1.1);for(let i=0;i<n;i++){let x=0;for(let h=1;h<=count;h++)x+=Math.sin(tau*h*i/n)*h**(-2.2+richness*1.1);a[i]=x/norm;}return a;});
 const modes=[1,2.01,2.76,4.08,5.43,6.8].map((ratio,i)=>({ratio,phase:random(),gain:0,decay:Math.exp(-(3+i*1.7+(1-material)*7)/sr),weight:1/(1+i*.7)}));
 let phase=0,lfo=0,env=0,prevAmp=0,lastHz=0,dc=0;
 const read=(table,p)=>{const a=p*n,i=Math.floor(a),f=a-i;return table[i%n]+(table[(i+1)%n]-table[i%n])*f;};
 return {mix,left:0,right:0,run(hz,amp){
   hz=clamp(Number.isFinite(hz)?hz:220,140,sr*.3);amp=clamp(Number.isFinite(amp)?amp:0,0,.2);
   phase=(phase+hz/sr)%1;lfo=(lfo+(.08+motion*.35)/sr)%1;
   env+=(amp-env)*Math.min(1,180/sr);
   const level=clamp(Math.floor(Math.log2(sr*.4/hz)),0,5),add=read(tables[level],phase)*env;
   const hit=amp>1e-5&&(lastHz===0||Math.abs(hz-lastHz)>Math.max(.5,hz*.002)||amp-prevAmp>.025);
   if(hit){for(const m of modes)m.gain=Math.min(.2,m.gain+amp*m.weight*.4);lastHz=hz;}
   prevAmp=amp;let modal=0,side=0;
   for(let i=0;i<modes.length;i++){const m=modes[i];m.gain*=m.decay;const f=hz*m.ratio;if(f>=sr*.42)continue;m.phase=(m.phase+f/sr)%1;const v=Math.sin(tau*m.phase)*m.gain;modal+=v;side+=v*(i%2?-.18:.18);}
   const x=clamp(material+(Math.sin(tau*lfo)*.5)*motion*.45,0,1),v=add*Math.cos(x*Math.PI/2)+modal*Math.sin(x*Math.PI/2);
   dc+=(v-dc)*Math.min(1,tau*35/sr);const y=clamp(v-dc,-.5,.5);
   this.left=y+side*x;this.right=y-side*x;
 }};
}


// SINGULARITY V3: true radix-2 FFT, overlap-add spectral shaping/freeze,
// plus a bounded granular freeze sourced from the actual melodic PCM.
function singularityFFT(re,im,inverse=false){
 const n=re.length;
 for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t;}}
 for(let size=2;size<=n;size*=2){const angle=(inverse?1:-1)*tau/size,cr=Math.cos(angle),ci=Math.sin(angle);for(let start=0;start<n;start+=size){let wr=1,wi=0;for(let j=0;j<size/2;j++){const a=start+j,b=a+size/2,tr=wr*re[b]-wi*im[b],ti=wr*im[b]+wi*re[b];re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti;const next=wr*cr-wi*ci;wi=wr*ci+wi*cr;wr=next;}}}
 if(inverse)for(let i=0;i<n;i++){re[i]/=n;im[i]/=n;}
}
function singularityFreeze(sr,seed,controls={}){
 const pct=(v,d)=>Number.isFinite(+v)?clamp(+v,0,100)/100:d;
 const mode=['Spectral','Spectral Freeze','Granular Freeze','Hybrid Freeze'].includes(controls.mode)?controls.mode:'Spectral';
 const spectral=mode!=='Granular Freeze',freeze=mode==='Spectral Freeze'||mode==='Hybrid Freeze',granular=mode==='Granular Freeze'||mode==='Hybrid Freeze';
 const mix=pct(controls.mix,.3),brightness=pct(controls.brightness,.6),hold=clamp(Number(controls.hold)||2,1,8)*sr;
 const n=1024,hop=n/4,ring=new Float32Array(n),out=new Float64Array(n*2),re=new Float64Array(n),im=new Float64Array(n),fr=new Float64Array(n),fi=new Float64Array(n);
 const window=Float64Array.from({length:n},(_,i)=>Math.sqrt(.5-.5*Math.cos(tau*i/n)));
 const weights=Float64Array.from({length:n},(_,i)=>{const hz=Math.min(i,n-i)*sr/n;return hz<120||hz>sr*.43?0:Math.min(1.7,Math.max(.35,(Math.max(120,hz)/900)**((brightness-.5)*.8)));});
 const random=rng(seed^0x72a06bd3),captureLength=Math.max(1024,Math.round(sr*.18)),history=new Float32Array(captureLength),captures=[new Float32Array(captureLength),new Float32Array(captureLength)];
 const pool=Array.from({length:6},()=>({age:0,len:0,at:0,rate:1,bank:0,l:0,r:0}));
 let frame=0,frozenAt=-Infinity,grainAt=-Infinity,activeBank=0,nextGrain=0,energy=0,validSpectral=false,validGrain=false;
 return {mix,left:0,right:0,run(input){
   const x=Number.isFinite(input)?clamp(input,-.6,.6):0,oi=frame%out.length;
   let wet=out[oi];out[oi]=0;ring[frame%n]=x;history[frame%captureLength]=x;
   energy+=(x*x-energy)*Math.min(1,80/sr);
   if(spectral&&frame>=n-1&&(frame+1)%hop===0){
    const fresh=!freeze||!validSpectral||frame-frozenAt>=hold;
    if(fresh){
     for(let i=0;i<n;i++){re[i]=ring[(frame+1+i)%n]*window[i];im[i]=0;}
     singularityFFT(re,im);
     if(!freeze||energy>1e-6){
      for(let i=0;i<n;i++){fr[i]=re[i]*weights[i];fi[i]=im[i]*weights[i];}
      frozenAt=frame;validSpectral=true;
     }
    }
    if(validSpectral){
     const shift=freeze?(frame-frozenAt)%n:0;
     for(let i=0;i<n;i++){const a=tau*i*shift/n,co=Math.cos(a),si=Math.sin(a);re[i]=fr[i]*co-fi[i]*si;im[i]=fr[i]*si+fi[i]*co;}
     singularityFFT(re,im,true);
     for(let i=0;i<n;i++)out[(frame+1+i)%out.length]+=re[i]*window[i]*.5;
    }
   }
   let gl=0,gr=0;
   if(granular){
    if(frame>=captureLength-1&&energy>1e-6&&frame-grainAt>=hold){
     activeBank=1-activeBank;const dest=captures[activeBank];
     for(let i=0;i<captureLength;i++)dest[i]=history[(frame+1+i)%captureLength];
     grainAt=frame;validGrain=true;
    }
    if(validGrain&&frame>=nextGrain){nextGrain=frame+Math.round(sr/16);const g=pool.find(v=>v.age>=v.len);if(g){g.age=0;g.len=Math.round(sr*.12);g.at=random()*captureLength;g.rate=.8+random()*.4;g.bank=activeBank;const p=random();g.l=Math.sqrt(1-p);g.r=Math.sqrt(p);}}
    for(const g of pool){if(g.age>=g.len)continue;const a=Math.floor(g.at),f=g.at-a,buf=captures[g.bank],w=.5-.5*Math.cos(tau*g.age/g.len),v=(buf[a]+(buf[(a+1)%captureLength]-buf[a])*f)*w*.55;g.at=(g.at+g.rate)%captureLength;g.age++;gl+=v*g.l;gr+=v*g.r;}
   }
   const norm=mode==='Hybrid Freeze'?.6:1;
   this.left=clamp((wet+gl)*norm,-.5,.5);this.right=clamp((wet+gr)*norm,-.5,.5);frame++;
 }};
}


// SINGULARITY V4: uniform partitioned FFT convolution, mono send -> stereo IR.
// Synthetic impulse responses: not measured room responses or binaural HRTFs.

// Imported assets are bounded PCM buffers, not remote URLs or arbitrary codecs.
function singularityAsset(asset,sr,maxSeconds){
 if(!asset||!Number.isInteger(asset.rate)||asset.rate<8000||asset.rate>96000||!ArrayBuffer.isView(asset.left)||!ArrayBuffer.isView(asset.right)||asset.left.length!==asset.right.length||asset.left.length<1||asset.left.length>asset.rate*maxSeconds)throw Error('Invalid imported PCM asset');
 const n=Math.max(1,Math.round(asset.left.length*sr/asset.rate)),ratio=asset.rate/sr;
 function convert(src){const out=new Float32Array(n);let z=0;const a=1-Math.exp(-tau*Math.min(sr*.42,asset.rate*.42)/asset.rate);let filtered=src;
  if(ratio>1){filtered=new Float32Array(src.length);for(let i=0;i<src.length;i++){if(!Number.isFinite(src[i]))throw Error('Invalid imported PCM');z+=a*(clamp(src[i],-1,1)-z);filtered[i]=z;}}
  for(let i=0;i<n;i++){const p=Math.min(src.length-1,i*ratio),j=Math.floor(p),k=Math.min(j+1,src.length-1),v=filtered[j]+(filtered[k]-filtered[j])*(p-j);if(!Number.isFinite(v))throw Error('Invalid imported PCM');out[i]=clamp(v,-1,1);}
  return out;
 }
 return {left:convert(asset.left),right:convert(asset.right)};
}
function singularitySampleGrains(sr,seed,controls){
 const asset=singularityAsset(controls.asset,sr,10),n=asset.left.length,random=rng(seed^0x937de52b);
 const num=(v,a,b,d)=>Number.isFinite(+v)?clamp(+v,a,b):d;
 const density=num(controls.density,4,36,16),ms=num(controls.ms,30,180,90),mix=num(controls.mix,0,100,35)/100,spread=num(controls.spread,0,100,65)/100;
 const pitch=num(controls.pitch,-12,12,0),pool=Array.from({length:12},()=>({age:0,len:0,at:0,rate:1,l:0,r:0}));let next=0,env=0,lowL=0,lowR=0;
 const hp=1-Math.exp(-tau*180/sr),normal=1/Math.max(1,density*ms/1000*.7);
 return {mix,left:0,right:0,run(gate){
  env+=(clamp(Number.isFinite(gate)?gate:0,0,.2)-env)*Math.min(1,80/sr);
  if(--next<=0){next=Math.max(1,Math.round(sr/density*(.8+.4*random())));const g=pool.find(v=>v.age>=v.len);
   if(g&&env>1e-5){g.age=0;g.len=Math.round(sr*ms/1000);g.at=random()*n;g.rate=2**((pitch+(random()*2-1)*spread)/12);const p=(random()*2-1)*spread;g.l=Math.sqrt((1-p)/2)*env;g.r=Math.sqrt((1+p)/2)*env;}}
  let l=0,r=0;for(const g of pool){if(g.age>=g.len)continue;const i=Math.floor(g.at),j=(i+1)%n,f=g.at-i,w=.5-.5*Math.cos(tau*g.age/g.len);l+=(asset.left[i]+(asset.left[j]-asset.left[i])*f)*w*g.l;r+=(asset.right[i]+(asset.right[j]-asset.right[i])*f)*w*g.r;g.at=(g.at+g.rate)%n;g.age++;}
  lowL+=hp*(l-lowL);lowR+=hp*(r-lowR);this.left=clamp((l-lowL)*normal,-.5,.5);this.right=clamp((r-lowR)*normal,-.5,.5);
 }};
}

function singularityConvolver(sr,seed,controls={}){
 const pct=(v,d)=>Number.isFinite(+v)?clamp(+v,0,100)/100:d;
 const room={Studio:[.25,.012],Warehouse:[.85,.028],Hall:[1.5,.042],Cathedral:[2.4,.065]}[controls.room]||[.85,.028];
 const size=pct(controls.size,.6),damp=pct(controls.damping,.6),width=pct(controls.width,.7),mix=pct(controls.mix,.3);
 const predelay=clamp(Number(controls.predelay)||0,0,80)/1000,decay=room[0]*(.4+.6*size),random=rng(seed^0xa5cc1827);
 const imported=controls.room==='Imported'?singularityAsset(controls.asset,sr,2):null;
 const B=512,N=B*2,irLen=imported?imported.left.length+Math.round(predelay*sr):Math.ceil(sr*(decay+predelay+room[1])),P=Math.ceil(irLen/B);
 const spectrum=()=>({re:new Float64Array(N),im:new Float64Array(N)});
 const hL=Array.from({length:P},spectrum),hR=Array.from({length:P},spectrum),hist=Array.from({length:P},spectrum);
 const irL=new Float64Array(irLen),irR=new Float64Array(irLen),delay=Math.round((predelay+room[1])*sr);
 let sumL=0,sumR=0,lpL=0,lpR=0,lpC=0;
 const smooth=1-Math.exp(-tau*Math.min(sr*.4,800+9000*(1-damp))/sr);
 if(!imported){for(let i=delay;i<irLen;i++){const t=(i-delay)/sr,env=Math.exp(-6.908*t/Math.max(.05,decay)),common=random()*2-1;
  lpC+=smooth*(common-lpC);lpL+=smooth*(random()*2-1-lpL);lpR+=smooth*(random()*2-1-lpR);
  const a=env*(lpC*(1-width)+lpL*width)*.15,b=env*(lpC*(1-width)+lpR*width)*.15;irL[i]=a;irR[i]=b;
 }
 for(let i=0;i<8;i++){const at=delay+Math.round(sr*(.006+i*.0073)*(size+.3));if(at<irLen){const gain=.55*Math.exp(-i*.38);irL[at]+=gain*(1-.35*width*(i%2));irR[at]+=gain*(1-.35*width*((i+1)%2));}}
 }else{const d=Math.round(predelay*sr);for(let i=0;i<imported.left.length;i++){const mid=(imported.left[i]+imported.right[i])*.5,side=(imported.left[i]-imported.right[i])*.5*width;lpL+=smooth*(mid+side-lpL);lpR+=smooth*(mid-side-lpR);irL[d+i]=lpL;irR[d+i]=lpR;}}
 for(let i=0;i<irLen;i++){sumL+=irL[i]*irL[i];sumR+=irR[i]*irR[i];}
 const norm=.65/Math.max(1,Math.sqrt(Math.max(sumL,sumR)));
 for(let p=0;p<P;p++){for(let i=0;i<B;i++){hL[p].re[i]=(irL[p*B+i]||0)*norm;hR[p].re[i]=(irR[p*B+i]||0)*norm;}singularityFFT(hL[p].re,hL[p].im);singularityFFT(hR[p].re,hR[p].im);}
 const workL=spectrum(),workR=spectrum(),tailL=new Float64Array(B),tailR=new Float64Array(B),block=new Float64Array(B),outL=new Float64Array(B),outR=new Float64Array(B);
 let pos=0,head=0,low=0;const hp=1-Math.exp(-tau*180/sr);
 function process(){
  const X=hist[head];X.re.fill(0);X.im.fill(0);X.re.set(block);singularityFFT(X.re,X.im);
  workL.re.fill(0);workL.im.fill(0);workR.re.fill(0);workR.im.fill(0);
  for(let p=0;p<P;p++){const x=hist[(head-p+P)%P],a=hL[p],b=hR[p];for(let k=0;k<N;k++){const re=x.re[k],im=x.im[k];workL.re[k]+=re*a.re[k]-im*a.im[k];workL.im[k]+=re*a.im[k]+im*a.re[k];workR.re[k]+=re*b.re[k]-im*b.im[k];workR.im[k]+=re*b.im[k]+im*b.re[k];}}
  singularityFFT(workL.re,workL.im,true);singularityFFT(workR.re,workR.im,true);
  for(let i=0;i<B;i++){outL[i]=workL.re[i]+tailL[i];outR[i]=workR.re[i]+tailR[i];tailL[i]=workL.re[i+B];tailR[i]=workR.re[i+B];}
  head=(head+1)%P;
 }
 return {mix,left:0,right:0,run(input){const x=Number.isFinite(input)?clamp(input,-.6,.6):0;low+=(x-low)*hp;block[pos]=x-low;this.left=clamp(outL[pos],-.6,.6);this.right=clamp(outR[pos],-.6,.6);if(++pos===B){process();pos=0;}}};
}


// SINGULARITY V6: fractional delay feedback loops with bounded excitation.
// String (positive feedback), tube (negative feedback), metal (inharmonic loops).
function singularityWaveguide(sr,seed,controls={}){
 const pct=(v,d)=>Number.isFinite(+v)?clamp(+v,0,100)/100:d;
 const model=['String','Metal','Tube'].includes(controls.model)?controls.model:'String';
 const material=pct(controls.material,.55),motion=pct(controls.motion,.55),decay=pct(controls.decay,.6),mix=pct(controls.mix,.3);
 const random=rng(seed^0x5ba471c3),ratios=model==='Metal'?[1,1.49,2.13]:[1,1.003,2];
 const length=Math.ceil(sr/80)+8;
 const voices=ratios.map((ratio,i)=>({ratio,buf:new Float32Array(length),at:0,lp:0,energy:0,burst:0,phase:random(),gain:i===0?1:i===1?.44:.25}));
 let baseHz=220,phase=0,env=0,dcL=0,dcR=0;
 const loss=Math.exp(-tau*Math.min(sr*.4,1000+material*8500)/sr),hp=1-Math.exp(-tau*120/sr);
 const rt=.12+decay*2.4,sign=model==='Tube'?-1:1;
 return {mix,left:0,right:0,trigger(hz,velocity=.8){
   if(!Number.isFinite(hz)||hz<=0)return;
   baseHz=clamp(hz,160,sr*.15);
   for(const v of voices){v.burst=Math.max(2,Math.round(sr/Math.min(sr*.18,baseHz*v.ratio)*.65));v.energy=clamp(velocity,0,1)*.24*v.gain;}
 },run(gate){
   phase=(phase+(.17+motion*.43)/sr)%1;
   env+=(clamp(Number.isFinite(gate)?gate:0,0,1)-env)*Math.min(1,90/sr);
   let l=0,r=0;
   for(let j=0;j<voices.length;j++){
    const v=voices[j],vib=Math.sin(tau*(phase+v.phase))*motion*.004;
    const hz=clamp(baseHz*v.ratio*(1+vib),80,sr*.18),d=clamp(sr/hz*(sign<0?.5:1)-.35,2,length-2);
    const pos=(v.at-d+length)%length,i=Math.floor(pos),f=pos-i,y=v.buf[i]+(v.buf[(i+1)%length]-v.buf[i])*f;
    v.lp=loss*v.lp+(1-loss)*y;
    const feedback=Math.min(.9995,Math.exp(-6.908*d/(sr*rt)));
    const excitation=v.burst>0?(v.burst--,(random()*2-1)*v.energy):0;
    v.buf[v.at]=clamp(excitation+sign*feedback*v.lp,-.65,.65);
    v.at=(v.at+1)%length;
    const pan=j===0?0:j===1?-.6:.6,amp=(.25+.75*env)*v.gain;
    l+=y*Math.sqrt((1-pan)*.5)*amp;r+=y*Math.sqrt((1+pan)*.5)*amp;
   }
   dcL+=hp*(l-dcL);dcR+=hp*(r-dcR);this.left=clamp(l-dcL,-.5,.5);this.right=clamp(r-dcR,-.5,.5);
 }};
}


// SINGULARITY V7: conservative perceptual mixing heuristics, not an auditory model.
// Complementary one-pole bands, cross-source energy tracking, bounded cuts and
// transient-sensitive stereo processing. The foreground and low-end are untouched.
function singularityClarity(sr,controls={}){
 const pct=(v,d)=>Number.isFinite(+v)?clamp(+v,0,100)/100:d;
 const separation=pct(controls.separation,.65),depth=pct(controls.depth,.55),protect=pct(controls.transients,.8);
 const hz=[240,900,3000].map(f=>1-Math.exp(-tau*Math.min(f,sr*.4)/sr));
 const fast=1-Math.exp(-1/(sr*.006)),slow=1-Math.exp(-1/(sr*.09)),release=1-Math.exp(-1/(sr*.16));
 const fgZ=new Float64Array(3),padL=new Float64Array(3),padR=new Float64Array(3),fxL=new Float64Array(3),fxR=new Float64Array(3);
 const fgE=new Float64Array(4),bgE=new Float64Array(4),gains=new Float64Array(4).fill(1);
 const f=new Float64Array(4),pL=new Float64Array(4),pR=new Float64Array(4),rL=new Float64Array(4),rR=new Float64Array(4);
 let peakFast=0,peakSlow=0,sideEnergy=0,midEnergy=0,stereoGain=1,tick=0;
 function split(x,z,b){let prev=0;for(let i=0;i<3;i++){z[i]+=hz[i]*(x-z[i]);b[i]=z[i]-prev;prev=z[i];}b[3]=x-prev;}
 return {padL:0,padR:0,fxL:0,fxR:0,minGain:1,sideGain:1,run(leadL,leadR,kick,bass,drums,l,r,wetL,wetR){
   const foreground=(leadL+leadR)*.5+(kick+bass)*.65+drums*.25;
   split(foreground,fgZ,f);split(l,padL,pL);split(r,padR,pR);split(wetL,fxL,rL);split(wetR,fxR,rR);
   const p=Math.max(Math.abs(kick),Math.abs(drums),Math.abs(leadL),Math.abs(leadR));peakFast+=fast*(p-peakFast);peakSlow+=slow*(p-peakSlow);
   const transient=clamp((peakFast-peakSlow)*8,0,1);
   for(let i=0;i<4;i++){const a=f[i]*f[i],b=(pL[i]*pL[i]+pR[i]*pR[i]+rL[i]*rL[i]+rR[i]*rR[i])*.5;fgE[i]+=(a-fgE[i])*(a>fgE[i]?fast:release);bgE[i]+=(b-bgE[i])*(b>bgE[i]?fast:release);}
   if((tick++&31)===0){for(let i=0;i<4;i++){const overlap=fgE[i]/(fgE[i]+bgE[i]+.00001),activity=clamp(fgE[i]*300,0,1);const limit=i===0?.37:i===1?.32:i===2?.29:.18;const target=1-separation*limit*overlap*activity*(.65+.35*protect*transient);gains[i]+=(target-gains[i])*(target<gains[i]?.28:.08);}this.minGain=Math.min(...gains);}
   let a=0,b=0,c=0,d=0;
   for(let i=0;i<4;i++){a+=pL[i]*gains[i];b+=pR[i]*gains[i];c+=rL[i]*gains[i];d+=rR[i]*gains[i];}
   const mid=(a+b+c+d)*.5,side=(a-b+c-d)*.5;midEnergy+=slow*(mid*mid-midEnergy);sideEnergy+=slow*(side*side-sideEnergy);
   const monoGuard=clamp(Math.sqrt((midEnergy+.000001)/(sideEnergy+.000001))*1.15,.25,1);
   const desired=(1-depth*(1-monoGuard))*(1-protect*transient*.18);stereoGain+=fast*(desired-stereoGain);this.sideGain=stereoGain;
   const pm=(a+b)*.5,ps=(a-b)*.5*stereoGain,rm=(c+d)*.5,rs=(c-d)*.5*stereoGain;
   const duck=1-protect*transient*.25;
   this.padL=pm+ps;this.padR=pm-ps;this.fxL=(rm+rs)*duck;this.fxR=(rm-rs)*duck;
 }};
}

// SINGULARITY V8: polyphase Blackman-windowed sinc interpolation and FIR decimation.
// Only the master nonlinear stage is oversampled; fixed 24-sample latency.
function singularityOversample(factor=2){
 factor=factor===4?4:2;
 const radius=12,taps=2*radius+1,highTaps=2*radius*factor+1,cut=.45;
 const kernel=(x,limit,fc)=>{if(Math.abs(x)>limit)return 0;const w=.42+.5*Math.cos(Math.PI*x/limit)+.08*Math.cos(2*Math.PI*x/limit);return w*(Math.abs(x)<1e-12?2*fc:Math.sin(2*Math.PI*fc*x)/(Math.PI*x));};
 const phases=Array.from({length:factor},(_,p)=>{const a=Float64Array.from({length:taps},(_,k)=>kernel(k-radius+p/factor,radius,cut));const sum=a.reduce((s,v)=>s+v,0);for(let i=0;i<taps;i++)a[i]/=sum;return a;});
 const down=Float64Array.from({length:highTaps},(_,k)=>kernel(k-radius*factor,radius*factor,cut/factor));
 const sum=down.reduce((s,v)=>s+v,0);for(let i=0;i<highTaps;i++)down[i]/=sum;
 const base=new Float64Array(taps*2),hi=new Float64Array(highTaps*2);
 let bp=0,hp=0;
 return {latency:2*radius,headroom:1/Math.max(1,down.reduce((s,v)=>s+Math.abs(v),0)),run(x){
  base[bp]=base[bp+taps]=Number.isFinite(x)?x:0;
  let output=0;
  for(let p=0;p<factor;p++){
   const h=phases[p];let v=0;
   for(let k=0;k<taps;k++)v+=h[k]*base[bp+taps-k];
   hi[hp]=hi[hp+highTaps]=Math.tanh(v);
   if(p===0){for(let k=0;k<highTaps;k++)output+=down[k]*hi[hp+highTaps-k];}
   if(++hp===highTaps)hp=0;
  }
  if(++bp===taps)bp=0;
  return output;
 }};
}

// The approved genome is immutable across preview, analysis and final export.
function resolveSonicDNA(opts,seed){
 const e=opts.elite||{},lib=globalThis.NikoElite;
 if(lib.validGenome(e.genome)){
  const g=e.genome.slice(),m=lib.measure(g);
  if(!m.valid)throw Error('SONIC DNA : génome techniquement invalide.');
  return {g,m};
 }
 return lib.search(seed,e.budget,e.target,e.sustain,e.parents).best;
}
// NIKO Psy Low-End: independent smooth time-slot isolation for the rolling groove.
function psySlotEnvelope(t,start,end){if(t<=start)return 1;if(t>=end)return 0;const x=(t-start)/(end-start);return .5+.5*Math.cos(Math.PI*x);}
function psySlotWindows(bpm){const slot=15/bpm;return {slot,kickStart:slot*.64,kickEnd:slot*.96,bassStart:slot*.78,bassEnd:slot*.99};}
function makeEngine(opts,sr=44100){const q=plan(opts),mp=q.masterpiece,[,,baseDrive,baseDensity,swing]=q.p,drive=mp?clamp(baseDrive*(.55+.6*mp.analog),0,1):baseDrive,density=mp?clamp(baseDensity*(.55+.55*mp.complexity),.2,.99):baseDensity,mode=q.p[1],rand=rng(q.seed),noise=rng(q.seed^0x7f4a7c15),scales=[[0,3,5,7,10],[0,2,3,5,7,10],[0,1,4,5,7,8,11],[0,3,5,7,8,10]],scale=SCALES[q.scaleName]||scales[mode],root=q.key===null?33+Math.floor(rand()*7):36+q.key,stepSamples=sr*60/q.bpm/4;
const profile=(q.mix>=.5&&q.fusion?q.fusion:q.style)||'Acid Techno',tribal=/Tribe|Tribal|Hardgroove|Spiral|Tekno|Tek 23/i.test(profile),broken=/Jungle|Breakcore|Crossbreed|Darkstep|Techstep|Drum and Bass|DnB|Neurofunk|Breaks/i.test(profile),garage=/Garage|Bassline House/i.test(profile),hard=/Hardcore|Gabber|Frenchcore|Speedcore|Terrorcore|Splittercore|Rawstyle|Extra Raw|Schranz/i.test(profile),psy=mode===2,reverse=/Reverse Bass|Hardstyle|Rawstyle|Jumpstyle|Donk/i.test(profile),dub=/Dub Techno|Deep Acid|Liquid DnB/i.test(profile);
const quantize=n=>{let best=n,d=Infinity;for(let i=Math.floor((n-root)/12)-1;i<=Math.floor((n-root)/12)+1;i++)for(const p of scale){let k=root+i*12+p;if(Math.abs(k-n)<d){d=Math.abs(k-n);best=k}}return best<24?best+12:best>84?best-12:best};
const instruments=mp?resolveInstrumentLayers(opts):null;
const rack=opts.machineSamples||{},rackStabs=!!rack.stabs;
const externalStab=rackStabs||instruments?.externalStab===true||(!TECHNO_STAB_LAYERS.includes(opts.stabLayer)&&opts.instrumentBank==='tech-import');
const studio=mp&&!opts.captureMidi?(rackStabs?studioVoices('machine-stabs',sr,rack.stabs):externalStab?studioVoices('external',sr,opts.techSamples||{}):instruments?.sample?studioVoices(instruments.sample,sr):null):null;
const bassStudio=mp&&!opts.captureMidi?(rack.bass?studioVoices('machine-bass',sr,rack.bass,true):instruments?.bassSample?studioVoices(instruments.bassSample,sr,null,true):null):null;
const leadStudio=mp&&!opts.captureMidi&&rack.lead?studioVoices('machine-lead',sr,rack.lead,true):null;
const sampleBassMix=clamp(Number.isFinite(opts.sampleBassMix)?opts.sampleBassMix:62,0,100)/100;
const sampleStabMix=clamp(Number.isFinite(opts.sampleStabMix)?opts.sampleStabMix:100,0,100)/100;
const fam=family(profile,mode),patch=instruments?.hook??hookPatch(fam),kit=KITS[fam],beatSeconds=60/q.bpm,heavy=fam==='hardcore'||fam==='hardstyle',smooth=1-Math.exp(-1/(sr*.025));
const labPatch=mp?soundPatch(opts.acidPatch):null,design=mp?designControls(opts.soundDesign):null;
const masterXL=mp&&!opts.stem&&!opts.captureMidi?masterXEQ(sr,opts.masterXCorrection):null,masterXR=masterXL?masterXEQ(sr,opts.masterXCorrection):null;
const acousticLead=mp&&!opts.captureMidi?acoustic4D(sr,q.bpm,opts.acoustic4D,0):null,acousticPad=mp&&!opts.captureMidi?acoustic4D(sr,q.bpm,opts.acoustic4D,.37):null;
const fusionX=mp&&!opts.captureMidi?neuroGranularFusion(sr,q.bpm,q.seed,opts.fusionX):null;
const beauty=mp&&fam==='psy'&&!opts.captureMidi&&opts.psyBeauty?.enabled?['acid','lead','pads'].map(role=>(opts.psyBeauty.masterpiece===true?psyMasterpieceX:psyBeautifier)(sr,q.bpm,opts.psyBeauty,role)):null;
const genesis=mp&&fam==='psy'&&!q.fusion&&!opts.captureMidi&&opts.psyGenesis?.enabled?(()=>{if(typeof globalThis.NikoGenesisBridge!=='function')throw Error('GENESIS bridge unavailable');return globalThis.NikoGenesisBridge(sr,q.bpm,q.seed,tunedLowHz(root,55),opts.psyGenesis);})():null;
const psyDNA=mp&&fam==='psy'&&!opts.captureMidi&&opts.psyDNA?.enabled?psyDNAVoice(sr,q.bpm,q.seed,opts.psyDNA,'lead'):null;
const psyDNACounter=psyDNA?psyDNAVoice(sr,q.bpm,q.seed^0x51ad92,opts.psyDNA,'counter'):null;
const psyFM=mp&&fam==='psy'&&!opts.captureMidi&&opts.psyFM?.enabled?psyFMVoice(sr,q.bpm,q.seed,opts.psyFM):null;
const psyDialogue=!!(mp&&fam==='psy'&&opts.psyDialogue===true);let lastPsyLead=root+24;
const psyMotion=mp&&fam==='psy'&&!opts.captureMidi&&opts.psyMotion?.enabled?psyMotionVoice(sr,q.bpm,q.seed,opts.psyMotion):null;
const grain=mp&&!opts.captureMidi&&opts.granular?.enabled?singularityGranular(sr,q.seed,opts.granular):null;
const morph=mp&&!opts.captureMidi&&opts.morph?.enabled?singularityMorph(sr,q.seed,opts.morph):null;
const sampleGrains=mp&&!opts.captureMidi&&opts.sampleGrains?.enabled?singularitySampleGrains(sr,q.seed,opts.sampleGrains):null;
const waveguide=mp&&!opts.captureMidi&&opts.waveguide?.enabled?singularityWaveguide(sr,q.seed,opts.waveguide):null;
const clarity=mp&&!opts.captureMidi&&opts.clarity?.enabled?singularityClarity(sr,opts.clarity):null;
const modular=mp&&!opts.captureMidi&&opts.modular?modularVoice(sr,opts.modular):null;
const elite=mp&&!opts.captureMidi&&opts.elite?.enabled?globalThis.NikoElite.voice(sr,resolveSonicDNA(opts,q.seed).g,opts.elite.mix):null;
const osFactor=Number(opts.fidelity?.factor),osL=mp&&!opts.stem&&!opts.captureMidi&&[2,4].includes(osFactor)?singularityOversample(osFactor):null,osR=osL?singularityOversample(osFactor):null;
const spectral=mp&&!opts.captureMidi&&opts.spectral?.enabled?singularityFreeze(sr,q.seed,opts.spectral):null;
const convolution=mp&&!opts.captureMidi&&opts.convolution?.enabled&&(!opts.stem||opts.stem==='fx'||opts.stem==='premaster'||(opts.stem==='pads'&&opts.clarity?.enabled))?singularityConvolver(sr,q.seed,opts.convolution):null;
const machineProfile=resolveMachineBank(q,opts);
const machineAudio=globalThis.NikoMachineDSP;
if(instruments?.circuit&&!opts.captureMidi&&!machineAudio)throw Error('Banque d’instruments indisponible : recharge la page.');
const acidInstrument=instruments?.circuit&&!opts.captureMidi?machineAudio.profile(q.style,fam,'Circuit 303 + 909 (MIT)'):machineProfile;
const machineVoice=acidInstrument?.acid?machineAudio.bass303(sr,acidInstrument):null;
const machineFrame=machineVoice?new Float32Array(1):null;
const technoMix=mp&&!opts.captureMidi&&Object.hasOwn(TECHNO_MIX,opts.soundBank)?TECHNO_MIX[opts.soundBank]:null;
const low=LOW_END[fam],lowCtrl=lowSettings(opts.lowEnd),lowProcessor=lowEndProcessor(sr,lowCtrl,technoMix),rumbleX=mp&&!opts.captureMidi?rumbleFactory(sr,q.bpm,root,opts.rumbleX):null,rumble=rumbleX||(mp&&fam==='techno'?rumbleRoom(sr,q.bpm,technoMix):null),neuro=mp&&fam==='dnb'?neuroBand(sr):null,bank=mp&&!opts.captureMidi?drumBank(sr,q.seed,fam,kit,opts.soundBank,q.bpm,root,lowCtrl,design,machineProfile,opts.kickX,opts.industrialX):null,bankVoice={kick:null,hat:null,snare:null,perc:null};const buses=MIX_CHANNELS.map((name,i)=>productionBus(sr,i,opts.mix?.[name],opts.mixCorrection?.[name]));const leadStage=stereoStage(sr,250),padStage=stereoStage(sr,220),drumStage=stereoStage(sr,650);let designLead=0,designPad=0,designFx=0;let layerPhase=0,layerLP=0,padSide=0,hookSide=0;let macro={bass:1,acid:1,lead:1,pads:1,drums:1,fx:1,shift:0,answer:false,fill:false,stage:0};const identity=artisticIdentity(q.seed,fam,opts.interpretation),composition=composeTheme(q.seed,scale,fam,root),harmony=harmonyDirector(q.seed,scale,fam,root);let harmonyShift=0,previousVoicing=null,revision={mode:'retain'},orchestration={mode:'original',arp:0,texture:0,echo:.32,phase:0},arpVoices=Array.from({length:6},()=>({age:1e6,hz:220,ph:0,amp:0})),arpIndex=0,texturePhase=0,textureLP=0;const melodicFamily=['house','trance','hardstyle','psy','wave','electro','dnb'].includes(fam);const patterns=Array.from({length:2},(_,v)=>Array.from({length:16},(_,i)=>({note:root+12*v+scale[Math.floor(rand()*scale.length)]+(rand()<.16?12:0),gate:i===0||rand()<(v?density*.65:density),accent:i%4===0||rand()<.2,slide:rand()<.27})));
const phrasePatterns=patterns.map((base,v)=>Array.from({length:4},(_,k)=>base.map((p,i)=>{if(!mp)return p;let note=p.note,gate=p.gate,accent=p.accent,slide=p.slide;if(i%4===0&&v===0){note=root;gate=true;accent=i%8===0}if(k===1&&i>=8&&i%2===1&&rand()<mp.variations){note=quantize(note+7);gate=true;slide=i%4===1}if(k===2&&i%4===3){gate=rand()<.4;note=quantize(note-5)}if(k===3&&i>=12){note=quantize(i===15?root+12*v:root+12*v+scale[(i-12)%scale.length]);gate=true;accent=i===12;slide=i!==15}if(v===1&&i%4===0&&k!==3)gate=false;return {note,gate,accent,slide}})));
const motif=Array.from({length:8},(_,i)=>scale[(i===0?0:Math.floor(rand()*scale.length))]);if(mp){motif[4]=motif[0];motif[5]=motif[1];motif[7]=0;}const progression=[0,scale.includes(5)?5:scale[3],scale.includes(3)?3:scale[2],scale.includes(7)?7:scale[4]],master=mp?({Club:{gain:1.55,ceiling:.89,threshold:.55,ratio:4},Dynamic:{gain:1.08,ceiling:.89,threshold:.75,ratio:1.6},Streaming:{gain:1.27,ceiling:.85,threshold:.62,ratio:2.5}}[mp.master]):null;let dcL=0,dcR=0,lpL=0,lpR=0,bassLow=0,subPhase=0,subFreq=55,kickTone=0,kickAmp=0,hatPhase=0,hatLP=0,snareLP=0,rideAge=1e6,riserAge=1e6,riserLength=1,crashAge=1e6,fxLP=0,acidDelayPos=0,acidHP=0,acidDelayLP=0,filterSmooth=.07,feedbackSmooth=2,leadPhase2=0,leadPhase3=0,hatVel=1,clapVel=1;const acidDelay=new Float32Array(Math.max(1,Math.floor(sr*beatSeconds*.75))),kickLP=1-Math.exp(-tau*270/sr),hatCoeff=1-Math.exp(-tau*Math.min(6000,sr*.3)/sr),snareCoeff=1-Math.exp(-tau*1700/sr),acidCoeff=1-Math.exp(-tau*450/sr),echoCoeff=1-Math.exp(-tau*Math.min(3500,sr*.35)/sr);const hp=1-Math.exp(-tau*22/sr),lp=1-Math.exp(-tau*Math.min(16000,sr*.4)/sr),bassCoeff=1-Math.exp(-tau*125/sr);let padPh=[0,0,0,0],padHz=[110,130,165,220],padTargetHz=[110,130,165,220],padDetune=[.11,.29,.47,.71],padGain=0,padTarget=0,duck=1,envMaster=0,masterGain=1,fxAge=1e6,fxStrength=0,transition=0;
const voices=patterns.map(()=>({cut:500,g:.04,filterAge:1e6,accentEnv:0,ph:0,ph2:0,ph3:0,f:55,target:55,z:[0,0,0,0],age:1e6,gate:false,accent:false,slide:false,amp:0,held:false}));let frame=0,step=-1,next=0,kickAge=1e6,kickPhase=0,hatAge=1e6,clapAge=1e6,percAge=1e6,percPhase=0,leadPhase=0,leadFreq=220,leadAge=1e6,noisePrev=0,delayIndex=0;
const room=Array.from([.0297,.0371,.0411,.0437],(sec,i)=>({buf:new Float32Array(Math.max(1,Math.round(sr*sec))),pos:0,lp:0,feedback:.58+i*.025}));const roomTone=1-Math.exp(-tau*3200/sr),cutSmooth=1-Math.exp(-1/(sr*.009));let phraseCut=0,roomL=0,roomR=0,transitionAge=1e6,transitionLength=1,impactAge=1e6,impactPhase=0,sweepLP=0,sweepHP=0,transitionAmp=0;let hookAge=1e6,hookHz=440,hookLength=.2,hookVel=0,hookPh=0,hookPh2=0,hookPh3=0,hookFilter=0,hookGain=0,counterAge=1e6,counterHz=440,counterPh=0,counterGain=0,chordAge=1e6,chordPh=[0,0,0,0],chordHz=[220,330,440,550],chordVel=0;
const delay=new Float32Array(Math.max(1,Math.floor(sr*60/q.bpm*.75)));
let section=0,energy=0,bar=0,stepIn=0,filter=0,feedback=0,padLevel=0,kickOn=false,hatOn=false,clapOn=false,leadOn=false;const total=Math.round(q.seconds*sr);const loop=opts.stem?null:patchLoop(opts.padLoop,q,sr,total);
const psyGuard=opts.psyLowEnd===true&&mp&&fam==='psy'&&!q.fusion?psySlotWindows(q.bpm):null;
const midiEvents=opts.captureMidi?Array.from({length:7},()=>[]):null;const midiNote=(track,note,vel,duration)=>{if(!midiEvents)return;const tick=Math.round(next/stepSamples*120);midiEvents[track].push({tick,note:clamp(Math.round(note),0,127),vel:clamp(Math.round(vel),1,127),end:Math.min(q.bars*1920,tick+Math.max(1,Math.round(duration*120)))})};
function trigger(){step++;stepIn=step%16;bar=Math.floor(step/16);while(section<q.sections.length-1&&bar>=q.sections[section].end)section++;const s=q.sections[section],pos=clamp((bar-s.start)/Math.max(1,s.end-s.start),0,1),name=s.name;
energy=({Intro:.28,Groove:.65,Build:.72+pos*.24,'Drop I':.93,Break:.18,'Drop II':1,Outro:.4*(1-pos)+.08})[name];if(mp){energy=clamp(energy*(.45+.65*mp.energy),0,1);if(stepIn===0){macro=macroArrangement(bar,s,mp.variations,q.seed);orchestration=orchestrationAt(bar,s,q.seed,fam,mp.variations);revision=phraseRevision(bar,s,q.seed,mp.variations);harmonyShift=harmony.at(bar,s).shift;const phase=bar%16/16;phraseCut=(.5-.5*Math.cos(tau*phase))*mp.variations*(.2+1.6*lowCtrl.motion);}}filter=clamp(.035+energy*.18+Math.sin(bar*.39)*.035+drive*.025+(mp?Math.sin(bar*.17)*.055*mp.variations:0),.02,.36);feedback=clamp(2+drive*1.25+energy*.25,0,3.55);padLevel=name==='Break'?.15:name==='Intro'?.06:mode===2?.07:.025;
const hybridMode=q.fusion&&q.mix>0&&q.mix<1?((bar%16)/16<q.mix?STYLES[q.fusion][1]:STYLES[q.style][1]):mode;
const rhythmMap={Four:[0,4,8,12],Broken:bar%2?[0,7,10,14]:[0,6,10],Rolling:[0,4,8,12,15],Tribal:[0,3,7,10,12],Syncopated:[0,6,9,14],Half:[0,8],Gallop:[0,3,4,8,11,12],Double:[0,2,4,6,8,10,12,14]};
kickOn=name!=='Break'&&(q.rhythm!=='Auto'?rhythmMap[q.rhythm].includes(stepIn):hybridMode===1?(garage?[0,7,10].includes(stepIn):broken?(bar%2?[0,7,10,14]:[0,6,10]).includes(stepIn):[0,6,10].includes(stepIn)):stepIn%4===0)&&!(name==='Outro'&&pos>.8);
if(mp&&q.rhythm==='Auto'&&!q.fusion){kickOn=name!=='Break'&&kit[9].includes(stepIn)&&!(name==='Outro'&&pos>.8);if(fam==='dnb'&&bar%2&&stepIn===14)kickOn=true;if(fam==='jungle'&&bar%4===3&&stepIn===15)kickOn=true;if(name==='Build'&&bar===s.end-1&&stepIn>=12)kickOn=false;if(mp.variations>.5&&(name==='Drop I'||name==='Drop II')&&bar%32===31&&stepIn>=8)kickOn=false;if(name==='Drop II'&&bar%16===15&&stepIn>=14)kickOn=false;}hatOn=name!=='Break'&&(stepIn%4===2||energy>.8&&stepIn%2===1);if(mp){if(name==='Intro'&&pos<.4)hatOn=stepIn%8===2;if(name==='Outro'&&pos>.45)hatOn=stepIn%4===2;if((name==='Drop I'||name==='Drop II')&&stepIn===0&&bar%2===0)rideAge=0;if(stepIn===0&&bar===s.start&&(name==='Drop I'||name==='Drop II')){crashAge=0;impactAge=0;impactPhase=0;}if(stepIn===0&&(name==='Build'||name==='Break')&&bar===Math.max(s.start,s.end-(name==='Break'?2:4))){transitionAge=0;transitionLength=(s.end-bar)*beatSeconds*4;transitionAmp=.055+.08*mp.variations;}if(stepIn===0&&bar===Math.max(s.start,s.end-4)&&name==='Build'){riserAge=0;riserLength=Math.max(.4,Math.min(4,s.end-bar)*beatSeconds*4)}}clapOn=energy>.48&&[4,12].includes(stepIn);if(mode===1&&energy>.4)clapOn=[4,12].includes(stepIn)||(broken&&bar%4===3&&stepIn===15);
if(name==='Build'&&pos>.5&&stepIn%(pos>.8?1:2)===0)clapOn=true;if(mp&&macro.fill&&stepIn>=12){hatOn=true;if(stepIn%2===1)clapOn=true;}
if(mp){if(stepIn===0){const chord=harmony.at(bar,s),voicing=voiceLead(chord.notes,previousVoicing);previousVoicing=voicing;padTargetHz=voicing.map(n=>440*2**((n-69)/12));chordHz=voicing.map(n=>440*2**((n+12-69)/12));if(midiEvents&&mp.emotion>0)for(const n of voicing)midiNote(5,n,Math.round(45+mp.emotion*40),15.9);padTarget=mp.emotion*(name==='Break'?.18+.035*Math.sin(Math.PI*pos):name==='Intro'?.06:name==='Drop II'?.11:.035);if(bar===s.start){fxAge=0;fxStrength=.08+.12*mp.variations}if(bar===s.end-1&&name==='Build'){fxAge=0;fxStrength=.13*mp.variations}}if(name!=='Break'&&bar%8===7&&mp.variations>.35&&stepIn===15)clapOn=true;if(mp.complexity>.65&&energy>.55&&bar%4===3&&stepIn%4===3)hatOn=true;}
if(mp&&(fam==='bass'||fam==='wave'))clapOn=energy>.48&&stepIn===8;if(mp){if(name==='Intro'){if(pos<.22){hatOn=stepIn%8===2;clapOn=false;}else if(pos>.55)clapOn=[4,12].includes(stepIn);}if(name==='Build'&&macro.last&&stepIn>=12){kickOn=false;if(stepIn>=14){hatOn=false;clapOn=false;}}if(name==='Break'){kickOn=false;hatOn=false;clapOn=false;if(pos>.72&&stepIn%4===0)clapOn=true;if(pos>.82&&stepIn%4===2)hatOn=true;}if(name==='Outro'){kickOn=kit[9].includes(stepIn);if(pos>.72){clapOn=false;hatOn=stepIn%8===2;}if(macro.last&&stepIn>=12){kickOn=false;hatOn=false;}}if(name==='Drop II'&&macro.local%16===7&&stepIn>=12)hatOn=true;}if(kickOn){midiNote(0,36,110,1);if(bank)bankVoice.kick=bank.kick[(bar+Math.floor(stepIn/4))%4];kickAge=0;kickPhase=0;kickTone=0;kickAmp=.88+.12*rand()}if(hatOn){midiNote(0,42,stepIn%4===2?95:58,.5);if(bank)bankVoice.hat=bank.hat[stepIn%4===2?3:(bar+stepIn)%3];hatAge=0;hatVel=stepIn%4===2?1:.4+.25*rand()}if(clapOn){midiNote(0,39,stepIn%4===0?105:67,.9);if(bank)bankVoice.snare=bank.snare[(bar+stepIn)%4];clapAge=0;clapVel=stepIn===4||stepIn===12||stepIn===8?1:.5+.25*rand()}if(energy>.5&&(mp&&fam==='techno'?technoPercStep(stepIn,bar-s.start,mp.variations):(tribal?[2,3,6,9,11,14,15]:[3,7,11,15]).includes(stepIn))){if(bank)bankVoice.perc=bank.perc[(bar+stepIn)%4];percAge=0;percPhase=0;midiNote(0,45,75,.7)}
for(let v=0;v<2;v++){let a=voices[v],p=mp?phrasePatterns[v][bar%8===7?3:bar%8>=4?1:name==='Break'?2:0][stepIn]:patterns[v][stepIn],n=p.note;if(bar%8===7&&stepIn>=12)n=clamp(n+scale[(stepIn+bar)%scale.length],24,76);if(name==='Drop II'&&v===1&&bar%4>=2)n+=12;if(mp){const phrase=Math.floor(bar/8),shift=harmonyShift;if(v===0&&bar%8<4&&stepIn%4===0)n=root+shift;if(v===1&&mp.variations>.25&&bar%8>=4&&stepIn%2===0)n=root+12+shift+motif[(stepIn/2+phrase)%8];if(bar%16===15&&stepIn>=12&&mp.variations>.65)n=root+12*v+motif[(stepIn+phrase)%8];n=quantize(n)}let oldSlide=a.slide&&a.gate&&!(psyGuard&&v===0);a.gate=(psy&&v===0?stepIn%4!==0:reverse&&v===0?stepIn%4===2:p.gate)&&(v===0?energy>.25:energy>.65||name==='Break'&&stepIn%4===0);if(mp){if(v===1&&name==='Intro')a.gate=false;if(v===0&&name==='Outro'&&pos>.75)a.gate=false;if(v===1&&name==='Groove'&&bar%8>=4&&stepIn%4===2)a.gate=p.gate;if(name==='Drop II'&&v===1&&bar%16>=8&&stepIn%4===1)a.gate=p.gate;if(v===1&&acidFamily&&mp.variations>.4&&name!=='Intro'&&name!=='Break'){const phrase=Math.floor(bar/16);if(phrase%3===1&&stepIn%4===3)n=quantize(n+12);if(phrase%3===2&&stepIn%8===5){a.gate=true;n=quantize(root+12+motif[(stepIn+phrase)%8])}}if(fam==='psy'&&v===0&&energy>.4){a.gate=stepIn%4!==0;n=root;}if(fam==='house'&&v===0&&energy>.3){a.gate=[2,5,7,10,14].includes(stepIn);n=quantize(root+harmonyShift+(stepIn===7?7:0))}if(fam==='bass'&&v===0&&energy>.4)a.gate=[0,3,6,9,12,14].includes(stepIn);if(fam==='hardstyle'&&v===0&&energy>.4)a.gate=stepIn%4===2;if(v===0&&energy>.35&&name!=='Break'&&!(name==='Outro'&&pos>.75)){const rhythm=low[9];if(rhythm==='rolling'){a.gate=stepIn%4!==0;n=root;}else if(rhythm==='off'){
 a.gate=fam==='techno'?technoBassStep(stepIn,bar-s.start,mp.variations,name==='Drop I'||name==='Drop II'):stepIn%4===2;
 n=root+harmonyShift;
 }else if(rhythm==='tribal'){a.gate=[1,3,6,9,11,14,15].includes(stepIn);n=stepIn%4===3?root+7:root;}else if(rhythm==='sync'){a.gate=[2,5,7,10,14].includes(stepIn);n=root+harmonyShift+(stepIn===7?7:0)}else if(rhythm==='half'){a.gate=[0,3,6,9,12,14].includes(stepIn);n=root+(stepIn===14?7:0)}}if(name==='Intro'&&pos<.25)a.gate=false;if(name==='Outro'&&pos>.56)a.gate=false;if(name==='Build'&&macro.last&&stepIn>=12)a.gate=false;if(name==='Drop II'&&v===1&&macro.answer&&stepIn%4===3)n+=7;if(v===1&&energy>.55){if(revision.mode==='rhythm'&&stepIn%8===7)a.gate=false;if(revision.mode==='register'&&stepIn%8===5&&a.gate)n+=12;if(revision.mode==='cadence'&&stepIn===15&&a.gate)n=root+12;}if(name==='Break'&&v===0)a.gate=false;n=quantize(n)}if(psyGuard&&v===0&&stepIn%4===0)a.gate=false;if(a.gate)midiNote(v+1,n,p.accent?115:83,(psyGuard&&v===0?.78:p.slide?1.06:.84)*(1+(stepIn%2?-1:1)*swing));a.target=440*2**((n-69+(mp?mp.analog*.065*Math.sin(step*.31+v):0))/12);if(!oldSlide){a.f=a.target;if(mp&&fam==='psy'&&v===0&&a.gate){a.ph=0;a.ph2=0;a.ph3=0;}}a.held=!!(mp&&oldSlide&&a.gate);if(v===0&&bassStudio&&a.gate&&!a.held)bassStudio.attack([a.target],p.accent?1:.8);if(!a.held)a.filterAge=0;if(p.accent&&a.gate)a.accentEnv=Math.max(a.accentEnv,.7);if(v===1&&machineVoice)globalThis.NikoMachineDSP.note303(machineVoice,acidInstrument,a.target,a.gate,p.accent,a.held,filter,labPatch);
a.slide=p.slide;a.accent=p.accent;a.age=0}
if(mp){const local=(bar%2)*16+stepIn,theme=composition.theme,ev=theme[local],developed=ev?developNote(ev,scale,root,orchestration,local):null,isDrop=name==='Drop I'||name==='Drop II',isBreak=name==='Break',isBuild=name==='Build',active=melodicFamily?(isDrop||isBreak||isBuild||name==='Groove'&&pos>.5):(isBreak||name==='Drop II'&&bar%16>=8);if(active&&ev&&developed!==null&&!(isBreak&&stepIn%2)&&!(isBuild&&macro.last&&stepIn>=12)){let note=developed+harmonyShift;if(revision.mode==='register'&&local>=24)note+=12;if(revision.mode==='cadence'&&local>=28)note=root+24+harmonyShift;if(name==='Drop II'&&macro.local%16>=8&&local>=24)note+=12;if(macro.answer&&local>=16)note+=macro.shift||5;lastPsyLead=quantize(note);midiNote(3,lastPsyLead,ev.velocity*110,ev.length*.88);hookHz=440*2**((quantize(note)-69)/12);hookAge=0;hookLength=ev.length*stepSamples/sr*.88;hookVel=ev.velocity*identity.accent;if(leadStudio)leadStudio.attack([hookHz],Math.min(1,hookVel));}if(active&&mp.complexity>.45&&(macro.answer||bar%4>=2)&&!ev&&[3,7,11,15].includes(stepIn)){const cn=quantize(psyDialogue?psyReplyNote(lastPsyLead,root,scale,bar,stepIn):root+36+scale[(Math.floor(local/4)+2)%scale.length]+harmonyShift);midiNote(4,cn,75,.85);counterHz=440*2**((cn-69)/12);counterAge=0;}if((instruments?.sample||instruments?.chord||externalStab||fam==='house'||fam==='wave'||fam==='trance'||fam==='electro')&&name!=='Outro'&&name!=='Intro'&&[2,10,14].includes(stepIn)){chordAge=0;chordVel=stepIn===2?1:.7;if(studio)studio.attack(chordHz,chordVel);if(midiEvents)for(const hz of chordHz)midiNote(6,69+12*Math.log2(hz/440),chordVel*88,1.3);}}
if(mp&&mp.complexity>.35&&orchestration.arp>.12&&!(name==='Build'&&macro.last&&stepIn>=12)&&((fam==='psy'||fam==='trance')?stepIn%2===0:[2,6,10,14].includes(stepIn))){for(const pitch of arpNotes(previousVoicing,step,orchestration,fam)){const n=quantize(pitch),v=arpVoices[arpIndex++%arpVoices.length];v.hz=440*2**((n-69)/12);v.age=0;v.amp=orchestration.arp*mp.complexity*.036*identity.melodic;midiNote(4,n,Math.round(45+orchestration.arp*40),1.6);}}
leadOn=(mode===2||name==='Break'||name==='Drop II'||(mp&&mp.emotion>.55&&name==='Build'))&&(stepIn%4===0||(mp&&mp.complexity>.65&&stepIn%8===6));if(mp&&((name==='Intro'&&pos<.5)||(name==='Outro'&&pos>.5)||(name==='Build'&&macro.last&&stepIn>=12)))leadOn=false;if(leadOn){if(midiEvents){const note=mp?quantize(root+24+harmonyShift+motif[(Math.floor(stepIn/2)+Math.floor(bar/8))%8]):root+24+scale[(bar+Math.floor(stepIn/4))%scale.length];midiNote(3,note,72,1.4)}leadFreq=440*2**(((mp?quantize(root+24+harmonyShift+motif[(Math.floor(stepIn/2)+Math.floor(bar/8))%8]):root+24+scale[(bar+Math.floor(stepIn/4))%scale.length])-69)/12);leadAge=0;if(leadStudio)leadStudio.attack([leadFreq],.85)}
next+=stepSamples*(1+(stepIn%2?-1:1)*swing)}
const glide=1-Math.exp(-1/(sr*.015)),accentDecay=Math.exp(-1/(sr*.095));const acidFamily=fam==='acid'||fam==='hardcore'||fam==='tribe'||fam==='techno'||fam==='psy';
// Original nonlinear, feedback-compensated four-pole TPT filter; not Open303.
function ladder(a,input,at,custom=null){a.accentEnv*=accentDecay;const et=a.filterAge++/sr;if((frame&15)===0){const env=Math.exp(-et/(.075+.16*(1-drive)));const cutoff=clamp(custom?custom.cutoff+custom.env*Math.exp(-at/(custom.decay/1000))*(1+.5*a.accentEnv):170+filterSmooth*3900+phraseCut*900+env*(1100+2200*a.accentEnv)+a.accentEnv*1100,100,Math.min(8500,sr*.38));a.cut+=(clamp(cutoff*2**((lowCtrl.bassTone-.5)*2),100,sr*.38)-a.cut)*Math.min(1,cutSmooth*16);const g=Math.tan(Math.PI*a.cut/sr);a.g=g/(1+g)}const G=a.g,G2=G*G,G3=G2*G,G4=G3*G,k=clamp(custom?custom.res/18*3.65+a.accentEnv*.12:1.7+drive*1.25+feedbackSmooth*.18+a.accentEnv*.20,0,3.8);const mem=(1-G)*(G3*a.z[0]+G2*a.z[1]+G*a.z[2]+a.z[3]);let x=Math.tanh((input-k*mem)/(1+k*G4)*(1+.45*drive));for(let j=0;j<4;j++){const v=(x-a.z[j])*G;const y=v+a.z[j];a.z[j]=y+v;x=y}return x;}
const stem=STEMS.includes(opts.stem)?opts.stem:null;const blep=(p,d)=>{if(p<d){let x=p/d;return x+x-x*x-1}if(p>1-d){let x=(p-1)/d;return x*x+x+x+1}return 0};const sawAt=(p,d)=>2*p-1-blep(p,d);function block(count,float=false){const A=float?Float32Array:Int16Array,L=new A(count),R=new A(count);for(let j=0;j<count;j++,frame++){if(frame>=next)trigger();let kick=0,hat=0,clap=0,perc=0,bass0=0,bass1=0,lead=0;let n=noise()*2-1,high=n-noisePrev;noisePrev=n;
filterSmooth+=(filter-filterSmooth)*smooth;feedbackSmooth+=(feedback-feedbackSmooth)*smooth;let kt=kickAge++/sr;if(kt<.38){kickPhase+=tau*((hard?44:psy?52:48)+(hard?195:135)*Math.exp(-kt*(psy?75:55)))/sr;kick=Math.tanh(Math.sin(kickPhase)*(1+drive*7))*Math.exp(-kt*(hard?7:psy?25:mode===3?8:13))*.62;if(mp){const f0=heavy?kit[0]+(root%12)*.45:kit[0];kickPhase+=tau*(f0+kit[1]*Math.exp(-kt*(fam==='psy'?82:48))-((hard?44:psy?52:48)+(hard?195:135)*Math.exp(-kt*(psy?75:55))))/sr;const body=Math.sin(kickPhase),sat=Math.tanh(body*kit[3]*(.65+drive*.7)),trans=(Math.sin(tau*1800*kt)*.05+high*.025)*Math.exp(-kt*180);kickTone+=(sat-kickTone)*kickLP;kick=(sat*.58+kickTone*.30)*Math.exp(-kt*kit[2])*Math.min(1,kt*1000)*kickAmp*.72+trans*Math.min(1,kt*1500)}}
let ht=hatAge++/sr;if(ht<.18){hat=high*Math.exp(-ht*45)*.13;if(mp){hatLP+=(n-hatLP)*hatCoeff;hatPhase=(hatPhase+Math.min(5100,sr*.32)/sr)%1;hat=((n-hatLP)*.8+Math.sin(tau*hatPhase)*.12)*Math.exp(-ht*(stepIn%4===2?31:65))*kit[4]*hatVel}}
let ct=clapAge++/sr;if(ct<.25){clap=n*Math.exp(-ct*19)*(.12+.08*Math.sin(ct*280)**2);if(mp){snareLP+=(n-snareLP)*snareCoeff;const body=Math.sin(tau*(185*ct+25*(1-Math.exp(-ct*50))/50))*Math.exp(-ct*32),burst=Math.exp(-ct*18)*(.6+.4*Math.sin(ct*280)**2);clap=((n-snareLP)*burst+body*.45)*kit[5]*clapVel}}
let pt=percAge++/sr;if(pt<.12){percPhase+=tau*(180+220*Math.exp(-pt*35))/sr;perc=Math.sin(percPhase)*Math.exp(-pt*34)*.10}
if(bank){kick=(bankVoice.kick?.[kickAge-1]||0)*kickAmp;hat=(bankVoice.hat?.[hatAge-1]||0)*hatVel;clap=(bankVoice.snare?.[clapAge-1]||0)*clapVel;perc=bankVoice.perc?.[percAge-1]||0;}
if(genesis&&genesis.lowMix&&kt<.38)kick=kick*(1-genesis.lowMix)+genesis.kick(kt)*kickAmp*.72*genesis.lowMix;
if(genesis&&genesis.sampleMix){if(genesis.hasHat)hat=hat*(1-genesis.sampleMix)+genesis.hat((hatAge-1)/sr)*hatVel*genesis.sampleMix;if(genesis.hasClap)clap=clap*(1-genesis.sampleMix)+genesis.clap((clapAge-1)/sr)*clapVel*genesis.sampleMix;}
for(let v=0;v<2;v++){let a=voices[v],at=a.age++/sr;a.f+=(a.target-a.f)*glide;a.ph=(a.ph+a.f/sr)%1;let dt=a.f/sr,osc=2*a.ph-1;if(a.ph<dt){let x=a.ph/dt;osc-=x+x-x*x-1}else if(a.ph>1-dt){let x=(a.ph-1)/dt;osc-=x*x+x+x+1}const custom=v===1?labPatch:null;const sound=custom?custom.wave:q.timbre==='Auto'&&mp?((v===1&&instruments?.leadNote)||(fam==='dnb'||fam==='bass'?'Reese':fam==='industrial'?'FM':fam==='house'?'Soft':fam==='hardstyle'?'Saw':'Auto')):q.timbre;if(sound==='Square'||sound==='Pulse'){const width=sound==='Pulse'?(mp?identity.pulse:.28):.5;osc=((a.ph<width?1:-1)+blep(a.ph,dt)-blep((a.ph+1-width)%1,dt))*.83+osc*.17}else if(sound==='FM')osc=Math.sin(tau*a.ph+2.6*Math.sin(tau*a.ph*2));else if(sound==='Reese'){let d2=dt*1.0055,d3=dt*.9945;a.ph2=(a.ph2+d2)%1;a.ph3=(a.ph3+d3)%1;osc=.30*osc+.35*sawAt(a.ph2,d2)+.35*sawAt(a.ph3,d3);}else if(sound==='Soft')osc=.85*Math.sin(tau*a.ph)+.15*osc;else if(sound==='Metal')osc=.5*osc+.5*Math.sin(tau*a.ph*5+Math.sin(tau*a.ph*3));else if(sound==='Fold')osc=Math.sin(osc*4.5);else if(sound==='Auto'&&v===1&&mode===2)osc=Math.tanh(osc*3);const dedicated=mp&&v===0&&q.timbre==='Auto',pBass=instruments?.bass??low[5];if(dedicated){const phase=tau*a.ph;if(pBass==='rolling')osc=.62*Math.sin(phase)+.38*osc;else if(pBass==='pluck')osc=.60*Math.sin(phase)+.27*Math.sin(phase*2)+.13*osc;else if(pBass==='rumble')osc=.75*Math.sin(phase)+.25*Math.sin(phase*2);else if(pBass==='reverse')osc=.6*osc+.4*Math.sin(phase);else if(pBass==='distorted')osc=Math.tanh((.7*Math.sin(phase)+.3*osc)*3.6);else if(pBass==='tribal')osc=Math.sin(phase+.8*Math.sin(phase*2)*Math.exp(-at*12));else if(pBass==='dub')osc=.82*Math.sin(phase)+.18*osc;else if(pBass==='wobble')osc=Math.sin(phase+(1.5+1.2*lowCtrl.motion*2*Math.sin(tau*frame/sr*q.bpm/60))*Math.sin(phase*2));else if(pBass==='fm')osc=Math.sin(phase+2.7*Math.exp(-at*6)*Math.sin(phase*2));else if(pBass==='pulse')osc=(a.ph<.36?1:-1)+blep(a.ph,dt)-blep((a.ph+.64)%1,dt);else if(pBass==='analog')osc=.5*osc+.5*Math.sin(phase);}
let e=Math.exp(-at*(7+drive*4)),rawC=clamp(((mp?filterSmooth:filter)+e*(a.accent?.20:.13))*(mp&&v===0?2**((lowCtrl.bassTone-.5)*2):1),.015,.48),c=sr===44100?rawC:clamp(1-Math.pow(1-rawC,44100/sr),.005,.9),x;if(custom||mp&&acidFamily&&(sound==='Auto'||sound==='Saw'||sound==='Square'||sound==='Pulse')){x=ladder(a,osc,at,custom)}else{x=Math.tanh(osc-a.z[3]*(mp?feedbackSmooth:feedback));for(let z=0;z<4;z++){a.z[z]+=c*(x-a.z[z]);x=a.z[z]}}let gate=a.gate?(a.held?1:Math.min(1,at*450))*Math.exp(-at*(custom?1000/custom.decay:dedicated?low[6]*2**((.5-lowCtrl.bassDecay)*2):psy?18:reverse?9:a.slide?2:6)):0;if(dedicated&&pBass==='reverse')gate*=Math.min(1,at*18);if(mp){a.amp+=(gate-a.amp)*Math.min(1,(gate>a.amp?900:260)/sr);gate=a.amp}const sample=Math.tanh(x*(custom?1+custom.drive*.09:dedicated?low[7]*(1+drive)*2**((lowCtrl.bassDrive-.5)*2)*identity.drive:2+drive*5))*gate*(dedicated?low[8]*(a.accent?1.18:1):a.accent?.26:.18)*(v?.67:1)*(0.65+.35*energy)*(custom?custom.level/65:1);if(v)bass1=sample;else bass0=bassStudio?sample*(1-(rack.bass?Math.max(.7,sampleBassMix):sampleBassMix))+bassStudio.run()*gate*.28*((rack.bass?Math.max(.7,sampleBassMix):sampleBassMix)/.62)*(.65+.35*energy):neuro?neuro(sample,.5+.5*Math.sin(tau*frame/sr*q.bpm/120+phraseCut*2),lowCtrl.bassDrive):sample}
if(genesis&&genesis.lowMix&&voices[0].gate){const a=voices[0],age=Math.max(0,(a.age-1)/sr);bass0=bass0*(1-genesis.lowMix)+genesis.bass(a.target,age)*.25*(.65+.35*energy)*genesis.lowMix;}
if(machineVoice){machineVoice.render(machineFrame,0,1);bass1=clamp(machineFrame[0],-1,1)*(.18+.115*energy)*(labPatch?labPatch.level/65:1);}
let lt=leadAge++/sr;if(lt<1.5){leadPhase=(leadPhase+leadFreq/sr)%1;lead=(Math.sin(tau*leadPhase)+.24*Math.sin(tau*leadPhase*2))*Math.exp(-lt*3.4)*padLevel;if(mp){leadPhase2=(leadPhase2+leadFreq*1.004/sr)%1;leadPhase3=(leadPhase3+leadFreq*.996/sr)%1;const saw=p=>{let d=leadFreq/sr,x=2*p-1;if(p<d){let z=p/d;x-=2*z-z*z-1}else if(p>1-d){let z=(p-1)/d;x-=z*z+2*z+1}return x};if(fam==='trance'||fam==='hardstyle'||fam==='psy')lead=(saw(leadPhase)*.5+saw(leadPhase2)*.25+saw(leadPhase3)*.25)*Math.exp(-lt*2.7)*padLevel*kit[7];else lead*=kit[7]}}
let hook=0,counter=0,chord=0;hookSide=0;padSide=0;if(mp){let ht=hookAge++/sr,ct=counterAge++/sr,ktc=chordAge++/sr;const hookEnv=Math.min(1,ht*140)*Math.exp(-Math.max(0,ht-hookLength)*16),hookTarget=ht<hookLength+.45?hookEnv*hookVel:0;hookGain+=(hookTarget-hookGain)*Math.min(1,320/sr);if(hookGain>1e-5){hookPh=(hookPh+hookHz/sr)%1;hookPh2=(hookPh2+hookHz*(1+identity.detune)/sr)%1;hookPh3=(hookPh3+hookHz*(1-identity.detune)/sr)%1;let tone=synthHook(hookPh,hookPh2,hookPh3,hookHz,sr,identity.detune,patch,ht,hookVel);if(psyMotion){const wet=psyMotion.run(hookPh,hookHz,ht,frame/sr,energy);tone=tone*(1-psyMotion.mix)+wet*psyMotion.mix;}if(psyFM){const wet=psyFM.run(hookHz,ht,frame/sr,energy);tone=tone*(1-psyFM.mix)+wet*psyFM.mix;}if(psyDNA){const wet=psyDNA.run(hookHz,ht,frame/sr,energy);tone=tone*(1-psyDNA.mix)+wet*psyDNA.mix;}if(genesis&&genesis.mix)tone=tone*(1-genesis.mix)+genesis.lead(hookHz,ht,frame/sr)*genesis.mix;
hookFilter+=(tone-hookFilter)*Math.min(.5,10000*identity.brightness/sr);const layerHz=hookHz*(fam==='house'||fam==='wave'?2:1.5);layerPhase=(layerPhase+Math.min(layerHz,sr*.42)/sr)%1;const layer=(Math.sin(tau*layerPhase)+.19*Math.sin(tau*layerPhase*2))*Math.exp(-ht*(fam==='trance'?2:7));layerLP+=(layer-layerLP)*Math.min(.5,4200/sr);const level=hookGain*(melodicFamily?.11:.055)*mp.emotion*identity.melodic;hook=(hookFilter*.85+layerLP*.15)*level;hookSide=(hookSaw(hookPh2,hookHz*(1+identity.detune)/sr)-hookSaw(hookPh3,hookHz*(1-identity.detune)/sr))*level*.25;}let counterTarget=ct<.45?Math.min(1,ct*200)*Math.exp(-ct*12):0;counterGain+=(counterTarget-counterGain)*Math.min(1,350/sr);if(counterGain>1e-5){counterPh=(counterPh+counterHz/sr)%1;const dryCounter=Math.sin(tau*counterPh)+.22*Math.sin(tau*counterPh*3),counterTone=psyDNACounter?dryCounter*(1-psyDNACounter.mix)+psyDNACounter.run(counterHz,ct,frame/sr,energy)*psyDNACounter.mix:dryCounter;counter=(genesis&&genesis.mix?counterTone*(1-genesis.mix)+genesis.counter(counterHz,ct,frame/sr)*genesis.mix:counterTone)*counterGain*.035*mp.complexity}if(ktc<.6){for(let z=0;z<4;z++){chordPh[z]=(chordPh[z]+chordHz[z]/sr)%1;const ph=tau*chordPh[z],cp=instruments?.chord;chord+=cp?Math.tanh((Math.sin(ph)+cp[0]*Math.sin(ph*2)+cp[1]*Math.sin(ph+1.3*Math.sin(ph*3)*Math.exp(-ktc*9)))*cp[2])/Math.tanh(cp[2]):Math.sin(ph)+.28*Math.sin(ph*2)}chord*=Math.min(1,ktc*250)*Math.exp(-ktc*9)*chordVel*.041*mp.emotion/4;}if(studio){const amount=rackStabs?Math.max(.7,sampleStabMix):sampleStabMix;chord=chord*(1-amount)+studio.run()*.19*(.35+.65*mp.emotion)*amount;}let arp=0;for(const v of arpVoices){const at=v.age++/sr;if(at<.65){v.ph=(v.ph+v.hz/sr)%1;let tone=(fam==='house'||fam==='wave')?Math.sin(tau*v.ph+.7*Math.sin(tau*v.ph*2)*Math.exp(-at*8)):.7*Math.sin(tau*v.ph)+.3*sawAt(v.ph,v.hz/sr);arp+=tone*Math.min(1,at*220)*Math.exp(-at*12)*v.amp;}}lead=lead*.63+hook+counter+arp;if(leadStudio){lead=lead*.45+leadStudio.run()*.10;hookSide*=.55;}if(grain){grain.run(hookGain>1e-5?hookHz:leadFreq,Math.min(.2,hookGain*.10+Math.abs(lead)*.45));const mid=(grain.left+grain.right)*.5;lead=lead*(1-grain.mix*.35)+mid*grain.mix;hookSide+=(grain.left-grain.right)*.5*grain.mix;}if(morph){morph.run(hookGain>1e-5?hookHz:leadFreq,Math.min(.2,hookGain*.09+Math.abs(lead)*.35));lead=lead*(1-morph.mix*.25)+(morph.left+morph.right)*.5*morph.mix;hookSide+=(morph.left-morph.right)*.5*morph.mix;}if(sampleGrains){sampleGrains.run(Math.min(.2,hookGain*.09+Math.abs(lead)*.45));lead+=(sampleGrains.left+sampleGrains.right)*.5*sampleGrains.mix;hookSide+=(sampleGrains.left-sampleGrains.right)*.5*sampleGrains.mix;}if(waveguide){if(hookAge===1||leadAge===1)waveguide.trigger(hookAge===1?hookHz:leadFreq,.8);waveguide.run(Math.min(1,hookGain+Math.abs(lead)*3));lead+=(waveguide.left+waveguide.right)*.5*waveguide.mix;hookSide+=(waveguide.left-waveguide.right)*.5*waveguide.mix;}if(modular){const layer=modular.run(hookGain>1e-5?hookHz:leadFreq,Math.min(.2,hookGain*.10+Math.abs(lead)*.65),q.bpm);lead=lead*(1-modular.mix*.6)+layer*modular.mix;}if(elite){const layer=elite.run(hookGain>1e-5?hookHz:leadFreq,Math.min(.2,hookGain*.09+Math.abs(lead)*.45));lead+=layer*elite.mix;}if(spectral){spectral.run(lead);lead=lead*(1-spectral.mix*.25)+(spectral.left+spectral.right)*.5*spectral.mix;hookSide+=(spectral.left-spectral.right)*.5*spectral.mix;}}
let pad=0,fx=0;if(mp){padGain+=(padTarget-padGain)*Math.min(1,12/sr);for(let z=0;z<4;z++){padHz[z]+=(padTargetHz[z]-padHz[z])*Math.min(1,45/sr);padPh[z]=(padPh[z]+padHz[z]/sr)%1;padDetune[z]=(padDetune[z]+padHz[z]*1.004/sr)%1;const a=padPh[z],b=padDetune[z];const ip=instruments?.pad;pad+=(ip?.[0]??.68)*Math.sin(tau*a)+(ip?.[1]??.20)*Math.sin(tau*b)+(ip?.[2]??.12)*Math.sin(tau*a*2);padSide+=(Math.sin(tau*a)-Math.sin(tau*b))*(z%2===0?1:-1)*.25;}texturePhase=(texturePhase+(.08+.06*mp.analog)/sr)%1;textureLP+=(pad/4-textureLP)*Math.min(1,360/sr);const texture=textureLP*(.5+.5*Math.sin(tau*texturePhase))*orchestration.texture*.045*mp.emotion*identity.space;pad=pad*padGain/4+chord+texture;padSide*=padGain*.25;let ft=fxAge++/sr;if(ft<1.6)fx=high*fxStrength*Math.exp(-ft*3.4);duck+=(Math.min(1,(fam==='psy'?.48:heavy?.24:.34)+kt*(fam==='psy'||fam==='dnb'||fam==='jungle'?15:heavy?5:9))-duck)*Math.min(1,100/sr);bass0*=.65+.35*duck;bass1*=duck;pad*=.6+.4*duck;lead*=.72+.28*duck}
let extraFX=0,acidWet=0,spaceL=0,spaceR=0;if(mp){let rt=rideAge++/sr,cr=crashAge++/sr,rs=riserAge++/sr;fxLP+=(n-fxLP)*hatCoeff;if(rt<.8)extraFX+=(n-fxLP)*Math.exp(-rt*8)*.04;if(cr<2)extraFX+=(n-fxLP)*Math.exp(-cr*2.8)*.095;if(rs<riserLength){let z=rs/riserLength;extraFX+=(n-fxLP)*z*z*.075}const ts=transitionAge++/sr;if(ts<transitionLength){const z=ts/transitionLength,coef=Math.min(.85,1-Math.exp(-tau*(180+6200*z*z)/sr));sweepLP+=(n-sweepLP)*coef;sweepHP+=(sweepLP-sweepHP)*Math.min(.5,400/sr);extraFX+=(sweepLP-sweepHP)*z*z*transitionAmp*Math.min(1,(transitionLength-ts)*35);}const it=impactAge++/sr;if(it<1.6){impactPhase+=tau*(48+90*Math.exp(-it*11))/sr;extraFX+=(Math.sin(impactPhase)*.07+(n-fxLP)*.06)*Math.exp(-it*4)*Math.min(1,it*500);}acidHP+=(bass1-acidHP)*acidCoeff;let tap=acidDelay[acidDelayPos];acidDelayLP+=(tap-acidDelayLP)*echoCoeff;acidDelay[acidDelayPos]=(bass1-acidHP)*.35+acidDelayLP*.38;acidDelayPos=(acidDelayPos+1)%acidDelay.length;acidWet=acidDelayLP*kit[8];const send=(lead*.30+pad*.26+clap*.09+perc*.10+bass1*.07)*(.35+mp.emotion*.65)*identity.space;roomL=0;roomR=0;for(let k=0;k<room.length;k++){const d=room[k],tap=d.buf[d.pos];d.lp+=(tap-d.lp)*roomTone;d.buf[d.pos]=send+d.lp*d.feedback;d.pos=(d.pos+1)%d.buf.length;if(k%2===0)roomL+=d.lp;else roomR+=d.lp}spaceL=(roomL*.65+roomR*.15)*.37;spaceR=(roomR*.65+roomL*.15)*.37;}let echo=delay[delayIndex];delay[delayIndex]=lead+echo*(mp?Math.min(.72,(orchestration.echo+(dub?.08:0))*identity.space):(dub?.65:.36));delayIndex=(delayIndex+1)%delay.length;let sub=0,mid=kick+hat+clap+perc+extraFX;if(mp){bassLow+=(bass0-bassLow)*bassCoeff;bass0-=bassLow*.55;sub=bassLow*.68;subFreq+=(voices[0].f*.5-subFreq)*.002;subPhase=(subPhase+subFreq/sr)%1;if(voices[0].gate&&energy>.4){let envelope=Math.min(1,voices[0].age/sr*180)*Math.exp(-voices[0].age/sr*5);sub+=Math.sin(tau*subPhase)*kit[6]*envelope*mp.energy*(lowCtrl.bassSub*2)}}if(rumbleX){sub+=rumbleX(kick)*(.32+.68*energy);}else if(rumble){sub+=rumble(kick)*(.29+.78*lowCtrl.bassSub)*(.32+.68*energy)*(technoMix?.room??1)*clamp((kt-(technoMix?.reveal??.035))*10,0,1);}if(psyGuard){const k=psySlotEnvelope(kt,psyGuard.kickStart,psyGuard.kickEnd);mid+=kick*(k-1);kick*=k;}if(mp){lowProcessor.run(kick,bass0,sub);bass0=lowProcessor.bass;sub=lowProcessor.sub;}if(psyGuard){const age=Math.max(0,(voices[0].age-1)/sr),g=voices[0].gate?psySlotEnvelope(age,psyGuard.bassStart,psyGuard.bassEnd):0;bass0*=g;sub*=g;}mid+=sub;let fade=Math.min(1,frame/(sr*.02),Math.max(0,(total-frame)/(sr*.12)));let l,r;
let a=mid+bass0+bass1*.65+lead+echo*.28+pad+fx+acidWet+spaceL,b=mid+bass0*.78+bass1+lead+echo*.45+pad-fx*.6+acidWet*.55+spaceR;
if(design){const shape=(x,z,k)=>{const a=1-Math.exp(-tau*Math.min(sr*.4,500*2**(7*k))/sr);return z+(x-z)*a;};designLead=shape(lead,designLead,design.leadTone);designPad=shape(pad,designPad,design.padTone);designFx=shape(extraFX,designFx,design.fxTone);lead=designLead;pad=designPad;extraFX=designFx;lead*=1+(design.motion-.5)*.8*Math.sin(tau*frame/sr*q.bpm/240);}if(mp||stem){buses[0].run(kick,kick);drumStage.run(hat+clap+perc,(hat-perc)*.6,.24);buses[1].run(drumStage.l,drumStage.r,macro.drums);buses[2].run(bass0+sub,bass0+sub,macro.bass);if(beauty){beauty[0].run(bass1*.65+acidWet,bass1+acidWet*.55,energy);buses[3].run(beauty[0].l,beauty[0].r,macro.acid);}else buses[3].run(bass1*.65+acidWet,bass1+acidWet*.55,macro.acid);leadStage.run(lead+echo*.365,hookSide-echo*.17,clamp(identity.pan*2+.18,.25,.65));padStage.run(pad,padSide,clamp(identity.space*.32,.2,.65));if(acousticLead){acousticLead.run(leadStage.l,leadStage.r,energy,macro.lead);leadStage.l=acousticLead.left;leadStage.r=acousticLead.right;}if(acousticPad){acousticPad.run(padStage.l,padStage.r,energy,macro.pads);padStage.l=acousticPad.left;padStage.r=acousticPad.right;}if(beauty){beauty[1].run(leadStage.l,leadStage.r,energy);leadStage.l=beauty[1].l;leadStage.r=beauty[1].r;beauty[2].run(padStage.l,padStage.r,energy);padStage.l=beauty[2].l;padStage.r=beauty[2].r;}if(genesis?.space?.active){genesis.space.run(leadStage.l,leadStage.r,kick,bass0+sub);leadStage.l=genesis.space.l;leadStage.r=genesis.space.r;}buses[4].run(leadStage.l,leadStage.r,macro.lead);if(convolution){convolution.run((lead*.65+pad*.55));spaceL+=convolution.left*convolution.mix;spaceR+=convolution.right*convolution.mix;}if(fusionX){const src=fusionX.source;fusionX.run(src==='pads'?pad:src==='perc'?hat*.35+clap*.35+perc:src==='acid'?bass1:src==='hybrid'?lead*.4+pad*.3+perc*.3:lead,energy,macro.fx);spaceL+=fusionX.left;spaceR+=fusionX.right;}if(clarity){clarity.run(buses[4].l,buses[4].r,kick,bass0+sub,hat+clap+perc,padStage.l,padStage.r,extraFX+fx+spaceL,extraFX-fx*.6+spaceR);buses[5].run(clarity.padL,clarity.padR,macro.pads);buses[6].run(clarity.fxL,clarity.fxR,macro.fx);}else{buses[5].run(padStage.l,padStage.r,macro.pads);buses[6].run(extraFX+fx+spaceL,extraFX-fx*.6+spaceR,macro.fx);}a=0;b=0;for(let i=0;i<7;i++){a+=buses[i].l;b+=buses[i].r}if(opts.busProbe)opts.busProbe(buses,bar,section)}
if(loop){
 let anchor=0, amount=loop.gain;
 if(loop.windows){
   while(loop.index<loop.windows.length&&frame>=loop.windows[loop.index].last)loop.index++;
   const w=loop.windows[loop.index];
   if(!w||frame<w.first)amount=0;
   else{anchor=w.first;amount*=Math.min(1,(frame-w.first)/loop.fade,(w.last-1-frame)/loop.fade);}
 }
 if(amount>0){const at=((frame-anchor)%loop.cycle)*loop.count/loop.cycle, i=Math.min(loop.count-1,Math.floor(at)),k=(i+1)%loop.count,t=at-i;
  a+=(loop.pcm[2*i]+(loop.pcm[2*k]-loop.pcm[2*i])*t)*amount;
  b+=(loop.pcm[2*i+1]+(loop.pcm[2*k+1]-loop.pcm[2*i+1])*t)*amount;}
}
if(stem){const idx=MIX_CHANNELS.indexOf(stem),x=idx<0?a:buses[idx].l,y=idx<0?b:buses[idx].r;l=x*.5*fade;r=y*.5*fade;}else if(mp){dcL+=(a-dcL)*hp;dcR+=(b-dcR)*hp;a-=dcL;b-=dcR;lpL+=(a-lpL)*lp;lpR+=(b-lpR)*lp;a=lpL;b=lpR;if(masterXL){a=masterXL(a);b=masterXR(b);}let peak=Math.max(Math.abs(a),Math.abs(b)),rate=peak>envMaster?Math.min(1,250/sr):Math.min(1,12/sr);envMaster+=(peak-envMaster)*rate;let target=envMaster>master.threshold?Math.pow(master.threshold/envMaster,1-1/master.ratio):1;masterGain+=(target-masterGain)*Math.min(1,(target<masterGain?180:15)/sr);const al=a*master.gain*masterGain/master.ceiling,br=b*master.gain*masterGain/master.ceiling;l=(osL?osL.run(al)*osL.headroom:Math.tanh(al))*master.ceiling*fade;r=(osR?osR.run(br)*osR.headroom:Math.tanh(br))*master.ceiling*fade}else{l=Math.tanh(a*1.25)*.90*fade;r=Math.tanh(b*1.25)*.90*fade;}L[j]=float?clamp(l,-1,1):Math.round(clamp(l,-1,1)*32767);R[j]=float?clamp(r,-1,1):Math.round(clamp(r,-1,1)*32767)}return [L,R]}
return {q,total,block,theme:composition.theme,fam,identity,machineProfile,collectMidi(){if(!midiEvents)throw Error('MIDI capture disabled');while(step+1<q.bars*16){frame=Math.ceil(next);trigger()}return midiEvents}}}
function header(n,sr,bits=16){const align=bits/8*2;const b=new ArrayBuffer(44),v=new DataView(b);const s=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};s(0,'RIFF');v.setUint32(4,36+n*align,true);s(8,'WAVE');s(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sr,true);v.setUint32(28,sr*align,true);v.setUint16(32,align,true);v.setUint16(34,bits,true);s(36,'data');v.setUint32(40,n*align,true);return b}

// BS.1770-inspired K-weighting and overlapping gated loudness blocks.
// No true-peak or standards certification is implied.
function loudnessMeter(sr){
 const shelf=(f,Q,g)=>{const K=Math.tan(Math.PI*f/sr),vh=10**(g/20),vb=vh**.499666774155,d=1+K/Q+K*K;return [(vh+vb*K/Q+K*K)/d,2*(K*K-vh)/d,(vh-vb*K/Q+K*K)/d,2*(K*K-1)/d,(1-K/Q+K*K)/d]};
 const highpass=(f,Q)=>{const K=Math.tan(Math.PI*f/sr),d=1+K/Q+K*K;return [1,-2,1,2*(K*K-1)/d,(1-K/Q+K*K)/d]};
 function biquad(c){let z1=0,z2=0;return x=>{let y=c[0]*x+z1;z1=c[1]*x-c[3]*y+z2;z2=c[2]*x-c[4]*y;return y}}
 const chain=()=>{const a=biquad(shelf(1681.974450955533,.7071752369554196,3.999843853973347)),b=biquad(highpass(38.13547087602444,.5003270373238773));return x=>b(a(x))},L=chain(),R=chain(),hop=Math.max(1,Math.round(sr*.1)),history=new Float64Array(4),blocks=[];let n=0,sum=0,i=0;
 return {add(l,r){const a=L(l),b=R(r);sum+=a*a+b*b;if(++n===hop){history[i%4]=sum/hop;i++;n=0;sum=0;if(i>=4)blocks.push((history[0]+history[1]+history[2]+history[3])*.25)}},value(){const db=p=>-.691+10*Math.log10(Math.max(1e-20,p)),abs=blocks.filter(p=>db(p)>=-70);if(!abs.length)return null;const avg=a=>a.reduce((x,y)=>x+y,0)/a.length,threshold=db(avg(abs))-10,rel=abs.filter(p=>db(p)>=threshold);return rel.length?db(avg(rel)):null}};
}


function midiFile(opts){
 const e=makeEngine({...opts,captureMidi:true},44100),events=e.collectMidi(),end=e.q.bars*1920;
 const be=(n,k)=>Array.from({length:k},(_,i)=>(n>>>(8*(k-i-1)))&255),ascii=s=>Array.from(s,c=>c.charCodeAt(0)),vlq=n=>{let b=[n&127];while((n>>>=7))b.unshift((n&127)|128);return b};
 const chunk=(tag,data)=>[...ascii(tag),...be(data.length,4),...data],names=['Drums','Bass','Acid','Lead','Counter','Pads','Chord stabs'],channels=[9,0,1,2,3,4,5],programs=[0,38,81,81,80,89,88],tempo=Math.round(60000000/e.q.bpm);
 const tracks=[chunk('MTrk',[0,255,81,3,...be(tempo,3),0,255,88,4,4,2,24,8,...vlq(end),255,47,0])];
 for(let i=0;i<events.length;i++){const ch=channels[i],items=[],name=ascii(names[i]),data=[0,255,3,name.length,...name];if(ch!==9)data.push(0,192|ch,programs[i]);
  // Clip overlaps of identical pitches so note-off cannot cut a subsequent note.
  const sorted=events[i].slice().sort((a,b)=>a.tick-b.tick),last=new Map();for(const n of sorted){const prev=last.get(n.note);if(prev&&prev.end>n.tick)prev.end=n.tick;last.set(n.note,n)}
  for(const n of sorted){if(n.end<=n.tick)continue;items.push([n.tick,144|ch,n.note,n.vel],[n.end,128|ch,n.note,0])}
  items.sort((a,b)=>a[0]-b[0]||(a[1]&240)-(b[1]&240));let prev=0;for(const x of items){data.push(...vlq(x[0]-prev),...x.slice(1));prev=x[0]}data.push(...vlq(end-prev),255,47,0);tracks.push(chunk('MTrk',data));
 }return new Blob([new Uint8Array(chunk('MThd',[0,1,...be(tracks.length,2),1,224])),...tracks.map(x=>new Uint8Array(x))],{type:'audio/midi'});
}
// Gain is estimated from the complete pre-limiter render. The ceiling is
// conservative; cubic interpolation is a useful diagnostic, not ITU true peak.
function masterTarget(opts,fam){if(opts.master==='Streaming')return -14;if(opts.master==='Dynamic')return -15;return ({hardcore:-8.5,hardstyle:-9,acid:-10,techno:-10,tribe:-10,dnb:-10.5,jungle:-11,bass:-10.5,industrial:-10,psy:-11,house:-12,trance:-11.5,electro:-12,wave:-13})[fam]??-11}
function cubicPeak(a,b,c,d){let peak=Math.max(Math.abs(b),Math.abs(c));for(let k=1;k<4;k++){const t=k*.25,x=.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);peak=Math.max(peak,Math.abs(x))}return peak}
function peakProbe(){let l0=0,l1=0,l2=0,r0=0,r1=0,r2=0,peak=0;return {add(l,r){const p=Math.max(Math.abs(l),Math.abs(r),cubicPeak(l0,l1,l2,l),cubicPeak(r0,r1,r2,r));peak=Math.max(peak,p);l0=l1;l1=l2;l2=l;r0=r1;r1=r2;r2=r;return p},value(){return peak}}}
function lookahead(e,sr,gain,ceiling){
 const N=Math.max(1,Math.round(sr*.005)),cap=N+2,L=new Float32Array(cap),R=new Float32Array(cap),qi=new Int32Array(cap),qp=new Float64Array(cap),release=1-Math.exp(-1/(.085*sr)),probe=peakProbe();
 let head=0,tail=0,read=0,produced=0,source=null,offset=0,g=1,minGain=1;
 function push(){let l=0,r=0;if(read<e.total){if(!source||offset>=source[0].length){source=e.block(Math.min(4096,e.total-read),true);offset=0}l=source[0][offset]*gain;r=source[1][offset++]*gain}
  const i=read++,p=probe.add(l,r);L[i%cap]=l;R[i%cap]=r;while(tail>head&&qp[(tail-1)%cap]<=p)tail--;qi[tail%cap]=i;qp[tail%cap]=p;tail++}
 return {block(n){const l=new Float32Array(n),r=new Float32Array(n);for(let j=0;j<n;j++){while(read<=produced+N)push();while(tail>head&&qi[head%cap]<produced)head++;const p=tail>head?qp[head%cap]:0,target=Math.min(1,ceiling/Math.max(1e-12,p));g=target<g?target:g+(target-g)*release;minGain=Math.min(g,minGain);l[j]=L[produced%cap]*g;r[j]=R[produced%cap]*g;produced++}return [l,r]},reduction(){return -20*Math.log10(Math.max(1e-12,minGain))}};
}

// Single-pass seven-bus statistics; three broad spectral bands and active section RMS.
function analyzeMix(opts,emit=()=>{},sr=8000){
 const n=7,stats=Array.from({length:n},()=>({sum:0,low:0,high:0,peak:0,lo:0,hi:0,active:0})),a=1-Math.exp(-tau*180/sr),b=1-Math.exp(-tau*1800/sr);let count=0,overlap=0,kickLow=0,bassLow=0;
 const probe=(buses,bar,section)=>{count++;for(let i=0;i<n;i++){const st=stats[i],l=buses[i].l,r=buses[i].r,x=(l+r)*.5,p=(l*l+r*r)*.5;st.lo+=(x-st.lo)*a;st.hi+=(x-st.hi)*b;st.sum+=p;st.low+=st.lo*st.lo;st.high+=(x-st.hi)**2;st.peak=Math.max(st.peak,Math.abs(l),Math.abs(r));if(p>1e-7)st.active++;}const k=Math.abs(stats[0].lo),z=Math.abs(stats[2].lo);overlap+=Math.min(k,z)**2;kickLow+=k*k;bassLow+=z*z;};
 const e=makeEngine({...opts,masterpiece:true,stem:'premaster',mixCorrection:null,busProbe:probe},sr);let last=-1;for(let i=0;i<e.total;i+=8192){const [l]=e.block(Math.min(8192,e.total-i),true);const p=Math.floor(100*(i+l.length)/e.total);if(p!==last){last=p;emit({type:'progress',phase:'Analyse spectrale des 7 bus',value:p});}}
 const db=x=>10*Math.log10(Math.max(1e-12,x)),kick=stats[0],ref=db(kick.sum/Math.max(1,count)),targets=[0,-7,-3,-9,-9,-13,-15],correction={},rows=[];
 const conflict=overlap/Math.max(1e-12,Math.min(kickLow,bassLow));
 for(let i=0;i<n;i++){const st=stats[i],rms=db(st.sum/Math.max(1,count)),relative=rms-ref,lowRatio=st.low/Math.max(st.sum,1e-12),gainDb=i===0||st.active/count<.025?0:clamp((targets[i]-relative)*.35,-4,3),lowDb=i===2?-clamp((conflict-.22)*5,0,3):i>=3?-clamp((lowRatio-.24)*8,0,3):0;
 correction[MIX_CHANNELS[i]]={gainDb,lowDb};rows.push({name:MIX_CHANNELS[i],rmsDbfs:rms,relativeDb:relative,lowRatio,highRatio:st.high/Math.max(st.sum,1e-12),gainDb,lowDb});}
 return {correction,rows,conflict,seconds:e.total/sr,sampleRate:sr};
}
// Add only the studio's artist credit to the final, user-facing audio export.
function exportCredit(blob,format){
 const artist='Niko Studio Design', ascii=(a,at,s)=>{for(let i=0;i<s.length;i++)a[at+i]=s.charCodeAt(i);};
 if(format==='mp3'){
  const n=1+artist.length,tag=new Uint8Array(20+n);
  ascii(tag,0,'ID3');tag[3]=3;tag[9]=10+n;
  ascii(tag,10,'TPE1');tag[17]=n;ascii(tag,21,artist);
  return new Blob([tag,blob],{type:blob.type});
 }
 const n=artist.length+1,padded=n+n%2,tag=new Uint8Array(20+padded),dv=new DataView(tag.buffer);
 ascii(tag,0,'LIST');dv.setUint32(4,12+padded,true);ascii(tag,8,'INFO');ascii(tag,12,'IART');
 dv.setUint32(16,n,true);ascii(tag,20,artist);
 const size=new ArrayBuffer(4);new DataView(size).setUint32(0,blob.size+tag.length-8,true);
 return new Blob([blob.slice(0,4),size,blob.slice(8),tag],{type:blob.type});
}

function render(opts,format,emit,sr=44100){const e=makeEngine(opts,sr),adaptive=!!opts.masterpiece&&!opts.stem,probe=peakProbe(),firAudit=opts.psyGenesis?.enabled&&opts.psyGenesis?.peakAudit===true&&typeof globalThis.NikoPeakAudit==='function'?globalThis.NikoPeakAudit():null;let gain=1,target=null,source=e,initialLufs=null;if(adaptive){const analysis=makeEngine(opts,sr),lm=loudnessMeter(sr);let last=-1;for(let i=0;i<analysis.total;i+=8192){const [l,r]=analysis.block(Math.min(8192,analysis.total-i),true);for(let j=0;j<l.length;j++)lm.add(l[j],r[j]);let p=Math.floor(40*(i+l.length)/analysis.total);if(p!==last){last=p;emit({type:'progress',value:p,phase:'Analyse du mix'})}}initialLufs=lm.value();target=masterTarget(opts,e.fam);if(Number.isFinite(initialLufs))gain=10**(clamp(target-initialLufs,-6,6)/20);source=lookahead(e,sr,gain,10**((firAudit?-2:-1.5)/20));}const chunks=[],size=format==='mp3'?1152:4096,hi=format==='wav24',bits=hi?24:16,dither=rng(e.q.seed^0x39e2a41f);const meter=loudnessMeter(sr);let enc=null,peak=0,sum=0,mono=0,dc=0,clips=0,nonfinite=0,frames=0;
if(format==='mp3'){if(typeof lamejs==='undefined')importScripts('https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js');enc=new lamejs.Mp3Encoder(2,sr,320)}else chunks.push(header(e.total,sr,bits));let last=-1;
for(let i=0;i<e.total;i+=size){let [l,r]=source.block(Math.min(size,e.total-i),true),n=l.length,bytes=bits/8,buffer=enc?null:new ArrayBuffer(n*bytes*2),view=buffer?new DataView(buffer):null,il=enc?new Int16Array(n):null,ir=enc?new Int16Array(n):null;
for(let j=0;j<n;j++){let a=l[j],b=r[j];if(!Number.isFinite(a)||!Number.isFinite(b)){nonfinite++;a=0;b=0}probe.add(a,b);if(firAudit)firAudit.add(a,b);meter.add(a,b);peak=Math.max(peak,Math.abs(a),Math.abs(b));sum+=a*a+b*b;mono+=((a+b)*.5)**2;dc+=a+b;if(Math.abs(a)>=.99999||Math.abs(b)>=.99999)clips++;frames++;
if(enc){il[j]=Math.round(a*32767);ir[j]=Math.round(b*32767)}else for(let c=0;c<2;c++){let x=c?b:a,m=hi?8388607:32767,integer=clamp(Math.round(x*m+(dither()-dither())*.5),-m,m),offset=(j*2+c)*bytes;if(hi){view.setUint8(offset,integer&255);view.setUint8(offset+1,(integer>>8)&255);view.setUint8(offset+2,(integer>>16)&255)}else view.setInt16(offset,integer,true)}}
if(enc){let b=enc.encodeBuffer(il,ir);if(b.length)chunks.push(new Uint8Array(b))}else chunks.push(buffer);
let p=Math.floor((adaptive?40:0)+(adaptive?60:100)*(i+n)/e.total);if(p!==last){last=p;emit({type:'progress',value:Math.min(99,p),phase:enc?'Encodage MP3':'Rendu WAV'})}}
if(enc){let b=enc.flush();if(b.length)chunks.push(new Uint8Array(b))}const db=x=>20*Math.log10(Math.max(1e-12,x)),rms=Math.sqrt(sum/(frames*2));probe.add(0,0);probe.add(0,0);const quality={lufsEstimate:meter.value(),targetLufs:target,initialLufs,adaptiveGainDb:db(gain),limiterReductionDb:adaptive?source.reduction():0,interSampleEstimateDbfs:db(probe.value()),firPeakEstimateDbfs:firAudit?db(firAudit.finish()):null,stem:opts.stem||null,samplePeakDbfs:db(peak),rmsDbfs:db(rms),crestDb:db(peak)-db(rms),monoLossDb:db(Math.sqrt(mono/frames))-db(rms),dc:dc/(frames*2),clippedFrames:clips,nonfinite,seconds:frames/sr,sampleRate:sr,bitDepth:enc?null:bits};emit({type:'quality',quality});if(nonfinite||clips||(!opts.stem&&peak<.0001))throw Error('Rendu technique rejeté : signal invalide, écrêté ou silencieux');return new Blob(chunks,{type:enc?'audio/mpeg':'audio/wav'})}

// Technical candidate screening, not an artistic or mastering certification.
// Short full-form previews with identical controls; only the seed changes.

// Evaluate the actual full-duration sequencer events without sample rendering.
function phraseAudit(events,bars){
 const signatures=Array.from({length:Math.ceil(bars/4)},()=>[]);
 for(const n of events[3]){const i=Math.floor(n.tick/7680);if(i<signatures.length)signatures[i].push([Math.round(n.tick%7680/120),n.note]);}
 const active=signatures.filter(x=>x.length>=3).map(x=>{x.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);return x.map(([t,n])=>t+':'+(n-x[0][1])).join(',')});
 let run=0,maxRun=0,last=null;for(const x of active){run=x===last?run+1:1;maxRun=Math.max(maxRun,run);last=x;}
 const diversity=new Set(active).size/Math.max(1,active.length);
 return {activePhrases:active.length,maxRun,diversity,score:active.length<3?65:100*(.55*Math.min(1,diversity*3)+.45*Math.max(0,1-(maxRun-1)/8))};
}
function judgeArrangement(opts){
 const e=makeEngine({...opts,masterpiece:true,captureMidi:true},12000),p=e.q,events=e.collectMidi(),bars=Array.from({length:p.bars},()=>({hits:0,drums:0,melody:0,notes:[]}));
 for(let t=0;t<events.length;t++)for(const n of events[t]){const i=Math.min(p.bars-1,Math.floor(n.tick/1920)),b=bars[i];b.hits++;if(t===0)b.drums++;if(t>=1&&t<=4){b.melody++;b.notes.push(t+':'+Math.round(n.tick%1920/30)+':'+n.note);}}
 const sections=p.sections.map(sec=>{const b=bars.slice(sec.start,sec.end),avg=k=>b.reduce((v,x)=>v+x[k],0)/Math.max(1,b.length),unique=new Set(b.map(x=>x.notes.join(','))).size;return {name:sec.name,bars:b.length,hits:avg('hits'),drums:avg('drums'),melody:avg('melody'),variety:unique/Math.max(1,b.length)}});
 const pick=n=>sections.find(s=>s.name===n),drop=pick('Drop II')||pick('Drop I'),br=pick('Break'),intro=pick('Intro'),build=pick('Build'),d1=pick('Drop I'),outro=pick('Outro');
 const contrast=drop&&br?clamp((drop.drums-br.drums)/Math.max(1,drop.drums),0,1):.5;
 const buildup=build&&intro?clamp((build.hits-intro.hits)/Math.max(1,build.hits),0,1):.5;
 const ms=sections.filter(s=>s.melody>0),variety=ms.reduce((a,b)=>a+Math.min(1,b.variety*4),0)/Math.max(1,ms.length);
 let repeat=0,maxRepeat=0,previous=null;for(const b of bars){const sig=b.notes.join(',');if(sig&&sig===previous)repeat++;else repeat=1;previous=sig;maxRepeat=Math.max(maxRepeat,repeat);}
 const development=drop&&d1?clamp(Math.abs(drop.melody-d1.melody)/Math.max(1,drop.melody,d1.melody)*3+.4,0,1):.5;
 const outroContrast=outro&&drop?clamp((drop.melody-outro.melody)/Math.max(1,drop.melody),0,1):.5;
 const score=100*(.25*contrast+.18*buildup+.20*variety+.15*development+.12*outroContrast+.10*Math.max(0,1-(maxRepeat-1)/8));
 const phrases=phraseAudit(events,p.bars);return {score:.8*score+.2*phrases.score,bars:p.bars,contrast,buildup,variety,development,outroContrast,maxRepeat,sections,phrases};
}

// Perceptual proxy: broad spectral ratios, crest and mono. No trained model or hearing test.
const MASTER_X_BANDS=[35,180,550,2300,5500];
function masterXEQ(sr,correction){
 if(!correction||!['sub','mud','presence'].some(k=>Number.isFinite(correction[k])&&correction[k]<0))return null;
 const gain=k=>10**(clamp(Number(correction[k])||0,-3,0)/20)-1;
 const gs=gain('sub'),gm=gain('mud'),gp=gain('presence');
 const a=MASTER_X_BANDS.map(hz=>1-Math.exp(-tau*Math.min(hz,sr*.4)/sr));
 const z=new Float64Array(5);
 return x=>{for(let i=0;i<5;i++)z[i]+=(x-z[i])*a[i];return x+gs*z[0]+gm*(z[2]-z[1])+gp*(z[4]-z[3]);};
}
function masterXSpectrum(sr){
 const N=2048,re=new Float64Array(N),im=new Float64Array(N),window=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(tau*i/N));
 const bands=new Float64Array(6);let n=0,frames=0,peak=0,power=0,mono=0,invalid=0,clipped=0,fast=0,slow=0,flux=0;
 const af=1-Math.exp(-1/(sr*.005)),as=1-Math.exp(-1/(sr*.08));
 function fft(){im.fill(0);singularityFFT(re,im);for(let i=1;i<N/2;i++){const hz=i*sr/N;let k=0;while(k<MASTER_X_BANDS.length&&hz>=MASTER_X_BANDS[k])k++;bands[k]+=re[i]*re[i]+im[i]*im[i];}n=0;}
 return {add(l,r){if(!Number.isFinite(l)||!Number.isFinite(r)){invalid++;return;}const x=(l+r)*.5,p=(l*l+r*r)*.5,pk=Math.max(Math.abs(l),Math.abs(r));frames++;peak=Math.max(peak,pk);if(pk>=.99999)clipped++;power+=p;mono+=x*x;fast+=(p-fast)*af;slow+=(p-slow)*as;flux+=Math.max(0,fast-slow);re[n]=x*window[n];if(++n===N)fft();},value(){const total=bands.reduce((a,b)=>a+b,0),db=x=>10*Math.log10(Math.max(1e-20,x));return {bands:Array.from(bands,x=>x/Math.max(1e-20,total)),rmsDb:db(power/Math.max(1,frames)),crestDb:db(peak*peak)-db(power/Math.max(1,frames)),monoDb:db(mono/Math.max(1e-20,power)),transientRatio:flux/Math.max(1e-20,power),valid:!invalid&&!clipped&&peak>.001&&total>0};}};
}
function masterXScore(s){
 // Penalize only strong excess in selected broad bands. Ratios are heuristic,
 // not genre reference matching or a perceptual fatigue measurement.
 const [sub,,mud,,presence]=s.bands;
 return Math.max(0,sub-.18)*120+Math.max(0,mud-.30)*100+Math.max(0,presence-.19)*130;
}
function masterXProposal(s,strength){
 const [sub,,mud,,presence]=s.bands;
 return {sub:-clamp((sub-.18)*16,0,3)*strength,mud:-clamp((mud-.30)*14,0,3)*strength,presence:-clamp((presence-.19)*18,0,3)*strength};
}
function masterXSearch(opts,emit=()=>{}){
 const sr=16000,seconds=12,probe={...opts,seconds,exactDuration:true,stem:null,masterXCorrection:null};
 function assess(correction){const e=makeEngine({...probe,masterXCorrection:correction},sr),m=masterXSpectrum(sr);for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true);for(let j=0;j<l.length;j++)m.add(l[j],r[j]);}return m.value();}
 emit({type:'progress',value:0,phase:'MASTER X · analyse FFT'});
 const baseline=assess(null);if(!baseline.valid)throw Error('MASTER X : signal de référence invalide');
 const trials=[{strength:0,correction:null,signal:baseline,penalty:masterXScore(baseline)}];
 for(const strength of [.5,1]){const correction=masterXProposal(baseline,strength);if(!Object.values(correction).some(x=>x<-.001))continue;emit({type:'progress',value:strength===.5?33:66,phase:'MASTER X · comparaison des corrections'});const signal=assess(correction);trials.push({strength,correction,signal,penalty:masterXScore(signal)});}
 const safe=t=>t.signal.valid&&t.signal.crestDb>=baseline.crestDb-.6&&t.signal.crestDb<=baseline.crestDb+2&&t.signal.monoDb>=baseline.monoDb-.25&&t.signal.rmsDb>=baseline.rmsDb-1.6&&t.signal.transientRatio>=baseline.transientRatio*.85;
 const candidate=trials.filter(safe).sort((a,b)=>a.penalty-b.penalty||a.strength-b.strength)[0];
 const best=candidate&&candidate.penalty<trials[0].penalty-.35?candidate:trials[0];
 return {version:1,seconds,sampleRate:sr,selectedStrength:best.strength,correction:best.correction,trials};
}

function screenCandidate(opts,sr=12000){
 const e=makeEngine({...opts,seconds:24,masterpiece:true},sr),size=4096,alpha=1-Math.exp(-tau*140/sr);
 let peak=0,sum=0,mono=0,low=0,lowSum=0,count=0,invalid=0,clips=0,windows=[],ws=0,wn=0;
 for(let i=0;i<e.total;i+=size){const [l,r]=e.block(Math.min(size,e.total-i),true);for(let j=0;j<l.length;j++){
  const a=l[j],b=r[j];if(!Number.isFinite(a)||!Number.isFinite(b)){invalid++;continue}
  const m=(a+b)*.5,p=Math.max(Math.abs(a),Math.abs(b)),power=(a*a+b*b)*.5;
  peak=Math.max(peak,p);if(p>=.99999)clips++;sum+=power;mono+=m*m;low+=alpha*(m-low);lowSum+=low*low;count++;ws+=power;wn++;
  if(wn>=sr/4){windows.push(Math.sqrt(ws/wn));ws=0;wn=0}
 }}
 const db=x=>20*Math.log10(Math.max(1e-12,x)),rms=Math.sqrt(sum/Math.max(1,count)),crest=db(peak)-db(rms),monoLoss=db(Math.sqrt(mono/Math.max(1,count)))-db(rms),bassRatio=lowSum/Math.max(1e-12,mono),quiet=windows.filter(v=>v<.005).length/Math.max(1,windows.length);
 const sorted=windows.slice().sort((a,b)=>a-b),contrast=db(sorted[Math.floor((sorted.length-1)*.8)]||0)-db(sorted[Math.floor((sorted.length-1)*.2)]||0);
 const outside=(x,lo,hi)=>Math.max(0,lo-x,x-hi);
 const penalty=outside(db(rms),-25,-9)*2+outside(crest,5,19)*2+outside(monoLoss,-2,0)*5+outside(bassRatio,.08,.8)*45+quiet*35+outside(contrast,4,30)*.5;
 const structure=themeQuality(e.theme),technical=Math.max(0,100-penalty),valid=!invalid&&!clips&&peak>.01&&count===e.total;
 return {seed:e.q.seed,score:valid?.72*technical+.28*structure.score:-1,technicalScore:technical,structureScore:structure.score,valid,peakDbfs:db(peak),rmsDbfs:db(rms),crestDb:crest,monoLossDb:monoLoss,bassRatio,quiet,contrast,seconds:count/sr};
}
// Closed-loop mix search. The 24 s full-form proxy is intentionally bounded
// and is not a measurement of every section of the exported long track.
function adaptiveMixSearch(opts,emit=()=>{},tools={analyze:analyzeMix,screen:screenCandidate}){
 const probeOpts={...opts,seconds:24,exactDuration:true,stem:null,mixCorrection:null};
 emit({type:'progress',value:0,phase:'SINGULARITY X · analyse des sept bus'});
 const analysis=tools.analyze(probeOpts,()=>{},8000);
 const baseline=tools.screen(probeOpts,12000);
 const trials=[{strength:0,correction:null,signal:baseline}];
 for(const strength of [.5,1]){
  const correction=Object.fromEntries(MIX_CHANNELS.map(name=>{
   const row=analysis.correction[name];
   return [name,{gainDb:clamp(row.gainDb*strength,-4,3),lowDb:clamp(row.lowDb*strength,-3,0)}];
  }));
  emit({type:'progress',value:strength===.5?33:66,phase:'SINGULARITY X · comparaison des mix'});
  trials.push({strength,correction,signal:tools.screen({...probeOpts,mixCorrection:correction},12000)});
 }
 // Prefer the unchanged mix unless improvement clears a conservative margin.
 // These are proxy measurements, not LUFS certification or perceptual listening.
 const safe=t=>t.signal.valid&&Number.isFinite(t.signal.technicalScore)&&
  (!baseline.valid||(t.signal.monoLossDb>=baseline.monoLossDb-.35&&
    t.signal.crestDb>=baseline.crestDb-1&&t.signal.crestDb<=baseline.crestDb+3&&
    t.signal.quiet<=baseline.quiet+.03));
 const eligible=trials.filter(safe).sort((a,b)=>b.signal.technicalScore-a.signal.technicalScore||a.strength-b.strength);
 const candidate=eligible[0];
 const best=candidate&&(!baseline.valid||candidate.signal.technicalScore>=baseline.technicalScore+.5)?candidate:trials[0];
 if(!best.signal.valid)throw Error('SINGULARITY X : aucun mix techniquement valide.');
 const summary=s=>Object.fromEntries(['valid','technicalScore','crestDb','monoLossDb','bassRatio','quiet','peakDbfs','rmsDbfs'].map(k=>[k,s[k]]));
 return {version:1,proxySeconds:24,selectedStrength:best.strength,correction:best.correction,
  conflictEstimate:analysis.conflict,busAnalysis:analysis.rows,
  trials:trials.map(t=>({strength:t.strength,...summary(t.signal)}))};
}
function selectCandidate(opts,emit=()=>{}){
 const n=[4,8,12].includes(Number(opts.candidates))?Number(opts.candidates):4,base=(Number(opts.seed)>>>0)||1,random=rng(base^0xa3f8d219),seen=new Set(),results=[];
 for(let i=0;i<n;i++){let seed=i===0?base:(Math.floor(random()*4294967296)>>>0)||1;while(seen.has(seed))seed=(seed+1)>>>0||1;seen.add(seed);
  const c=screenCandidate({...opts,seed}),arr=judgeArrangement({...opts,seed});c.arrangementScore=arr.score;c.arrangement=arr;c.score=c.valid?.45*c.technicalScore+.20*c.structureScore+.35*arr.score:-1;results.push(c);emit({type:'candidate',index:i+1,total:n,candidate:c});
 }
 results.sort((a,b)=>b.score-a.score);if(!results[0]?.valid)throw Error('Aucun candidat techniquement valide');const best=results[0];emit({type:'selection',best,results});return {best,results};
}

// Short-form audition only: identical seed/genre/settings, compressed timeline, no full-track adaptive master.
function timelinePreview(opts,sr=22050,emit=()=>{}){
 const e=makeEngine({...opts,masterpiece:true,stem:null},sr),q=e.q,barSamples=sr*240/q.bpm,drop=q.sections.find(x=>x.name==='Drop II')||q.sections.find(x=>x.name==='Drop I')||q.sections[Math.floor(q.sections.length/2)],first=Math.max(0,Math.round(drop.start*barSamples)-sr*8),last=Math.min(e.total,first+sr*24),frames=last-first,chunks=[header(frames,sr,16)];let progress=-1;
 for(let i=0;i<last;i+=4096){const [l,r]=e.block(Math.min(4096,last-i),true),from=Math.max(0,first-i),pct=Math.floor(100*(i+l.length)/last);if(pct!==progress){progress=pct;emit({type:'progress',value:pct,phase:'Préécoute timeline originale'});}if(from>=l.length)continue;const a=new ArrayBuffer((l.length-from)*4),v=new DataView(a);
 for(let j=from;j<l.length;j++){const pos=i+j-first,fade=Math.min(1,pos/(sr*.015),(frames-pos)/(sr*.035));v.setInt16((j-from)*4,Math.round(clamp(l[j]*fade,-1,1)*32767),true);v.setInt16((j-from)*4+2,Math.round(clamp(r[j]*fade,-1,1)*32767),true);}chunks.push(a);}
 return new Blob(chunks,{type:'audio/wav'});
}
function candidatePreview(opts,sr=22050){const e=makeEngine({...opts,seconds:24,masterpiece:true,stem:null},sr),chunks=[header(e.total,sr,16)];for(let i=0;i<e.total;i+=4096){const [l,r]=e.block(Math.min(4096,e.total-i),true),a=new ArrayBuffer(l.length*4),v=new DataView(a);for(let j=0;j<l.length;j++){v.setInt16(j*4,Math.round(clamp(l[j],-1,1)*32767),true);v.setInt16(j*4+2,Math.round(clamp(r[j],-1,1)*32767),true);}chunks.push(a);}return new Blob(chunks,{type:'audio/wav'});}
// Audition a real excerpt of the requested arrangement, not a compressed song.
// Full adaptive mastering is deliberately deferred until explicit approval.
// Select a conservative texture using short renders of the actual composition.
function psyBeautySearch(opts,emit=()=>{}){
 // Short, separately arranged audition; not a claim about the full 420s master.
 const sr=16000,base=opts.psyBeauty||{},seconds=Math.min(24,Math.max(10,Number(opts.seconds)||24));
 const profiles=[{richness:65,motion:60,depth:55},{richness:88,motion:85,depth:78},{richness:95,motion:95,depth:90}];
 const roles=['acid','lead','pads'],indices=[3,4,5];
 const auditionPlan=plan({...opts,seconds,exactDuration:true});
 function measure(beauty){
  const stats={},sections=new Set();let tick=0;
  const probe=(buses,bar,section)=>{
   if((tick++&3)!==0)return;
   const name=Number.isInteger(section)?auditionPlan.sections[section]?.name:typeof section==='string'?section:section?.name;
   if(!name||name==='Intro'||name==='Outro')return;
   sections.add(name);
   for(let j=0;j<3;j++){
    const b=buses[indices[j]],l=b.l,r=b.r,m=(l+r)*.5,d=(l-r)*.5,key=name+' / '+roles[j];
    const a=stats[key]||(stats[key]={n:0,mid:0,side:0,power:0,peak:0,rough:0,prev:0});
    a.n++;a.mid+=m*m;a.side+=d*d;a.power+=(l*l+r*r)*.5;a.peak=Math.max(a.peak,Math.abs(l),Math.abs(r));a.rough+=(m-a.prev)**2;a.prev=m;
   }
  };
  const e=makeEngine({...opts,seconds,exactDuration:true,stem:'premaster',psyBeauty:beauty,busProbe:probe},sr);
  for(let i=0;i<e.total;i+=4096)e.block(Math.min(4096,e.total-i),true);
  const metrics={};
  for(const [key,a] of Object.entries(stats))metrics[key]={rms:Math.sqrt(a.power/Math.max(1,a.n)),peak:a.peak,side:a.side/(a.mid+a.side+1e-12),rough:a.rough/(a.mid+1e-12)};
  return {sections:[...sections],metrics};
 }
 const dry=measure({...base,enabled:false});
 const active=Object.keys(dry.metrics).filter(k=>dry.metrics[k].rms>1e-5);
 const results=profiles.map((p,i)=>{
  emit({type:'progress',value:Math.round(i/3*100),phase:'MASTERPIECE X · audition multipistes'});
  const settings={...base,...p,masterpiece:true,enabled:true,search:false};
  const m=measure(settings);let total=0;
  for(const k of active){
   const ref=dry.metrics[k],v=m.metrics[k]||{rms:0,side:0,rough:0,peak:0};
   const level=Math.abs(20*Math.log10((v.rms+1e-9)/(ref.rms+1e-9)));
   const target=k.endsWith('pads')?.16:k.endsWith('lead')?.10:.06;
   total+=2-Math.abs(v.side-target)*2-Math.max(0,level-1)*.7-Math.max(0,v.rough-ref.rough*1.25)*8-Math.max(0,v.peak-.90)*10;
  }
  return {settings,metrics:m,score:active.length?total/active.length:0};
 });
 results.sort((a,b)=>b.score-a.score);return {settings:results[0].settings,results,reference:dry,activeWindows:active,auditionSeconds:seconds};
}
function approvalPreview(opts,sr=22050,emit=()=>{}){
 const e=makeEngine(opts,sr),q=e.q,barSamples=sr*240/q.bpm;
 const compare=!!(opts.padLoop?.level>0), windows=compare?patchWindows(opts.padLoop.placement,q,sr,e.total):null;
 const section=q.sections.find(x=>x.name==='Groove')||q.sections.find(x=>x.name==='Drop I')||q.sections[0];
 const targeted=windows?.[0], window=Math.round(12*sr);
 const first=targeted?targeted.first:Math.min(Math.max(0,e.total-window),Math.max(0,Math.round(section.start*barSamples)));
 const last=Math.min(e.total,targeted?.last??e.total,first+window),frames=last-first;
 function excerpt(engine,begin,end,phase){
   const chunks=[header(frames,sr,16)];let prev=-1;
   for(let i=0;i<last;i+=4096){const [l,r]=engine.block(Math.min(4096,last-i),true),from=Math.max(0,first-i),pct=Math.floor(begin+(end-begin)*(i+l.length)/last);
     if(pct!==prev){prev=pct;emit({type:'progress',value:pct,phase});}if(from>=l.length)continue;
     const a=new ArrayBuffer((l.length-from)*4),v=new DataView(a);
     for(let j=from;j<l.length;j++){const pos=i+j-first,fade=Math.max(0,Math.min(1,pos/(sr*.015),(frames-pos-1)/(sr*.035)));v.setInt16((j-from)*4,Math.round(clamp(l[j]*fade,-1,1)*32767),true);v.setInt16((j-from)*4+2,Math.round(clamp(r[j]*fade,-1,1)*32767),true);}chunks.push(a);}
   return new Blob(chunks,{type:'audio/wav'});
 }
 const blob=excerpt(e,0,compare?50:100,compare?'Préécoute B avec le PAD':'Préécoute avant validation');
 const dryBlob=compare?excerpt(makeEngine({...opts,padLoop:null},sr),50,100,'Préécoute A sans le PAD'):null;
 return {blob,dryBlob,seconds:frames/sr,section:targeted?.name??section.name,offset:first/sr};
}

self.onmessage=e=>{try{let m=e.data;if(m.type==='approvalPreview'){let opts=m.opts,score=null,beautyReport=null;if(opts.psyBeauty?.enabled&&opts.psyBeauty?.masterpiece&&opts.psyBeauty?.search){beautyReport=psyBeautySearch(opts,x=>self.postMessage(x));opts={...opts,psyBeauty:beautyReport.settings};}if(m.optimize){const {best}=selectCandidate(opts,x=>{if(x.type!=='selection')self.postMessage(x)});score=best.score;opts={...opts,seed:best.seed,masterpiece:true,mixCorrection:best.seed===opts.seed?opts.mixCorrection:null};}let dna=null;if(opts.elite?.enabled){const selected=resolveSonicDNA(opts,plan(opts).seed);dna={version:1,genome:selected.g,metrics:{brightness:selected.m.brightness,persistence:selected.m.persistence,score:selected.m.score}};opts={...opts,elite:{...opts.elite,genome:dna.genome}};}let mixReport=null;if(opts.adaptiveMix===true){mixReport=adaptiveMixSearch(opts,x=>self.postMessage(x));opts={...opts,mixCorrection:mixReport.correction};}let masterXReport=null;if(opts.masterX===true){masterXReport=masterXSearch(opts,x=>self.postMessage(x));opts={...opts,masterXCorrection:masterXReport.correction};}const p=approvalPreview(opts,22050,x=>self.postMessage(x));self.postMessage({type:'approvalPreview',...p,seed:opts.seed,score,mixReport,dna,masterXReport,beautyReport});return;}if(m.type==='styles'){self.postMessage({type:'styles',sampleBanks:SAMPLE_BANK_IDS.filter(loadSampleBank),styles:Object.entries(STYLES).map(([name,p])=>({name,bpm:p[0],recorded:Object.values(recordedKit(name)||{}).map(slot=>slot[0])}))});return}if(m.type==='plan'){self.postMessage({type:'plan',plan:plan(m.opts)});return}if(m.type==='render'){let opts=m.opts;if(m.format==='mixanalyse'){const report=analyzeMix(opts,x=>self.postMessage(x));self.postMessage({type:'mixReport',report});return;}if(m.format==='timeline'){const blob=timelinePreview(opts,22050,x=>self.postMessage(x));self.postMessage({type:'done',blob,format:'wav'});return;}if(m.format==='interpret'){for(let i=0;i<INTERPRETATIONS.length;i++){const interpretation=INTERPRETATIONS[i],o={...opts,interpretation},blob=candidatePreview(o);self.postMessage({type:'interpretPreview',interpretation,seed:opts.seed,blob});}self.postMessage({type:'auditionDone',count:INTERPRETATIONS.length});return;}if(m.format==='audition'){const {results}=selectCandidate(opts,x=>self.postMessage(x));const shortlist=results.filter(c=>c.valid).slice(0,3);for(let i=0;i<shortlist.length;i++){const c=shortlist[i],blob=candidatePreview({...opts,seed:c.seed});self.postMessage({type:'auditionPreview',rank:i+1,candidate:c,blob});}self.postMessage({type:'auditionDone',count:shortlist.length});return;}if(m.optimize){let {best}=selectCandidate(opts,x=>self.postMessage(x));opts={...opts,seed:best.seed,masterpiece:true,mixCorrection:best.seed===opts.seed?opts.mixCorrection:null};self.postMessage({type:'plan',plan:plan(opts)})}let blob=m.format==='mid'?midiFile(opts):render(opts,m.format,x=>self.postMessage(x));self.postMessage({type:'done',blob:m.publicExport&&['wav','wav24','mp3'].includes(m.format)?exportCredit(blob,m.format):blob,format:m.format==='wav24'?'wav':m.format})}}catch(err){self.postMessage({type:'error',message:String(err.message||err)})}};
