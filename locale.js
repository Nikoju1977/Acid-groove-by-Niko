/* SPDX-License-Identifier: MIT */
'use strict';
(() => {
  const localKey='niko-acid-groove-language-v1', codes=['fr','en','es','de'], attrs=['aria-label','placeholder','title'];
  const skip='script,style,code,[data-no-translate],#sampleName,#pads span,.track-label';
  const compact=s=>String(s).trim().replace(/\s+/gu,' ');
  const dictionary=new Map(), patterns=[];
  for(const row of (globalThis.NikoLocaleData||'').trim().split('\n')){
    const [key,...other]=row.split('|');
    if(!key||other.length!==3)continue;
    const source=compact(key), map={fr:source,en:other[0],es:other[1],de:other[2]};
    dictionary.set(source,map);
    const parts=source.split(/(\{[a-zA-Z]+\})/), args=[];
    if(parts.length>1){
      let specificity=0;
      const pattern=parts.map(part=>{
        if(part.startsWith('{')){args.push(part.slice(1,-1));return '(.+?)';}
        specificity+=part.length;return part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      }).join('');
      patterns.push({map,args,specificity,re:new RegExp('^'+pattern+'$','u')});
    }
  }
  patterns.sort((a,b)=>b.specificity-a.specificity);
  let current='fr';
  try{const saved=localStorage.getItem(localKey); if(codes.includes(saved))current=saved;}catch{}
  const format=(msg,vars)=>msg.replace(/\{([a-zA-Z]+)\}/g,(tag,k)=>Object.hasOwn(vars,k)?String(vars[k]):tag);
  function t(value,vars,depth=0){
    const text=String(value??''), source=compact(text), entry=dictionary.get(source);
    if(vars)return format((entry?.[current]??text),vars);
    if(current==='fr'||!source)return text;
    if(entry)return entry[current];
    if(depth>2)return text;
    for(const {re,args,map} of patterns){
      const match=re.exec(source);if(!match)continue;
      const vals=Object.fromEntries(args.map((key,i)=>{
        let value=match[i+1];
        if(key==='size')value=value.replace(/\bMo\b/g,'MB').replace(/\bko\b/g,'kB');
        return [key,['phase','error','section','placement','size'].includes(key)?t(value,undefined,depth+1):value];
      }));
      return format(map[current],vals);
    }
    return text;
  }
  const sources=new WeakMap(), attrSources=new WeakMap();
  function applyText(node){
    const parent=node.parentElement;
    if(!parent||parent.closest(skip))return;
    const existing=sources.get(node), currentValue=node.nodeValue, source=existing?.shown===currentValue?existing.source:currentValue;
    if(!source.trim())return;
    const label=source.trim(), translated=t(label);
    if(!existing&&translated===label&&current!=='fr')return;
    if(parent.tagName==='OPTION'&&!parent.hasAttribute('value')&&translated!==label)parent.value=label;
    const shown=source.replace(label,()=>translated);
    sources.set(node,{source,shown});
    if(currentValue!==shown)node.nodeValue=shown;
  }
  function applyAttr(el,key){
    const value=el.getAttribute(key);if(!value||el.closest('script,style,[data-no-translate]'))return;
    const record=attrSources.get(el)||{}, before=record[key], source=before?.shown===value?before.source:value, shown=t(source);
    record[key]={source,shown};attrSources.set(el,record);
    if(shown!==value)el.setAttribute(key,shown);
  }
  function walk(node){
    if(node.nodeType===3){applyText(node);return;}
    if(node.nodeType!==1||node.closest('script,style,[data-no-translate]'))return;
    for(const attr of attrs)applyAttr(node,attr);
    // Filter static CSS/JS and never re-interpret names brought in by the user.
    const tree=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
    while(tree.nextNode())applyText(tree.currentNode);
    for(const el of node.querySelectorAll(attrs.map(x=>'['+x+']').join(',')))for(const attr of attrs)applyAttr(el,attr);
  }
  function activate(code){
    if(!codes.includes(code))return;
    current=code;document.documentElement.lang=code;
    document.querySelectorAll('[data-niko-lang]').forEach(control=>{control.value=code;});
    walk(document.body);
  }
  function start(){
    activate(current);
    new MutationObserver(changes=>{
      for(const change of changes){
        if(change.type==='characterData'){applyText(change.target);continue;}
        if(change.type==='attributes'){applyAttr(change.target,change.attributeName);continue;}
        for(const node of change.addedNodes)walk(node);
      }
    }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
    document.querySelectorAll('[data-niko-lang]').forEach(control=>{
      control.addEventListener('change',()=>{
        activate(control.value);try{localStorage.setItem(localKey,current);}catch{}
      });
    });
    window.addEventListener('storage',e=>{if(e.key===localKey)activate(e.newValue||'fr');});
    window.addEventListener('pageshow',()=>{
      try{const code=localStorage.getItem(localKey);if(code!==current)activate(code||'fr');}catch{}
    });
  }
  globalThis.NikoLocale={t, get language(){return current;},number:(n,options)=>new Intl.NumberFormat(current,options).format(n)};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
