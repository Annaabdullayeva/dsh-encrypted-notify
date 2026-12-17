import { randomBytes, randomInt, createHash } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import { execFileSync } from 'node:child_process'
import { encrypt, renderHtml, isLanUrl, keyId, DEFAULT_TEMPLATE, validateTemplate, renderTemplate } from './crypto.mjs'

export const inject = ['credentials', 'webApp', 'webServer', 'connection']
const record = 'dsh-encrypted-notify/web-v1'
const policy = {status:[],save:['enabled','botId','targetId'],saveTemplate:['template'],setEncryption:['encrypted','confirm'],generate:['confirm'],download:[],verify:['code'],test:[],send:[]}
// Only an explicitly saved false selects plaintext. Old records stay encrypted.
const usesEncryption = p => p.encrypted !== false

// Use the process start, not the time of a retry, a manual send or a hot reload.
function hostZone() {
  // On Android, some Node runtimes report UTC instead of the system time zone.
  if (process.env.TZ || !['android','linux'].includes(process.platform)) return undefined
  try {
    const zone = execFileSync('/system/bin/getprop',['persist.sys.timezone'],{
      timeout:1000,encoding:'utf8',maxBuffer:256,stdio:['ignore','pipe','ignore']
    }).trim()
    return new Intl.DateTimeFormat('en',{timeZone:zone}).resolvedOptions().timeZone
  } catch { return undefined }
}
const processZone = hostZone()
export function formatOnlineAt(date, timeZone=processZone) {
  const parts=new Intl.DateTimeFormat('en-GB',{
    timeZone,year:'numeric',month:'2-digit',day:'2-digit',hourCycle:'h23',
    hour:'2-digit',minute:'2-digit',second:'2-digit',timeZoneName:'longOffset'
  }).formatToParts(date)
  const {year,month,day,hour,minute,second,timeZoneName}=Object.fromEntries(parts.map(p=>[p.type,p.value]))
  return `${year}-${month}-${day} ${hour}:${minute}:${second} UTC${timeZoneName.slice(3)||'+00:00'}`
}
const onlineAt = formatOnlineAt(new Date(performance.timeOrigin))
function checkedTemplate(value) {
  check(typeof value==='string','模板必须是纯文本。')
  try { return validateTemplate(value) } catch(e) { throw new Notice(e.message) }
}
function checkSize(payload) {
  // DSH1. + 12 hex characters + dot, 12-byte IV and 16-byte tag, unpadded base64url.
  const bytes=Buffer.byteLength(JSON.stringify(payload),'utf8')
  check(18+Math.ceil((bytes+28)*4/3)<=1500,'模板与链接加密后超过 1500 字符，请缩短模板或减少转义字符。')
}
const scope = Symbol.for('dsh-encrypted-notify.startup.v1')
class Notice extends Error {}
function check(ok, msg='操作参数不正确。') { if (!ok) throw new Notice(msg) }
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const result = (message) => ({time:Date.now(),message})
const safe = e => e instanceof Notice ? e.message : '操作未完成，请检查 DSH-IM、投递目标和凭据存储。'
const fail = message => ({ok:false,error:{code:'notify-error',message,details:{}}})

function getKey(p) {
  check(p.secret, '请先生成密钥。')
  const key = Buffer.from(p.secret,'base64')
  check(key.length===32 && key.toString('base64')===p.secret,'密钥记录损坏，请重新生成。')
  return key
}
function fingerprint(bot,t) {
  return digest([bot.channel,bot.botId,t.targetId,t.kind,Object.entries(t.route).sort(([a],[b])=>a.localeCompare(b))])
}
function destination(bots,p) {
  const b=bots.find(b=>b.botId===p.botId)
  const t=b?.targets.find(t=>t.targetId===p.targetId)
  return t && {hash:fingerprint(b,t), target:{kind:t.kind,route:{...t.route}}}
}
async function catalog(im) {
  if(!im) return []
  const bots=await im.listBots()
  return Promise.all(bots.map(async ({botId,channel})=>{
    try {
      const targets=await im.listTargets(botId)
      return {botId,channel,targets:targets.filter(t=>t?.targetId && t.route && t.kind),targetsUnavailable:false}
    } catch {
      // Keep the account visible; another account's target list must remain usable.
      return {botId,channel,targets:[],targetsUnavailable:true}
    }
  }))
}
function login(ctx) {
  const origin=ctx.webServer.getOrigin(), root=ctx.webApp.getAdvertisedUrl()
  check(isLanUrl(origin) && isLanUrl(root) && new URL(root).origin===new URL(origin).origin && !new URL(root).search,'未检测到与监听地址一致的局域网入口，请检查 DSH 绑定地址。')
  let url
  if(typeof ctx.connection.authenticatedUrl==='function') {
    url=ctx.connection.authenticatedUrl(root)
  } else {
    // 0.3 separates the browser login provider from Connection.
    const entries=[]
    ctx.emit(ctx.webServer, 'webserver/entry-url', root, entries)
    const candidates=entries.filter(x=>x.label==='dsh web' && x.open===true && isLanUrl(x.url,true) && new URL(x.url).origin===new URL(root).origin && new URL(x.url).pathname===new URL(root).pathname)
    check(candidates.length===1,'未找到唯一的 DSH Web 登录入口，请检查 Token 认证插件。')
    url=candidates[0].url
  }
  check(isLanUrl(url) && new URL(url).origin===new URL(origin).origin && new URL(url).searchParams.get('token'),'未取得有效的局域网登录链接。')
  return url
}

// Only a non-secret, process-local launch guard survives module hot reload.
export function createController(ctx, run, schedule=setTimeout, unschedule=clearTimeout) {
  let disposed=false, timer, challenge, active, busy=false, version=0
  const read=async()=>{
    const entry=await ctx.credentials.readRecord(record)
    if(!entry) return {enabled:false,verified:false,botId:'',targetId:''}
    check(entry.kind==='grant' && entry.payload?.version===1,'通知凭据格式不符。')
    return entry.payload
  }
  const store=async(p,patch)=>{
    check(!disposed,'插件已停用。')
    const next={...p,...patch,version:1,revision:randomBytes(16).toString('hex')}
    await ctx.credentials.modifyRecord(record,async current=>{
      check(!disposed && current?.payload?.revision===p.revision,'设置已变更，请刷新后重试。')
      return {kind:'grant',payload:next}
    })
    return next
  }
  const status=async()=>{
    const p=await read(), im=ctx.get('dshIm')
    let bots=[], available=!!im
    try { bots=await catalog(im) } catch { available=false }
    const targetsUnavailable=bots.find(b=>b.botId===p.botId)?.targetsUnavailable===true
    const changed=!!p.hash && available && !targetsUnavailable && destination(bots,p)?.hash!==p.hash
    return {enabled:p.enabled,encrypted:usesEncryption(p),verified:!!p.verified&&!changed&&!targetsUnavailable,changed,available,botId:p.botId,targetId:p.targetId,
      keyId:p.secret?keyId(getKey(p)):'',last:p.last??null,
      template:typeof p.template==='string'?p.template:DEFAULT_TEMPLATE, defaultTemplate:DEFAULT_TEMPLATE, templateMaxBytes:600,
      bots:bots.map(({botId,channel,targets,targetsUnavailable})=>({botId,channel,targetsUnavailable,targets:targets.map(({targetId,name,kind})=>({targetId,name:name||targetId,kind}))}))}
  }
  const cancel=()=>{ version++; unschedule(timer); active?.abort() }
  async function deliver(p,test,automatic) {
    const epoch=version, im=ctx.get('dshIm')
    if(!im) return 'wait'
    const bots=await catalog(im)
    check(!bots.find(b=>b.botId===p.botId)?.targetsUnavailable,'暂时无法读取所选账号的投递目标，请检查 IM 机器人。')
    const d=destination(bots,p)
    if(!d && automatic && !bots.some(b=>b.botId===p.botId)) return 'wait'
    const encrypted=usesEncryption(p)
    check(d && d.hash===p.hash,'投递目标已变更或不存在，请重新选择并保存。')
    check(encrypted || !test,'明文模式不发送加密验证码。')
    const key=encrypted ? getKey(p) : null
    check(!encrypted || test || p.verified,'请先解密测试消息并验证。')
    const code=test?String(randomInt(100000,1000000)):null
    const payload=test ? {type:'test',timestamp:Date.now(),code} : {
      type:'login', timestamp:Date.now(), template:checkedTemplate(p.template===undefined?DEFAULT_TEMPLATE:p.template), onlineAt, url:login(ctx)
    }
    let text
    if(encrypted){
      checkSize(payload)
      text=encrypt(key,payload)
      check(text.startsWith('DSH1.'+keyId(key)+'.') && /^[A-Za-z0-9._-]+$/.test(text) && text.length<=1500,'无法生成安全的短密文。')
    } else {
      text=renderTemplate(payload.template,payload.onlineAt,payload.url)
      check(Buffer.byteLength(text,'utf8')<=1500,'明文长度超限，请缩短上线消息。')
    }
    check(!disposed && epoch===version && (await read()).revision===p.revision && epoch===version,'发送已取消。')
    active=new AbortController()
    const signal=AbortSignal.any([active.signal,AbortSignal.timeout(20000)])
    if(automatic) run.done=true
    try {
      // Use the exact checked route snapshot, not a second mutable target-id lookup.
      const answer=await im.send(p.botId,d.target,text,{signal,format:'plain'})
      check(answer?.sent===true,'发送结果不确定，未自动重发。')
    } catch(e) {
      if(e?.code==='bot-not-connected' && !signal.aborted){if(automatic)run.done=false;return 'wait'}
      throw new Notice('平台拒绝或发送结果不确定，未自动重发。')
    } finally {active=undefined}
    if(test) challenge={hash:p.hash,id:keyId(key),code,until:Date.now()+600000,tries:5}
    return 'sent'
  }
  async function action(name,a={}) {
    const fields=Object.hasOwn(policy,name) && (name==='save' && a && Object.hasOwn(a,'encrypted') ? [...policy.save,'encrypted'] : policy[name])
    check(fields && a && typeof a==='object' && !Array.isArray(a) && Object.keys(a).length===fields.length && fields.every(k=>Object.hasOwn(a,k)))
    if(name==='status')return status()
    if(name==='save' && a.enabled===false && typeof a.botId==='string' && typeof a.targetId==='string') {
      cancel()
      if(busy){
        // Disabling must still persist while an automatic retry is waiting for the IM adapter.
        const p=await read()
        if(p.enabled){await store(p,{enabled:false});run.done=true;return status()}
      }
    }
    check(!busy,'操作进行中，请稍后重试。')
    busy=true
    try {
      const p=await read()
      if(name==='setEncryption'){
        check(typeof a.encrypted==='boolean' && typeof a.confirm==='boolean')
        if(a.encrypted!==usesEncryption(p)){
          check(a.encrypted || a.confirm===true,'关闭加密需要明确确认。')
          await store(p,{encrypted:a.encrypted, enabled:p.enabled && (!a.encrypted || (!!p.verified && !!p.secret))})
          // A settings change must never initiate delivery, including an already queued retry.
          cancel(); challenge=null; run.done=true
        }
        return await status()
      }
      if(['download','generate','verify','test','send'].includes(name))check(usesEncryption(p),'请先开启加密发送。明文模式仅支持自动上线通知。')
      if(name==='download'){
        const key=getKey(p)
        return {keyId:keyId(key),html:renderHtml(key)}
      }
      if(name==='saveTemplate'){
        const template=checkedTemplate(a.template)
        // Never request a login credential merely to preview or save text.
        checkSize({type:'login',timestamp:Date.now(),template,onlineAt,url:'https://192.168.255.254:65535/?token=example_only'})
        await store(p,{template})
      } else if(name==='generate'){
        check(typeof a.confirm==='boolean' && (!p.secret||a.confirm),'更换密钥需要确认。')
        cancel(); challenge=null
        await store(p,{secret:randomBytes(32).toString('base64'),verified:false,enabled:false,last:null})
      } else if(name==='save'){
        check(typeof a.enabled==='boolean' && typeof a.botId==='string' && typeof a.targetId==='string' && (!Object.hasOwn(a,'encrypted') || typeof a.encrypted==='boolean'))
        check(!a.enabled || (a.encrypted ?? true)===usesEncryption(p),'发送模式已变更，请刷新后再开启自动发送。')
        if(!a.enabled && p.enabled && (!a.botId || (p.botId===a.botId && p.targetId===a.targetId))){
          await store(p,{enabled:false})
        } else {
          const d=destination(await catalog(ctx.get('dshIm')),a)
          check(d,'请选择已配置的发送账号及投递目标。')
          const verified=!!p.verified && d.hash===p.hash
          check(!a.enabled || !usesEncryption(p) || (verified && !!p.secret),'请先保存目标、发送测试并验证解密。')
          if(d.hash!==p.hash) challenge=null
          await store(p,{enabled:a.enabled,botId:a.botId,targetId:a.targetId,hash:d.hash,verified})
        }
        cancel()
      } else if(name==='verify'){
        check(typeof a.code==='string' && /^\d{6}$/.test(a.code),'请输入六位验证码。')
        check(challenge && challenge.until>Date.now() && challenge.tries-->0 && challenge.hash===p.hash && challenge.id===keyId(getKey(p)),'请重新发送加密测试。')
        check(challenge.code===a.code,'验证码不正确。')
        check(destination(await catalog(ctx.get('dshIm')),p)?.hash===p.hash,'目标已变更，请重新保存。')
        await store(p,{verified:true}); challenge=null
      } else {
        if(name==='test')challenge=null
        try {
          check(await deliver(p,name==='test',false)==='sent','机器人尚未连接，请稍后重试。')
        } catch(e){await store(p,{last:result(safe(e))});throw e}
        await store(p,{last:result(name==='test'?'测试密文已提交，验证码 10 分钟内有效。':'登录密文已提交。')})
      }
      return await status()
    } finally {busy=false}
  }
  async function startup(attempt=0){
    if(disposed || run.done)return
    const epoch=version
    const retry=()=>{if(!disposed && epoch===version && !run.done)timer=schedule(()=>void startup(attempt+1),Math.min(30000,2000*2**attempt,Math.max(1,run.until-Date.now())))}
    if(busy){if(Date.now()<run.until)retry();return}
    busy=true
    let p
    try {
      p=await read()
      if(!p.enabled || !p.hash || (usesEncryption(p) && (!p.verified || !p.secret))){run.done=true;return}
      if(Date.now()>=run.until)throw new Notice('等待机器人上线超时，未发送。')
      if(await deliver(p,false,true)==='wait'){retry();return}
      await store(p,{last:result(usesEncryption(p)?'启动登录密文已提交。':'启动明文通知已提交。')})
    } catch(e){
      run.done=true
      if(p)await store(p,{last:result(safe(e))}).catch(()=>{})
    } finally {busy=false}
  }
  return {action,startup,stop(){disposed=true;cancel();challenge=null}}
}

export function apply(ctx){
  ctx.effect(()=>{
    const launch=globalThis[scope]??={done:false,until:Date.now()+300000}
    const controller=createController(ctx,launch)
    const routes=Object.keys(policy).map(name=>{
      const method='encrypted-notify.'+name
      if(typeof ctx.connection.authenticatedUrl!=='function') {
        // DSH 0.3: browserPeer is the in-process owner, not a browser login.
        // Keep WebServer's source/auth policy and require a live browser binding.
        return ctx.webServer.register({kind:'exact',path:'/api/'+method,auth:'required',async handler(req,res,peer){
          const write=(status,data)=>{
            if(res.destroyed||res.writableEnded)return
            res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
            res.end(JSON.stringify(data))
          }
          try {
            if(!peer || peer.signal?.aborted || peer.principal?.kind!=='owner' || !ctx.get('deviceHub')?.lookup(peer))return write(403,{error:'browser-login-required'})
            if(req.method!=='POST')return write(405,{error:'post-required'})
            if(req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json')return write(415,{error:'json-required'})
            const chunks=[];let size=0
            for await(const chunk of req){size+=chunk.length;if(size>8192)return write(413,{error:'too-large'});chunks.push(Buffer.from(chunk))}
            let m
            try { m=JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch {return write(400,{error:'invalid-json'})}
            if(!m || m.type!=='client-request'||m.method!==method||typeof m.rpcId!=='string')return write(400,{error:'invalid-envelope'})
            if(peer.signal?.aborted||res.destroyed)return write(403,{error:'session-ended'})
            let response
            try{response={ok:true,value:await controller.action(name,m.payload)}}catch(e){response=fail(safe(e))}
            write(200,{type:'server-response',rpcId:m.rpcId,result:response})
          }catch{write(500,{error:'notify-dispatch'})}
        }})
      }
      return ctx.connection.fetch.register({path:'/api/'+method,methods:['POST'],requestBody:'buffered',async fetch(req){
        const auth=ctx.connection.admit(req)
        if(!auth.peer || auth.peer.id!==ctx.connection.browserPeer.id || auth.peer.principal.kind!=='owner')return new Response(null,{status:auth.rejection||403})
        if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return new Response(null,{status:415})
        const m=await req.json().catch(()=>null)
        if(!m || m.type!=='client-request'||m.method!==method||typeof m.rpcId!=='string')return new Response(null,{status:400})
        let response
        try{response={ok:true,value:await controller.action(name,m.payload)}}catch(e){response=fail(safe(e))}
        return Response.json({type:'server-response',rpcId:m.rpcId,result:response},{headers:{'Cache-Control':'no-store'}})
      }})
    })
    // Match dsh-web-app readiness: the advertised URL alone does not mean all siblings have mounted.
    let closed=false
    void Promise.resolve(ctx.get('loader')?.await()).then(()=>{
      if(!closed) return controller.startup()
    }).catch(()=>{})
    return ()=>{closed=true;controller.stop();return Promise.all(routes.map(r=>r()))}
  })
}
