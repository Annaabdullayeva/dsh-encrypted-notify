import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createDecipheriv} from 'node:crypto'
import {createController,apply,formatOnlineAt} from './index.js'
import {performance} from 'node:perf_hooks'
import {execFileSync} from 'node:child_process'

function fixture() {
  const f={sent:[],account:true,root:'http://192.168.4.6:3080',scheduled:[],routes:new Map(),route:'private-A'}
  const im={listBots:async()=>['a','b','c'].map((botId,i)=>({botId,channel:i===2?'matrix':'weixin'})),
    listTargets:async id=>id==='a'?[{targetId:'alice',name:'Alice',kind:'user',route:{toUserId:f.route}}]:[],
    async send(id,target,text){
      if(f.err)throw Object.assign(new Error('should never leak test-value'),{code:f.err})
      f.sent.push({id,target,text});return {sent:true}
    }}
  const ctx={get:k=>k==='dshIm' && f.account ? im:undefined,credentials:{readRecord:async()=>f.record,modifyRecord:async(_,fn)=>f.record=await fn(f.record)},
    webServer:{getOrigin:()=>f.root},webApp:{getAdvertisedUrl:()=>f.root},connection:{authenticatedUrl:r=>r+'/?token=test-value',browserPeer:{id:'owner'},admit:()=>f.peer??{rejection:401},fetch:{register:r=>{f.routes.set(r.path,r);return ()=>f.routes.delete(r.path)}}},effect(fn){f.stop=fn()}}
  f.ctx=ctx
  f.newController=(run={done:false,until:Date.now()+300000})=>createController(ctx,run,fn=>{f.scheduled.push(fn);return fn},fn=>{f.scheduled=f.scheduled.filter(f=>f!==fn)})
  f.c=f.newController(); f.save=(enabled, encrypted=true)=>f.c.action('save',{botId:'a',targetId:'alice',enabled,encrypted})
  f.decode=()=>{
    const [v,k,body]=f.sent.at(-1).text.split('.'),buf=Buffer.from(body,'base64url')
    const d=createDecipheriv('aes-256-gcm',Buffer.from(f.record.payload.secret,'base64'),buf.subarray(0,12));d.setAuthTag(buf.subarray(-16));d.setAAD(Buffer.from(`${v}.${k}`));return JSON.parse(Buffer.concat([d.update(buf.subarray(12,-16)),d.final()]))
  }
  f.setup=async()=>{await f.save(false);await f.c.action('generate',{confirm:false});await f.c.action('test');await f.c.action('verify',{code:f.decode().code});await f.save(true);f.sent=[]}
  return f
}
test('no default send; distinct configured accounts; verify before sending; no sensitive status',async()=>{
 const f=fixture();await f.c.startup();assert.equal(f.sent.length,0);assert.equal(f.record,undefined)
 const state=await f.c.action('status');assert.deepEqual(state.bots.map(b=>b.botId),['a','b','c']);assert.equal(state.enabled,false)
 await f.c.action('generate',{confirm:false});await f.save(false);await assert.rejects(f.save(true));await assert.rejects(f.c.action('send'))
 await f.c.action('test');const sample=f.decode();assert.equal(sample.type,'test');assert.equal(sample.url,undefined)
 await assert.rejects(f.c.action('verify',{code:'000000'}));await f.c.action('verify',{code:sample.code});await f.c.action('send')
 assert.equal(f.decode().url,f.root+'/?token=test-value');assert.equal(f.sent.at(-1).target.route.toUserId,f.route)
 const json=JSON.stringify(await f.c.action('status'));for(const x of [f.record.payload.secret,'test-value',f.route])assert.ok(!json.includes(x))
 await assert.rejects(f.c.action('generate',{confirm:false}));const next=await f.c.action('generate',{confirm:true});assert.ok(!next.verified&&!next.enabled);await assert.rejects(f.c.action('send'))
})
test('startup waits only for readiness and deduplicates even after reload',async()=>{
 const f=fixture();await f.setup();const run={done:false,until:Date.now()+300000};const c=f.newController(run)
 f.account=false;await c.startup();assert.equal(f.scheduled.length,1);f.account=true;f.err='bot-not-connected';await c.startup();assert.equal(f.sent.length,0);f.err=null
 await c.startup();assert.equal(f.sent.length,1);assert.equal(f.decode().type,'login');await f.newController(run).startup();assert.equal(f.sent.length,1)
})
test('changed recipient, non-LAN address, or ambiguous failure never retries or leaks',async()=>{
 for(const change of [{route:'other'},{root:'http://127.0.0.1:3080'},{err:'delivery-failed'}]){
  const f=fixture();await f.setup();Object.assign(f,change);await f.c.startup();assert.equal(f.sent.length,0);assert.equal(f.scheduled.length,0);assert.ok(!f.record.payload.last.message.includes('test-value'))
 }
})
test('disabling cancels pending offline retry',async()=>{
 const f=fixture();await f.setup();f.account=false;await f.c.startup();assert.equal(f.scheduled.length,1);await f.save(false);assert.equal(f.scheduled.length,0);f.account=true;await f.c.startup();assert.equal(f.sent.length,0)
})
test('only the owner browser has access to the non-cacheable export route',async()=>{
 const f=fixture();apply(f.ctx);const route=f.routes.get('/api/encrypted-notify.download');const call=()=>route.fetch(new Request('http://localhost'+route.path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({rpcId:'t',method:'encrypted-notify.download',type:'client-request',payload:{}})}))
 assert.equal((await call()).status,401);f.peer={peer:{id:'api',principal:{kind:'owner'}}};assert.equal((await call()).status,403);f.peer.peer.id='owner';await f.c.action('generate',{confirm:false});const response=await call();assert.equal(response.headers.get('cache-control'),'no-store');assert.ok((await response.json()).result.value.html.length>1000);await f.stop();assert.equal(f.routes.size,0)
})

test('legacy record gets default text; custom text stays inside ciphertext even after a retry',async()=>{
  const f=fixture();await f.setup()
  const before=await f.c.action('status')
  assert.equal(before.template,'dsh已上线，上线时间：{online_at}，链接：{login_url}。')
  const old=f.record.payload
  const template='🔐 示例主机\r\n{online_at}\n{login_url}'
  const makeUrl=f.ctx.connection.authenticatedUrl
  f.ctx.connection.authenticatedUrl=()=>assert.fail('save must not obtain token')
  const saved=await f.c.action('saveTemplate',{template})
  assert.equal(saved.template,template.replace('\r\n','\n'))
  assert.equal(f.sent.length,0)
  for(const k of ['secret','botId','targetId','hash','verified','enabled','last'])assert.deepEqual(f.record.payload[k],old[k])
  f.ctx.connection.authenticatedUrl=makeUrl
  f.err='bot-not-connected';await f.c.startup();f.err=null;await f.c.startup()
  const opened=f.decode();assert.equal(opened.template,saved.template)
  assert.equal(opened.onlineAt,formatOnlineAt(new Date(performance.timeOrigin)))
  await f.c.action('send');assert.equal(f.decode().onlineAt,opened.onlineAt)
  for(const {text} of f.sent)for(const x of ['示例主机',opened.url,'test-value',opened.onlineAt])assert.ok(!text.includes(x))
  assert.ok(!JSON.stringify(await f.c.action('status')).includes('test-value'))
  await f.c.action('test');assert.deepEqual(Object.keys(f.decode()).sort(),['code','timestamp','type'])
})

test('invalid input never replaces last template; corrupted or oversized saved data fails closed',async()=>{
  const f=fixture();await f.setup();await f.c.action('saveTemplate',{template:'OK {login_url}'})
  const old=f.record
  for(const template of [null,42,{},'','{aaa}','{{login_url}}','${login_url}','{login_url}{login_url}','{login_url}\u202e','x'.repeat(600)+'{login_url}','\\'.repeat(570)+'{login_url}']){
    await assert.rejects(f.c.action('saveTemplate',{template}));assert.equal(f.record,old)
  }
  await assert.rejects(f.c.action('saveTemplate',{template:'{login_url}',enabled:false}))
  for(const template of ['{bad}',null,'"'.repeat(565)+'{login_url}']){
    f.record.payload.template=template
    await assert.rejects(f.c.action('send'));assert.equal(f.sent.length,0)
    assert.ok(!f.record.payload.last.message.includes('test-value'))
  }
})

test('0.2 owner can save a template, not anonymous or API peers',async()=>{
  const f=fixture();apply(f.ctx);const route=f.routes.get('/api/encrypted-notify.saveTemplate')
  const save=()=>route.fetch(new Request('http://localhost'+route.path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({rpcId:'t',method:'encrypted-notify.saveTemplate',type:'client-request',payload:{template:'A {login_url}'}})}))
  assert.equal((await save()).status,401);f.peer={peer:{id:'api',principal:{kind:'owner'}}};assert.equal((await save()).status,403)
  f.peer.peer.id='owner';assert.equal((await (await save()).json()).result.value.template,'A {login_url}');assert.equal(f.sent.length,0);await f.stop()
})

test('online time includes local calendar day and signed zone, including non-whole hours',()=>{
  for(const [TZ,expected] of [['Asia/Kathmandu','2026-01-01 07:00:30 UTC+05:45'],['America/New_York','2025-12-31 20:15:30 UTC-05:00']]){
    const source=`import {formatOnlineAt} from '${new URL('./index.js',import.meta.url).href}';console.log(formatOnlineAt(new Date('2026-01-01T01:15:30Z')))`
    assert.equal(execFileSync(process.execPath,['--input-type=module','-e',source],{env:{...process.env,TZ},encoding:'utf8',timeout:8000}).trim(),expected)
  }
})

test('plaintext is explicit, sends a rendered template, and keeps key and verification', async()=>{
  const f=fixture();await f.setup()
  assert.equal((await f.c.action('status')).encrypted,true)
  const {secret,verified,hash}=f.record.payload
  await assert.rejects(f.c.action('setEncryption',{encrypted:false,confirm:false}),/明确确认/)
  await assert.rejects(f.c.action('setEncryption',{encrypted:false,confirm:'true'}))
  assert.equal(f.record.payload.encrypted,undefined)
  const state=await f.c.action('setEncryption',{encrypted:false,confirm:true})
  assert.equal(state.encrypted,false);assert.equal(state.enabled,true)
  assert.equal(f.record.payload.secret,secret);assert.equal(f.record.payload.verified,verified);assert.equal(f.record.payload.hash,hash)
  await assert.rejects(f.save(true),/发送模式已变更/)
  for(const [op,payload] of [['send',{}],['test',{}],['download',{}],['generate',{confirm:true}],['verify',{code:'123456'}]]) await assert.rejects(f.c.action(op,payload),/开启加密/)
  await f.c.action('saveTemplate',{template:'示例主机：{login_url}'})
  await f.c.startup();assert.equal(f.sent.length,0)
  await f.newController().startup()
  assert.equal(f.sent[0].text,'示例主机：'+f.root+'/?token=test-value')
  const restored=await f.c.action('setEncryption',{encrypted:true,confirm:false})
  assert.equal(restored.encrypted,true);assert.equal(restored.enabled,true);assert.equal(restored.verified,true);assert.equal(restored.keyId,state.keyId)
  await f.c.action('send');assert.equal(f.decode().url,f.root+'/?token=test-value')
})

test('plaintext auto can run without a key; re-enabling encryption cannot run unverified', async()=>{
  const f=fixture();await f.save(false)
  await f.save(false,false);assert.equal((await f.c.action('status')).encrypted,true)
  await f.c.action('setEncryption',{encrypted:false,confirm:true});await f.save(true,false)
  await f.newController().startup();assert.equal(f.sent.length,1);assert.match(f.sent[0].text,/\?token=test-value/)
  const newMode=await f.c.action('setEncryption',{encrypted:true,confirm:false})
  assert.equal(newMode.enabled,false);await assert.rejects(f.save(true),/验证解密/)
  await f.newController().startup();assert.equal(f.sent.length,1)
})

test('mode changes cancel a queued retry without sending or storing the link', async()=>{
  const f=fixture();await f.setup();f.err='bot-not-connected';await f.c.startup();assert.equal(f.scheduled.length,1)
  await f.c.action('setEncryption',{encrypted:false,confirm:true});assert.equal(f.scheduled.length,0);f.err=null
  await f.c.startup();assert.equal(f.sent.length,0)
  assert.ok(!JSON.stringify(f.record).includes('test-value'))
})

test('QQ and other enumerated channels remain selectable after an old Weixin account disappears', async()=>{
  const f=fixture();await f.setup();await f.save(false)
  const route={userOpenId:'synthetic-qq-user'}
  const im={listBots:async()=>[{botId:'qq-example',channel:'qq'},{botId:'extra-example',channel:'example-new-channel'},{botId:'broken-example',channel:'matrix'}],
    async listTargets(id){
      if(id==='broken-example')throw new Error('synthetic failure')
      return id==='qq-example'?[{targetId:'my-dm',name:'My DM',kind:'user',route}]:[]
    },async send(id,target,text){f.sent.push({id,target,text});return {sent:true}}}
  f.ctx.get=k=>k==='dshIm'?im:undefined
  const status=await f.c.action('status')
  assert.equal(status.available,true);assert.equal(status.changed,true);assert.equal(status.verified,false)
  assert.deepEqual(status.bots.map(b=>b.channel),['qq','example-new-channel','matrix'])
  assert.equal(status.bots[2].targetsUnavailable,true)
  assert.deepEqual(status.bots[0].targets,[{targetId:'my-dm',name:'My DM',kind:'user'}])
  await assert.rejects(f.c.action('send'),/变更或不存在/);assert.equal(f.sent.length,0)
  const next=await f.c.action('save',{enabled:false,botId:'qq-example',targetId:'my-dm',encrypted:true})
  assert.equal(next.changed,false);assert.equal(next.verified,false)
  await f.c.action('test');await f.c.action('verify',{code:f.decode().code});await f.c.action('send')
  assert.equal(f.sent.length,2)
  for(const entry of f.sent){assert.equal(entry.id,'qq-example');assert.deepEqual(entry.target,{kind:'user',route});assert.match(entry.text,/^DSH1\./)}
})
