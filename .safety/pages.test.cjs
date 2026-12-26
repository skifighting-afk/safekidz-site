const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'), read=f=>fs.readFileSync(path.join(root,f),'utf8');
function check(dir) {
 const result=spawnSync(process.execPath,[path.join(__dirname,'check.cjs'),dir],{encoding:'utf8',cwd:root});
 return result.status===0;
}
test('published pages remain usable',()=>{assert.ok(check(root))});
test('a damaged release must stop',t=>{
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'web-check-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 for(const name of fs.readdirSync(root))if(!name.startsWith('.')&&!['node_modules','assets','media'].includes(name))fs.cpSync(path.join(root,name),path.join(dir,name),{recursive:true,filter:p=>fs.statSync(p).isDirectory()||/\.(js|html|css)$/.test(p)});
 assert.ok(check(dir));
 const fix=read('index.html');
 for(const broken of ['<html></html>',fix+'\n<<<<<<< HEAD\n',fix+'<script>const x = ;</script>']){
   fs.writeFileSync(path.join(dir,'index.html'),broken);
   assert.equal(check(dir),false)
 }
})

require('./ai-hooks.test.cjs');
