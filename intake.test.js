const test = require('node:test');
const assert = require('node:assert/strict');
const {qualify,intake} = require('./intake');
const draft = require('./draft');

for (const [text,value] of [['1.25 crore',12500000],['₹85,00,000',8500000],['90L',9000000],['Rs 7000000',7000000],['70 lac',7000000]]) {
  test(text,()=>assert.equal(qualify(text).budgetINR,value));
}
test('progressive intake and corrections',()=>{
  const a = qualify('3bhk in Kokapet');
  assert.equal(a.stage,'Collecting');
  const b = qualify('85 lakh',a);
  assert.equal(b.stage,'Ready');
  const c = qualify('2 bhk, site visit please',b);
  assert.equal(c.stage,'Visit requested');
  assert.equal(c.home,'2 BHK');
  assert.equal(c.area,'Kokapet');
  assert.equal(a.budgetINR,undefined);
});
test('stop clears details and stays stopped',()=>{
  const s=qualify('STOP',qualify('3bhk Kokapet 1 crore'));
  assert.deepEqual(qualify('site visit',s),{stage:'Stopped',reply:null});
});
for(const text of ['no site visit','1-2 crore','Kokapet or Kondapur','2bhk or 3bhk','rent']) {
  test('review '+text,()=>assert.equal(qualify(text).stage,'Review'));
}
test('limits and missing area',()=>{
  for(const x of ['',null,'x'.repeat(4097)])assert.throws(()=>qualify(x));
  assert.equal(qualify('2bhk Pune 1cr').stage,'Collecting');
});
const msg={id:'m1',type:'text',from:'fictional',text:{body:'Kokapet villa 1cr'}};
const batch={entry:[{changes:[{value:{messages:[msg,msg,{type:'image'}]}}]},
  {changes:[{value:{messages:[{...msg,id:'m2'}]}}]}]};
test('batch handling',()=>{
  assert.deepEqual(intake(batch).map(x=>x.id),['m1','m2']);
  assert.ok(!JSON.stringify(intake(batch)).includes('fictional'));
  assert.deepEqual(intake({entry:[{changes:[{value:{statuses:[]}}]}]}),[]);
});
for(const file of ['sample','intake']){
  test('execute '+file+' Code node',()=>{
    const flow=require('./workflows/'+file+'.json');
    assert.equal(flow.active,false);
    const fn=new Function('$input',flow.nodes[1].parameters.jsCode);
    const stages=fn({all:()=>[{json:{body:batch}}]}).map(x=>x.json.stage);
    assert.deepEqual(stages,file==='sample'?['Visit requested','Collecting','Ready','Stopped','Review']:['Ready','Ready']);
  });
}
test('model gets only a fixed prompt and falls back on failure',async()=>{
  const lead=qualify('private name 2bhk');
  let body;
  const answer=await draft(lead,'local',async (_,req)=>{
    body=req.body;
    return {ok:true,json:async()=>({response:'Budget?'})};
  });
  assert.equal(answer,'Budget?');
  assert.ok(!body.includes('private name'));
  assert.equal(await draft(lead,'local',()=>{throw Error()}),lead.reply);
  assert.equal(await draft(qualify('STOP'),'local'),null);
});
test('offline demo controls with a minimal DOM',()=>{
  const el=()=>({children:[],append(x){this.children.push(x)},replaceChildren(){this.children=[]},
    firstChild:{},lastChild:{}});
  const nodes={};
  const get=s=>nodes[s]??=el();
  const source=require('node:fs').readFileSync('demo.html','utf8').split('<script>')[1].split('</script>')[0];
  require('node:vm').runInNewContext(source,{document:{querySelector:get,createElement:el}});
  assert.equal(get('h2').textContent,'Collecting');
  get('input').value='85 lakh';
  get('form').onsubmit({preventDefault(){}});
  assert.equal(get('h2').textContent,'Ready');
  assert.deepEqual(get('#samples').children.map(b=>{b.onclick();return get('h2').textContent}),
    ['Visit requested','Collecting','Review','Stopped']);
  get('#reset').onclick();
  assert.equal(get('h2').textContent,'Waiting for buyer');
});
