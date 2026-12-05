import {build} from "esbuild";import {readFile,writeFile,mkdir} from "node:fs/promises";
const result=await build({entryPoints:["archive-app.mjs"],bundle:true,platform:"browser",format:"iife",write:false,legalComments:"inline"});
const js=result.outputFiles[0].text.replace(/<\/script/gi,"<\\/script");
await mkdir("dist",{recursive:true});await writeFile("dist/niko-importateur.html",(await readFile("archive-template.html","utf8")).replace("<!-- BUNDLE -->",()=>"<script>"+js+"</script>"));
