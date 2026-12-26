# VistoraAI Automation Toolkit

Turn a property enquiry into a structured handoff for a real-estate agent. Runs offline with English-language rules, Indian currency units and a starter list of Hyderabad localities. Includes two n8n workflows and optional local AI drafting.

> “3 BHK in Kokapet, ₹1.25 cr. Can I book a site visit?”

| Budget | Locality | Property | Stage |
| --- | --- | --- | --- |
| ₹1,25,00,000 | Kokapet | 3 BHK | Visit requested |

## Try it in one minute

Extract the ZIP and double-click **demo.html**. A fictional buyer has already asked for a 2 BHK in Kondapur. Type **85 lakh** and press Enter. Then type **site visit please**. Watch the agent handoff update. Try **STOP** and start a new buyer to reset the conversation.

The demo uses no network, account, API key or persistent storage. Every sample button starts a fresh session. No messages are sent or visits booked.

## Developers

Use Node.js 20+ with no npm dependencies. Run these commands from the extracted folder.

~~~sh
node --test
node cli.js
~~~

Enter one message per line. Enter /reset between buyers. Press Ctrl+C to leave. The CLI prints JSON with a proposed reply and a preview.

~~~js
const { qualify } = require('./intake');
const first = qualify('Villa in Tellapur');
const next = qualify('95 lakh', first);
console.log(next.stage, next.budgetINR); // Ready 9500000
~~~

| Stage | Suggested handling |
| --- | --- |
| Collecting | Ask for the missing budget, locality or home type |
| Ready | An agent can check inventory against the three known fields |
| Visit requested | All three fields are present and a visit was mentioned. Check availability manually |
| Review | Read the conversation for ambiguity, a negative statement or an unsupported transaction |
| Stopped | Suppress contact and apply the opt-out in your own system |

Review and Stopped remain in effect until reset. Ready describes completeness only. A buyer's ability to purchase is unknown. The parser supports common BHK formats, villa, studio and plot. Use explicit units like 80L, 90 lakh, 1.2 cr or ₹85,00,000. Unsupported neighbourhoods, typos, mixed languages, complex ranges and negations can be missed or misread. Check results before acting.

## n8n

1. Import workflows/sample.json into n8n and run the manual trigger. Inspect the Qualify node for five fictional results covering the five stages.
2. Separately import workflows/intake.json. Set a Header Auth credential on the webhook, for example a header named X-Vistora-Key with a long random value kept in your credential store. Leave the workflow inactive during setup.
3. Listen for a test event. In PowerShell use the test URL shown by the node and a secret from your environment.

~~~powershell
Invoke-RestMethod -Method Post -Uri $env:VISTORA_TEST_URL -Headers @{'X-Vistora-Key'=$env:VISTORA_KEY} -ContentType 'application/json' -Body '{"id":"trial-1","text":"3 BHK Kokapet 1.25 cr site visit"}'
~~~

Expect a result with budgetINR 12500000 and stage Visit requested. The webhook also accepts forwarded WhatsApp Cloud API envelopes with entry[].changes[].value.messages[] text events. Other events are ignored. Duplicate message IDs are skipped within one envelope. Keep each input between 1 and 4096 characters. Only use fictional data while testing.

**Integration boundary** — This is an internal endpoint for a trusted upstream service. It does not implement Meta's public webhook verification, signature validation or outbound messaging. Before connecting a live number, use a verified adapter, authenticate requests over HTTPS, limit execution logs, persist deduplication and opt-outs, and isolate state per buyer. Each workflow message is processed independently. To handle multiple turns, call qualify with the previous record in your own stateful service. Use opaque event IDs. The workflow omits the sender and raw message from output but n8n can retain the original input.

## Optional AI preview

With Ollama running locally and a local model already installed, set VISTORA_MODEL to its installed name before starting the CLI.

~~~powershell
$env:VISTORA_MODEL = 'your-installed-model-name'
node cli.js
~~~

Only the standard reply template is passed to the local model. Compare preview against reply and check any changes manually. An unavailable model falls back to the template. The browser and workflows always use the deterministic rules.

## Contributing

Edit the locality list or parsing rules in intake.js and the interface in demo.template.html. Add a fictional regression case in intake.test.js. Run **node build.js** to regenerate demo.html and both workflows, then **node --test**. Commit the generated outputs with the source. CI checks for drift. Tests exercise Code node logic with mock inputs, a minimal DOM and a mock model. Run integrations separately in your own environment.

Please keep credentials, real conversations and customer details out of issues, commits and workflow exports.

[MIT licence](LICENSE)
