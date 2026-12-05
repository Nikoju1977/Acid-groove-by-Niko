// SPDX-License-Identifier: GPL-3.0-only
// Real compiled engine initialization, not mocked DSP and not an audio fidelity test.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const {pathToFileURL}=require("node:url");
const {ids}=require("./render-core.js");
for(const [machine,id] of Object.entries(ids)){
 test(machine+" authentic WASM lifecycle without ROM",async()=>{
  const base=path.join(__dirname,"engines",machine+"_engine");
  const js=fs.readFileSync(base+".js","utf8");
  const bytes=fs.readFileSync(base+".wasm");
  assert.ok(WebAssembly.validate(bytes),"invalid compiled WASM");
  const factoryName="create_"+machine+"_engine";
  const self={location:{href:pathToFileURL(base+".js").href}};
  const factory=vm.runInThisContext("(function(self){"+js+"\nreturn "+factoryName+";})")(self);
  const api=await factory({wasmBinary:new Uint8Array(bytes),noInitialRun:true,noExitRuntime:true});
  for(const name of ["_gmr_create","_gmr_load_rom","_gmr_destroy","_gmr_process","_gmr_is_valid","_gmr_get_samplerate","_malloc","_free"])assert.equal(typeof api[name],"function",name);
  const inst=api._gmr_create(id,44100);
  assert.ok(inst);
  try{
   assert.equal(api._gmr_is_valid(inst),0);
   assert.equal(api._gmr_get_samplerate(inst),0);
   assert.notEqual(api._gmr_process(inst,0,0,128,0,0,0,0,0),0);
  }finally{api._gmr_destroy(inst)}
 });
}
