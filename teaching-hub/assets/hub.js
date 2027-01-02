/* Teaching Hub v2 shared layer. Progress is stored only in this browser (localStorage). No network calls. */
(function(){
'use strict';
var D=window.TM_DATA||{};var KEY='tmhub.v1',DAY=864e5,INTERVALS=[0,1,3,7,14,30];
var scr=document.currentScript;var ROOT=scr?new URL('../../',scr.src).href:'';
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function hash(s){var h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return h.toString(36)}
function qid(t){return 'q'+hash(String(t).trim())}
var mem=null;
function load(){if(mem)return mem;try{mem=JSON.parse(localStorage.getItem(KEY))}catch(e){}if(!mem||mem.v!==1)mem={v:1,visits:{},done:{},q:{},daily:{},created:Date.now()};return mem}
function save(){try{localStorage.setItem(KEY,JSON.stringify(mem))}catch(e){}}
function iso(t){return new Date(t.getTime()-t.getTimezoneOffset()*6e4).toISOString().slice(0,10)}
function today(){return iso(new Date())}
function storageOK(){try{localStorage.setItem('tmhub.t','1');localStorage.removeItem('tmhub.t');return true}catch(e){return false}}
function url(p){return ROOT+p}

/* ---------- progress ---------- */
function visit(k){var s=load();if(!s.visits[k])s.visits[k]=Date.now();save()}
function complete(k){var s=load();s.done[k]=Date.now();if(!s.visits[k])s.visits[k]=Date.now();save()}
function pageKey(){var p=location.pathname,h=location.hash;
  if(/periop-quiz/.test(p))return'quiz';if(/periop-odyssey/.test(p))return'ody';if(/one-day-knee/.test(p))return'c6';
  if(/consult-simulator\/lab/.test(p)){var m=/^#case-([1-5])$/.exec(h);return m?'c'+m[1]:null}return null}
function trackPage(){var k=pageKey();if(k)visit(k)}

/* ---------- question stats and spaced repetition ---------- */
function qs(id){var s=load();return s.q[id]||(s.q[id]={n:0,c:0,m:0,box:0,due:0,last:0})}
function record(id,ok){var r=qs(id);r.n++;r.last=Date.now();if(ok){r.c++;r.box=Math.min(r.box+1,5);r.due=Date.now()+INTERVALS[r.box]*DAY}else{r.m++;r.box=0;r.due=Date.now()}save()}
function Q(){return D.Q||[]}
function byId(id){return Q().filter(function(q){return q.id===id})[0]}
function seen(id){var s=load().q[id];return !!(s&&s.n>0)}
function dueIds(){var s=load(),n=Date.now();return Q().filter(function(q){var r=s.q[q.id];return r&&r.n>0&&r.due<=n}).sort(function(a,b){return s.q[a.id].due-s.q[b.id].due}).map(function(q){return q.id})}
function topicStats(){var s=load(),t={};Q().forEach(function(q){var o=t[q.t]||(t[q.t]={t:q.t,total:0,n:0,c:0,seen:0});o.total++;var r=s.q[q.id];if(r&&r.n){o.n+=r.n;o.c+=r.c;o.seen++}});
  return Object.keys(t).map(function(k){var o=t[k];o.pct=o.n?Math.round(100*o.c/o.n):null;return o})}
function weakTopics(k){return topicStats().filter(function(o){return o.n>=2}).sort(function(a,b){return a.pct-b.pct||b.n-a.n}).slice(0,k||3)}
function mostMissed(k){var s=load();return Q().filter(function(q){return s.q[q.id]&&s.q[q.id].m>0}).sort(function(a,b){return s.q[b.id].m-s.q[a.id].m}).slice(0,k||5)}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function boxOf(id){var r=load().q[id];return r?r.box:0}
function pickSet(n){var out=dueIds().slice(0,n);
  if(out.length<n){var weak=weakTopics(3).map(function(o){return o.t});
    var unseen=Q().filter(function(q){return !seen(q.id)&&out.indexOf(q.id)<0});
    shuffle(unseen.filter(function(q){return weak.indexOf(q.t)>=0})).concat(shuffle(unseen.filter(function(q){return weak.indexOf(q.t)<0}))).forEach(function(q){if(out.length<n)out.push(q.id)})}
  if(out.length<n){shuffle(Q()).sort(function(a,b){return boxOf(a.id)-boxOf(b.id)}).forEach(function(q){if(out.length<n&&out.indexOf(q.id)<0)out.push(q.id)})}
  return out}
function daily(){var s=load(),d=today();if(s.daily.date!==d){s.daily={date:d,ids:pickSet(5),done:false};save()}return s.daily}
function dailyDone(){var s=load();daily();var d=s.daily;if(d.done)return;d.done=true;var y=iso(new Date(Date.now()-DAY));
  s.streak=(s.lastDaily===y)?(s.streak||0)+1:1;s.lastDaily=d.date;save()}
function streak(){var s=load();var y=iso(new Date(Date.now()-DAY));return(s.lastDaily===today()||s.lastDaily===y)?(s.streak||0):0}
function exportCSV(){var s=load();var rows=[['question_id','topic','attempts','correct','missed','box','next_due']];Q().forEach(function(q){var r=s.q[q.id];if(r&&r.n)rows.push([q.id,q.t,r.n,r.c,r.m,r.box,iso(new Date(r.due))])});
  return rows.map(function(r){return r.map(function(c){return '"'+String(c).replace(/"/g,'""')+'"'}).join(',')}).join('\n')}
function reset(){mem={v:1,visits:{},done:{},q:{},daily:{},created:Date.now()};save()}

/* ---------- links: guidelines and Odyssey ---------- */
function guidelines(topic){return((D.topicGl||{})[topic]||[]).map(function(f){return{t:(D.gl||{})[f]||f,u:url('files/'+f)}})}
function odysseyFor(topic){var hits=[];(D.ody||[]).forEach(function(p){p.stages.forEach(function(s){if((D.tagTopic||{})[s.tag]===topic)hits.push({p:p,s:s})})});return hits}
function odysseyLink(topic){var h=odysseyFor(topic);if(!h.length)return null;var ids=[];h.forEach(function(x){if(ids.indexOf(x.p.id)<0)ids.push(x.p.id)});
  var names=h.slice(0,3).map(function(x){return x.p.name+' ('+x.s.t+')'});return{u:url('periop-odyssey/')+'#pick='+ids.slice(0,3).join(','),label:names.join('; ')+(h.length>3?'; and '+(h.length-3)+' more':'')}}
function deepHTML(q){var g=guidelines(q.t),o=odysseyLink(q.t);
  var li=g.map(function(x){return'<li>PACT guideline: <a href="'+x.u+'" target="_blank" rel="noopener">'+esc(x.t)+'</a></li>'}).join('');
  if(o)li+='<li>Odyssey case practice: <a href="'+o.u+'">'+esc(o.label)+'</a></li>';
  li+='<li><a href="#" data-th-report="'+q.id+'">Report an error with this question</a></li>';
  return'<div class="th-deep"><h4>Go deeper: '+esc(q.t)+'</h4><ul>'+li+'</ul><div style="font-size:.78rem;margin-top:6px;color:var(--tm-mut)">Topic-level links. Local PACT protocols may differ from national guidance; the explanation above names the source for this question.</div></div>'}

/* ---------- mini practice (used in Odyssey) ---------- */
var mini={};
function optsFor(q){var o=[{t:q.c,ok:1}].concat(q.w.map(function(t){return{t:t,ok:0}}));o.sort(function(x,y){return hash(x.t+q.id)<hash(y.t+q.id)?-1:1});return o}
function miniPick(topic,n,seed){var list=Q().filter(function(q){return q.t===topic}),s=load();
  list.sort(function(a,b){var ra=(s.q[a.id]||{n:0}).n,rb=(s.q[b.id]||{n:0}).n;return ra-rb||(hash(a.id+seed)<hash(b.id+seed)?-1:1)});return list.slice(0,n)}
function miniHTML(key,topic,n){var m=mini[key]||(mini[key]={});if(!m._ids)m._ids=miniPick(topic,n,key).map(function(q){return q.id});var list=m._ids.map(byId);if(!list.length)return'';
  var body=list.map(function(q,qi){var a=m[q.id],opts=optsFor(q);
    var ob=opts.map(function(o,oi){var cls='';if(a!==undefined){if(o.ok)cls=' ok';else if(a===oi)cls=' no'}
      return'<button class="o'+cls+'" data-th-m="'+key+'" data-q="'+q.id+'" data-o="'+oi+'" '+(a!==undefined?'disabled':'')+'>'+'ABCD'[oi]+'. '+esc(o.t)+'</button>'}).join('');
    return'<div class="th-mq"><div class="qt">'+(qi+1)+'. '+esc(q.q)+'</div>'+ob+(a!==undefined?'<div class="x"><b>'+(opts[a].ok?'Correct. ':'Not quite. ')+'</b>'+esc(q.x)+'<br><a href="'+url('periop-quiz/')+'?q='+q.id+'">Open in the quiz bank</a></div>':'')+'</div>'}).join('');
  return'<div class="th-mini" data-th-mini="'+key+'" data-topic="'+esc(topic)+'" data-n="'+n+'"><h4>Check yourself: '+esc(topic)+'</h4>'+body+'<a class="th-btn" href="'+url('periop-quiz/')+'?topic='+encodeURIComponent(topic)+'" style="text-decoration:none;display:inline-block">Practice more on this topic</a></div>'}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-th-m]');if(!b)return;e.preventDefault();e.stopPropagation();
  var key=b.getAttribute('data-th-m'),m=mini[key],id=b.getAttribute('data-q'),oi=+b.getAttribute('data-o');if(!m||m[id]!==undefined)return;m[id]=oi;record(id,!!optsFor(byId(id))[oi].ok);
  var host=b.closest('[data-th-mini]');var tmp=document.createElement('div');tmp.innerHTML=miniHTML(key,host.getAttribute('data-topic'),+host.getAttribute('data-n'));host.replaceWith(tmp.firstChild)},true);

/* ---------- search ---------- */
var sIndex=null;
function buildIndex(){if(sIndex)return sIndex;var I=[];
  (D.modules||[]).forEach(function(m){I.push({k:'Module',t:m.t,s:m.s||'',u:url(m.u)})});
  Object.keys(D.gl||{}).forEach(function(f){I.push({k:'Guideline',t:D.gl[f],s:'PACT guideline PDF',u:url('files/'+f)})});
  Q().forEach(function(q){I.push({k:'Quiz',t:q.q,s:q.t+' · '+['','Foundation','Core','Advanced'][q.d],u:url('periop-quiz/')+'?q='+q.id,x:q.c+' '+q.x})});
  (D.ody||[]).forEach(function(p){I.push({k:'Odyssey',t:p.name+': '+p.proc,s:p.hook||'',u:url('periop-odyssey/')+'#pick='+p.id});p.stages.forEach(function(s){I.push({k:'Odyssey',t:p.name+' · '+s.t,s:s.tag,u:url('periop-odyssey/')+'#pick='+p.id})})});
  sIndex=I.map(function(r){r.h=(r.t+' '+r.s+' '+(r.x||'')).toLowerCase();return r});return sIndex}
function search(q){var terms=q.toLowerCase().split(/\s+/).filter(function(x){return x.length>1});if(!terms.length)return[];
  var out=[];buildIndex().forEach(function(r){var sc=0;for(var i=0;i<terms.length;i++){if(r.h.indexOf(terms[i])<0)return;sc+=(r.t.toLowerCase().indexOf(terms[i])>=0?3:1)}out.push([sc+(r.k==='Module'?2:0),r])});
  out.sort(function(a,b){return b[0]-a[0]});return out.slice(0,25).map(function(x){return x[1]})}
var ovS,ovR;
function mkOverlay(id,html){var o=document.createElement('div');o.className='th-ov';o.id=id;o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.innerHTML='<div class="th-dlg">'+html+'</div>';o.addEventListener('click',function(e){if(e.target===o)o.classList.remove('on')});document.body.appendChild(o);return o}
function openSearch(){if(!ovS){ovS=mkOverlay('th-search','<h2>Search the Teaching Hub</h2><input type="search" id="th-q" placeholder="Try: apixaban, ASA class, CIED, GLP-1, sodium" aria-label="Search the hub" autocomplete="off"><ul class="th-res" id="th-res"></ul><div class="th-row"><button class="th-btn" id="th-sx">Close (Esc)</button></div>');
  var inp=ovS.querySelector('#th-q');inp.addEventListener('input',function(){var r=search(inp.value);ovS.querySelector('#th-res').innerHTML=r.length?r.map(function(x){return'<li><a href="'+x.u+'"><span class="k">'+x.k+'</span>'+esc(x.t.length>150?x.t.slice(0,147)+'…':x.t)+(x.s?'<span class="s">'+esc(x.s)+'</span>':'')+'</a></li>'}).join(''):(inp.value.trim().length>1?'<li style="padding:8px">No matches.</li>':'')});
  ovS.querySelector('#th-sx').onclick=function(){ovS.classList.remove('on')}}
  ovS.classList.add('on');var i=ovS.querySelector('#th-q');i.focus();i.select()}
/* ---------- report an error ---------- */
function openReport(id){var q=id?byId(id):null;
  if(!ovR){ovR=mkOverlay('th-report','<h2>Report an error or suggest a fix</h2><p style="margin:0 0 6px;font-size:.92rem">Tell us what is wrong and, if you can, the source that says otherwise. Do not include patient information.</p><label for="th-rt">What is wrong?</label><textarea id="th-rt"></textarea><label for="th-rs">Source or guideline (optional)</label><input type="text" id="th-rs"><label>Details sent with your report</label><pre id="th-rc" style="white-space:pre-wrap;font-size:.78rem;margin:0;padding:8px;background:var(--tm-sunk);border-radius:8px"></pre><div class="th-row"><button class="th-btn pri" id="th-rsend">Send report</button><button class="th-btn" id="th-rcopy">Copy report</button><button class="th-btn" id="th-rx">Cancel</button></div><p id="th-rn" style="font-size:.8rem;color:var(--tm-mut);margin:8px 0 0"></p>');
  ovR.querySelector('#th-rx').onclick=function(){ovR.classList.remove('on')}}
  var ctx=['Page: '+document.title,'Link: '+location.href.replace(/[?#].*/,'')+location.hash,'Hub build: '+(D.built||'')];
  if(q){ctx.push('Quiz question id: '+q.id,'Topic: '+q.t,'Question: '+q.q)}
  ovR.querySelector('#th-rc').textContent=ctx.join('\n');ovR.querySelector('#th-rt').value='';
  function body(){return'Issue: '+ovR.querySelector('#th-rt').value+'\nSource: '+ovR.querySelector('#th-rs').value+'\n\n'+ctx.join('\n')}
  var note=ovR.querySelector('#th-rn'),send=ovR.querySelector('#th-rsend');note.textContent='';
  send.onclick=function(){var b=body();if(D.reportUrl){window.open(D.reportUrl,'_blank','noopener');copy(b,note,'Report form opened. Your text was copied; paste it into the form.')}
    else if(D.reportEmail){location.href='mailto:'+D.reportEmail+'?subject='+encodeURIComponent('Teaching Hub error report')+'&body='+encodeURIComponent(b)}
    else{copy(b,note,'No report address is set yet, so the report was copied. Paste it into an email to the module director.')}};
  ovR.querySelector('#th-rcopy').onclick=function(){copy(body(),note,'Copied.')};
  ovR.classList.add('on');ovR.querySelector('#th-rt').focus()}
function copy(t,note,msg){try{navigator.clipboard.writeText(t).then(function(){note.textContent=msg},function(){note.textContent='Copy was blocked. Select the details above and copy them by hand.'})}catch(e){note.textContent='Copy was blocked. Select the details above and copy them by hand.'}}
document.addEventListener('click',function(e){var r=e.target.closest&&e.target.closest('[data-th-report]');if(r){e.preventDefault();openReport(r.getAttribute('data-th-report')||null)}});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){[ovS,ovR].forEach(function(o){if(o)o.classList.remove('on')})}
  if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'')&&!(e.target&&e.target.isContentEditable)){e.preventDefault();openSearch()}});

/* ---------- chrome: search button and stamp ---------- */
function chrome(){var nav=document.querySelector('.tm-head .tm-in')||document.querySelector('.org');if(nav&&!nav.querySelector('.th-search-btn')){var b=document.createElement('button');b.className='th-btn th-search-btn';b.type='button';b.innerHTML='Search<kbd>/</kbd>';b.onclick=openSearch;nav.appendChild(b)}
  var f=document.querySelector('.tm-foot .tm-in')||document.querySelector('body > .wrap > footer, footer');if(f&&!f.querySelector('.th-stamp')){var s=document.createElement('span');s.className='th-stamp';
    s.innerHTML='<b>Version</b> build '+esc(D.built||'')+' · <b>Content review</b> '+esc(D.verified||'not yet recorded by PACT Clinical Leadership')+' · <b>Guideline basis</b> '+esc(D.basis||'')+' · <a href="#" data-th-report="">Report an error</a>'+(storageOK()?' · Progress is saved in this browser only':' · Progress cannot be saved in this browser');
    (f.firstElementChild&&f.classList.contains('tm-in')?f.firstElementChild:f).appendChild(s)}}

window.TMHub={data:D,root:ROOT,url:url,qid:qid,esc:esc,shuffle:shuffle,visit:visit,complete:complete,state:load,record:record,seen:seen,dueIds:dueIds,topicStats:topicStats,weakTopics:weakTopics,mostMissed:mostMissed,pickSet:pickSet,daily:daily,dailyDone:dailyDone,streak:streak,exportCSV:exportCSV,reset:reset,guidelines:guidelines,odysseyLink:odysseyLink,deepHTML:deepHTML,miniHTML:miniHTML,openSearch:openSearch,openReport:openReport,byId:byId,today:today,storageOK:storageOK};
Q().forEach(function(q){q.id=qid(q.q)});
function init(){chrome();trackPage();window.addEventListener('hashchange',trackPage)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
