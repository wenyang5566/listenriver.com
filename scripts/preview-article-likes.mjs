import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { serveSite } from './site-review-server.mjs';
const assets = await serveSite('public-build-check');
const original = execFileSync('git', ['show','9793cc2d:static/js/custom.js'], { encoding:'utf8' });
const article='/blog/成為自己/正念的意義就在手中/';
const dashboard=`<!doctype html><meta charset="utf-8"><title>按讚動畫前後比較</title>
<style>body{margin:0;background:#f1eee8;color:#34342e;font:16px system-ui}header{padding:14px 20px}h1{font-size:20px;margin:0 0 10px}label{margin-right:18px}main{display:flex;gap:18px;justify-content:center}section{text-align:center}iframe{width:390px;height:75vh;border:1px solid #c8c3b8;background:white}p{margin:8px}button,select,input{font:inherit}small{display:block;margin-top:8px}@media(max-width:840px){main{flex-wrap:wrap}iframe{width:min(390px,94vw)}}</style>
<header><h1>文章按讚動畫：原版／優化版</h1><label>API 等待 <select id="delay"><option value="0">0 秒</option><option value="1500" selected>1.5 秒</option><option value="3000">3 秒</option></select></label>
<label>主題 <select id="theme"><option>light</option><option>dark</option></select></label>
<label><input id="fail" type="checkbox">模擬送出失敗</label><button id="reload">重新比較</button><small>所有讚數皆為本機模擬，不會寫入正式服務。可連按「喜歡」比較；C 版按下就噴，放開不重噴；計數僅在有效點擊回覆成功後增加。</small></header>
<main><section><p>原版：等待 API，850ms</p><iframe id="before" title="原版文章"></iframe></section><section><p>C 版：按下即噴，350ms</p><iframe id="after" title="優化文章"></iframe></section></main>
<script>function load(){for(const id of ['before','after'])document.getElementById(id).src='/__'+id+'${article}?delay='+delay.value+'&theme='+theme.value+'&fail='+(fail.checked?'1':'0');}document.getElementById('reload').onclick=load;load();</script>`;
const server=createServer(async(req,res)=>{try{
  res.setHeader('Content-Security-Policy',"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; frame-src 'self'");
  const url=new URL(req.url,'http://127.0.0.1:1347');
  if(url.pathname==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(dashboard);return;}
  if(url.pathname==='/__custom.js'){
    res.setHeader('Content-Type','text/javascript');res.end(url.searchParams.get('variant')==='before'?original:await readFile('static/js/custom.js','utf8'));return;
  }
  const variant=url.pathname.startsWith('/__before/')?'before':url.pathname.startsWith('/__after/')?'after':null;
  const path=variant?url.pathname.replace('/__'+variant,''):url.pathname;
  const response=await fetch(assets.origin+path);
  let body=Buffer.from(await response.arrayBuffer());
  if(variant){
    const theme=url.searchParams.get('theme')==='dark'?'dark':'light';
    const delay=Number(url.searchParams.get('delay'))||0;
    const fail=url.searchParams.get('fail')==='1';
    const mock=`<script>localStorage.setItem('pref-theme',${JSON.stringify(theme)});sessionStorage.clear();const originalFetch=window.fetch.bind(window);let likes=0;window.fetch=async function(input,options){const u=new URL(typeof input==='string'?input:input.url,location.href);if(/\\/(like|view|stats)$/.test(u.pathname)){if(u.pathname.endsWith('/like')){await new Promise(r=>setTimeout(r,${delay}));if(${fail})return new Response('{}',{status:503});likes++;}return new Response(JSON.stringify({views:3,likes}),{headers:{'Content-Type':'application/json'}});}return originalFetch(input,options);};</script>`;
    let html=body.toString().replace('<head>','<head>'+mock).replace(/<script\b[^>]*src="[^\"]*\/custom\.[^\"]*"[^>]*><\/script>/g,`<script defer src="/__custom.js?variant=${variant}"></script>`);
    if(variant==='before')html=html.replace('</head>',`<style>.post-rabbit-burst:not(.post-rabbit-burst--reduced){animation:post-rabbit-burst .85s cubic-bezier(.2,.7,.2,1) forwards}@keyframes post-rabbit-burst{0%{opacity:0;transform:translate3d(0,0,0) scale(.9)}15%{opacity:1}100%{opacity:0;transform:translate3d(var(--burst-x),var(--burst-y),0) scale(1.45)}}.post-like-button.is-busy .post-like-button__icon{animation:post-like-pulse .28s ease}@keyframes post-like-pulse{0%,100%{transform:scale(1)}35%{transform:scale(.84)}65%{transform:scale(1.24)}}</style></head>`);
    html=html.replace('</body>',`<script>window.addEventListener('load',()=>{document.querySelector('[data-post-like-button]').scrollIntoView({block:'center'});});</script></body>`);body=Buffer.from(html);
  }
  res.writeHead(response.status,{'Content-Type':response.headers.get('content-type')||'application/octet-stream'});res.end(body);
}catch(error){res.writeHead(500).end(String(error));}});
server.listen(1347,'127.0.0.1',()=>console.log('Like preview: http://127.0.0.1:1347'));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>assets.close().then(()=>process.exit())));
