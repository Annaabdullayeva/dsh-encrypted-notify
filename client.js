window.__ModuleLoader__.load({
  id: 'dsh-encrypted-notify',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const ns = 'encrypted.notify';
    const labels = {
      zh: {
        title: '加密上线通知', auto: '启动时自动发送登录链接', refresh: '刷新', working: '正在处理…',
        intro: '只把密文交给 DSH-IM。请先保存目标、下载解密器并通过测试，再开启自动发送。',
        advanced: '高级设置', encryption: '加密上线通知', templateEdit: '编辑模板', cancel: '取消编辑',
        confirmPlain: '如果关闭加密，上线通知将会明文发送到所选平台，你确定要这么做吗？',
        exposure: '关闭加密后，所选平台和收件人能看到完整登录链接及 Token（登录令牌）。持有令牌的人可能登录你的 DSH。',
        plain: '当前为明文模式：所选平台和收件人可以看到完整登录链接及 Token（登录令牌）。',
        changedPlain: '投递目标已变更，请核对接收人并重新保存。',
        enabledAgain: '加密已开启。请先验证接收端，再重新开启自动发送。',
        missing: 'DSH-IM 暂不可用，请检查插件是否已启用，再刷新。',
        targetsUnavailable: '暂时无法读取所选账号的投递目标。请检查 IM 机器人并刷新。', empty: '没有可选的投递目标。请先在「IM 机器人」中接入账号并创建、测试自己的私聊投递目标。',
        changed: '已保存的投递目标发生变化。请核对接收人，重新保存并验证。',
        absent: '已保存的账号或目标暂不可用。请检查 IM 机器人并刷新，不会自动改投。',
        edit: '修改投递目标前请先关闭自动发送。',
        route: '1. 选择投递目标', bot: '发送账号', target: '接收目标', choose: '请选择', saved: '已保存', save: '保存目标',
        channel_weixin: '微信', channel_discord: 'Discord', channel_telegram: 'Telegram', channel_qq: 'QQ',
        routeNote: '请确认接收的是你自己的私聊，尤其注意不要选中公开频道或群组。账号已配置不代表当前在线。',
        keys: '2. 离线解密器', keyId: '密钥标识', generate: '生成密钥', rotate: '更换密钥', download: '下载解密器',
        sensitive: 'HTML 文件内含密钥。请在接收设备上妥善保存，勿通过聊天转发、上传云盘或分享给他人。',
        confirmFile: '下载的 HTML 文件包含解密密钥。请确认当前设备和网络可信，且文件不会自动同步至云端。继续下载？',
        confirmRotate: '更换密钥后，旧解密器将不能解密新通知。请下载新文件并重新测试验证。确认更换？',
        downloaded: '已请求下载，请检查下载目录。', verifyTitle: '3. 验证接收端', verified: '已验证', unverified: '未验证',
        testHint: '发送不含登录链接的加密测试消息。在本地打开下载的 HTML，粘贴密文解密，10 分钟内在此输入 6 位验证码。仅最后一次测试的验证码有效。',
        retest: '重新发送测试', submitted: '加密登录链接已提交。', testSent: '测试密文已提交，请解密最新一条。', retested: '测试密文已提交，不含登录链接，无需再次验证。',
        test: '发送加密测试', verify: '验证', code: '6 位验证码', done: '已通过验证。可在下方开启自动发送，或手动发送加密登录链接。',
        send: '发送加密登录链接', confirmSend: '将当前 DSH 的完整登录链接加密后发送至已验证目标。确认发送？',
        insertTime:'插入上线时间', insertLink:'插入登录链接', position:'位置', updateReader:'如仍在使用旧版解密器，请下载 beta-1.0 解密器以查看模板，不用更换密钥。', templateTitle: '通知模板', templateField: '通知文字',
        templateHint: '仅作用于含登录链接的通知，不影响验证码测试。必须包含一次 {login_url}，可选 {online_at}（最多一次）。不支持其他花括号或 ${…}。',
        templateCounter: 'UTF-8 字节', templatePreview: '示例预览（不含真实网址或令牌）',
        templateSave: '保存模板', templateDefault: '使用默认模板', templateSaved: '模板已保存。',
        templateUnsaved: '有未保存的模板修改。', templateSaveFailed: '模板保存失败，请检查连接或刷新状态后重试。草稿已保留。',
        templateTooLong: '模板超过 UTF-8 字节上限。', templateLoginMissing: '模板必须有且仅有一个 {login_url}。',
        templateTimeDuplicate: '{online_at} 最多可出现一次。', templateBraces: '模板只支持 {login_url} 和 {online_at}，不接受其他花括号、嵌套占位符或 ${…}。',
        templateCharacters: '模板不能包含控制字符（换行除外）、双向文本控制字符或损坏的 Unicode 字符。',
        last: '最近记录', failure: '操作未完成。请刷新状态后检查。', invalid: '主机返回的状态无效。',
        enabled: '已开启', disabled: '已关闭', generated: '已生成密钥，请下载解密器。',
      },
      en: {
        title: 'Encrypted startup notifications', auto: 'Send a sign-in link at startup', refresh: 'Refresh', working: 'Working…',
        intro: 'Only ciphertext goes to DSH-IM. Save a target, download the decryptor and verify a test before enabling automatic delivery.',
        advanced: 'Advanced settings', encryption: 'Encrypt startup notifications', templateEdit: 'Edit template', cancel: 'Cancel editing',
        confirmPlain: 'Turning encryption off will send startup notifications in plain text to the selected platform. Are you sure?',
        exposure: 'With encryption off, the platform and recipient can read the full sign-in link, including the token. Anyone with it may be able to access your DSH.',
        plain: 'Plain text is on: the platform and recipient can read the full sign-in link, including the token.',
        changedPlain: 'The delivery target has changed. Check the recipient and save again.',
        enabledAgain: 'Encryption is on. Verify the recipient before turning automatic delivery back on.',
        missing: 'DSH-IM is unavailable. Check that the plugin is enabled, then refresh.',
        targetsUnavailable: 'Could not load delivery targets for this account. Check IM bots and refresh.', empty: 'No targets available. Connect a bot in IM bots, then create and test a private delivery target.',
        changed: 'The saved target changed. Check the recipient, save again and repeat verification.',
        absent: 'The saved bot or target is unavailable. Check IM bots and refresh. Delivery will not switch to another target.',
        edit: 'Turn off automatic delivery before editing the target.',
        route: '1. Delivery target', bot: 'Sending account', target: 'Recipient', choose: 'Select…', saved: 'Saved', save: 'Save target',
        channel_weixin: 'Weixin', channel_discord: 'Discord', channel_telegram: 'Telegram', channel_qq: 'QQ',
        routeNote: 'Choose your own private chat, not a public channel or group. Configured bots may be offline.',
        keys: '2. Offline decryptor', keyId: 'Key ID', generate: 'Generate key', rotate: 'Rotate key', download: 'Download decryptor',
        sensitive: 'The HTML file contains the key. Store it securely on the receiving device. Do not send it through chat, upload it to cloud storage or share it.',
        confirmFile: 'This HTML file contains the decryption key. Download only to a trusted device over a trusted network, without automatic cloud sync. Continue?',
        confirmRotate: 'Your old decryptor will not open new notifications. Download a new file and repeat verification. Rotate the key?',
        downloaded: 'Download requested. Check your downloads.', verifyTitle: '3. Verify receipt', verified: 'Verified', unverified: 'Not verified',
        testHint: 'Send an encrypted test without a sign-in link. Open the downloaded HTML locally, paste the ciphertext and enter the six-digit code here within 10 minutes. Only the latest test code works.',
        retest: 'Send another test', submitted: 'Encrypted sign-in link submitted.', testSent: 'Test submitted. Decrypt the newest message.', retested: 'Test submitted without a sign-in link. No new verification is needed.',
        test: 'Send encrypted test', verify: 'Verify', code: 'Six-digit code', done: 'Verified. You may enable startup delivery below or send an encrypted sign-in link manually.',
        send: 'Send encrypted sign-in link', confirmSend: 'Encrypt the full sign-in link for this DSH instance and send it to the verified target?',
        insertTime:'Insert startup time', insertLink:'Insert sign-in link', position:'Position', updateReader:'Using an older decryptor? Download the beta-1.0 decryptor to see templates. No key change is needed.', templateTitle: 'Notification template', templateField: 'Notification text',
        templateHint: 'Applies only to notifications with a sign-in link, not verification tests. Include {login_url} exactly once. {online_at} is optional and may appear once. Other braces and ${…} are not supported.',
        templateCounter: 'UTF-8 bytes', templatePreview: 'Sample preview (no real URL or token)',
        templateSave: 'Save template', templateDefault: 'Use default template', templateSaved: 'Template saved.',
        templateUnsaved: 'You have unsaved template changes.', templateSaveFailed: 'Could not save the template. Check your connection or refresh and try again. Your draft is still here.',
        templateTooLong: 'The template exceeds the UTF-8 byte limit.', templateLoginMissing: 'Include {login_url} exactly once.',
        templateTimeDuplicate: '{online_at} may appear at most once.', templateBraces: 'Only {login_url} and {online_at} are supported. Remove other braces, nested placeholders and ${…}.',
        templateCharacters: 'Remove control characters (except newlines), bidirectional control marks, and malformed Unicode.',
        last: 'Last activity', failure: 'Operation incomplete. Refresh to check the status.', invalid: 'Invalid response from the host.',
        enabled: 'On', disabled: 'Off', generated: 'Key generated. Download the decryptor.',
      },
    };
    const normalizeTemplate = value => value.replace(/\r\n?/g, '\n');
    function templateIssue(value, bytes, maxBytes) {
      const invalid = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u061c\u200e-\u200f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.exec(value);
      if (invalid) return ['templateCharacters', invalid.index];
      if (bytes > maxBytes) {
        let total=0, offset=0;
        for(const c of value){
          total += new TextEncoder().encode(c).length;
          if(total>maxBytes) return ['templateTooLong',offset];
          offset += c.length;
        }
      }
      const seen = new Set();
      for (const hit of value.matchAll(/\$\{|\{login_url\}|\{online_at\}|[{}]/g)) {
        const token = hit[0];
        if(token.length<3) return ['templateBraces',hit.index];
        if(seen.has(token)) return [token==='{login_url}'?'templateLoginMissing':'templateTimeDuplicate',hit.index];
        seen.add(token);
      }
      return seen.has('{login_url}') ? null : ['templateLoginMissing',value.length];
    }
    const css = `
      .den-panel{font-size:14px;line-height:1.5;color:var(--dsw-alias-label-primary);min-width:0;overflow-wrap:anywhere}
      .den-panel h3{font:inherit;font-weight:600;margin:0}
      .den-panel p{font-size:13px;color:var(--dsw-alias-label-secondary);margin:6px 0}
      .den-panel summary{cursor:pointer;font-weight:600;padding:10px 0}.den-panel details{border-top:1px solid var(--dsw-alias-border-l2)}
      .den-panel section{padding:14px 0;border-top:1px solid var(--dsw-alias-border-l2)}
      .den-panel .den-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .den-panel .den-spread{justify-content:space-between}
      .den-panel .den-actions{margin-top:9px}
      .den-panel .den-field{display:grid;gap:4px;flex:1 1 190px;min-width:0}
      .den-panel :is(select,button,input,textarea){min-height:35px;max-width:100%;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;color:inherit;background:var(--dsw-alias-bg-layer-1);font:inherit;padding:5px 10px}
      .den-panel select{width:100%;min-width:0;text-overflow:ellipsis}
      .den-panel input{width:10em}
      .den-panel textarea{width:100%;min-height:7em;resize:vertical}
      .den-panel .den-template-preview{margin:5px 0 0;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}
      .den-panel button:enabled{cursor:pointer}
      .den-panel button:enabled:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .den-panel :disabled{color:var(--dsw-alias-label-tertiary);opacity:.65;cursor:not-allowed}
      .den-panel .den-toggle{display:flex;align-items:center;gap:8px;padding:0;border:none;background:none;text-align:start}
      .den-toggle i{display:block;width:34px;height:20px;box-sizing:border-box;border-radius:14px;padding:3px;background:var(--dsw-alias-label-tertiary);flex-shrink:0}
      .den-toggle i:before{content:'';display:block;width:14px;height:14px;border-radius:50%;background:var(--dsw-alias-label-primary-foreground)}
      .den-toggle[aria-checked=true] i{background:var(--dsw-alias-brand-primary)}
      .den-toggle[aria-checked=true] i:before{transform:translateX(14px)}
      .den-panel .den-notice{border-inline-start:3px solid var(--dsw-alias-label-tertiary);padding:5px 10px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
      .den-panel .den-status{margin:8px 0;font-size:13px}
    `;
    return {
      inject: ['slots', 'locale', 'connection'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(ns, labels));
        const t = ctx.locale.bind(ns);
        function Panel() {
          const [state, setState] = React.useState(null);
          const [botId, setBot] = React.useState('');
          const [targetId, setTarget] = React.useState('');
          const [code, setCode] = React.useState('');
          const [busy, setBusy] = React.useState(true);
          const [failure, setFailure] = React.useState('');
          const [feedback, setFeedback] = React.useState('');
          const [area, setArea] = React.useState('route');
          // null follows the saved Host value; a string is a local draft, including ''.
          const [editing, setEditing] = React.useState(false);
          const [templateDraft, setTemplateDraft] = React.useState(null);
          const [templateStatus, setTemplateStatus] = React.useState('');
          const templateId = React.useId();
          const templateInput = React.useRef(null);
          const [templateReason,setTemplateReason] = React.useState('');
          const requestRef = React.useRef(null);
          async function request(action, payload = {}) {
            if (requestRef.current) return;
            const controller = new AbortController();
            requestRef.current = controller;
            setBusy(true); setFailure(''); setFeedback('');
            setArea(['test','verify','send'].includes(action) ? 'verify' : action==='setEncryption' ? 'encryption' : ['generate','download'].includes(action) ? 'reader' : action==='saveTemplate' ? 'template' : 'route');
            const savingTemplate = action === 'saveTemplate';
            if (savingTemplate) { setTemplateStatus(''); setTemplateReason(''); }
            if (action === 'test' || action === 'send') {
              setState(previous => previous && ({ ...previous, last:null }));
              setCode('');
            }
            try {
              const reply = await ctx.connection.rpc.call('/api', 'encrypted-notify.' + action, payload, controller.signal);
              if (controller.signal.aborted) return;
              if (!reply.ok) {
                if (savingTemplate) { setTemplateStatus('templateSaveFailed'); setTemplateReason(reply.error?.message || ''); }
                else setFailure(reply.error?.message || t('failure'));
                return;
              }
              const result = reply.value;
              if (action === 'download') {
                if (!result || !result.html || typeof result.html !== 'string' || result.keyId !== state?.keyId) throw new Error();
                const blob = new Blob([result.html], { type: 'text/html;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                try {
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = 'DSH-decrypt-beta-1.0-' + result.keyId + '.html';
                  link.click();
                  setFeedback(t('downloaded'));
                } finally { setTimeout(() => URL.revokeObjectURL(url), 30000); }
                return;
              }
              if (!result || !Array.isArray(result.bots) || typeof result.enabled !== 'boolean' || typeof result.encrypted !== 'boolean' || !result.bots.every(b => b && typeof b.botId === 'string' && Array.isArray(b.targets))) {
                if (savingTemplate) setTemplateStatus('templateSaveFailed');
                else setFailure(t('invalid'));
                return;
              }
              if (savingTemplate && typeof result.template !== 'string') {
                setTemplateStatus('templateSaveFailed');
                return;
              }
              setState(result);
              if (savingTemplate) {
                setEditing(false); setTemplateDraft(null);
                setTemplateStatus('templateSaved');
                return;
              }
              if (action === 'setEncryption') {
                setCode('');
                setFeedback(t(result.encrypted && state.enabled && !result.enabled ? 'enabledAgain':'saved'));
                return;
              }
              setBot(result.botId || ''); setTarget(result.targetId || ''); setCode('');
              if (action === 'test') setFeedback(t(result.verified ? 'retested':'testSent'));
              if (action === 'send') setFeedback(t('submitted'));
              if (action === 'verify' && result.verified) setFeedback(t('verified'));
              if (action === 'save') setFeedback(t('saved'));
              if (action === 'generate') setFeedback(t('generated'));
            } catch (error) {
              const http = /\bHTTP\s+(\d{3})\b/.exec(String(error?.message || ''))?.[1];
              const reason = {400:'请求未被处理，请查看 DSH 终端同一时刻的错误。',401:'请重新登录 DSH。',403:'未能确认当前浏览器登录，请检查 DSH 设备与认证服务。',404:'未找到插件接口，请确认插件已启用并重启 DSH。',500:'插件请求处理异常，请检查 DSH 版本及终端日志。'}[http];
              if (!controller.signal.aborted) {
                if (savingTemplate) setTemplateStatus('templateSaveFailed');
                else setFailure(`encrypted-notify.${action} · ${http ? 'HTTP '+http : 'RPC'} · ${reason || t('failure')}`);
              }
            } finally {
              if (requestRef.current === controller) { requestRef.current = null; setBusy(false); }
            }
          }
          React.useEffect(() => {
            request('status');
            return () => { requestRef.current?.abort(); requestRef.current = null; };
          }, []);
          const bots = state?.bots || [];
          const enabled = state?.enabled === true;
          const encrypted = state?.encrypted !== false;
          const bot = bots.find(b => b.botId === botId);
          const targets = bot?.targets || [];
          const hasTarget = !!botId && !!targetId && targets.some(x => x.targetId === targetId);
          const dirty = botId !== (state?.botId || '') || targetId !== (state?.targetId || '');
          const ready = !!state?.available && hasTarget && !dirty && !state.changed;
          const verified = ready && !!state.keyId && state.verified === true;
          const savedBot = bots.find(b => b.botId === state?.botId);
          const savedMissing = state?.targetId && !savedBot?.targetsUnavailable && !savedBot?.targets.some(x => x.targetId === state.targetId);
          const label = b => {
            const key = 'channel_' + b.channel;
            return (Object.hasOwn(labels.en, key) ? t(key) : b.channel) + ' · ' + b.botId;
          };
          const button = (key, onClick, disabled = false) => h('button', { type:'button', disabled:busy || disabled, onClick }, t(key));
          const notice = text => h('p', { className:'den-notice' }, text);
          const row = (...items) => h('div', { className:'den-row den-actions' }, ...items);
          const select = (key, value, items, onChange, disabled) => h('label', {className:'den-field'}, t(key),
            h('select', {value, disabled:busy || enabled || disabled, onChange:e => { onChange(e.target.value); setCode(''); setFeedback(''); }},
              h('option', {value:''}, t('choose')),
              value && !items.some(item => item.value === value) && h('option', {value, disabled:true}, value),
              ...items.map(item => h('option', {key:item.value, value:item.value}, item.label))));
          const activity = place => h('div', {role:'status', 'aria-live':'polite', 'aria-atomic':true}, area === place && (busy ? t('working') : failure ? notice(failure) : feedback));
          const toggle = (label, checked, action, disabled, hint) => h('button', {
            type:'button',className:'den-toggle',role:'switch','aria-checked':checked,'aria-label':t(label),
            'aria-describedby':hint,disabled:busy || disabled,onClick:action,
          }, h('i',{'aria-hidden':true}), t(label), ' · ', t(checked?'enabled':'disabled'));
          const changeEncryption = () => {
            if (encrypted && !window.confirm(t('confirmPlain'))) return;
            request('setEncryption', {encrypted:!encrypted, confirm:encrypted});
          };
          const save = value => request('save', {enabled:value, botId, targetId, encrypted});
          const templateValue = normalizeTemplate(templateDraft ?? state?.template ?? '');
          const templateReady = typeof state?.template === 'string' && typeof state?.defaultTemplate === 'string'
            && Number.isSafeInteger(state?.templateMaxBytes) && state.templateMaxBytes > 0;
          const templateBytes = new TextEncoder().encode(templateValue).byteLength;
          const templateError = templateReady ? templateIssue(templateValue, templateBytes, state.templateMaxBytes) : '';
          const templateDirty = templateReady && templateValue !== normalizeTemplate(state.template);
          const editTemplate = value => {
            const normalized = normalizeTemplate(value);
            setTemplateDraft(normalized === normalizeTemplate(state.template) ? null : normalized);
            setTemplateStatus('');
          };
          const insert = token => {
            const el=templateInput.current;
            if(!el) return;
            const start=el.selectionStart, end=el.selectionEnd;
            editTemplate(templateValue.slice(0,start)+token+templateValue.slice(end));
            requestAnimationFrame(()=>{if(el.isConnected){el.focus();el.setSelectionRange(start+token.length,start+token.length);}});
          };
          const preview = templateReady && !templateError ? templateValue.replace(/\{(login_url|online_at)\}/g, (_, key) => key === 'login_url'
            ? 'http://192.168.x.x:3080/?token=••••••'
            : '2026-01-01 20:00:00 UTC+08:00') : '';
          const rotate = () => {
            const replacing = !!state.keyId;
            if (!replacing || window.confirm(t('confirmRotate'))) request('generate', {confirm:replacing});
          };
          return h('div', {className:'den-panel', 'aria-busy':busy}, h('style', null, css),
            h('div',{className:'den-row den-spread'},h('h3',null,t('route')),button('refresh',()=>request('status'))),
            activity('route'),
            state && h(React.Fragment, null,
              h('section', null,
                encrypted && !verified && h('p', null, t('intro')),
                !state.available ? notice(t('missing')) : savedMissing ? notice(t('absent')) : state.changed ? notice(t(encrypted ? 'changed':'changedPlain')) : null,
                state.available && (bot?.targetsUnavailable || (!bot && !bots.some(b => b.targets.length) && bots.some(b => b.targetsUnavailable))
                   ? notice(t('targetsUnavailable'))
                   : (!bots.some(b => b.targets.length) || (bot && !targets.length)) && notice(t('empty'))),
                row(select('bot', botId, bots.map(b=>({value:b.botId,label:label(b)})), value => {setBot(value);setTarget('');}, !state.available || !bots.length),
                    select('target', targetId, targets.map(x=>({value:x.targetId,label:(x.name && x.name !== x.targetId ? x.name + ' · ' : '') + x.targetId + ' (' + x.kind + ')'})), setTarget, !bot || !targets.length || !state.available)),
                h('p', null, t(enabled ? 'edit':'routeNote')),
                !enabled && row(button(ready ? 'saved':'save', ()=>save(false), !hasTarget || !state.available || ready))),
              encrypted && h('section', null, h('h3', null, t('keys')),
                activity('reader'),
                state.keyId && h('p', null, t('keyId'), ': ', h('code',null,state.keyId)),
                h('p', null, t('sensitive')),
                row(state.keyId && button('download', ()=>{ if (window.confirm(t('confirmFile'))) request('download'); }),
                    button(state.keyId ? 'rotate':'generate', rotate, enabled || dirty))),
              encrypted && h('section', null, h('div', {className:'den-row den-spread'}, h('h3',null,t('verifyTitle')),h('strong',null,t(verified?'verified':'unverified'))),
                h('p', null, t(verified ? 'done':'testHint')),
                activity('verify'),
                verified ? row(button('retest', ()=>request('test')), button('send', ()=>{ if (window.confirm(t('confirmSend'))) request('send'); })) : row(
                  button('test', ()=>request('test'), !ready || !state.keyId || enabled),
                  h('input', {type:'text',inputMode:'numeric',autoComplete:'off',spellCheck:false,placeholder:t('code'),'aria-label':t('code'),value:code,
                    disabled:busy || !ready || !state.keyId || enabled, maxLength:6, onChange:e=>setCode(e.target.value.replace(/\D/g,''))}),
                  button('verify', ()=>request('verify',{code}), !ready || !state.keyId || enabled || !/^\d{6}$/.test(code)))),
              h('section', null,
                toggle('auto', enabled, ()=>save(!enabled), !enabled && !(encrypted ? verified : ready), encrypted ? undefined : templateId+'-plain'),
                !encrypted && h('p', {className:'den-notice',id:templateId+'-plain'},t('plain'))),
              h('details',null,h('summary',null,t('advanced')),
                templateReady && h('section', null, h('h3', null, t('templateTitle')),
                  !editing ? h(React.Fragment,null,
                    h('pre',{className:'den-template-preview'},state.template),
                    row(button('templateEdit',()=>{setTemplateStatus('');setEditing(true);})),
                    h('div',{role:'status','aria-live':'polite'},templateStatus==='templateSaved' && t('templateSaved')))
                  : h(React.Fragment,null,
                h('p', {id:templateId + '-hint'}, t('templateHint')),
                encrypted && h('p',null,t('updateReader')),
                h('label', {className:'den-field'}, t('templateField'),
                  h('textarea', {ref:templateInput,autoFocus:true,value:templateValue, rows:4, readOnly:busy, spellCheck:false,
                    'aria-describedby':templateId + '-hint ' + templateId + '-count ' + templateId + '-status',
                    'aria-invalid':!!templateError, onChange:e=>editTemplate(e.target.value)})),
                row(button('insertTime',()=>insert('{online_at}')),button('insertLink',()=>insert('{login_url}'))),
                h('p', {id:templateId + '-count'}, `${templateBytes} / ${state.templateMaxBytes} ${t('templateCounter')}`),
                h('div', {id:templateId + '-status', role:'status', 'aria-live':'polite', 'aria-atomic':true},
                  templateError ? notice(t(templateError[0])+' ('+t('position')+' '+(templateError[1]+1)+')') : templateStatus ? h('p', null, templateStatus==='templateSaveFailed' && templateReason ? templateReason : t(templateStatus))
                  : templateDirty ? h('p', null, t('templateUnsaved')) : null),
                row(button('templateSave', ()=>request('saveTemplate',{template:templateValue}), !templateDirty || !!templateError),
                    button('templateDefault', ()=>editTemplate(state.defaultTemplate), templateValue === normalizeTemplate(state.defaultTemplate)),
                    button('cancel',()=>{setTemplateDraft(null);setTemplateStatus('');setEditing(false);})),
                preview && h('div',null,h('p',null,t('templatePreview')),h('pre',{className:'den-template-preview'},preview)))),
                h('section',null,
                  toggle('encryption', encrypted, changeEncryption, false, templateId+'-exposure'),
                  h('p',{id:templateId+'-exposure',className:'den-notice'},t('exposure')),
                  activity('encryption'))),
              state.last && h('section',null,h('h3',null,t('last')),h('p',null,new Date(state.last.time).toLocaleString(),' · ',state.last.message))));
        }
        ctx.slots.inject('settings.section', () => ctx.slots.register({name:'settings.section', id:'dsh-encrypted-notify', order:22, locale:ns, label:()=>t('title')}, Panel));
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({name:'settings.section.icon',id:'dsh-encrypted-notify'}, ({size}) => h('svg', {width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},
          h('path',{d:'M10 19H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v3M3 7l9 6 9-6M14 15v-1a3 3 0 0 1 6 0v1'}),
          h('rect',{x:12,y:15,width:10,height:7,rx:2}))));
      },
    };
  },
});
