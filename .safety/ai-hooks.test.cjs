'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const path=require('node:path'), fs=require('node:fs'), vm=require('node:vm');
const {create,isOrigin}=require('./start.cjs'), hooks=require('./ai-hooks.cjs');
const root=path.resolve(__dirname,'..'), read=f=>fs.readFileSync(path.join(root,f),'utf8');
const template='safekidz-site', site=template.endsWith('-site')?template:'inssa-site';
const origin='https://github.com/skifighting-afk/'+site+'.git';
const before='a'.repeat(40), other='b'.repeat(40);

function fixture(tips=[before,before,before]) {
  const log=[], made=[], result={log,made,tag:'012345abcdef',name:site,baseDir:root,windows:true};
  result.reserve=dir=>made.push(dir);
  result.run=(...args)=>{
    log.push(args);
    switch (args[0]) {
      case 'remote': return result.remote||origin;
      case 'ls-remote': return tips.shift()+'\trefs/heads/main';
      case 'ls-tree': return result.tree||'index.html\0';
      case 'fetch': return '';
      case 'rev-parse': return result.fetched||before;
      case 'worktree': return '';
      case '-C': return args[2]==='rev-parse'?(result.head||before):'change/site-'+result.tag;
      default: throw Error('unexpected git call');
    }
  };
  return result;
}
test('worktree checks the exact origin and binds one immutable main SHA',()=>{
  const f=fixture(), d=create('site',f);
  assert.equal(path.dirname(d),path.dirname(root));
  assert.ok(path.basename(d).length<22);
  assert.deepEqual(f.made,[d]);
  assert.deepEqual(f.log.find(a=>a[0]==='worktree'),['worktree','add','-b','change/site-'+f.tag,d,before]);
  assert.ok(f.log.some(a=>a.includes('--no-write-fetch-head')&&a.at(-1)===before));
  assert.equal(f.log.flat().includes('FETCH_HEAD'),false);
  assert.equal(f.log.filter(a=>a[0]==='ls-remote').length,3);
  assert.equal(f.log.flat().some(a=>['reset','checkout','remove','--force','-B'].includes(a)),false);
});
test('a moving main or wrong worktree stops without resetting anyone',()=>{
  for(const tips of [[before,other],[before,before,other],['0'.repeat(40)],['bad']]){
    const f=fixture(tips.slice());
    assert.throws(()=>create('site',f));
    assert.equal(f.made.length,tips.length===3?1:0);
    assert.equal(f.log.some(a=>a.includes('reset')||a.includes('remove')),false);
  }
  for(const set of [{remote:origin+'.evil'},{fetched:other},{tree:'x'.repeat(245)}]){
    const f=Object.assign(fixture(),set);
    assert.throws(()=>create('site',f));
    assert.deepEqual(f.made,[]);
  }
  const f=fixture();
  f.reserve=()=>{throw Error('already exists')};
  assert.throws(()=>create('site',f));
  assert.ok(!f.log.some(a=>a.includes('worktree')));
  const wrong=fixture(); wrong.head=other;
  assert.throws(()=>create('site',wrong));
  assert.throws(()=>create('../sibling',fixture()));
});
test('only a correctly named site repository is eligible',()=>{
  for (const n of ['inssa-site','safekidz-site']) {
    assert.equal(isOrigin('git@github.com:skifighting-afk/'+n+'.git',n),true);
    assert.equal(isOrigin('https://evil.invalid/skifighting-afk/'+n,n),false);
    assert.equal(isOrigin(origin,n),n===site);
    assert.equal(isOrigin(origin+'\n'+origin,n),false);
  }
});
test('a clean, recursive, foreign or unrecognized event is silent',()=>{
  let count=0;
  const e={identity:()=>true,changed:()=>false,check:()=>{count++;return true}};
  const stop={hook_event_name:'Stop'};
  const ask={hook_event_name:'UserPromptSubmit',prompt:'never echo text'};
  const run=(input,extra)=>hooks.evaluate(input,{...e,...extra});
  assert.deepEqual(run(stop),{});
  assert.deepEqual(run(ask,{identity:()=>false}),{});
  assert.deepEqual(run({hook_event_name:'Other'}),{});
  const prompt=run(ask);
  assert.equal(prompt.hookSpecificOutput.hookEventName,'UserPromptSubmit');
  assert.ok(prompt.hookSpecificOutput.additionalContext.includes('node .safety/start.cjs site'));
  assert.ok(!JSON.stringify(prompt).includes('never echo'));
  e.changed=()=>true;
  assert.deepEqual(run(stop,{active:true}),{});
  assert.deepEqual(run({...stop,stop_hook_active:true}),{});
  assert.deepEqual(run(stop,{identity:()=>false}),{});
  assert.equal(count,0);
  assert.deepEqual(run(stop),{});
  assert.equal(count,1);
  assert.equal(run(stop,{check:()=>false}).decision,'block');
  assert.equal(run(stop,{changed:()=>{throw Error('invalid')}}).decision,'block');
});
test('Claude and Codex guard the current origin before loading a site module',()=>{
  const settings=JSON.parse(read('.claude/settings.json'));
  assert.deepEqual(settings,JSON.parse(read('.codex/hooks.json')));
  for (const event of ['UserPromptSubmit','Stop']) {
    const h=settings.hooks[event][0].hooks[0];
    assert.equal(h.type,'command');
    assert.ok(h.timeout<=45);
    const script=/^node -e "([^"]+)"$/.exec(h.command)[1].replaceAll(['REPO','NAME'].join('_'),site);
    function run(fetch,push=fetch,cwd=root){
      let stdout='',loaded=0;
      const mockFile={readFileSync:()=>JSON.stringify({hook_event_name:event,cwd}),realpathSync:s=>s};
      function requireStub(key){
        if(key==='node:fs')return mockFile;
        if(key==='node:path')return path;
        if(key==='node:child_process')return {execFileSync:(bin,args,opts)=>{
          assert.equal(bin,'git');
          assert.equal(opts.env.GIT_ALLOW_PROTOCOL,'');
          assert.ok(args.includes('--no-optional-locks'));
          if(args.includes('remote'))return args.includes('--push')?push:fetch;
          if(args.includes('rev-parse'))return root;
          assert.fail('unexpected git invocation');
        }};
        assert.equal(key,path.join(root,'.safety','ai-hooks.cjs'));
        loaded++;
        return {run:()=>({ok:true})};
      }
      vm.runInNewContext(script,{require:requireStub,process:{cwd:()=>root,env:{},stdout:{write:x=>stdout=x}}},{timeout:1000});
      return [loaded,JSON.parse(stdout)];
    }
    assert.deepEqual(run(origin),[1,{ok:true}]);
    assert.deepEqual(run(origin+'.evil'),[0,{}]);
    assert.deepEqual(run(origin,origin+'.evil'),[0,{}]);
    assert.deepEqual(run(origin,origin,path.dirname(root)),[0,{}]);
    assert.deepEqual(run(origin.replace(site,site==='inssa-site'?'safekidz-site':'inssa-site')),[0,{}]);
  }
});
test('the installed site checker is the reviewed offline checker',{skip:!template.endsWith('-site')},()=>{
  assert.ok(hooks.check(fs.realpathSync(root),site));
});
