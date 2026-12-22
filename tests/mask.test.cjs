// node tests/mask.test.cjs
const assert = require('node:assert'), { mask, restore } = require('../assets/mask.js');
const k = 'sk_' + 'live_51NxYzQ9aBcDeFgH9K2a';
const both = mask(`A=${k}\nB=${k}\nC=sk_` + 'test_1234567890abcdef');
assert.equal(both.text, 'A={{STRIPE_KEY_1}}\nB={{STRIPE_KEY_1}}\nC={{STRIPE_KEY_2}}'); // same value, same name
assert.equal(mask('postgres://admin:p9xK7vQ2@db:5432/app').text, 'postgres://admin:{{PASSWORD_1}}@db:5432/app');
assert.equal(mask('PASSWORD="two words"').text, 'PASSWORD="{{SECRET_1}}"');
assert.equal(mask('{"apiKey": "abc123def"}').text, '{"apiKey": "{{SECRET_1}}"}');
assert.equal(mask('Authorization: Bearer abcdefghijklmnop1234').text, 'Authorization: Bearer {{BEARER_TOKEN_1}}');
assert.equal(mask('-----BEGIN RSA PRIVATE KEY-----\nabc\n-----END RSA PRIVATE KEY-----').text, '{{PRIVATE_KEY_1}}');
for (const ok of ['max_tokens=4096', 'token=process.env.TOKEN', 'apiKey: ${API_KEY}', 'PORT=4000', 'https://example.com/a:b', '', 'api_key={{STRIPE_KEY_1}}']) assert.equal(mask(ok).text, ok);
assert.ok(!mask(`{{STRIPE_KEY_1}} ${k}`).text.endsWith('{{STRIPE_KEY_1}}')); // never reuse a name already in the text
const src = `x ${k} y postgres://a:p$&w0rd@h`; const m = mask(src);
assert.ok(!m.text.includes(k) && !m.text.includes('p$&w0rd')); assert.equal(restore(m.text, m.names), src);
console.log('mask: ok');
