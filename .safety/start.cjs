// One new worktree per request. Never reset the user's current checkout.
const {execFileSync}=require('node:child_process'),p=require('node:path');
const run=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','inherit']}).trim();
const area=process.argv[2],allowed=['site','booking','content'];
if(!allowed.includes(area))throw Error('Choose '+allowed.join(' | '));
const label=area+'-'+Date.now().toString(36)+'-'+process.pid;
const dir=p.join(p.dirname(run('rev-parse','--show-toplevel')),p.basename(run('rev-parse','--show-toplevel'))+'-'+label);
run('fetch','origin','refs/heads/main');
run('worktree','add','-b','change/'+label,dir,'FETCH_HEAD');
console.log(dir);
