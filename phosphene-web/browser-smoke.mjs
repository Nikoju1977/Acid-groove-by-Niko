// SPDX-License-Identifier: AGPL-3.0-or-later
// Actual Chromium Web Worker render, not a mock. Run after the WASM build.
import {chromium} from "playwright";
import {createServer} from "node:http";
import {readFile,stat} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
const root=resolve(process.cwd());
const mime={".html":"text/html",".mjs":"text/javascript",".js":"text/javascript",".wasm":"application/wasm",".data":"application/octet-stream"};
const server=createServer(async(req,res)=>{
  try{
    const path=resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));
    if(!path.startsWith(root+sep))throw Error("path");
    let file=path;
    if((await stat(file)).isDirectory())file=resolve(file,"index.html");
    res.writeHead(200,{"Content-Type":mime[extname(file)]||"application/octet-stream"});
    res.end(await readFile(file));
  }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
let browser;
try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:360,height:800}});
  const failures=[];
  page.on("pageerror",e=>failures.push(e.message));
  await page.goto("http://127.0.0.1:"+server.address().port+"/phosphene-web/");
  const result=await page.evaluate(()=>new Promise((resolve,reject)=>{
    const worker=new Worker("./worker.mjs",{type:"module"});
    const timer=setTimeout(()=>{worker.terminate();reject(Error("Browser render timeout"));},600000);
    const stop=(fn,v)=>{clearTimeout(timer);worker.terminate();fn(v);};
    worker.onerror=e=>stop(reject,Error(e.message||"worker error"));
    worker.onmessage=async({data})=>{
      if(data.type==="error")stop(reject,Error(data.message));
      if(data.type==="done"){
        try{
          const ctx=new AudioContext();
          const audio=await ctx.decodeAudioData(data.wav.slice(0));
          const result={duration:audio.duration,channels:audio.numberOfChannels,rate:audio.sampleRate};
          await ctx.close();
          stop(resolve,result);
        }catch(e){stop(reject,e);}
      }
    };
    worker.postMessage({style:"Full-On",seconds:10,seed:2026,bpm:145,rate:44100});
  }));
  if(Math.abs(result.duration-10)>0.01||result.channels!==2||failures.length)throw Error(JSON.stringify({result,failures}));
  console.log("REAL CHROMIUM PHOSPHENE AUDIO: PASS",result);
}finally{await browser?.close();await new Promise(r=>server.close(r));}
