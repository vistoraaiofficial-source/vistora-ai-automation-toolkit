// Shared by the browser demo, CLI and n8n Code nodes. No external imports.
const areas = ['Kondapur','Gachibowli','Kokapet','Madhapur','Tellapur',
  'Miyapur','Narsingi','Kollur','Financial District','HITEC City','Manikonda'];

function qualify(text, previous = {}) {
  if (typeof text !== 'string' || !text.trim() || text.length > 4096)
    throw new Error('Expected a message of 1–4096 characters');
  if (/\b(stop|unsubscribe|opt out|do not contact|don.t contact)\b/i.test(text)
      || previous.stage === 'Stopped')
    return {stage:'Stopped', reply:null};

  const lead = {...previous};
  const amounts = [...text.matchAll(/(?<![\d.])(\d+(?:\.\d+)?)\s*(crores?|cr|lakhs?|lacs?|l)\b/gi)];
  const rupees = [...text.matchAll(/(?:₹|INR\b|Rs\.?)\s*(\d[\d,]{4,})\b/gi)];
  const places = areas.filter(a => new RegExp('\\b'+a+'\\b','i').test(text));
  const homes = [...text.matchAll(/\b([1-9])\s*bhk\b|\b(villa|plot|studio)\b/gi)];
  const money = [
    ...amounts.map(m=>Math.round(Number(m[1]) * (/^c/i.test(m[2]) ? 1e7 : 1e5))),
    ...rupees.map(m=>Number(m[1].replaceAll(',','')))
  ];
  const review = money.length > 1 || places.length > 1 || homes.length > 1 ||
    money.some(v=>!Number.isSafeInteger(v)||v<=0) ||
    /\b(no|not|never|avoid|except|cancel|rent|rental|sell|don't|dont|nahi|mat)\b|\d\s*(?:-|–|to)\s*\d/i.test(text) ||
    previous.stage === 'Review';
  if (review) return {...lead,stage:'Review',reply:null};
  if (money.length) lead.budgetINR = money[0];
  if (places.length) lead.area = places[0];
  if (homes.length) lead.home = homes[0][1] ? homes[0][1]+' BHK' : homes[0][2].toLowerCase();
  if (/\b(?:site visit|visit the property|schedule a visit|book a visit|viewing)\b/i.test(text))
    lead.visit = true;
  const question = !lead.budgetINR ? 'What budget do you have in mind, in lakhs or crores?' :
    !lead.area ? 'Which locality are you looking at?' :
    !lead.home ? 'What are you looking for, e.g. 2 BHK, villa or plot?' : null;
  lead.stage = question ? 'Collecting' : lead.visit ? 'Visit requested' : 'Ready';
  lead.reply = question || (lead.visit ? 'Thanks! What day and time would suit you for a visit?' :
    'Thanks for the details. Would you like to arrange a site visit?');
  return lead;
}

// Process only text messages. Never echo phone numbers into the result.
function intake(payload) {
  const events = typeof payload?.text === 'string' ? [payload] :
    (payload?.entry || []).flatMap(e=>e.changes || [])
      .flatMap(c=>c.value?.messages || []).filter(m=>m.type==='text')
      .map(m=>({id:m.id,text:m.text?.body}));
  const seen = new Set();
  return events.filter(e=>{
    if (typeof e.text !== 'string' || !e.text.trim() || e.text.length>4096) return false;
    if (e.id && seen.has(e.id)) return false;
    if (e.id) seen.add(e.id);
    return true;
  }).map(e=>({id:typeof e.id==='string'?e.id:null,...qualify(e.text)}));
}
if (typeof module !== 'undefined') module.exports = {qualify,intake,areas};
