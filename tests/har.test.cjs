// node tests/har.test.cjs
const assert = require('node:assert'), { mask } = require('../assets/mask.js'), { cleanHar } = require('../assets/har.js');
const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.c2lnbmF0dXJl', secrets = ['cookie-1', 'cookie-2', 'bear-3', 'csrf-4', 'query-5', 'form-6', 'body-7', 'resp-8', 'ws-9', 'ref-10', 'frag-11', jwt];
const har = JSON.stringify({ log: { version: '1.2', entries: [{
  _initiator: { url: `https://a.test/x#id_token=frag-11` }, _webSocketMessages: [{ data: '{"password":"ws-9-long"}' }],
  request: { method: 'POST', url: 'https://a.test/cb?access_token=query-5&page=2&author=ann', headers: [{ name: 'cookie', value: 'a=cookie-1' }, { name: 'Authorization', value: 'Bearer bear-3' }, { name: 'X-CSRF-Token', value: 'csrf-4' }, { name: ':authority', value: 'a.test' }, { name: 'Referer', value: 'https://a.test/?code=ref-10&q=shoes' }],
    cookies: [{ name: 'a', value: 'cookie-1' }], queryString: [{ name: 'access_token', value: 'query-5' }, { name: 'page', value: '2' }], postData: { text: 'user=ann&password=form-6', params: [{ name: 'password', value: 'form-6' }] } },
  response: { status: 500, headers: [{ name: 'Set-Cookie', value: 'b=cookie-2' }], cookies: [{ name: 'b', value: 'cookie-2' }], content: { text: `{"apiKey":"body-7-long","t":"${jwt}","msg":"cart is full","api_secret":"resp-8-long"}` } },
}, { request: { url: 'https://a.test/img', headers: [] }, response: { content: { encoding: 'base64', text: Buffer.from('resp-8').toString('base64') } } }] } });
for (const drop of [true, false]) {
  const { text, stats, requests } = cleanHar(har, drop, mask), out = JSON.parse(text);
  for (const s of secrets) assert.ok(!text.includes(s), `${s} is still there, dropBodies=${drop}`);
  assert.ok(!text.includes(Buffer.from('resp-8').toString('base64')));
  assert.equal(requests, 2); assert.equal(stats.cookies, 2);
  const url = out.log.entries[0].request.url;
  assert.equal(url, 'https://a.test/cb?access_token=REMOVED&page=2&author=ann'); // useful parts stay
  assert.equal(out.log.entries[0].request.headers[3].value, 'a.test');
  assert.equal(out.log.entries[0].response.status, 500);
  assert.equal(text.includes('cart is full'), !drop);
}
for (const bad of ['', '{}', '[]', 'null', '{"log":{}}']) assert.throws(() => cleanHar(bad, true, mask));
console.log('har: ok');
