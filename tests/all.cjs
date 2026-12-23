const {spawnSync}=require('node:child_process')
const path=require('node:path')
const root=path.join(__dirname,'..')
const suites=['controls','qa-live','reactions','studio','timed','dock','floating','drafts-ui','unified','media','server','client-server','rounds','live','access-chat','history','cover','load']
function run(...args){
 const r=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit'})
 if(r.error)throw r.error
 return r.status===0
}
if(!run('studio/build.cjs','--server'))process.exit(1)
const failed=suites.filter(name=>!run('tests/'+name+'.cjs'))
console.log('Suites passed: '+(suites.length-failed.length)+'/'+suites.length)
if(failed.length){console.error('Failed:',failed);process.exitCode=1}
