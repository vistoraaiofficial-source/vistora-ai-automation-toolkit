const fs = require('node:fs');
const core = fs.readFileSync('intake.js','utf8').split('if (typeof module')[0];
fs.writeFileSync('demo.html',fs.readFileSync('demo.template.html','utf8').replace('/* CORE */',()=>core));
const samples = ['3 BHK in Kokapet, 1.25 cr, site visit please','2 bhk in Kondapur','Villa in Tellapur under 95 lakh','STOP','Miyapur or Kollur'];
for (const manual of [true,false]) {
  const name = manual ? 'Sample enquiries' : 'Receive verified events';
  const start = manual ? {type:'n8n-nodes-base.manualTrigger',typeVersion:1,parameters:{}} :
    {type:'n8n-nodes-base.webhook',typeVersion:2,webhookId:'07442853-236d-45ad-aba1-e036539e0924',
      parameters:{httpMethod:'POST',path:'vistora-intake',authentication:'headerAuth',responseMode:'lastNode',responseData:'allEntries',options:{}}};
  const jsCode = core + '\nconst inputs = ' + (manual ?
    JSON.stringify(samples.map((text,i)=>({text,id:'demo-'+i}))) :
    '$input.all().map(item=>item.json.body)') +
    ';\nreturn inputs.flatMap(intake).map(json=>({json}));';
  const workflow = {name:'VistoraAI | '+name,active:false,settings:{executionOrder:'v1'},
    nodes:[{...start,name,id:'trigger',position:[0,0]},
      {name:'Qualify',id:'qualify',type:'n8n-nodes-base.code',typeVersion:2,
        position:[290,0],parameters:{mode:'runOnceForAllItems',jsCode}}],
    connections:{[name]:{main:[[{node:'Qualify',type:'main',index:0}]]}}};
  fs.writeFileSync('workflows/'+(manual?'sample':'intake')+'.json',JSON.stringify(workflow,null,2)+'\n');
}
