import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {apply} from './index.js'
import {createDecipheriv} from 'node:crypto'

test('0.3 authenticated browser: settings, test, verify, entry URL, reject API peer',async()=>{
  const routes=new Map(),browser={principal:{kind:'owner'},id:'browser1',signal:new AbortController().signal}
  let stop, record, received, routeUrl='http://192.168.4.31:3080'
  const hub={lookup:peer=>peer===browser?{kind:'desktop'}:undefined}
  const im={listBots:async()=>[{channel:'weixin',botId:'sample'}],listTargets:async()=>[{targetId:'me',kind:'user',route:{toUserId:'local-test'}}],async send(id,target,text){received=text;return {sent:true}}}
  const ctx={connection:{browserPeer:{id:'internal'}},webServer:{getOrigin:()=>routeUrl,register(route){assert.equal(route.auth,'required');routes.set(route.path,route);return ()=>routes.delete(route.path)}},webApp:{getAdvertisedUrl:()=>routeUrl},
    credentials:{readRecord:async()=>record,modifyRecord:async(_,f)=>record=await f(record)},
    get:k=>({deviceHub:hub,dshIm:im})[k],effect:f=>{stop=f()},emit:(server,event,root,entries)=>{assert.equal(event,'webserver/entry-url');entries.push({label:'dsh web',open:true,url:root+'/?token=synthetic-test'})}}
  apply(ctx)
  const call=async(op,payload={},peer=browser)=>{
    const method='encrypted-notify.'+op
    const req=Readable.from([Buffer.from(JSON.stringify({type:'client-request',method,rpcId:'ee909c3f-63ad-4016-b1fe-c73f6fa819e3',payload}))]);req.headers={'content-type':'application/json'};req.method='POST'
    const res={writeHead(status,h){this.status=status;assert.equal(h['Cache-Control'],'no-store')},end(v){this.body=JSON.parse(v)}}
    await routes.get('/api/'+method).handler(req,res,peer);return res
  }
  const decode=()=>{const [v,k,p]=received.split('.');const b=Buffer.from(p,'base64url');const d=createDecipheriv('aes-256-gcm',Buffer.from(record.payload.secret,'base64'),b.subarray(0,12));d.setAAD(Buffer.from(v+'.'+k));d.setAuthTag(b.subarray(-16));return JSON.parse(Buffer.concat([d.update(b.subarray(12,-16)),d.final()]))}
  assert.equal((await call('status')).body.result.value.bots.length,1)
  for(const op of ['status','send','download','saveTemplate','setEncryption']) assert.equal((await call(op,{}, {...browser,id:'api'})).status,403)
  const saved=await call('saveTemplate',{template:'新设备：{login_url}'})
  assert.equal(saved.body.result.value.template,'新设备：{login_url}')
  const rejected=await call('saveTemplate',{template:'{login_url} {not_allowed}'})
  assert.equal(rejected.body.result.ok,false);assert.equal(record.payload.template,'新设备：{login_url}')
  await call('generate',{confirm:false});await call('save',{botId:'sample',targetId:'me',enabled:false});await call('test');await call('verify',{code:decode().code});assert.equal((await call('send')).body.result.ok,true);assert.equal(decode().url,routeUrl+'/?token=synthetic-test')
  ctx.emit=()=>{};received=null;assert.equal((await call('send')).body.result.ok,false);assert.equal(received,null);await stop()
})
