'use strict';
// Print a path only after main, branch and checkout agree. Never reset or reuse a folder.
const cp = require('node:child_process'), fs = require('node:fs'), path = require('node:path');
const {randomBytes} = require('node:crypto');
const repo = 'safekidz-site';
const root = path.resolve(__dirname,'..');
const git = (...args) => cp.execFileSync('git',args,{
  cwd:root, encoding:'utf8', windowsHide:true, timeout:120000, maxBuffer:8388608,
  stdio:['ignore','pipe','pipe'], env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'Never'}
}).replace(/\r?\n$/,'');
const validate = ok => { if (!ok) throw Error('저장소 또는 main이 변경됐습니다. 작업을 중지하고 최신 버전을 확인하세요.'); };
function isOrigin(url,name) {
  return ['inssa-site','safekidz-site'].includes(name) &&
    ['https://github.com/','git@github.com:','ssh://git@github.com/'].some(prefix =>
      ['','.git','/','.git/'].some(suffix => url === prefix+'skifighting-afk/'+name+suffix));
}
function create(area, ops) {
  if (!['site','booking','content'].includes(area)) throw Error('Choose site | booking | content');
  const {run, name, baseDir, tag, reserve, windows} = ops;
  validate(/^[a-z0-9]{8,24}$/.test(tag));
  const branch='change/'+area+'-'+tag;
  const dir=path.join(path.dirname(baseDir),(name==='inssa-site'?'is-':'sk-')+tag);
  const origin=() => {
    validate(isOrigin(run('remote','get-url','--all','origin'),name));
    validate(isOrigin(run('remote','get-url','--push','--all','origin'),name));
  };
  const tip=() => {
    origin();
    const match=/^([0-9a-f]{40}|[0-9a-f]{64})\trefs\/heads\/main$/.exec(run('ls-remote','--exit-code','origin','refs/heads/main'));
    validate(match && !/^0+$/.test(match[1]));
    return match[1];
  };
  const base=tip();
  run('fetch','--no-write-fetch-head','--no-tags','--no-recurse-submodules','origin',base);
  validate(run('rev-parse','--verify',base+'^{commit}')===base);
  if (windows) {
    const paths=run('ls-tree','-r','-z','--name-only',base).split('\0');
    if (dir.length>218 || paths.some(p=>dir.length+1+p.length>248))
      throw Error('작업 경로가 너무 깁니다. 더 짧은 경로에서 다시 시작하세요.');
  }
  validate(tip()===base);
  reserve(dir); // mkdir without recursive fails on any pre-existing directory, even an empty one.
  try {
    run('worktree','add','-b',branch,dir,base);
    validate(run('-C',dir,'rev-parse','HEAD')===base);
    validate(run('-C',dir,'branch','--show-current')===branch);
    validate(tip()===base);
    return dir;
  } catch {
    throw Error('새 작업을 중지했습니다. 기존 폴더는 보존했습니다. 새 경로를 확인하세요. '+dir);
  }
}
module.exports={create,isOrigin};
if (require.main===module) {
  try {
    validate(fs.realpathSync(root)===fs.realpathSync(process.cwd()));
    validate(fs.realpathSync(git('rev-parse','--show-toplevel'))===fs.realpathSync(root));
    console.log(create(process.argv[2],{run:git, name:repo, baseDir:root, tag:randomBytes(6).toString('hex'),
      reserve:d=>fs.mkdirSync(d), windows:process.platform==='win32'}));
  } catch (e) {
    console.error(e.code || e.cmd ? '작업 폴더를 만들 수 없습니다. 경로와 origin을 확인하세요.' : e.message);
    process.exitCode=1;
  }
}
