// Run from the repository root after tools/data_build.py.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = ['lang', 'chk'].map(name => fs.readFileSync('src/lang/el/'+name+'.js', 'utf8')).join('\n');
const {CHK, BANK} = vm.runInNewContext(source+'\n;({CHK,BANK})');
const data = JSON.parse(fs.readFileSync('content/el/data.json', 'utf8'));
const pool = BANK.build(data);
const forms = new Set();
let tested = 0;
for (const topic of Object.keys(pool)) {
  for (const exercise of BANK.all(topic)) {
    const item = BANK.item(exercise, topic);
    for (const pattern of item.alt) {
      for (const answer of CHK.expand(pattern, 800, true)) {
        for (const match of answer.matchAll(/(?<!\p{L})(σ?τη)(ν?) (\p{L}+)/giu)) {
          const [, stem, nu, word] = match;
          const needsNu = /^(?:[αεηιουωάέήίόύώκπτξψ]|μπ|ντ|γκ)/iu.test(word);
          assert.equal(Boolean(nu), needsNu, answer);
          assert.equal(CHK.check(item, answer).v, 'ok', answer);
          const wrong = answer.slice(0, match.index)+stem+(nu?'':'ν')+' '+word+answer.slice(match.index+match[0].length);
          const result = CHK.check(item, wrong);
          assert.equal(result.v, 'bad', wrong);
          assert.equal(result.kind, 'article', wrong);
          forms.add(stem.toLowerCase()+nu);
          tested++;
        }
      }
    }
  }
}
assert.deepEqual(forms, new Set(['τη','την','στη','στην']));
console.log(tested+' article pairs checked');
