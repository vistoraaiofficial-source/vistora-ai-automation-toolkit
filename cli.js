const {qualify} = require('./intake');
const lines = require('node:readline').createInterface({input:process.stdin});
let lead = {};
async function run() {
for await (const line of lines) {
  if (line === '/reset') { lead = {}; continue; }
  if (!line.trim()) continue;
  try {
    lead = qualify(line,lead);
    const preview = await require("./draft")(lead,process.env.VISTORA_MODEL);
    console.log(JSON.stringify({...lead,preview}));
  } catch (error) { console.error(error.message); process.exitCode=1; }
}
}
run();
