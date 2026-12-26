'use strict';
const cp=require('node:child_process'), path=require('node:path'), fs=require('node:fs');
const {createHash}=require('node:crypto');
const {isOrigin}=require('./start.cjs');
const repo='safekidz-site';
const root=path.resolve(__dirname,'..');
const digests={
  'inssa-site':'1bfbbdebb511f68fa689a9bbb038e8fb9ab41770940c1fcac45f67ed92e6dcf9',
  'safekidz-site':'d3e338033271e49720ce0d16f0d7c6c11fc6edd66317d5b0f5a791e4ce0d4600'
};
const failed={decision:'block',reason:'사이트 기본 검사를 완료하지 못했습니다. 본인이 수정한 파일과 .safety/check.cjs를 확인하세요. 다른 사람의 수정은 되돌리지 마세요.'};
function check(dir,name) {
  const file=path.join(dir,'.safety','check.cjs');
  if (fs.realpathSync(file)!==file || !fs.lstatSync(file).isFile()) return false;
  const digest=createHash('sha256').update(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')).digest('hex');
  if (digests[name]!==digest) return false;
  // No shell, writable filesystem permission, environment secrets or copied app output.
  const result=cp.spawnSync(process.execPath,['--permission','--allow-fs-read='+dir,'--no-warnings',file,dir],{
    cwd:dir, windowsHide:true, timeout:15000, stdio:'ignore', env:{SITE_CHECK_ACTIVE:'1'}
  });
  return result.status===0 && !result.error;
}
function evaluate(input,env) {
  if (!input || env.active || input.stop_hook_active || !['Stop','UserPromptSubmit'].includes(input.hook_event_name)) return {};
  if (!env.identity(input.cwd)) return {};
  if (input.hook_event_name==='UserPromptSubmit') {
    return {hookSpecificOutput:{hookEventName:'UserPromptSubmit',additionalContext:
      '코드를 수정하는 새 작업이면 저장소 루트에서 node .safety/start.cjs site 를 실행하고 출력된 전용 작업 폴더만 사용하세요. 예약은 booking, 콘텐츠는 content를 선택하세요. 같은 작업을 이어가면 기존 작업 브랜치를 유지하세요. 다른 사람의 변경은 보존하고 최신 main과 합친 버전을 검사하세요.'}};
  }
  try { return env.changed() && !env.check() ? failed : {}; }
  catch { return failed; }
}
function run(input,read) {
  const real=fs.realpathSync(root);
  return evaluate(input,{
    active:process.env.SITE_CHECK_ACTIVE==='1',
    identity:cwd=>typeof cwd==='string' && path.isAbsolute(cwd) && fs.realpathSync(cwd)===fs.realpathSync(process.cwd()) &&
      fs.realpathSync(read('rev-parse','--show-toplevel'))===real &&
      isOrigin(read('remote','get-url','--all','origin'),repo) && isOrigin(read('remote','get-url','--push','--all','origin'),repo),
    changed:()=>read('status','--porcelain=v1','--untracked-files=normal','--ignore-submodules=all','-z')!=='',
    check:()=>check(real,repo)
  });
}
module.exports={evaluate,run,check,digests};
