const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const state={t:'1000',eps:'0',w:'28',end:'419',bank:'-1',cur:'-1',tier:'-1'};
const nodes = new Map();
const document={getElementById(id){
  if(!nodes.has(id))nodes.set(id,{value:state[id],options:[],parentNode:{firstChild:{textContent:id}},add(x){this.options.push(x)},addEventListener(_,fn){this.input=fn}});
  return nodes.get(id);
},createElement(){return {click(){}}}};
let csv;
const ctx=vm.createContext({document,Option:class{},URL:{createObjectURL(blob){csv=blob.parts[0];return 'blob:test'},revokeObjectURL(){}},Blob:class{constructor(parts){this.parts=parts}},setTimeout(fn){fn()}});
vm.runInContext(fs.readFileSync('data.js','utf8')+fs.readFileSync('app.js','utf8'),ctx);
const q=document.getElementById;
console.log(q('summary').textContent);
assert.match(q('summary').textContent,/2688 account-days/);
for(const [id,v] of Object.entries({t:'850',eps:'700',w:'7',bank:'1',cur:'0',tier:'0'})){q(id).value=v;q(id).input()}
console.log(q('summary').textContent);
assert.match(q('summary').textContent,/28 account-days/);
q('csv').onclick();
assert.equal(csv.trim().split('\n').length,29);
assert.equal((csv.match(/,(missing|conflict|prior|break),/g)||[]).length,Number(q('summary').textContent.match(/(\d+) exceptions/)[1]));
q('reset').onclick();
assert.match(q('summary').textContent,/2688 account-days/);
assert.match(q('fig').innerHTML,/Close|Exception/);
console.log('Entry script: baseline, six-input combined state, chart, summary, CSV parity and reset passed');
