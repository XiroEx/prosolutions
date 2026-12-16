const {test, beforeEach} = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const load = Module._load;
let mails = [], warnings = [], entries = new Map(), outage = false, mailFailure = false;
let verification = {success: true, hostname: 'prosolutionlogistics.com', action: 'inquiry'};
let fetchCalls = 0, txTail = Promise.resolve(), discordMessages = [];
Module._load = function(name, ...args) {
  if (name === 'firebase-functions/https') return {onRequest: (...args) => args.at(-1)};
  if (name === 'cors') return () => (req, res, next) => next();
  if (name === 'firebase-functions/logger') return {
    warn: (...line) => warnings.push(line), info() {}, error() {}
  };
  if (name === 'discord.js-light') return {Client: class {
    users={fetch:async()=>({send:async message=>discordMessages.push(message)})};
    async login() {} destroy() {}
  }};
  if (name === 'nodemailer') return {createTransport: () => ({
    async sendMail(mail) {
      if (mailFailure) throw Error('mock SMTP failure');
      mails.push(mail); return {rejected: [], response: 'mock'};
    }, close() {}
  })};
  if (name === 'firebase-admin/firestore') return {getFirestore: () => ({
    collection: () => ({doc: id => id}),
    runTransaction(fn) {
      const result=txTail.then(async()=> {
        if (outage) throw Error('mock outage');
        const writes=new Map();
        const ok=await fn({getAll: async (...refs) => refs.map(ref => ({data: () => entries.get(ref)})),
          set: (ref, entry) => writes.set(ref, entry)});
        for (const [ref,entry] of writes) entries.set(ref,entry);
        return ok;
      });
      txTail=result.catch(()=>{}); return result;
    }
  })};
  return load.call(this, name, ...args);
};
global.fetch = async () => {
  fetchCalls++;
  if (verification instanceof Error) throw verification;
  return {ok: true, json: async () => verification};
};
const {proSolutionsInquiry: inquiry} = require('../lib/handlers/inquiry');
const {sendmail} = require('../lib/handlers/send');
const {contact} = require('../lib/handlers/contact');
const {validName, escapeHtml, reserve, INFO} = require('../lib/utils/formGuard');
const {autoReply} = require('../lib/utils/autoReply');
let sequence = 0;
const fields = () => ({kind: 'quote', name: 'Maria Lopez', email: `test${++sequence}@example.com`,
  company: 'Acme', phone: '5551234', service: 'Warehousing', origin: 'Texas',
  destination: 'NY', timeframe: 'Next week', message: 'Please quote <cargo> & "freight"',
  website: '', openedAt: Date.now() - 5000, turnstileToken: 'mock-token'});
async function invoke(fn, body, extra = {}) {
  const req = {body, method: 'POST', ip: `test-ip-${++sequence}`,
    get: key => key === 'origin' ? 'https://prosolutionlogistics.com' : undefined,
    is: type => type === 'application/json', ...extra};
  const res = {code: 200, headers: {}, set(k,v) {this.headers[k]=v;return this;},
    status(code) {this.code=code;return this;}, json(body) {this.body=body;return this;},
    send(body) {this.body=body;return this;}};
  await fn(req,res); return res;
}
beforeEach(() => {
  mails=[]; warnings=[]; discordMessages=[]; txTail=Promise.resolve(); entries=new Map(); outage=false; mailFailure=false; fetchCalls=0;
  verification={success: true, hostname: 'prosolutionlogistics.com', action: 'inquiry'};
  delete process.env.TURNSTILE_SECRET; delete process.env.SENDMAIL_MODE;
  delete process.env.CONTACT_ALLOWED_RECIPIENTS;
  process.env.PRO_SOLUTIONS_USER='mock-user'; process.env.PRO_SOLUTIONS_PASS='mock-password';
});
test('real-looking names and escaped fixed template', () => {
  for (const name of ['Maria Lopez', "John O'Neil", 'Li Wei', 'Jean-Luc', 'José Álvarez', '李明']) assert.ok(validName(name));
  for (const name of ['MJeWrtkW0O','HcttP8xCQJ','Onhvwwr Sphblhdvu','A','<script>']) assert.ok(!validName(name));
  assert.equal(escapeHtml('<>&"\''), '&lt;&gt;&amp;&quot;&#39;');
  const html=autoReply("John O'Neil", '<warehousing>', '<img onerror="bad">');
  assert.ok(html.includes('John O&#39;Neil')); assert.ok(html.includes('&lt;img'));
  assert.ok(!html.includes('<img onerror')); assert.ok(html.includes('Reliable • On-Time'));
});
test('inquiry preserves live subject, text and auto-reply template', async () => {
  const data=fields(); assert.equal((await invoke(inquiry,data)).code,200);
  assert.equal(mails.length,2); assert.equal(mails[0].to,INFO);
  assert.equal(mails[0].subject,`Pro Solutions inquiry from Maria Lopez (${data.email})`);
  assert.equal(mails[0].text,`Client interested in: Warehousing\n\nCompany: Acme\nPhone: 5551234\nService Needed: Warehousing\nOrigin: Texas\nDestination: NY\nTimeframe: Next week\n\nAdditional Details:\n${data.message}`);
  assert.equal(mails[1].subject,'Thank you for your quote request - Pro Solutions Logistics');
  assert.ok(mails[1].html.includes('&lt;cargo&gt;')); assert.equal(mails[1].from,INFO);
});
test('contact page uses same guard and original contact text', async () => {
  const data={...fields(),kind:'contact'}; await invoke(inquiry,data);
  assert.equal(mails[0].text,`Client interested in: Warehousing\n\n${data.message}`);
  assert.equal(mails[1].subject,'Thank you for contacting Pro Solutions Logistics');
});
test('reject size, method, JSON, honeypot, timestamp, name, email and lengths without mail', async () => {
  const cases=[['size',{}, {rawBody:Buffer.alloc(16385)}], ['method',{}, {method:'GET'}],
    ['json',{}, {is:()=>false}], ['honeypot',{website:'bot'}],
    ['honeypot',{website:undefined}], ['timing',{openedAt:Date.now()}],
    ['timing',{openedAt:Date.now()+10000}], ['timing',{openedAt:'123'}],
    ['timing',{openedAt:Date.now()-86400001}], ['fields',{name:'Onhvwwr Sphblhdvu'}],
    ['fields',{email:'bad@example.com\r\nBcc:a@b.com'}], ['fields',{message:'a'.repeat(4001)}],
    ['fields',{name:'a'.repeat(101)}], ['fields',{company:123}], ['fields',{message:''}]];
  for (const [reason,body,extra] of cases) {
    warnings=[]; const res=await invoke(inquiry,{...fields(),...body},extra);
    assert.ok(res.code>=400,reason); assert.equal(warnings.at(-1)[1].reason,reason);
    assert.ok(warnings.at(-1)[1].ipHash); assert.equal(res.body.ok,false);
  }
  assert.equal(mails.length,0);
});
test('CORS only allows named hosts or localhost, preflight returns no mail', async () => {
  for (const origin of ['https://evil.com','https://prosolutionlogistics.com.evil.com']) {
    assert.equal((await invoke(inquiry,fields(),{get:()=>origin})).code,403);
  }
  for (const origin of ['https://prosolutionlogistics.com','https://www.prosolutionlogistics.com',
    'https://prosolutionlogistics.web.app','https://prosolutionlogistics.firebaseapp.com','http://localhost:5000']) {
    const res=await invoke(inquiry,{}, {method:'OPTIONS',get:()=>origin});
    assert.equal(res.code,204); assert.equal(res.headers['Access-Control-Allow-Origin'],origin);
  }
  assert.equal(mails.length,0);
});
test('Turnstile is required with secret and checks hostname and action', async () => {
  process.env.TURNSTILE_SECRET='mock-secret';
  assert.equal((await invoke(inquiry,{...fields(),turnstileToken:''})).code,400);
  for (const result of [{success:false}, {success:true,hostname:'evil.com',action:'inquiry'},
    {success:true,hostname:'prosolutionlogistics.com',action:'wrong'},new Error('network')]) {
    verification=result; assert.equal((await invoke(inquiry,fields())).code,400);
  }
  assert.equal(mails.length,0); assert.equal(fetchCalls,4);
  verification={success:true,hostname:'prosolutionlogistics.com',action:'inquiry'};
  assert.equal((await invoke(inquiry,fields())).code,200);
});
test('size, trap and timing reject before Turnstile; unset secret warns', async () => {
  process.env.TURNSTILE_SECRET='mock-secret';
  await invoke(inquiry,{...fields(),website:'bot'}); await invoke(inquiry,{...fields(),openedAt:Date.now()});
  assert.equal(fetchCalls,0); delete process.env.TURNSTILE_SECRET;
  await invoke(inquiry,fields()); assert.ok(warnings.some(line=>line[0]==='turnstile_unconfigured'));
});
test('per-IP and recipient limits span legacy and inquiry paths', async () => {
  const data=fields(); await invoke(inquiry,data);
  assert.equal((await invoke(sendmail,{email:data.email.toUpperCase(),alias:INFO})).code,429);
  for (let i=0;i<5;i++) assert.equal((await invoke(sendmail,{email:fields().email,alias:INFO},{ip:'shared'})).code,200);
  assert.equal((await invoke(contact,{send:INFO,message:'hello'},{ip:'shared'})).code,429);
  assert.ok([...entries.keys()].every(key=>!key.includes('@')));
});
test('quota windows expire, concurrent recipient requests reserve once', async () => {
  assert.equal(await reserve('expiry-ip','expiry@example.com'),true);
  for (const entry of entries.values()) entry.until=Date.now()-1;
  assert.equal(await reserve('expiry-ip','expiry@example.com'),true);
  const data=fields();
  const results=await Promise.all([invoke(sendmail,{email:data.email,alias:INFO}),invoke(inquiry,data)]);
  assert.deepEqual(results.map(res=>res.code).sort(),[200,429]);
});
test('Firestore outage uses logged memory fallback and still refuses duplicates', async () => {
  outage=true; const email=fields().email;
  assert.equal((await invoke(sendmail,{email,alias:INFO})).code,200);
  assert.equal((await invoke(sendmail,{email,alias:INFO})).code,429);
  assert.ok(warnings.some(line=>line[0]==='form_rate_limit_memory_fallback'));
});
test('legacy ignores supplied subject, message, HTML and service', async () => {
  assert.equal((await invoke(sendmail,{email:fields().email,alias:INFO,name:'Li Wei',
    subject:'ATTACK',message:'ATTACK',html:'<script>ATTACK</script>',service:'ATTACK'})).code,200);
  assert.equal(mails.length,1); assert.equal(mails[0].subject,'Thank you for contacting Pro Solutions Logistics');
  assert.ok(!JSON.stringify(mails).includes('ATTACK')); assert.ok(mails[0].html.includes('Li Wei'));
});
test('legacy requires exact alias, validates name/email and supports off mode', async () => {
  for (const alias of [undefined,'other@example.com']) assert.equal((await invoke(sendmail,{email:fields().email,alias})).code,400);
  for (const body of [{name:'HcttP8xCQJ'},{email:'invalid'}]) assert.equal((await invoke(sendmail,{email:fields().email,alias:INFO,...body})).code,400);
  process.env.SENDMAIL_MODE='off'; assert.equal((await invoke(sendmail,{email:fields().email,alias:INFO})).code,410);
  assert.equal(mails.length,0);
});
test('shared contact preserves known recipients, alias and Bri CC', async () => {
  for (const body of [{send:INFO,alias:INFO},
    {send:'bri.burkley21@gmail.com',cc:'george8794@gmail.com'}, {send:'george@redbtn.io',from:'noreply@redbtn.io'}]) {
    assert.equal((await invoke(contact,{...body,name:'Maria',email:'m@example.com',message:'hello'})).code,200);
  }
  assert.equal(mails.length,3); assert.equal(mails[1].cc,'george8794@gmail.com');
});
test('contact refuses stranger recipient, alias cross-domain, arbitrary CC, trap and long fields', async () => {
  for (const body of [{send:'stranger@example.com'}, {send:'george@redbtn.io',alias:INFO},
    {send:INFO,alias:'other@prosolutionlogistics.com'}, {send:INFO,cc:'stranger@example.com'},
    {send:INFO,website:'bot'}, {send:INFO,message:'x'.repeat(8001)}, {send:INFO,name:'bad\r\nname'}]) {
    assert.equal((await invoke(contact,body)).code,400);
  }
  assert.equal(mails.length,0);
  process.env.CONTACT_ALLOWED_RECIPIENTS=' custom@example.com ';
  assert.equal((await invoke(contact,{send:'custom@example.com'})).code,200);
  assert.equal((await invoke(contact,{send:INFO})).code,400);
});
test('mail failure logs structured rejection and returns generic failure', async () => {
  mailFailure=true;
  assert.equal((await invoke(inquiry,fields())).code,500);
  assert.equal(warnings.at(-1)[1].reason,'mail_failed');
});

test('missing alias credentials fail closed and Discord fallback stays available', async () => {
  delete process.env.PRO_SOLUTIONS_PASS;
  assert.equal((await invoke(sendmail,{email:fields().email,alias:INFO})).code,500);
  assert.equal(mails.length,0);
  process.env.DISCORD_API_KEY='mock-discord'; process.env.DISCORD_USER_ID='mock-user';
  try {
    assert.equal((await invoke(contact,{name:'Maria',message:'hello'})).code,200);
    assert.equal(discordMessages[0],'name: Maria\nmessage: hello');
  } finally { delete process.env.DISCORD_API_KEY; delete process.env.DISCORD_USER_ID; }
});
test('fallback IP quota and expiry remain enforced without Firestore', async () => {
  outage=true; const ip='fallback-ip';
  for(let i=0;i<5;i++) assert.equal(await reserve(ip),true);
  assert.equal(await reserve(ip),false);
  const now=Date.now;
  try { Date.now=()=>now()+3600001; assert.equal(await reserve(ip),true); }
  finally { Date.now=now; }
});
