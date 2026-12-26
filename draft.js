// Optional local model. Only the fixed question goes to the model.
async function draft(lead, model, request = fetch) {
  if (!lead.reply || !model) return lead.reply;
  try {
    const response = await request('http://127.0.0.1:11434/api/generate',{
      method:'POST', headers:{'Content-Type':'application/json'},
      signal:AbortSignal.timeout(15000),
      body:JSON.stringify({model,stream:false,prompt:
        'Rewrite this property enquiry reply in friendly Indian English. Return only one short reply. Keep the same question. Add no promises, dates or prices. '+lead.reply})
    });
    if (response.ok) {
      const answer = (await response.json()).response;
      if (typeof answer==='string' && answer.trim() && answer.length<=300) return answer.trim();
    }
  } catch { /* Offline or model unavailable. Use the original question. */ }
  return lead.reply;
}
module.exports = draft;
