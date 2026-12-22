const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const out = path.join(root, 'docs')
fs.mkdirSync(out, {recursive:true})
for (const file of ['studio-demo.html','WFMT-Live.html','preview/quiz-studio.html']) {
  fs.copyFileSync(path.join(root,file),path.join(out,path.basename(file)))
}
