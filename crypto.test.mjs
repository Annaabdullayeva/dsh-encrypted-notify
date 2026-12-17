import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomBytes, webcrypto } from 'node:crypto'
import { runInNewContext } from 'node:vm'
import { encrypt, renderHtml, isLanUrl, keyId, DEFAULT_TEMPLATE } from './crypto.mjs'

const key = randomBytes(32)
const onlineAt = '2026-01-15 12:34:56 UTC+08:00'
const login = { type: 'login', timestamp: Date.now(), url: 'http://192.168.1.9:3080/?token=example_test-only', template: DEFAULT_TEMPLATE, onlineAt }
function offline(key) {
  const html = renderHtml(key)
  const script = html.match(/<script>([\s\S]+?)<\/script>/)[1]
  assert.ok(html.includes(`script-src 'sha256-${createHash('sha256').update(script).digest('base64')}'`))
  assert.ok(!/<(?:link|img|iframe)|\bsrc=|fetch\(|XMLHttpRequest|localStorage|sessionStorage/i.test(html))
  // Exercise the embedded Web Crypto routine itself without a DOM or network.
  const { decode, messageText } = runInNewContext(script.slice(0,script.lastIndexOf('(function reader'))+'\n;({decode: t=>decrypt(t,_k), messageText})', {
    URL, atob, btoa, crypto: webcrypto, TextEncoder, TextDecoder,
  })
  return Object.assign(decode, { messageText })
}

test('offline file has no direct key, login or dynamic code execution', () => {
  const html = renderHtml(key)
  assert.notEqual(html,renderHtml(key))
  for(const sensitive of [key.toString('hex'),key.toString('base64'),key.toString('base64url'),login.url,'example_test-only','eval(','unsafe-eval']) assert.ok(!html.includes(sensitive))
  assert.doesNotMatch(html,/令牌已隐藏|剪贴板|发送时间：|打开 DSH|复制完整登录链接|••••••|innerHTML|window.location/)
  assert.ok(html.includes('result.textContent = messageText(data)'))
})

test('AES-GCM: Node to standalone Web Crypto, exact header and distinct IVs', async () => {
  const read = offline(key)
  const first = encrypt(key,login), second = encrypt(key,login)
  assert.match(keyId(key), /^[a-f0-9]{12}$/)
  assert.ok(first.startsWith('DSH1.'+keyId(key)+'.'))
  assert.notEqual(first.split('.')[2].slice(0,16),second.split('.')[2].slice(0,16))
  assert.equal(JSON.stringify(await read(first)),JSON.stringify(login))
  assert.equal((await read(' '+second+'\n')).url,login.url)
  assert.ok(!first.includes('example_test-only'))
})

const custom = '测试<img src="x">：{online_at}\r\nURL={login_url}'

test('only the full message or test code is shown; no implicit time or extra field', async () => {
  const read = offline(key)
  const show = async payload => read.messageText(await read(encrypt(key,payload)))
  assert.equal(await show(login), `dsh已上线，上线时间：${onlineAt}，链接：${login.url}。`)
  assert.equal(await show({...login, template:'{login_url}'}), login.url)
  assert.equal(await show({...login,template:custom}), `测试<img src="x">：${onlineAt}\nURL=${login.url}`)
  assert.equal(await show({...login,type:'test',code:'000123'}), '000123')
  assert.throws(()=>encrypt(key,{type:'login',timestamp:login.timestamp,url:login.url}),/模板/)
})

test('login template and valid fixed-offset time arrive together, never in a test payload', async () => {
  const payload = { ...login, template: DEFAULT_TEMPLATE, onlineAt }
  assert.throws(() => encrypt(key, { ...payload, onlineAt: undefined }), /上线时间/)
  assert.throws(() => encrypt(key, { ...payload, template: undefined }), /模板/)
  for (const at of ['2026-02-30 00:00:00 UTC+08:00', '2026-01-15 24:00:00 UTC+08:00', '2026-01-15 12:34:56 UTC+08:00\n', '2026-01-15 12:34:56 UTC+24:00', '2026-01-15 12:34:56 UTC-04:60']) {
    assert.throws(() => encrypt(key, { ...payload, onlineAt: at }), /上线时间/)
  }
  const read = offline(key)
  for (const offset of ['+00:00', '+05:45', '-03:30', '+14:00']) {
    const at = `2026-01-15 12:34:56 UTC${offset}`
    assert.equal((await read(encrypt(key, { ...payload, onlineAt: at }))).onlineAt, at)
  }
  const decoded = await read(encrypt(key, { ...payload, type: 'test', code: '000123' }))
  assert.equal(decoded.template, undefined)
  assert.equal(decoded.onlineAt, undefined)
})

test('test notification carries only six digits, no URL', async () => {
  const read = offline(key)
  const payload = {...login, type:'test', code:'001234'}
  const out = await read(encrypt(key,payload))
  assert.equal(out.code,'001234')
  assert.equal(out.url,undefined)
  assert.match((await read(encrypt(key,{type:'test',timestamp:Date.now()}))).code,/^\d{6}$/)
  assert.throws(()=>encrypt(key,{...payload,code:'1'}))
})

test('wrong key, substituted key ID, tag, IV, malformed or modified ciphertext rejected', async () => {
  const read = offline(key), msg=encrypt(key,login), other=randomBytes(32)
  const [v,id,body] = msg.split('.')
  await assert.rejects(offline(other)(msg))
  for(const x of ['DSH2.'+id+'.'+body,v+'.'+keyId(other)+'.'+body,msg+'=',msg.slice(0,-4),msg+'!',login.url]) await assert.rejects(read(x))
  for(const i of [0,15,-1]) {
    const bytes=Buffer.from(body,'base64url')
    bytes[i<0?bytes.length+i:i]^=1
    await assert.rejects(read(v+'.'+id+'.'+bytes.toString('base64url')))
  }
  assert.throws(()=>encrypt(Buffer.alloc(31),login))
  assert.throws(()=>renderHtml('not a buffer'))
})

test('only canonical RFC1918 IPv4 HTTP(S) login URLs with exactly one token', () => {
  for(const addr of ['10.1.2.3','172.16.0.1','172.31.255.254','192.168.0.1']) {
    const root='https://'+addr+':8443/dsh/'
    assert.equal(isLanUrl(root),true)
    assert.throws(()=>encrypt(key,{...login,url:root}))
    assert.ok(encrypt(key,{...login,url:root+'?token=TEST_abc-123'}))
  }
  for(const url of ['https://127.0.0.1','http://[::1]','https://172.32.0.1','http://172.15.1.1','http://169.254.1.1','http://8.8.8.8','http://10.1','http://012.0.0.1','http://10.0.0.1.example','http://user:pwd@10.1.2.3','http://10.1.2.3@host','ftp://10.1.2.3','http://10.1.2.3#x','http://10.1.2.3?foo=1','http://10.1.2.3/?token=','http://10.1.2.3/?token=a&token=b','http://10.1.2.3/?token=a#','http://10.1.2.3:99999','http://10.1.2.3\\@host']) {
    assert.equal(isLanUrl(url),false,url)
    assert.throws(()=>encrypt(key,{...login,url}))
  }
})
