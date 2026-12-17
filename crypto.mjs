import { createCipheriv, createHash, randomBytes, randomInt } from 'node:crypto'

const version = 'DSH1'

export const DEFAULT_TEMPLATE = 'dsh已上线，上线时间：{online_at}，链接：{login_url}。'

// Shared by Node and the standalone reader. Error messages never include input.
export function validateTemplate(value) {
  if (typeof value !== 'string') throw new Error('模板必须是文本（位置 1）。')
  const text = value.replace(/\r\n?/g, '\n')
  const forbidden = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u061c\u200e-\u200f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.exec(text)
  if (forbidden) throw new Error(`模板包含不允许的控制字符或无效字符（位置 ${forbidden.index + 1}）。`)
  const utf8 = new TextEncoder().encode(text)
  if (utf8.length > 600) {
    let length = 0, offset = 0
    for (const char of text) {
      const n = char.codePointAt(0)
      length += n < 0x80 ? 1 : n < 0x800 ? 2 : n < 0x10000 ? 3 : 4
      if (length > 600) throw new Error(`模板最多 600 个 UTF-8 字节（位置 ${offset + 1} 超出）。`)
      offset += char.length
    }
  }
  const seen = new Set()
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '$' && text[i + 1] === '{') throw new Error(`模板不允许使用插值表达式（位置 ${i + 1}）。`)
    if (text[i] === '}') throw new Error(`模板有未配对的右花括号（位置 ${i + 1}）。`)
    if (text[i] !== '{') continue
    const token = ['{online_at}', '{login_url}'].find(candidate => text.startsWith(candidate, i))
    if (!token) throw new Error(`模板有未知、嵌套或不完整的占位符（位置 ${i + 1}）。`)
    if (seen.has(token)) throw new Error(`模板的同一占位符最多出现一次（位置 ${i + 1}）。`)
    seen.add(token)
    i += token.length - 1
  }
  if (!seen.has('{login_url}')) throw new Error(`模板必须包含一次 {login_url}（检查至位置 ${text.length + 1}）。`)
  return text
}

/** Plain text only. The offline reader never interprets message text as HTML. */
export function renderTemplate(template, onlineAt, loginUrl) {
  return validateTemplate(template).replace(/\{online_at\}|\{login_url\}/g, token => token === '{online_at}' ? onlineAt : loginUrl)
}

function validOnlineAt(value) {
  if (typeof value !== 'string' || value.length !== 29 ||
      !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} UTC[+-](?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return false
  const iso = value.slice(0, 19).replace(' ', 'T') + '.000Z'
  const date = new Date(iso)
  return Number.isFinite(date.getTime()) && date.toISOString() === iso
}

function checkKey(key) {
  if (!Buffer.isBuffer(key) || key.length !== 32) throw new TypeError('Expected a 32-byte key')
}

export function keyId(key) {
  checkKey(key)
  return createHash('sha256').update(key).digest('hex').slice(0, 12)
}

// Shared by the sender and the offline reader. Check the spelling as well as
// the parsed address: URL normalizes octal, hex and abbreviated IPv4 forms.
function isLanUrl(value, login = false) {
  if (typeof value !== 'string' || value.length > 2048 || /[\s\\#\x00-\x1f\x7f]/u.test(value)) return false
  const authority = /^https?:\/\/(\d{1,3}(?:\.\d{1,3}){3})(?::([1-9]\d{0,4}))?(?=\/|\?|$)/i.exec(value)
  if (!authority) return false
  try {
    const url = new URL(value)
    if (url.hostname !== authority[1] || url.username || url.password || url.hash) return false
    const [a, b] = url.hostname.split('.').map(Number)
    if (a !== 10 && !(a === 172 && b >= 16 && b <= 31) && !(a === 192 && b === 168)) return false
    if (!value.includes('?')) return !login
    return /^\?token=[A-Za-z0-9_-]+$/.test(url.search)
  } catch { return false }
}
export { isLanUrl }

function validate(data) {
  if (!data || typeof data !== 'object' || !Number.isSafeInteger(data.timestamp) ||
      data.timestamp <= 0 || data.timestamp > 8640000000000000) throw new Error('Invalid timestamp')
  if (data.type === 'test' && typeof data.code === 'string' && /^[0-9]{6}$/.test(data.code)) {
    return { type: 'test', timestamp: data.timestamp, code: data.code }
  }
  if (data.type === 'login' && isLanUrl(data.url, true)) {
    const login = { type: 'login', timestamp: data.timestamp, url: data.url }
    const template = validateTemplate(data.template)
    if (!validOnlineAt(data.onlineAt)) throw new Error('上线时间格式不正确。')
    return { ...login, template, onlineAt: data.onlineAt }
  }
  throw new Error('Invalid notification')
}

export function encrypt(key, payload) {
  checkKey(key)
  if (payload?.type === 'test' && payload.code === undefined) {
    payload = { ...payload, code: String(randomInt(100000, 1000000)) }
  }
  const text = JSON.stringify(validate(payload))
  if (Buffer.byteLength(text) > 1200) throw new Error('Notification too long')
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv, { authTagLength: 16 })
  const header = version + '.' + keyId(key)
  cipher.setAAD(Buffer.from(header))
  return header + '.' + Buffer.concat([iv, cipher.update(text, 'utf8'), cipher.final(), cipher.getAuthTag()]).toString('base64url')
}

// Browser-only code, embedded below with the same validation as the host.
async function decrypt(text, secret) {
  const input = text.trim()
  if (input.length > 1700 || !input.startsWith(version + '.')) throw new Error('Invalid format')
  const body = input.slice(version.length + 1)
  if (!/^[\w-]+$/.test(body)) throw new Error('Invalid encoding')
  const binary = atob(body.replace(/-/g, '+').replace(/_/g, '/'))
  if (binary.length <= 28 || btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_') !== body) {
    throw new Error('Invalid encoding')
  }
  const bytes = s => Uint8Array.from(s, ch => ch.charCodeAt(0))
  const key = await crypto.subtle.importKey('raw', bytes(atob(secret)), 'AES-GCM', false, ['decrypt'])
  const packet = bytes(binary)
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: packet.slice(0, 12), tagLength: 128,
    additionalData: new TextEncoder().encode(version) }, key, packet.slice(12))
  return validate(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plain)))
}

function messageText(data) {
  return data.type === 'test' ? data.code : renderTemplate(data.template, data.onlineAt, data.url)
}

function reader(secret) {
  const $ = id => document.getElementById(id)
  const input = $('input'), result = $('result'), status = $('status')
  let generation = 0
  function clear() {
    generation++
    result.hidden = true
    result.textContent = status.textContent = ''
    $('unlock').disabled = !input.value.trim()
  }
  input.oninput = clear
  $('reset').onclick = () => { input.value = ''; clear(); input.focus() }
  $('unlock').onclick = async () => {
    clear()
    if (!globalThis.crypto?.subtle) {
      status.textContent = '浏览器不支持本地解密，请用系统浏览器打开已下载的文件。'
      return
    }
    const n = generation
    $('unlock').disabled = true
    try {
      const data = await decrypt(input.value, secret)
      if (n !== generation) return
      result.textContent = messageText(data)
      input.value = ''
      result.hidden = false
    } catch {
      if (n === generation) status.textContent = '无法解密。请检查密文是否完整，或确认文件与发送端密钥匹配。'
    } finally { if (n === generation) $('unlock').disabled = !input.value.trim() }
  }
  window.addEventListener('pagehide', () => { input.value = ''; clear() })
  clear()
}

export function renderHtml(key) {
  const id = keyId(key)
  // Cosmetic only: both XOR shares live in this file. Anyone with the file
  // can recover the key, so never serve or log it as a public resource.
  const mask = randomBytes(32)
  const parts = [mask, key.map((x, i) => x ^ mask[i])].map(bytes => Array.from(bytes).reverse())
  const split = `const [_a,_b]=${JSON.stringify(parts)};const _k=btoa(String.fromCharCode(..._a.map((v,i)=>v^_b[i]).reverse()));`
  const code = `'use strict';\nconst version = ${JSON.stringify(version + '.' + id)};\n${split}\n${isLanUrl}\n${validateTemplate}\n${renderTemplate}\n${validOnlineAt}\n${validate}\n${decrypt}\n${messageText}\n(${reader})(_k);`
  const script = code.replace(/^ +/gm, '').replace(/\bsecret\b/g, '_s').replace(/\bgeneration\b/g, '_n')
  const hash = createHash('sha256').update(script).digest('base64')
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>DSH · 离线解密</title><style>
*{box-sizing:border-box}body{margin:0;background:#eff4fa;color:#1b2c45;font:16px/1.6 system-ui,sans-serif}main{max-width:34rem;margin:6vh auto;padding:20px}h1{font-size:1.65rem;margin:6px 0 12px}p{font-size:.9rem;color:#52657d;margin:8px 0 18px}small{font:600 .85rem monospace;color:#23549a}section{padding:18px;background:#fff;border-radius:18px;border:1px solid #d4dfec;margin-bottom:16px}label{display:block;font-weight:600}textarea,button{font:inherit;border-radius:12px}textarea{width:100%;min-height:8rem;resize:vertical;border:1px solid #a8bdd6;padding:12px;margin:10px 0;overflow-wrap:anywhere}button{min-height:46px;padding:8px 18px;border:0;color:white;background:#2358b6;cursor:pointer}button:disabled{opacity:.5;cursor:default}#reset{background:#e7effa;color:#254373;margin-left:8px}#result{overflow-wrap:anywhere;white-space:pre-wrap;user-select:text}#status{color:#904409}#status:empty{display:none}footer{font-size:.87rem;color:#52657d}
</style></head><body><main>
<small>DSH / 密钥 ${id}</small><h1>解密上线通知</h1>
<p>在本机解密，不上传消息。</p>
<section><label for="input">通知密文</label><textarea id="input" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="粘贴完整的 DSH1. 消息"></textarea>
<button id="unlock" disabled>解密</button><button id="reset">清空</button></section>
<p role="status" id="status"></p>
<section id="result" aria-live="polite" hidden></section>
<footer>此文件内含密钥，请勿分享或上传。</footer>
</main><script>${script}</script></body></html>`
}
