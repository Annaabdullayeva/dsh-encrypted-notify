import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_TEMPLATE, validateTemplate, renderTemplate } from './crypto.mjs'

const at = '2026-01-15 12:34:56 UTC+08:00'
const url = 'http://192.168.1.9:3080/?token=example_test-only'

test('the approved default and normalized templates render plain, complete text', () => {
  assert.equal(DEFAULT_TEMPLATE, 'dsh已上线，上线时间：{online_at}，链接：{login_url}。')
  assert.equal(renderTemplate(DEFAULT_TEMPLATE, at, url), `dsh已上线，上线时间：${at}，链接：${url}。`)
  const template = '  <b>你好 🦊</b>\r\n{login_url}\r  '
  assert.equal(validateTemplate(template), '  <b>你好 🦊</b>\n{login_url}\n  ')
  assert.equal(renderTemplate(template, at, url), `  <b>你好 🦊</b>\n${url}\n  `)
  assert.equal(renderTemplate('{online_at}{login_url}', '{login_url}', '$&'), '{login_url}$&')
})

test('exactly one login URL and an optional start time; no unknown or nested placeholders', () => {
  assert.equal(validateTemplate('{login_url}'), '{login_url}')
  assert.equal(validateTemplate('{login_url} {online_at}'), '{login_url} {online_at}')
  for (const input of ['', '{online_at}', '{login_url}{login_url}', '{online_at}{login_url}{online_at}',
    '{login_url}{example}', '{login_url}${online_at}', '${login_url}', '{{login_url}}', '{login_url}}',
    '{login_url}{online_at', '{login_url}{ login_url }', '{login_url}{online_{at}}', '{LOGIN_URL}']) {
    assert.throws(() => validateTemplate(input), /位置 \d+/)
  }
  for (const input of [null, 1, {}, ['{login_url}']]) assert.throws(() => validateTemplate(input), /文本/)
  const privateText = 'never repeat this {password}'
  assert.throws(() => validateTemplate(privateText), e => !e.message.includes('never repeat this') && /位置 19/.test(e.message))
})

test('controls, bidi marks, lone surrogates and >600 UTF-8 bytes are rejected', () => {
  for (const ch of ['\x00','\t','\x0b','\x0c','\x1b','\x7f','\x80','\x9f','\u061c','\u200e','\u200f',
    '\u202a','\u202b','\u202c','\u202d','\u202e','\u2066','\u2067','\u2068','\u2069','\ud800','\udfff']) {
    assert.throws(() => validateTemplate(`ab${ch}c{login_url}`), /控制字符或无效字符.*位置 3/)
  }
  const exact = '界'.repeat(196) + '\n{login_url}'
  assert.equal(Buffer.byteLength(exact), 600)
  assert.equal(validateTemplate(exact), exact)
  assert.throws(() => validateTemplate('字' + exact), /600.*位置 \d+/)
  assert.equal(validateTemplate(exact.replace('\n', '\r\n')), exact)
})
