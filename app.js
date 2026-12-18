{
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLORS=['#ff4a1c','#2563eb','#0f9d6b','#9333ea','#c27c00','#db2777','#0891b2','#7c5c3b'];
const UNK={id:'',name:'未標記',color:'#8a8380'};
const TPL={'一般會議':'','專案週會':'著重各項目進度、風險與阻礙、下週計畫。','客戶訪談':'著重客戶需求、痛點、預算與時程、下一步。','腦力激盪':'著重歸納每個人提出的點子並分類，標出最受支持的方向。','課程講座':'著重知識重點與結構，整理成學習筆記。','面試':'著重候選人經歷、能力表現、優缺點與疑慮。'};
const MODELS=[['claude-opus-5-5','Claude Opus 5.5（品質最佳，預設）'],['claude-sonnet-5-5','Claude Sonnet 5.5（較快、較省）'],['claude-haiku-5-5','Claude Haiku 5.5（最快、最省）']];
const LANGS=[['zh-TW','中文（台灣）'],['cmn-Hans-CN','中文（簡體）'],['en-US','English'],['ja-JP','日本語']];
const uid=()=>Math.random().toString(36).slice(2,10);
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
const nowLocal=()=>{const d=new Date();return ymd(d)+'T'+pad(d.getHours())+':'+pad(d.getMinutes())};
const fmtT=s=>{s=Math.max(0,Math.floor(s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return(h?h+':'+pad(m):pad(m))+':'+pad(s%60)};
const fmtDate=s=>{if(!s)return'';const[d,t]=s.split('T');const[y,m,dd]=d.split('-');const w='日一二三四五六'[new Date(+y,m-1,+dd).getDay()];return `${+m}/${+dd}（${w}）${t?t.slice(0,5):''}`};
const fmtDur=s=>{s=Math.round(s||0);const m=Math.round(s/60);return m<1?s+' 秒':m>=60?Math.floor(m/60)+' 小時 '+m%60+' 分':m+' 分鐘'};
function lsGet(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch{return d}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3000)}
const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;

/* ---------- settings ---------- */
const S=Object.assign({key:'',model:'claude-opus-5-5',lang:'zh-TW',audio:true},lsGet('mtg.settings',{}));
const saveS=()=>lsSet('mtg.settings',S);

/* ---------- IndexedDB ---------- */
const IDB=(()=>{let p;const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('meetnote',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('meetings',{keyPath:'id'});d.createObjectStore('audio')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  const run=async(st,mode,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction(st,mode);const r=fn(t.objectStore(st));t.oncomplete=()=>res(r?.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})};
  return{all:()=>run('meetings','readonly',s=>s.getAll()),put:m=>run('meetings','readwrite',s=>s.put(m)),del:id=>run('meetings','readwrite',s=>s.delete(id)),
    aGet:id=>run('audio','readonly',s=>s.get(id)),aPut:(id,v)=>run('audio','readwrite',s=>s.put(v,id)),aDel:id=>run('audio','readwrite',s=>s.delete(id))}})();

/* ---------- demo meeting (sample data) ---------- */
const DEMO={id:'demo',demo:true,title:'App 改版進度週會',date:'2026-12-14T10:00',template:'專案週會',duration:170,agenda:['開發進度','首頁設計定案','客戶回饋'],
speakers:[{id:'S1',name:'王經理',color:COLORS[0]},{id:'S2',name:'林工程師',color:COLORS[1]},{id:'S3',name:'陳設計師',color:COLORS[2]},{id:'S4',name:'張業務',color:COLORS[3]}],
segs:[[0,'S1','好，我們開始今天的 App 改版週會。先請林工程師報告一下開發進度。'],[12,'S2','登入與會員模組已經完成，目前在做推播通知，預計下週三可以進測試環境。'],[26,'S2','不過第三方金流的 SDK 文件有點落差，可能會卡兩到三天。',1],[38,'S1','金流這塊會不會影響到月底上線？'],[44,'S2','如果廠商這週五前回覆就不會，我已經寄信催了。'],[55,'S3','設計這邊，首頁新版的視覺稿已經上傳到雲端，有兩個版本想請大家投票。'],[68,'S3','A 版是卡片式，B 版是列表式，我個人比較推 A 版，在小螢幕上比較好點。'],[82,'S4','我補充一下，上週拜訪三家客戶，有兩家都反映現在找不到歷史訂單，希望首頁就能看到。',1],[97,'S4','所以不管選哪一版，最好都把最近訂單放在第一屏。'],[108,'S1','這個意見很重要。陳設計師，A 版放得進最近訂單嗎？'],[116,'S3','可以，我把第二張卡片改成最近訂單，週一前給新版。'],[125,'S1','好，那首頁就決定用 A 版，加上最近訂單。',1],[133,'S1','林工程師，金流的事如果週五沒回覆，請直接跟我說，我去找對方主管。'],[142,'S2','了解。'],[146,'S4','另外客戶問到有沒有深色模式，這個要排進這次嗎？'],[154,'S1','深色模式先放下一期，這次以穩定上線為主。下週同一時間再開。']].map(([t,sp,text,star],i)=>({id:'d'+i,t,sp,text,star:!!star})),
ai:{summary:'本週確認首頁採用 A 版（卡片式），並把「最近訂單」放在第一屏；開發大致如期，唯一風險是第三方金流 SDK 文件落差，可能延誤兩到三天。深色模式延到下一期，本期以穩定上線為主。',
points:[{text:'登入與會員模組完成，推播通知預計下週三進測試環境',sp:'S2'},{text:'金流 SDK 文件有落差，可能卡 2–3 天',sp:'S2'},{text:'三家受訪客戶中有兩家反映找不到歷史訂單',sp:'S4'},{text:'A 版卡片式在小螢幕上較好操作',sp:'S3'}],
decisions:[{text:'首頁採用 A 版，第二張卡片改為「最近訂單」',sp:'S1'},{text:'深色模式延至下一期',sp:'S1'}],
questions:['金流廠商能否在週五前回覆？','月底上線是否需要預留緩衝？'],
perSpeaker:[{sp:'S1',gist:'主持並拍板，最在意月底能如期上線',points:['首頁定案 A 版加最近訂單','金流若週五無回覆，親自找對方主管','深色模式延後']},{sp:'S2',gist:'回報進度並點出金流風險',points:['會員模組完成','推播下週三進測試','已催金流廠商']},{sp:'S3',gist:'推薦 A 版，承諾週一交新稿',points:['A、B 兩版視覺稿已上傳','A 版小螢幕較好點']},{sp:'S4',gist:'帶回客戶聲音：首頁要看得到訂單',points:['2/3 客戶找不到歷史訂單','客戶詢問深色模式']}],
todos:[{id:'t1',text:'修改 A 版首頁，第二張卡片改為最近訂單',owner:'S3',due:'2026-12-21',done:false},{id:'t2',text:'追蹤金流廠商回覆 SDK 文件問題',owner:'S2',due:'2026-12-18',done:true},{id:'t3',text:'若週五未回覆，聯繫金流廠商主管',owner:'S1',due:'2026-12-18',done:false},{id:'t4',text:'將深色模式列入下一期需求清單',owner:'S4',due:'',done:false}],
agenda:[{item:'開發進度',status:'已討論',note:'金流為主要風險'},{item:'首頁設計定案',status:'已討論',note:'採 A 版'},{item:'客戶回饋',status:'已討論',note:'最近訂單、深色模式'}],
keywords:['首頁改版','A 版卡片式','最近訂單','金流 SDK','推播通知','深色模式'],at:1},qa:[]};

/* ---------- state ---------- */
let R={v:'rec',id:null,sub:'sum'};
let meetings=[];
let draft=null;
let rec=false,tStart=0,partialSp=null,starNext=false,busy=null;
let txFilter='all',txQuery='',todoFilter='open',libQuery='';
const newDraft=()=>({id:uid(),title:'',date:nowLocal(),template:'一般會議',agenda:'',speakers:[],segs:[],elapsed:0,cur:'',takes:0});
const elapsedNow=()=>draft.elapsed+(rec?(Date.now()-tStart)/1000:0);
const spOf=(m,id)=>m.speakers.find(s=>s.id===id)||UNK;
const spName=(m,id)=>id?spOf(m,id).name:'';
const initial=n=>(n||'?').replace(/^(說話者|發言者|講者|Speaker)\s*/i,'').slice(0,1)||'?';
const allMeetings=()=>{const d=lsGet('mtg.demoHide',false)?[]:[lsGet('mtg.demo',null)||DEMO];return[...meetings,...d]};
const getM=id=>allMeetings().find(m=>m.id===id);
let dt;function saveDraft(){clearTimeout(dt);dt=setTimeout(()=>lsSet('mtg.draft',draft),300)}
async function saveMeeting(m){
  m.updated=Date.now();
  if(m.demo){lsSet('mtg.demo',m);return}
  const i=meetings.findIndex(x=>x.id===m.id);if(i<0)meetings.unshift(m);else meetings[i]=m;
  try{await IDB.put(JSON.parse(JSON.stringify(m)))}catch{toast('儲存失敗：手機空間可能不足')}
}
async function deleteMeeting(m){
  if(m.demo){lsSet('mtg.demoHide',true);return}
  meetings=meetings.filter(x=>x.id!==m.id);
  try{await IDB.del(m.id);await IDB.aDel(m.id)}catch{}
}

/* ---------- speech recognition (Web Speech API; iPhone uses Siri dictation) ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const dict=SR?(()=>{
  let r=null,want=false,ignore=false,cur='',timer=0,hP=()=>{},hF=()=>{},hS=()=>{};
  const commit=()=>{clearTimeout(timer);const t=cur.trim();cur='';if(t)hF({text:t});if(r&&want){ignore=true;try{r.stop()}catch{}}};
  const make=()=>{
    r=new SR();r.lang=S.lang;r.continuous=true;r.interimResults=true;
    r.onresult=e=>{if(ignore)return;let fin='',inter='';for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i];if(x.isFinal)fin+=x[0].transcript;else inter+=x[0].transcript}
      if(fin){cur='';clearTimeout(timer);hF({text:fin.trim()});hP({text:inter});if(inter){cur=inter;timer=setTimeout(commit,1800)}return}
      cur=inter;hP({text:inter});clearTimeout(timer);timer=setTimeout(commit,1800);if(inter.length>140)commit()};
    r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){want=false;hS({state:'idle',reason:'not_granted'})}else if(e.error==='audio-capture'){hS({state:'error',reason:'audio-capture'})}};
    r.onend=()=>{ignore=false;if(want){setTimeout(()=>{if(!want)return;try{make();r.start()}catch{want=false;hS({state:'idle',reason:'ended'})}},120)}else hS({state:'idle',reason:'stopped'})};
  };
  return{onPartial:f=>hP=f,onFinal:f=>hF=f,onState:f=>hS=f,
    start(){want=true;make();r.start();hS({state:'listening'})},
    stop(){want=false;if(cur.trim()){const t=cur.trim();cur='';hF({text:t})}clearTimeout(timer);try{r&&r.stop()}catch{}}};
})():null;

/* ---------- audio recording ---------- */
let mr=null,stream=null,chunks=[],takeStart=0,wake=null,meter=null;
const mime=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported?.(t))||'';
async function audioStart(){
  if(!S.audio||!window.MediaRecorder||!navigator.mediaDevices)return;
  try{
    if(mr&&mr.state==='paused'){mr.resume();return}
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
    chunks=[];takeStart=elapsedNow();
    mr=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
    mr.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
    mr.start(5000);
    try{const ac=new (window.AudioContext||window.webkitAudioContext)();const an=ac.createAnalyser();ac.createMediaStreamSource(stream).connect(an);const buf=new Uint8Array(an.fftSize);
      meter={ac,id:setInterval(()=>{an.getByteTimeDomainData(buf);let m=0;for(const v of buf)m=Math.max(m,Math.abs(v-128));const l=$('#lvl');if(l)l.style.width=Math.min(100,m*1.6)+'%'},120)}}catch{}
  }catch(e){toast('無法保存錄音檔（麥克風被占用或未授權），仍會繼續聽寫');mr=null}
}
function audioPause(){if(mr&&mr.state==='recording'){try{mr.requestData();mr.pause()}catch{}}}
async function audioFinish(id){
  if(!mr)return;
  await new Promise(res=>{mr.onstop=res;try{mr.state!=='inactive'?mr.stop():res()}catch{res()}});
  stream?.getTracks().forEach(t=>t.stop());
  if(meter){clearInterval(meter.id);meter.ac.close?.();meter=null}
  if(chunks.length){const blob=new Blob(chunks,{type:mr.mimeType||mime||'audio/mp4'});
    const list=(await IDB.aGet(id).catch(()=>null))||[];list.push({start:takeStart,blob});
    try{await IDB.aPut(id,list)}catch{toast('錄音檔太大，未能保存')}}
  mr=null;stream=null;chunks=[];
}
async function wakeOn(){try{wake=await navigator.wakeLock?.request('screen')}catch{}}
function wakeOff(){try{wake?.release()}catch{}wake=null}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&rec){lsSet('mtg.draft',draft)}if(document.visibilityState==='visible'&&rec)wakeOn()});

/* ---------- Claude (Anthropic SDK, bundled in vendor/) ---------- */
let Anth=null;
const parseJSON=t=>{t=String(t).replace(/```(?:json)?/g,'');const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw{code:'badjson'};return JSON.parse(t.slice(a,b+1))};
async function claude(prompt,{json=false,onText}={}){
  if(!S.key)return manualAI(prompt,json);
  if(!Anth)Anth=(await import('./vendor/anthropic.mjs')).default;
  const client=new Anth({apiKey:S.key,dangerouslyAllowBrowser:true});
  const params={model:S.model,max_tokens:32000,output_config:{effort:json?'medium':'low'},messages:[{role:'user',content:prompt}]};
  if(S.model!=='claude-haiku-5-5'){params.betas=['server-side-fallback-2026-07-01'];params.fallbacks='default'}
  try{
    const st=client.beta.messages.stream(params);
    if(onText)st.on('text',(d,snap)=>onText({text:snap}));
    const msg=await st.finalMessage();
    if(msg.stop_reason==='refusal')throw{code:'refusal'};
    const text=msg.content.filter(b=>b.type==='text').map(b=>b.text).join('');
    return json?parseJSON(text):{text};
  }catch(e){
    if(e instanceof Anth.AuthenticationError)throw{code:'auth'};
    if(e instanceof Anth.RateLimitError)throw{code:'rate_limited'};
    if(e instanceof Anth.APIConnectionError)throw{code:'network'};
    if(e instanceof Anth.APIError)throw{code:'api',status:e.status};
    throw e;
  }
}
function manualAI(prompt,json){
  return new Promise((res,rej)=>{
    openSheet(`<h3>交給 Claude App 處理</h3><p class="mute">還沒設定 API 金鑰，可以手動三步驟完成（或到「設定」輸入金鑰，之後一鍵自動）。</p>
    <div class="row"><button class="btn pri" id="maCp">1. 複製指令</button><a class="btn" href="https://claude.ai/new" target="_blank" rel="noopener">2. 開啟 Claude 貼上送出</a></div>
    <label class="f" for="maIn">3. 把 Claude 的回覆整段複製回來貼上</label><textarea id="maIn" style="min-height:160px"></textarea>
    <div class="row" style="margin-top:12px"><button class="btn pri" id="maOk">完成</button><button class="btn" id="maNo">取消</button></div>`);
    $('#maCp').onclick=async()=>{try{await navigator.clipboard.writeText(prompt);toast('已複製指令')}catch{toast('複製失敗，請到設定輸入金鑰')}};
    $('#maNo').onclick=()=>{closeSheet();rej({code:'cancel'})};
    $('#maOk').onclick=()=>{const t=$('#maIn').value.trim();if(!t)return;try{const v=json?parseJSON(t):{text:t};closeSheet();res(v)}catch{toast('看不懂貼上的內容，請整段複製 Claude 的回覆')}};
  });
}
function aiErr(e){const m={cancel:'',auth:'API 金鑰無效，請到設定檢查',rate_limited:'使用量暫時達上限，請稍後再試',network:'網路連線失敗',refusal:'Claude 無法處理這段內容',badjson:'AI 回覆格式不完整，請再試一次'}[e?.code];if(m!=='')toast(m||('AI 處理失敗'+(e?.status?'（'+e.status+'）':'')))}

/* ---------- sheet ---------- */
function openSheet(html){$('#sheetIn').innerHTML=html;$('#sheet').hidden=false}
function closeSheet(){$('#sheet').hidden=true;$('#sheetIn').innerHTML=''}
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
function confirmSheet(t,msg,ok,fn){openSheet(`<h3>${E(t)}</h3><p>${E(msg)}</p><div class="row" style="margin-top:14px"><button class="btn pri" id="cOk">${E(ok)}</button><button class="btn" id="cNo">取消</button></div>`);$('#cOk').onclick=()=>{closeSheet();fn()};$('#cNo').onclick=closeSheet}

/* ---------- routing ---------- */
function go(v,id,sub){if(R.v==='m'&&v!=='m')stopPlayer();R={v,id:id??null,sub:sub||'sum'};if(v!=='m'){txFilter='all';txQuery=''}render();scrollTo(0,0)}
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)});
function render(){
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-current',(b.dataset.go===R.v||(R.v==='m'&&b.dataset.go==='lib'))?'page':'false'));
  ({rec:vRec,lib:vLib,todo:vTodo,set:vSet,m:vMeeting}[R.v]||vRec)();
}

/* ======================= RECORD ======================= */
function vRec(){
  $('#app').innerHTML=`
  <section class="stage">
    <input id="mTitle" class="title-in" placeholder="會議名稱（例：專案週會）" value="${E(draft.title)}" aria-label="會議名稱">
    <div class="grid2" style="margin-top:10px">
      <input type="datetime-local" id="mDate" value="${E(draft.date)}" aria-label="會議時間">
      <select id="mTpl" aria-label="會議類型">${Object.keys(TPL).map(k=>`<option ${k===draft.template?'selected':''}>${k}</option>`).join('')}</select>
    </div>
    <div class="clock"><span id="timer">${fmtT(elapsedNow())}</span><span id="recState"></span><div class="level"><span id="lvl"></span></div></div>
    <div class="ctrl">
      <button class="round" id="btnStar" aria-label="標記重點">★<br>重點</button>
      <button class="recbtn" id="btnRec" aria-label="開始或暫停"><i></i></button>
      <button class="round" id="btnEnd">結束</button>
    </div>
    ${dict?'':`<p class="note">這個瀏覽器不支援即時聽寫。${isIOS?'iPhone 請確認：設定 → 一般 → 鍵盤 →「啟用聽寫」已開啟；若從主畫面圖示開啟仍不行，請改用 Safari 開啟本網址。':'請改用 Safari（iPhone）或 Chrome。'}仍可錄音、計時並手動速記。</p>`}
  </section>
  <section class="pad">
    <h3>現在誰在說話？<small>點一下切換，之後的句子都標記給他</small></h3>
    <div id="spBar" class="spbar"></div>
    <div class="row" style="margin-top:10px"><button class="btn sm" id="btnSpk">管理與會者</button></div>
    <details style="margin-top:14px"${draft.agenda?' open':''}><summary style="cursor:pointer;min-height:32px">議程（選填，會後 AI 會比對每項是否討論到）</summary>
      <textarea id="mAgenda" placeholder="一行一項，例如：&#10;上週進度&#10;預算調整" style="margin-top:8px">${E(draft.agenda)}</textarea></details>
    <h3>即時逐字稿 <small id="segCount"></small></h3>
    <div id="live"></div>
    <div id="partial" class="partial"></div>
    <form id="typeForm" class="typerow"><input id="typeIn" placeholder="手動補一句（也可按鍵盤上的麥克風）" autocomplete="off"><button class="btn">加入</button></form>
    <div class="box" style="margin-top:22px">
      <h4>匯入既有的錄音逐字稿</h4>
      <p class="mute">iPhone「語音備忘錄」、Teams／Meet 會議記錄等匯出的文字檔都能匯入；帶有「說話者 1、說話者 2」的檔案會保留發言者。支援 .txt、.srt、.vtt。</p>
      <div class="row"><label class="btn sm">選擇檔案<input type="file" id="fileIn" accept=".txt,.srt,.vtt,.md,text/plain,text/vtt" hidden></label><button class="btn sm" id="btnPaste">貼上文字</button>${draft.segs.length?'<button class="btn sm" id="btnClear">清除這次草稿</button>':''}</div>
    </div>
  </section>`;
  renderSpBar();renderLive();updRec();
  const bind=(id,k,ev='input')=>$(id).addEventListener(ev,e=>{draft[k]=e.target.value;saveDraft()});
  bind('#mTitle','title');bind('#mDate','date');bind('#mTpl','template','change');bind('#mAgenda','agenda');
  $('#btnRec').onclick=toggleRec;$('#btnEnd').onclick=askEnd;
  $('#btnStar').onclick=()=>{const l=draft.segs[draft.segs.length-1];if(l&&elapsedNow()-l.t<20){l.star=!l.star;renderLive();toast(l.star?'已把上一句標為重點':'已取消重點')}else{starNext=true;toast('下一句會標為重點')}saveDraft()};
  $('#btnSpk').onclick=()=>speakerSheet(draft,true);
  $('#typeForm').onsubmit=e=>{e.preventDefault();const v=$('#typeIn').value.trim();if(!v)return;addSeg(v,draft.cur);$('#typeIn').value=''};
  $('#fileIn').onchange=async e=>{const f=e.target.files[0];if(!f)return;doImport(await f.text(),f.name);e.target.value=''};
  $('#btnPaste').onclick=()=>{openSheet(`<h3>貼上逐字稿</h3><p class="mute">每行一句；「姓名：內容」或「說話者 1：內容」會自動辨識發言者。沒有標記的句子，可在會後用 AI 推斷。</p><textarea id="pasteIn" style="min-height:220px" placeholder="王經理：今天先看進度&#10;林工程師：會員模組已經完成"></textarea><div class="row" style="margin-top:12px"><button class="btn pri" id="pasteOk">匯入</button><button class="btn" id="pasteNo">取消</button></div>`);
    $('#pasteOk').onclick=()=>{const t=$('#pasteIn').value;closeSheet();if(t.trim())doImport(t,'貼上')};$('#pasteNo').onclick=closeSheet};
  const c=$('#btnClear');if(c)c.onclick=()=>confirmSheet('清除這次草稿？','目前的逐字稿、與會者與錄音都會清空，無法復原。','清除',async()=>{if(rec)pauseRec();await audioFinish('trash');IDB.aDel('trash').catch(()=>{});IDB.aDel(draft.id).catch(()=>{});draft=newDraft();saveDraft();vRec()});
}
function renderSpBar(){
  const el=$('#spBar');if(!el)return;
  el.innerHTML=draft.speakers.map(s=>`<button class="chip" style="--c:${s.color}" data-sp="${s.id}" aria-pressed="${draft.cur===s.id}"><span class="d"></span>${E(s.name)}</button>`).join('')+
   `<button class="chip" style="--c:#8a8380" data-sp="" aria-pressed="${!draft.cur}"><span class="d"></span>不確定（會後 AI 判斷）</button><button class="chip ghost" id="addSp">＋ 新增</button>`;
  el.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{draft.cur=b.dataset.sp;saveDraft();renderSpBar()});
  $('#addSp').onclick=()=>addSpeakerSheet(draft,()=>renderSpBar());
}
function segHTML(m,s,i,o={}){
  const p=spOf(m,s.sp);
  return `<div class="seg${s.star?' star':''}" style="--c:${p.color}" data-i="${i}" data-t="${s.t}"><div class="av">${E(initial(p.name))}</div><div><div class="h"><b>${E(p.name)}</b>${o.play?`<button class="ts" data-play="${s.t}" aria-label="從這裡播放">▶ ${fmtT(s.t)}</button>`:`<span>${fmtT(s.t)}</span>`}${s.star?'<span style="color:var(--accD)">★ 重點</span>':''}${s.ai?`<span class="ai-mark">AI 推斷・${E(s.ai)}</span>`:''}</div><p>${o.hl?hl(s.text,o.hl):E(s.text)}</p></div></div>`;
}
const hl=(t,q)=>E(t).split(E(q)).join(`<mark>${E(q)}</mark>`);
function renderLive(){
  const el=$('#live');if(!el)return;
  el.innerHTML=draft.segs.length?draft.segs.map((s,i)=>segHTML(draft,s,i)).join(''):'<p class="empty">按下紅色按鈕開始，說話內容會即時出現在這裡。點任一句可修改內容或發言者。</p>';
  el.querySelectorAll('.seg').forEach(d=>d.onclick=()=>segSheet(draft,+d.dataset.i,()=>{saveDraft();renderLive()}));
  $('#segCount').textContent=draft.segs.length?draft.segs.length+' 句':'';
  if(rec)el.lastElementChild?.scrollIntoView({block:'nearest'});
}
function addSeg(text,sp){draft.segs.push({id:uid(),t:Math.max(0,elapsedNow()-2),sp:sp||'',text,star:starNext});starNext=false;saveDraft();renderLive()}
function updRec(){
  const b=$('#btnRec');if(!b)return;
  b.classList.toggle('on',rec);b.setAttribute('aria-label',rec?'暫停':'開始');
  $('#recState').textContent=rec?(dict?'聆聽中…說話會自動轉成文字':'錄音中・手動速記模式'):(draft.segs.length||draft.elapsed?'已暫停，按紅鈕繼續':'按下紅鈕開始記錄');
}
function toggleRec(){
  if(rec){pauseRec();return}
  rec=true;tStart=Date.now();
  if(dict){partialSp=null;try{dict.start()}catch{toast('聽寫無法啟動')}}
  audioStart();wakeOn();updRec();
}
function pauseRec(){
  if(!rec)return;draft.elapsed+=(Date.now()-tStart)/1000;rec=false;saveDraft();
  if(dict)dict.stop();audioPause();wakeOff();updRec();
}
setInterval(()=>{if(rec){const t=$('#timer');if(t)t.textContent=fmtT(elapsedNow())}},500);
if(dict){
  dict.onPartial(({text})=>{if(partialSp===null)partialSp=draft.cur;const p=$('#partial');if(p)p.textContent=text});
  dict.onFinal(({text})=>{const t=(text||'').trim();const sp=partialSp??draft.cur;partialSp=null;const p=$('#partial');if(p)p.textContent='';if(t)addSeg(t,sp)});
  dict.onState(({state,reason})=>{
    if(reason==='not_granted'){toast(isIOS?'聽寫未授權：請到 設定 → Safari → 麥克風 及 語音辨識 允許':'未取得麥克風授權')}
    else if(reason==='audio-capture'){toast('麥克風被錄音占用，聽寫失敗；可到設定關閉「同時保存錄音檔」')}
    else if(state==='idle'&&rec&&reason==='ended'){pauseRec();toast('聽寫中斷了，按紅鈕繼續')}});
}
function askEnd(){
  if(!draft.segs.length&&!mr){toast('還沒有任何內容');return}
  pauseRec();
  confirmSheet('結束會議並整理？','逐字稿'+(mr?'與錄音檔':'')+'會存進會議庫，接著由 AI 產生摘要、各發言者重點與待辦。','結束並整理',finishMeeting);
}
async function finishMeeting(){
  const m={id:draft.id,title:draft.title.trim()||'未命名會議',date:draft.date,template:draft.template,duration:Math.round(draft.elapsed||(draft.segs.at(-1)?.t||0)),
    agenda:draft.agenda.split('\n').map(s=>s.trim()).filter(Boolean),speakers:draft.speakers,segs:draft.segs,ai:null,qa:[],created:Date.now()};
  await audioFinish(m.id);
  await saveMeeting(m);
  draft=newDraft();saveDraft();
  go('m',m.id,'sum');
  if(!m.segs.length)return;
  if(S.key){if(m.segs.some(s=>!s.sp)&&m.segs.length>1)await inferSpeakers(m,true);analyze(m)}
}

/* ---------- speakers ---------- */
function makeSpeaker(m,name){const n=m.speakers.reduce((a,s)=>Math.max(a,+s.id.slice(1)||0),0)+1;const s={id:'S'+n,name:name||'發言者 '+String.fromCharCode(64+n),color:COLORS[(n-1)%COLORS.length]};m.speakers.push(s);return s}
function findOrMake(m,name){name=name.trim();return m.speakers.find(s=>s.name===name)||makeSpeaker(m,name)}
function addSpeakerSheet(m,done){
  openSheet(`<h3>新增與會者</h3><p class="mute">可一次輸入多位，用逗號或換行分開。</p><textarea id="spIn" style="min-height:90px" placeholder="王經理, 林工程師"></textarea><div class="row" style="margin-top:12px"><button class="btn pri" id="spOk">新增</button><button class="btn" id="spNo">取消</button></div>`);
  $('#spOk').onclick=()=>{const ns=$('#spIn').value.split(/[,，、\n]/).map(s=>s.trim()).filter(Boolean);let last;ns.forEach(n=>last=findOrMake(m,n));if(last&&m===draft&&!draft.cur)draft.cur=last.id;closeSheet();done()};$('#spNo').onclick=closeSheet;
}
function speakerSheet(m,isDraft){
  const rows=m.speakers.map(s=>`<div class="row" style="margin:8px 0"><span class="av" style="--c:${s.color};flex:none">${E(initial(s.name))}</span><input data-rn="${s.id}" value="${E(s.name)}" style="flex:1" aria-label="名稱"><select data-mg="${s.id}" style="width:auto" aria-label="合併到"><option value="">合併到…</option>${m.speakers.filter(x=>x.id!==s.id).map(x=>`<option value="${x.id}">${E(x.name)}</option>`).join('')}</select></div>`).join('');
  openSheet(`<h3>與會者</h3><p class="mute">改名會套用到整份逐字稿與摘要；若同一人被分成兩個發言者，用「合併到」整併。</p>${rows||'<p class="empty">尚無與會者</p>'}<div class="row" style="margin-top:12px"><button class="btn pri" id="spSave">儲存</button><button class="btn" id="spAdd">＋ 新增</button><button class="btn" id="spNo">關閉</button></div>`);
  $('#spAdd').onclick=()=>addSpeakerSheet(m,()=>speakerSheet(m,isDraft));
  $('#spNo').onclick=closeSheet;
  $('#spSave').onclick=async()=>{
    document.querySelectorAll('[data-rn]').forEach(i=>{const s=m.speakers.find(x=>x.id===i.dataset.rn);if(s&&i.value.trim())s.name=i.value.trim()});
    document.querySelectorAll('[data-mg]').forEach(sel=>{const from=sel.dataset.mg,to=sel.value;if(!to)return;
      m.segs.forEach(s=>{if(s.sp===from)s.sp=to});
      if(m.ai){['points','decisions'].forEach(k=>(m.ai[k]||[]).forEach(p=>{if(p.sp===from)p.sp=to}));(m.ai.todos||[]).forEach(t=>{if(t.owner===from)t.owner=to});m.ai.perSpeaker=(m.ai.perSpeaker||[]).filter(p=>p.sp!==from)}
      m.speakers=m.speakers.filter(x=>x.id!==from);if(m.cur===from)m.cur=to});
    closeSheet();
    if(isDraft){saveDraft();renderSpBar();renderLive()}else{await saveMeeting(m);render()}
  };
}
function segSheet(m,i,done){
  const s=m.segs[i];if(!s)return;
  openSheet(`<h3>編輯這一句 <small>${fmtT(s.t)}</small></h3><label class="f" for="sgT">內容</label><textarea id="sgT">${E(s.text)}</textarea>
  <label class="f">發言者</label><div class="spbar" id="sgSp">${[...m.speakers,UNK].map(p=>`<button class="chip" style="--c:${p.color}" data-sp="${p.id}" aria-pressed="${s.sp===p.id}"><span class="d"></span>${E(p.name)}</button>`).join('')}</div>
  <label style="display:flex;gap:8px;align-items:center;margin:14px 0;min-height:44px"><input type="checkbox" id="sgStar" ${s.star?'checked':''} style="width:22px;height:22px;accent-color:var(--acc)"> 標為重點 ★</label>
  <div class="row"><button class="btn pri" id="sgOk">儲存</button><button class="btn" id="sgDel">刪除這句</button><button class="btn" id="sgNo">取消</button></div>`);
  let sp=s.sp;
  $('#sgSp').querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{sp=b.dataset.sp;$('#sgSp').querySelectorAll('[data-sp]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
  $('#sgOk').onclick=()=>{s.text=$('#sgT').value.trim()||s.text;if(sp!==s.sp){s.sp=sp;delete s.ai}s.star=$('#sgStar').checked;closeSheet();done()};
  $('#sgDel').onclick=()=>{m.segs.splice(i,1);closeSheet();done()};$('#sgNo').onclick=closeSheet;
}

/* ---------- import ---------- */
function tsec(s){if(!s)return null;const p=s.replace(',','.').split(':').map(Number);return p.reduce((a,b)=>a*60+b,0)}
function parseImport(txt){
  txt=txt.replace(/\r/g,'').replace(/^\uFEFF/,'');
  const out=[];let curName='';
  const nameRe=/^(?:\[?(\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d+)?)\]?\s*)?((?:說話者|發言者|講者|Speaker|SPEAKER)[\s_]*\w{1,3}|[^\s:：，。,.!?！？]{1,12})\s*(?:\(?(\d{1,2}:\d{2}(?::\d{2})?)\)?)?\s*[:：]\s*(.+)$/;
  const headRe=/^((?:說話者|發言者|講者|Speaker|SPEAKER)[\s_]*\w{1,3}|[^\s:：，。,.!?！？]{1,12})\s+\(?(\d{1,2}:\d{2}(?::\d{2})?)\)?$/;
  if(/-->/.test(txt)){
    for(const b of txt.split(/\n\s*\n/)){
      const ls=b.split('\n').map(x=>x.trim()).filter(Boolean);const ti=ls.findIndex(l=>/-->/.test(l));if(ti<0)continue;
      const t=tsec(ls[ti].split('-->')[0].trim());let text=ls.slice(ti+1).join(' ');let name='';
      const v=text.match(/<v\s+([^>]+)>/);if(v)name=v[1].trim();text=text.replace(/<[^>]+>/g,'').trim();
      const nm=!name&&text.match(/^([^\s:：]{1,12})[:：]\s*(.+)$/);if(nm){name=nm[1];text=nm[2]}
      if(!text)continue;
      const last=out.at(-1);if(last&&last.name===name&&name&&text.length+last.text.length<120&&t-last.t<8){last.text+=' '+text;continue}
      out.push({t,name,text});
    }
    return out;
  }
  for(let line of txt.split('\n')){
    line=line.trim();if(!line||/^WEBVTT/.test(line))continue;
    let m=line.match(headRe);if(m&&!/[。！？]/.test(line)){curName=m[1];out.push({t:tsec(m[2]),name:curName,text:'',head:1});continue}
    if(/^(說話者|發言者|講者|Speaker)[\s_]*\w{1,3}$/i.test(line)){curName=line;continue}
    m=line.match(nameRe);
    if(m){out.push({t:tsec(m[1]||m[3]),name:m[2],text:m[4]});curName='';continue}
    const tm=line.match(/^\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s+(.+)$/);let t=null;if(tm){t=tsec(tm[1]);line=tm[2]}
    const h=out.at(-1);if(h&&h.head&&!h.text){h.text=line;delete h.head;continue}
    const parts=(curName||line.length<90)?[line]:line.split(/(?<=[。！？!?])/).map(s=>s.trim()).filter(Boolean);
    parts.forEach(p=>out.push({t,name:curName,text:p}));
  }
  return out.filter(x=>x.text);
}
function doImport(txt,src){
  const rows=parseImport(txt);if(!rows.length){toast('讀不到可用的內容');return}
  const base=draft.segs.length?elapsedNow():0;let lastT=base;
  rows.forEach((r,i)=>{const t=r.t!=null?base+r.t:lastT+(i?4:0);lastT=t;const sp=r.name?findOrMake(draft,r.name.replace(/^SPEAKER[\s_]*/,'說話者 ')).id:'';draft.segs.push({id:uid(),t,sp,text:r.text,star:false})});
  draft.elapsed=Math.max(draft.elapsed,lastT+3);
  if(!draft.title&&src!=='貼上')draft.title=src.replace(/\.[^.]+$/,'');
  saveDraft();vRec();
  const unk=rows.filter(r=>!r.name).length;
  toast(`已匯入 ${rows.length} 句`+(unk?`，${unk} 句未標記發言者，結束後可由 AI 推斷`:''));
}

/* ======================= AI tasks ======================= */
function txLines(m,max=110000){let s=m.segs.map((x,i)=>`[${i}] ${x.sp?x.sp+'('+spName(m,x.sp)+')':'?'}：${x.text}`).join('\n');if(s.length>max)s=s.slice(0,max)+'\n…（以下省略）';return s}
function setBusy(id,msg){busy=id?{id,msg}:null;if(R.v==='m')vMeeting()}
const arr=v=>Array.isArray(v)?v:[];
async function analyze(m){
  setBusy(m.id,'AI 正在彙整摘要、各發言者重點與待辦…');
  const prompt=`你是專業的會議記錄秘書。請閱讀逐字稿，用繁體中文（台灣用語）整理。
會議名稱：${m.title}
會議類型：${m.template}。${TPL[m.template]||''}
與會者代號：${m.speakers.map(s=>s.id+'='+s.name).join('、')||'（未提供）'}
議程：${m.agenda.length?m.agenda.join('；'):'（無）'}
今天日期：${today()}；會議日期：${m.date}
逐字稿（? 代表發言者未知）：
${txLines(m)}

只輸出一個 JSON 物件，不要其他文字：
{"summary":"3到5句的整體摘要","points":[{"text":"重點","sp":"S1"}],"decisions":[{"text":"決議","sp":"S1"}],"questions":["尚待釐清的問題"],"perSpeaker":[{"sp":"S1","gist":"此人立場或角色一句話","points":["此人提出的重點"]}],"todos":[{"text":"待辦事項","owner":"S1","due":"YYYY-MM-DD"}],"agenda":[{"item":"議程項目","status":"已討論","note":"一句說明"}],"keywords":["關鍵詞"]}
規則：sp 與 owner 使用與會者代號，無法判斷時給 ""；perSpeaker 涵蓋每位有發言的人；due 只在逐字稿提到期限時填寫，相對日期（週五、下週一）依會議日期換算，沒提到給 ""；沒有議程時 agenda 給 []；status 只能是「已討論」「部分」「未討論」；keywords 5 到 8 個。`;
  try{
    const r=await claude(prompt,{json:true});
    const keep=arr(m.ai?.todos).filter(t=>t.manual);
    const ids=new Set(m.speakers.map(s=>s.id));const ok=v=>ids.has(v)?v:'';
    m.ai={summary:String(r?.summary||''),
      points:arr(r?.points).map(p=>({text:String(p.text||p),sp:ok(p.sp)})),
      decisions:arr(r?.decisions).map(p=>({text:String(p.text||p),sp:ok(p.sp)})),
      questions:arr(r?.questions).map(String),
      perSpeaker:arr(r?.perSpeaker).filter(p=>ids.has(p.sp)).map(p=>({sp:p.sp,gist:String(p.gist||''),points:arr(p.points).map(String)})),
      todos:[...arr(r?.todos).map(t=>({id:uid(),text:String(t.text||''),owner:ok(t.owner)||'',due:/^\d{4}-\d\d-\d\d$/.test(t.due||'')?t.due:'',done:false})),...keep],
      agenda:arr(r?.agenda).map(a=>({item:String(a.item||''),status:['已討論','部分','未討論'].includes(a.status)?a.status:'部分',note:String(a.note||'')})),
      keywords:arr(r?.keywords).map(String).slice(0,10),at:Date.now()};
    await saveMeeting(m);toast('摘要完成');
  }catch(e){aiErr(e)}
  setBusy(null);
}
async function inferSpeakers(m,silent){
  const unk=m.segs.filter(s=>!s.sp).length;
  if(!unk){if(!silent)toast('每一句都已有發言者');return}
  setBusy(m.id,`AI 正在依對話脈絡推斷 ${unk} 句的發言者…`);
  const prompt=`以下是會議逐字稿，部分句子的發言者未知（標為 ?）。請依語意、對話輪替（提問與回答通常是不同人）、稱呼（如「陳設計師，你覺得呢？」的下一句多半是陳設計師）、職務與立場、用詞習慣，推斷每個 ? 句子最可能的發言者。
已知與會者：${m.speakers.map(s=>s.id+'='+s.name).join('、')||'（無）'}
若名單中沒有合適人選，用 "NEW:稱呼" 建立新發言者（例：NEW:主持人、NEW:發言者A），同一個人務必使用相同稱呼。
逐字稿：
${txLines(m,90000)}

只輸出 JSON：{"assign":[{"i":句子編號,"sp":"S1 或 NEW:稱呼","conf":"高/中/低"}]}，只列出 ? 的句子。`;
  try{
    const r=await claude(prompt,{json:true});let n=0;
    arr(r?.assign).forEach(a=>{const s=m.segs[+a.i];if(!s||s.sp||!a.sp)return;let id=String(a.sp);
      if(id.startsWith('NEW:'))id=findOrMake(m,id.slice(4)||'發言者').id;else if(!m.speakers.some(x=>x.id===id))return;
      s.sp=id;s.ai=['高','中','低'].includes(a.conf)?a.conf:'中';n++});
    await saveMeeting(m);toast(`已推斷 ${n} 句的發言者，可點句子修正`);
  }catch(e){aiErr(e)}
  setBusy(null);
}

/* ======================= MEETING ======================= */
let player=null,takes=[],takeUrls=[],playIdx=-1;
function stopPlayer(){try{player?.pause()}catch{}takeUrls.forEach(u=>URL.revokeObjectURL(u));takeUrls=[];takes=[];player=null;playIdx=-1}
async function loadAudio(m){
  if(m.demo||takes.length||m._noAudio)return;
  const list=await IDB.aGet(m.id).catch(()=>null);
  if(!list||!list.length){m._noAudio=true;return}
  takes=list;takeUrls=list.map(t=>URL.createObjectURL(t.blob));
  if(R.v==='m'&&R.id===m.id)vMeeting();
}
function playAt(t){
  if(!takes.length||!player)return;
  let i=0;takes.forEach((k,j)=>{if(k.start<=t)i=j});
  const off=Math.max(0,t-takes[i].start-1);
  const go=()=>{player.currentTime=off;player.play().catch(()=>{})};
  if(playIdx!==i){playIdx=i;player.src=takeUrls[i];player.onloadedmetadata=()=>{go();player.onloadedmetadata=null};player.load()}else go();
}
const SUBS=[['sum','摘要'],['tx','逐字稿'],['spk','發言者'],['todo','待辦'],['qa','問答'],['exp','匯出']];
function vMeeting(){
  const m=getM(R.id);if(!m){go('lib');return}
  if(R._mid!==m.id){stopPlayer();R._mid=m.id}
  loadAudio(m);
  const unk=m.segs.filter(s=>!s.sp).length;
  const keepSrc=player&&playIdx>=0?{t:player.currentTime,i:playIdx,p:!player.paused}:null;
  $('#app').innerHTML=`<section class="mhead">
    <button class="back" id="mBack">‹ 會議庫</button>
    <h2>${E(m.title)}${m.demo?'<span class="demo" style="color:inherit;border-color:currentColor">示範資料</span>':''}</h2>
    <div class="meta">${E(fmtDate(m.date))}・${fmtDur(m.duration)}・${m.speakers.length} 位發言者・${E(m.template)}${takes.length?'・有錄音':''}</div>
    <nav class="sub">${SUBS.map(([k,l])=>`<button data-sub="${k}" aria-current="${R.sub===k}">${l}</button>`).join('')}</nav>
  </section>
  <section class="pad">
    ${takes.length?`<div class="player"><audio id="player" controls preload="metadata"></audio></div>`:''}
    ${busy&&busy.id===m.id?`<div class="banner"><span class="spin"></span>${E(busy.msg)}</div>`:''}
    ${unk&&!busy?`<div class="box"><b>${unk} 句尚未標記發言者。</b><p class="mute" style="margin:4px 0 8px">可點句子手動指定，或讓 AI 依對話脈絡推斷（依文字內容判斷，非聲紋）。</p><button class="btn sm pri" id="doInfer">AI 推斷發言者</button></div>`:''}
    <div id="subv"></div>
  </section>`;
  const oldPlayer=player;player=$('#player');
  if(player){
    if(keepSrc){playIdx=keepSrc.i;player.src=takeUrls[keepSrc.i];player.onloadedmetadata=()=>{player.currentTime=keepSrc.t;if(keepSrc.p)player.play().catch(()=>{});player.onloadedmetadata=null}}
    else{playIdx=0;player.src=takeUrls[0]}
    player.ontimeupdate=()=>{const t=player.currentTime+(takes[playIdx]?.start||0);let cur=null;document.querySelectorAll('#txl .seg').forEach(d=>{if(+d.dataset.t<=t)cur=d;d.classList.remove('now')});cur?.classList.add('now')};
    player.onended=()=>{if(playIdx<takes.length-1){playIdx++;player.src=takeUrls[playIdx];player.play().catch(()=>{})}};
  }
  if(oldPlayer&&oldPlayer!==player)try{oldPlayer.pause()}catch{}
  $('#mBack').onclick=()=>go('lib');
  document.querySelectorAll('[data-sub]').forEach(b=>b.onclick=()=>{R.sub=b.dataset.sub;vMeeting()});
  const di=$('#doInfer');if(di)di.onclick=()=>inferSpeakers(m);
  ({sum:sSum,tx:sTx,spk:sSpk,todo:sTodo,qa:sQa,exp:sExp}[R.sub]||sSum)(m,$('#subv'));
}
const tagH=(m,id)=>id?`<span class="tag" style="--c:${spOf(m,id).color}">${E(spName(m,id))}</span>`:'';
function sSum(m,el){
  const a=m.ai;
  if(!a){el.innerHTML=`<div class="box"><h4>還沒有 AI 摘要</h4><p class="mute">${S.key?'':'尚未設定 API 金鑰：可用 Claude App 手動完成，或到「設定」輸入金鑰。'}</p><button class="btn pri" id="doAn">產生摘要與重點</button></div><button class="btn sm" id="delM" style="margin-top:12px">刪除這場會議</button>`;$('#doAn').onclick=()=>analyze(m);bindDel(m);return}
  const list=xs=>xs.length?`<ul class="pts">${xs.map(p=>`<li><span>${E(p.text)}</span>${tagH(m,p.sp)}</li>`).join('')}</ul>`:'<p class="mute">無</p>';
  el.innerHTML=`<p class="lead">${E(a.summary)}</p>
  ${a.keywords.length?`<div class="kw">${a.keywords.map(k=>`<span>${E(k)}</span>`).join('')}</div>`:''}
  <h3>決議</h3>${list(a.decisions)}
  <h3>重點</h3>${list(a.points)}
  <h3>各發言者重點 <small>依人聲區分</small></h3>
  <div class="spk">${a.perSpeaker.map(p=>{const s=spOf(m,p.sp);return `<div class="box" style="--c:${s.color}"><h4>${E(s.name)}</h4><p style="margin:0">${E(p.gist)}</p>${p.points.length?`<ul>${p.points.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:''}</div>`}).join('')}</div>
  ${a.agenda.length?`<h3>議程完成度</h3><div class="agenda">${a.agenda.map(g=>`<div class="bar"><span>${E(g.item)}</span><div class="t"><span style="width:${g.status==='已討論'?100:g.status==='部分'?50:4}%"></span></div><span class="n" style="font-size:13px">${E(g.status)}</span></div>${g.note?`<p class="mute" style="margin:-4px 0 6px">${E(g.note)}</p>`:''}`).join('')}</div>`:''}
  ${a.questions.length?`<h3>尚待釐清</h3><ul class="pts">${a.questions.map(q=>`<li>${E(q)}</li>`).join('')}</ul>`:''}
  <h3>待辦 <small>${a.todos.filter(t=>!t.done).length} 項未完成</small></h3>
  <ul class="pts">${a.todos.map(t=>`<li><span>${t.done?'✓ ':''}${E(t.text)}</span><span class="row">${tagH(m,t.owner)}${t.due?`<span class="mute">期限 ${E(t.due)}</span>`:''}</span></li>`).join('')||'<li class="mute">無</li>'}</ul>
  <div class="row" style="margin-top:18px"><button class="btn sm" id="reAn">重新整理摘要</button><button class="btn sm" id="delM">刪除這場會議</button></div>`;
  $('#reAn').onclick=()=>analyze(m);bindDel(m);
}
function bindDel(m){$('#delM').onclick=()=>confirmSheet('刪除這場會議？','逐字稿、摘要、待辦與錄音檔都會刪除，無法復原。','刪除',async()=>{stopPlayer();await deleteMeeting(m);go('lib')})}
function txList(m){return m.segs.map((s,i)=>[s,i]).filter(([s])=>(txFilter==='all'||(txFilter==='star'?s.star:s.sp===txFilter))&&(!txQuery||s.text.includes(txQuery)))}
function sTx(m,el){
  el.innerHTML=`<div class="seg-btns" style="margin:14px 0 8px">
    <button class="btn sm" data-f="all" aria-pressed="${txFilter==='all'}">全部</button>
    ${[...m.speakers,...(m.segs.some(s=>!s.sp)?[UNK]:[])].map(s=>`<button class="btn sm" data-f="${s.id}" aria-pressed="${txFilter===s.id}" style="color:${s.color}">${E(s.name)}</button>`).join('')}
    <button class="btn sm" data-f="star" aria-pressed="${txFilter==='star'}">★ 重點</button></div>
  <div class="row"><input id="txQ" type="search" placeholder="搜尋逐字稿" value="${E(txQuery)}" style="flex:1"><button class="btn sm" id="spMng">管理發言者</button></div>
  <div id="txl"></div>`;
  const draw=()=>{const l=$('#txl');l.innerHTML=txList(m).map(([s,i])=>segHTML(m,s,i,{hl:txQuery,play:takes.length>0})).join('')||'<p class="empty">沒有符合的句子</p>';
    l.querySelectorAll('.seg').forEach(d=>d.onclick=e=>{const p=e.target.closest('[data-play]');if(p){playAt(+p.dataset.play);return}segSheet(m,+d.dataset.i,async()=>{await saveMeeting(m);vMeeting()})})};
  el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{txFilter=b.dataset.f;sTx(m,el)});
  $('#txQ').oninput=e=>{txQuery=e.target.value;draw()};
  $('#spMng').onclick=()=>speakerSheet(m,false);
  draw();
}
function sSpk(m,el){
  const stat=m.speakers.map(s=>{const ss=m.segs.filter(x=>x.sp===s.id);return{s,n:ss.length,c:ss.reduce((a,x)=>a+x.text.length,0)}}).sort((a,b)=>b.c-a.c);
  const tot=stat.reduce((a,x)=>a+x.c,0)||1;const max=Math.max(...stat.map(x=>x.c),1);
  const per=id=>m.ai?.perSpeaker?.find(p=>p.sp===id);
  el.innerHTML=`<h3>發言比例 <small>依文字量估算</small></h3>
  ${stat.map(x=>`<div class="bar" style="--c:${x.s.color}"><span class="tag" style="--c:${x.s.color}">${E(x.s.name)}</span><div class="t"><span style="width:${x.c/max*100}%"></span></div><span class="n">${Math.round(x.c/tot*100)}%</span></div>`).join('')||'<p class="mute">尚無發言者</p>'}
  <div class="spk" style="margin-top:18px">${stat.map(x=>{const p=per(x.s.id);const todos=(m.ai?.todos||[]).filter(t=>t.owner===x.s.id);return `<div class="box" style="--c:${x.s.color}"><h4>${E(x.s.name)}</h4><p class="mute" style="margin:0 0 4px">${x.n} 句・約 ${fmtDur(x.c/4)}</p>${p?`<p style="margin:0">${E(p.gist)}</p><ul>${p.points.map(y=>`<li>${E(y)}</li>`).join('')}</ul>`:''}${todos.length?`<p style="margin:8px 0 0"><b>負責：</b>${todos.map(t=>E(t.text)).join('；')}</p>`:''}<button class="btn sm" data-only="${x.s.id}" style="margin-top:10px">只看他的發言</button></div>`}).join('')}</div>
  <button class="btn sm" id="spMng" style="margin-top:16px">改名／合併發言者</button>`;
  el.querySelectorAll('[data-only]').forEach(b=>b.onclick=()=>{txFilter=b.dataset.only;R.sub='tx';vMeeting()});
  $('#spMng').onclick=()=>speakerSheet(m,false);
}
function todoRow(m,t,showM){
  return `<div class="todo${t.done?' done':''}"><input type="checkbox" data-td="${E(m.id)}|${E(t.id)}" ${t.done?'checked':''} aria-label="完成"><div><div class="tx">${E(t.text)}</div><div class="meta">${showM?`<button class="back" data-om="${E(m.id)}" style="font-size:13px">${E(m.title)}</button>`:''}
  <select data-own="${E(m.id)}|${E(t.id)}" style="width:auto;padding:4px 8px;font-size:14px" aria-label="負責人"><option value="">未指派</option>${m.speakers.map(s=>`<option value="${s.id}" ${t.owner===s.id?'selected':''}>${E(s.name)}</option>`).join('')}</select>
  <input type="date" data-due="${E(m.id)}|${E(t.id)}" value="${E(t.due)}" aria-label="期限">${t.due&&!t.done&&t.due<today()?'<b style="color:var(--accD)">已逾期</b>':''}</div></div></div>`;
}
function bindTodos(el,after){
  const find=v=>{const[mid,tid]=v.split('|');const m=getM(mid);return[m,m?.ai?.todos.find(t=>t.id===tid)]};
  el.querySelectorAll('[data-td]').forEach(c=>c.onchange=async()=>{const[m,t]=find(c.dataset.td);if(!t)return;t.done=c.checked;await saveMeeting(m);after()});
  el.querySelectorAll('[data-own]').forEach(c=>c.onchange=async()=>{const[m,t]=find(c.dataset.own);if(!t)return;t.owner=c.value;await saveMeeting(m)});
  el.querySelectorAll('[data-due]').forEach(c=>c.onchange=async()=>{const[m,t]=find(c.dataset.due);if(!t)return;t.due=c.value;await saveMeeting(m)});
  el.querySelectorAll('[data-om]').forEach(b=>b.onclick=()=>go('m',b.dataset.om,'todo'));
}
function sTodo(m,el){
  const ts=m.ai?.todos||[];
  el.innerHTML=`<h3>待辦事項 <small>勾選完成，可改負責人與期限</small></h3>${ts.map(t=>todoRow(m,t)).join('')||'<p class="empty">尚無待辦</p>'}
  <form id="tdF" class="typerow"><input id="tdIn" placeholder="新增一項待辦" autocomplete="off"><button class="btn">新增</button></form>`;
  bindTodos(el,()=>sTodo(m,el));
  $('#tdF').onsubmit=async e=>{e.preventDefault();const v=$('#tdIn').value.trim();if(!v)return;m.ai=m.ai||{summary:'',points:[],decisions:[],questions:[],perSpeaker:[],todos:[],agenda:[],keywords:[]};m.ai.todos.push({id:uid(),text:v,owner:'',due:'',done:false,manual:true});await saveMeeting(m);sTodo(m,el)};
}
function sQa(m,el){
  const sugg=['這次會議最重要的結論是什麼？','誰對哪件事有疑慮？','有哪些事情還沒有負責人？',...m.speakers.slice(0,2).map(s=>`${s.name}的主要觀點是什麼？`)];
  el.innerHTML=`<h3>問這場會議 <small>AI 依逐字稿回答，會註明是誰說的</small></h3>
  <div class="qs" style="margin-bottom:10px">${sugg.map(q=>`<button class="btn sm" data-q="${E(q)}">${E(q)}</button>`).join('')}</div>
  <form id="qaF" class="typerow"><input id="qaIn" placeholder="例如：預算最後怎麼決定？" autocomplete="off"><button class="btn pri">問</button></form>
  <div id="qaL">${[...(m.qa||[])].reverse().map(x=>`<div class="qa"><b>${E(x.q)}</b><div>${E(x.a)}</div></div>`).join('')}</div>`;
  const ask=async q=>{if(!q)return;const box=document.createElement('div');box.className='qa';box.innerHTML=`<b>${E(q)}</b><div>思考中…</div>`;$('#qaL').prepend(box);const out=box.querySelector('div');
    try{const r=await claude(`根據以下會議內容回答問題。用繁體中文，簡潔清楚；提到觀點時註明是誰說的；內容裡沒有答案就直說沒有提到。\n會議：${m.title}（${m.date}）\n與會者：${m.speakers.map(s=>s.name).join('、')}\n逐字稿：\n${txLines(m)}\n\n問題：${q}`,{onText:({text})=>{out.textContent=text}});
      out.textContent=r.text;m.qa=[...(m.qa||[]),{q,a:r.text}];await saveMeeting(m)}catch(e){box.remove();aiErr(e)}};
  el.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>ask(b.dataset.q));
  $('#qaF').onsubmit=e=>{e.preventDefault();const q=$('#qaIn').value.trim();$('#qaIn').value='';ask(q)};
}

/* ---------- export ---------- */
function mask(s){return s.replace(/[A-Z][12]\d{8}/g,'[身分證號已遮蔽]').replace(/\b(?:\d{4}[-\s]?){3}\d{4}\b/g,'[卡號已遮蔽]').replace(/09\d{2}[-\s]?\d{3}[-\s]?\d{3}/g,'[手機已遮蔽]').replace(/\(?0\d{1,2}\)?[-\s]?\d{3,4}[-\s]?\d{4}/g,'[電話已遮蔽]').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g,'[Email 已遮蔽]')}
function buildExport(m,kind,o){
  const a=m.ai||{summary:'',points:[],decisions:[],questions:[],perSpeaker:[],todos:[],agenda:[],keywords:[]};
  const N=id=>spName(m,id),who=id=>id?`（${N(id)}）`:'';
  const names=m.speakers.map(s=>s.name).join('、')||'—';
  const tx=()=>m.segs.map(s=>`[${fmtT(s.t)}] ${s.sp?N(s.sp):'未標記'}：${s.text}`).join('\n');
  let s='';
  if(kind==='minutes'){
    s=`# ${m.title}\n\n- 時間：${fmtDate(m.date)}\n- 時長：${fmtDur(m.duration)}\n- 與會者：${names}\n- 類型：${m.template}\n\n## 摘要\n${a.summary||'（尚未產生）'}\n`;
    if(a.decisions.length)s+=`\n## 決議\n${a.decisions.map(p=>`- ${p.text}${who(p.sp)}`).join('\n')}\n`;
    if(a.points.length)s+=`\n## 重點\n${a.points.map(p=>`- ${p.text}${who(p.sp)}`).join('\n')}\n`;
    if(a.perSpeaker.length)s+=`\n## 各發言者重點\n${a.perSpeaker.map(p=>`### ${N(p.sp)}\n${p.gist}\n${p.points.map(x=>'- '+x).join('\n')}`).join('\n\n')}\n`;
    if(a.agenda.length)s+=`\n## 議程完成度\n${a.agenda.map(g=>`- ${g.item}：${g.status}${g.note?'，'+g.note:''}`).join('\n')}\n`;
    if(a.todos.length)s+=`\n## 待辦事項\n| 事項 | 負責人 | 期限 | 狀態 |\n|---|---|---|---|\n${a.todos.map(t=>`| ${t.text} | ${N(t.owner)||'未指派'} | ${t.due||'—'} | ${t.done?'完成':'進行中'} |`).join('\n')}\n`;
    if(a.questions.length)s+=`\n## 尚待釐清\n${a.questions.map(q=>'- '+q).join('\n')}\n`;
    if(o.tx)s+=`\n## 逐字稿\n${tx()}\n`;
  }else if(kind==='email'){
    s=`主旨：【會議記錄】${m.title}（${fmtDate(m.date).replace(/（.*$/,'')}）\n\n各位好，\n\n感謝參與今天的會議，以下為會議記錄重點，請大家確認：\n\n【摘要】\n${a.summary||'—'}\n`;
    if(a.decisions.length)s+=`\n【決議】\n${a.decisions.map((p,i)=>`${i+1}. ${p.text}`).join('\n')}\n`;
    if(a.todos.length)s+=`\n【待辦與負責人】\n${a.todos.filter(t=>!t.done).map((t,i)=>`${i+1}. ${t.text}｜${N(t.owner)||'待指派'}${t.due?'｜'+t.due+' 前':''}`).join('\n')}\n`;
    if(a.questions.length)s+=`\n【待釐清】\n${a.questions.map(q=>'・'+q).join('\n')}\n`;
    s+=`\n如有遺漏或需要修正，請直接回覆這封信。謝謝！`;
    if(o.tx)s+=`\n\n—— 附：逐字稿 ——\n${tx()}`;
  }else if(kind==='line'){
    s=`📌 ${m.title}｜${fmtDate(m.date)}\n${a.summary||''}\n`;
    if(a.decisions.length)s+=`\n✅ 決議\n${a.decisions.map(p=>'・'+p.text).join('\n')}\n`;
    if(a.todos.length)s+=`\n📝 待辦\n${a.todos.filter(t=>!t.done).map(t=>`・${N(t.owner)?'@'+N(t.owner)+' ':''}${t.text}${t.due?'（'+t.due.slice(5)+'）':''}`).join('\n')}`;
  }else if(kind==='tx'){s=`${m.title}\n${fmtDate(m.date)}・與會者：${names}\n\n${tx()}`}
  return o.mask?mask(s):s;
}
async function shareFiles(files,title){
  try{if(navigator.canShare&&navigator.canShare({files})){await navigator.share({files,title});return}}catch(e){if(e?.name==='AbortError')return}
  files.forEach(f=>{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)});
}
const safeName=m=>`${m.title.replace(/[\\/:*?"<>|]/g,'_')}_${m.date.slice(0,10)}`;
function sExp(m,el){
  let kind=lsGet('mtg.expKind','minutes');const o=lsGet('mtg.expOpt',{tx:false,mask:false});
  const K=[['minutes','正式會議記錄'],['email','追蹤 Email'],['line','LINE 精簡版'],['tx','純逐字稿'],['en','英文版（AI）']];
  el.innerHTML=`<h3>匯出與分享</h3>
  <div class="seg-btns">${K.map(([k,l])=>`<button class="btn sm" data-k="${k}" aria-pressed="${kind===k}">${l}</button>`).join('')}</div>
  <div class="row" style="margin:12px 0">
    <label class="row" style="min-height:44px"><input type="checkbox" id="oTx" ${o.tx?'checked':''} style="width:22px;height:22px;accent-color:var(--acc)"> 附上逐字稿</label>
    <label class="row" style="min-height:44px"><input type="checkbox" id="oMask" ${o.mask?'checked':''} style="width:22px;height:22px;accent-color:var(--acc)"> 遮蔽個資（電話、身分證、Email、卡號）</label>
  </div>
  <pre class="out" id="expOut"></pre>
  <div class="row"><button class="btn pri" id="cp">複製</button><button class="btn" id="shTxt">分享／存成檔案</button>${takes.length?'<button class="btn" id="shAud">分享錄音檔</button>':''}</div>`;
  const out=$('#expOut');
  const draw=async()=>{lsSet('mtg.expKind',kind);lsSet('mtg.expOpt',o);el.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===kind));
    if(kind!=='en'){out.textContent=buildExport(m,kind,o);return}
    out.textContent='翻譯中…';
    try{const r=await claude(`Translate these meeting minutes from Traditional Chinese into clear business English. Keep the Markdown structure and people's names (romanize names in parentheses after the original). Output only the translation.\n\n${buildExport(m,'minutes',{tx:false,mask:o.mask})}`,{onText:({text})=>{out.textContent=text}});out.textContent=o.mask?mask(r.text):r.text}catch(e){out.textContent='';aiErr(e)}};
  el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{kind=b.dataset.k;draw()});
  $('#oTx').onchange=e=>{o.tx=e.target.checked;draw()};$('#oMask').onchange=e=>{o.mask=e.target.checked;draw()};
  $('#cp').onclick=async()=>{try{await navigator.clipboard.writeText(out.textContent);toast('已複製，可貼到 Email、LINE 或文件')}catch{toast('複製失敗，請長按文字選取')}};
  $('#shTxt').onclick=()=>shareFiles([new File([out.textContent],safeName(m)+(kind==='minutes'||kind==='en'?'.md':'.txt'),{type:'text/plain'})],m.title);
  const sa=$('#shAud');if(sa)sa.onclick=()=>shareFiles(takes.map((t,i)=>new File([t.blob],`${safeName(m)}${takes.length>1?'_'+(i+1):''}.${/webm/.test(t.blob.type)?'webm':'m4a'}`,{type:t.blob.type})),m.title);
  draw();
}

/* ======================= LIBRARY ======================= */
function vLib(){
  const all=allMeetings();
  const q=libQuery.trim();
  const list=all.filter(m=>!q||m.title.includes(q)||m.speakers.some(s=>s.name.includes(q))||m.ai?.summary?.includes(q)||m.segs.some(s=>s.text.includes(q)));
  const open=all.reduce((a,m)=>a+(m.ai?.todos||[]).filter(t=>!t.done).length,0);
  const mins=Math.round(all.reduce((a,m)=>a+(m.duration||0),0)/60);
  $('#app').innerHTML=`<section class="hero"><h2>會議庫</h2><p style="margin:0;font-size:17px">${all.length} 場會議・共 ${mins} 分鐘・${open} 項待辦未完成</p></section>
  <section class="pad">
    <div class="row" style="margin-top:14px"><input id="libQ" type="search" placeholder="搜尋標題、發言者或內容" value="${E(libQuery)}" style="flex:1"></div>
    <div class="box"><h4>問所有會議</h4><p class="mute" style="margin:0 0 8px">跨會議查詢，例如「上個月關於預算的決定有哪些？」</p><form id="xF" class="typerow" style="margin:0"><input id="xIn" autocomplete="off" placeholder="輸入問題"><button class="btn pri">問</button></form><div id="xOut" class="qa" style="border:0;white-space:pre-wrap"></div></div>
    <div id="libL"></div>
  </section>`;
  const draw=()=>{const q=libQuery.trim();const list=all.filter(m=>!q||m.title.includes(q)||m.speakers.some(s=>s.name.includes(q))||m.ai?.summary?.includes(q)||m.segs.some(s=>s.text.includes(q)));
    $('#libL').innerHTML=list.map(m=>`<button class="card" data-m="${E(m.id)}"><b>${E(m.title)}${m.demo?'<span class="demo">示範資料</span>':''}</b><span class="mute">${E(fmtDate(m.date))}・${fmtDur(m.duration)}・${m.segs.length} 句</span><span class="dots">${m.speakers.slice(0,6).map(s=>`<span class="tag" style="--c:${s.color}">${E(s.name)}</span>`).join('')}</span>${m.ai?.summary?`<p>${E(m.ai.summary)}</p>`:'<p>尚未產生摘要</p>'}</button>`).join('')||'<p class="empty">'+(q?'沒有符合的會議':'還沒有會議，到「錄音」開始第一場吧')+'</p>';
    document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>go('m',b.dataset.m,'sum'))};
  draw();
  $('#libQ').oninput=e=>{libQuery=e.target.value;draw()};
  $('#xF').onsubmit=async e=>{e.preventDefault();const q=$('#xIn').value.trim();if(!q)return;const out=$('#xOut');out.textContent='查詢中…';
    const dig=all.slice(0,40).map(m=>`### ${m.title}（${m.date}）與會者：${m.speakers.map(s=>s.name).join('、')}\n${m.ai?`摘要：${m.ai.summary}\n決議：${m.ai.decisions.map(d=>d.text+(d.sp?'('+spName(m,d.sp)+')':'')).join('；')}\n重點：${m.ai.points.map(d=>d.text+(d.sp?'('+spName(m,d.sp)+')':'')).join('；')}\n待辦：${m.ai.todos.map(t=>t.text+'/'+(spName(m,t.owner)||'未指派')+(t.done?'/完成':'')).join('；')}`:'逐字稿節錄：'+m.segs.slice(0,60).map(s=>spName(m,s.sp)+'：'+s.text).join(' ').slice(0,1500)}`).join('\n\n');
    try{const r=await claude(`以下是多場會議的摘要。請用繁體中文回答問題，註明出自哪一場會議與誰說的；找不到就直說。\n\n${dig}\n\n問題：${q}`,{onText:({text})=>{out.textContent=text}});out.textContent=r.text}catch(err){out.textContent='';aiErr(err)}};
}

/* ======================= TODOS ======================= */
function vTodo(){
  const items=[];allMeetings().forEach(m=>(m.ai?.todos||[]).forEach(t=>items.push([m,t])));
  const show=items.filter(([,t])=>todoFilter==='all'||!t.done);
  const groups={};show.forEach(([m,t])=>{const k=spName(m,t.owner)||'未指派';(groups[k]=groups[k]||[]).push([m,t])});
  const late=items.filter(([,t])=>!t.done&&t.due&&t.due<today()).length;
  $('#app').innerHTML=`<section class="hero"><h2>待辦追蹤</h2><p style="margin:0;font-size:17px">${items.filter(([,t])=>!t.done).length} 項進行中・${late} 項逾期・${items.filter(([,t])=>t.done).length} 項已完成</p></section>
  <section class="pad"><div class="seg-btns" style="margin-top:14px"><button class="btn sm" data-tf="open" aria-pressed="${todoFilter==='open'}">未完成</button><button class="btn sm" data-tf="all" aria-pressed="${todoFilter==='all'}">全部</button></div>
  <div id="tdl">${Object.entries(groups).sort((a,b)=>b[1].length-a[1].length).map(([k,xs])=>`<h3>${E(k)} <small>${xs.length} 項</small></h3>${xs.sort((a,b)=>(a[1].due||'9')<(b[1].due||'9')?-1:1).map(([m,t])=>todoRow(m,t,true)).join('')}`).join('')||'<p class="empty">沒有待辦事項</p>'}</div></section>`;
  document.querySelectorAll('[data-tf]').forEach(b=>b.onclick=()=>{todoFilter=b.dataset.tf;vTodo()});
  bindTodos($('#tdl'),vTodo);
}

/* ======================= SETTINGS ======================= */
async function vSet(){
  let usage='';try{const e=await navigator.storage?.estimate?.();if(e)usage=`已使用 ${(e.usage/1048576).toFixed(1)} MB`}catch{}
  $('#app').innerHTML=`<section class="hero"><h2>設定</h2><p style="margin:0;font-size:17px">所有會議、錄音都只存在這支手機裡。${E(usage)}</p></section>
  <section class="pad">
    ${isIOS&&!standalone?`<div class="box"><h4>安裝到主畫面</h4><p style="margin:0">在 Safari 點下方「分享」按鈕 →「加入主畫面」，之後就能像 App 一樣從桌面開啟、全螢幕使用。</p></div>`:''}
    <h3>AI 整理（Claude）</h3>
    <label class="f" for="sKey">Anthropic API 金鑰</label>
    <input id="sKey" type="password" autocomplete="off" placeholder="sk-ant-…" value="${E(S.key)}">
    <p class="mute">到 console.anthropic.com 建立金鑰後貼上；金鑰只存在這支手機。沒有金鑰也能用：AI 功能會改成「複製到 Claude App 處理再貼回來」。</p>
    <label class="f" for="sModel">模型</label>
    <select id="sModel">${MODELS.map(([v,l])=>`<option value="${v}" ${S.model===v?'selected':''}>${l}</option>`).join('')}</select>
    <div class="row" style="margin-top:10px"><button class="btn sm" id="sTest">測試連線</button><span id="sTestR" class="mute"></span></div>
    <h3>錄音與聽寫</h3>
    <label class="f" for="sLang">聽寫語言</label>
    <select id="sLang">${LANGS.map(([v,l])=>`<option value="${v}" ${S.lang===v?'selected':''}>${l}</option>`).join('')}</select>
    <label class="row" style="min-height:44px;margin-top:10px"><input type="checkbox" id="sAud" ${S.audio?'checked':''} style="width:22px;height:22px;accent-color:var(--acc)"> 同時保存錄音檔（可回放、點句子跳到該段）</label>
    <p class="mute">若開啟後即時聽寫抓不到聲音，代表這台手機無法同時錄音與聽寫，請關閉此項。</p>
    <h3>備份</h3>
    <p class="mute">資料只在這支手機；刪除 App 或清除 Safari 資料會一併消失，建議定期備份（備份不含錄音檔）。</p>
    <div class="row"><button class="btn sm" id="bkOut">匯出備份</button><label class="btn sm">匯入備份<input type="file" id="bkIn" accept=".json,application/json" hidden></label>${lsGet('mtg.demoHide',false)?'<button class="btn sm" id="demoBack">顯示示範會議</button>':''}</div>
    <h3>使用小提醒</h3>
    <ul class="pts">
      <li>iPhone 的即時聽寫使用 Siri 語音辨識：請到 設定 → 一般 → 鍵盤，開啟「啟用聽寫」；第一次使用時允許麥克風與語音辨識。</li>
      <li>錄音時請保持畫面開啟（App 會盡量讓螢幕不自動鎖定）；切到其他 App 或鎖定螢幕時會暫停，回來按紅鈕繼續。</li>
      <li>發言者靠你點選切換，或會後由 AI 依對話脈絡推斷，可逐句修正；這一版不分析聲紋。</li>
      <li>手機放在桌子中央、離每位發言者差不多距離，辨識最準。錄音前請先告知與會者並取得同意。</li>
    </ul>
    <p class="mute" style="margin-top:16px">${dict?'此瀏覽器支援即時聽寫':'此瀏覽器不支援即時聽寫'}・${window.MediaRecorder?'支援錄音':'不支援錄音'}</p>
  </section>`;
  $('#sKey').onchange=e=>{S.key=e.target.value.trim();saveS();toast(S.key?'已儲存金鑰':'已移除金鑰')};
  $('#sModel').onchange=e=>{S.model=e.target.value;saveS()};
  $('#sLang').onchange=e=>{S.lang=e.target.value;saveS()};
  $('#sAud').onchange=e=>{S.audio=e.target.checked;saveS()};
  $('#sTest').onclick=async()=>{const r=$('#sTestR');if(!S.key){r.textContent='請先輸入金鑰';return}r.textContent='測試中…';try{const x=await claude('只回覆「連線成功」四個字。');r.textContent=x.text.trim().slice(0,20)}catch(e){r.textContent='';aiErr(e)}};
  $('#bkOut').onclick=()=>shareFiles([new File([JSON.stringify({app:'meetnote',v:1,at:new Date().toISOString(),meetings},null,1)],`會議記錄備份_${today()}.json`,{type:'application/json'})],'會議記錄備份');
  $('#bkIn').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());const ms=arr(d.meetings).filter(m=>m&&m.id&&Array.isArray(m.segs));let n=0;for(const m of ms){if(!meetings.some(x=>x.id===m.id)){await IDB.put(m);meetings.push(m);n++}}meetings.sort((a,b)=>(b.date||'').localeCompare(a.date||''));toast(`已匯入 ${n} 場會議`)}catch{toast('備份檔格式不正確')}e.target.value=''};
  const db=$('#demoBack');if(db)db.onclick=()=>{lsSet('mtg.demoHide',false);toast('已恢復示範會議')};
}

/* ======================= BOOT ======================= */
document.body.classList.add('ai');
draft=lsGet('mtg.draft',null)||newDraft();
render();
IDB.all().then(ms=>{meetings=(ms||[]).sort((a,b)=>(b.date||'').localeCompare(a.date||''));if(R.v!=='rec')render()}).catch(()=>toast('無法開啟本機資料庫（Safari 無痕模式不支援）'));
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
