const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const pages=["index.html","pickup/index.html","kids-rental/index.html","ski-schools/index.html"];
function read(file){
 const text=fs.readFileSync(path.join(root,file),'utf8');
 assert.ok(!/^(?:<{7}|>{7}) /m.test(text),'unresolved merge '+file);
 return text;
}
for(const file of pages){
 const s=read(file);
 assert.ok(/<title[^>]*>[^<]+<\/title>/i.test(s)&&/<\/html>/i.test(s),file);
 for(const m of s.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
   if (/\bsrc=|\btype=["'](?:application\/ld\+json|application\/json|module|text\/plain)/i.test(m[1])) continue;
   new vm.Script(m[2],{filename:file});
 }
 for(const [,asset] of s.matchAll(/<script\b[^>]*?\bsrc=["']([^"'?#]+)/gi)){
   if (/^(?:https?:|\/\/|data:)/.test(asset))continue;
   const f=asset.startsWith('/')?asset.slice(1):path.join(path.dirname(file),asset);
   new vm.Script(read(f),{filename:f});
 }
}
assert.ok(read('index.html').includes('/pickup/'));
const pickup=read('pickup/index.html');
assert.ok(pickup.includes('/functions/v1/safekidz-pickup')&&pickup.includes('id="mGo"')&&!pickup.includes("action:'prepare'"));
console.log('OK · '+pages.length+' pages and booking entry');
