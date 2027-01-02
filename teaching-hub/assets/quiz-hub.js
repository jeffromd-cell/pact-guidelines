/* Quiz add-on: adaptive review, daily set, cross-links. Loaded after the quiz's own script; wraps its functions, leaves questions and scoring untouched. */
(function(){
'use strict';
var H=window.TMHub;if(!H||typeof QUESTIONS==='undefined')return;
QUESTIONS.forEach(function(q){q.id=H.qid(q.q)});
var byId={};QUESTIONS.forEach(function(q){byId[q.id]=q});
function list(ids){return ids.map(function(i){return byId[i]}).filter(Boolean)}
function startSet(qsList,mode){
  var qs=qsList.map(function(q){var opts=shuffle([{t:q.c,ok:true}].concat(q.w.map(function(t){return{t:t,ok:false}})));return Object.assign({},q,{opts:opts})});
  if(!qs.length)return;
  S={qs:qs,i:0,answers:[],tick:null,deadline:0,locked:false,started:Date.now(),mode:mode||'custom'};show();
}
/* record each answer and add the "Go deeper" block */
var _answer=answer;
answer=function(k){
  if(S.locked)return;_answer(k);
  var a=S.answers[S.answers.length-1];if(!a)return;
  H.record(a.q.id,a.ok);
  var fb=document.querySelector('#fb .fb');if(fb){fb.insertAdjacentHTML('beforeend',H.deepHTML(a.q))}
};
/* finish: mark progress, add focus panel */
var _finish=finish;
finish=function(){
  _finish();
  if(S.qs.length>=10&&S.mode!=='daily')H.complete('quiz');
  if(S.mode==='daily')H.dailyDone();
  var rep=document.getElementById('report');if(!rep)return;
  var weak=H.weakTopics(3),missed=S.answers.filter(function(a){return!a.ok});
  var tops={};missed.forEach(function(a){tops[a.q.t]=(tops[a.q.t]||0)+1});
  var tk=Object.keys(tops).sort(function(x,y){return tops[y]-tops[x]}).slice(0,3);
  var html='<div class="th-panel no-print"><h3>Where to focus next</h3>';
  if(!tk.length)html+='<p>No misses this session. Your next review items will come back on a spaced schedule.</p>';
  else html+='<ul style="margin:6px 0;padding-left:18px">'+tk.map(function(t){var g=H.guidelines(t)[0],o=H.odysseyLink(t);
    return'<li><b>'+H.esc(t)+'</b> ('+tops[t]+' missed): '+(g?'<a href="'+g.u+'" target="_blank" rel="noopener">'+H.esc(g.t)+'</a>':'')+(o?(g?' · ':'')+'<a href="'+o.u+'">Odyssey cases</a>':'')+' · <a href="?topic='+encodeURIComponent(t)+'">Practice this topic</a></li>'}).join('')+'</ul>';
  var due=H.dueIds().length;
  html+='<div class="th-row"><button class="th-btn pri" id="th-rev">Review my missed items ('+due+' due)</button></div></div>';
  var sig=rep.querySelector('.sig');if(sig)sig.insertAdjacentHTML('beforebegin',html);
  var b=document.getElementById('th-rev');if(b){b.onclick=function(){var ids=H.dueIds().slice(0,10);if(ids.length)startSet(list(ids),'review')};if(!due)b.disabled=true}
};
/* home: add study panel */
var _home=home;
home=function(){
  _home();
  var card=app.querySelector('.card');if(!card)return;
  var st=H.state(),daily=H.daily(),due=H.dueIds(),ts=H.topicStats(),weak=H.weakTopics(3),mm=H.mostMissed(5),seenN=QUESTIONS.filter(function(q){return H.seen(q.id)}).length;
  var sk=H.streak(),done=daily.done;
  var html='<section class="th-panel" id="th-study"><h3>Your study plan</h3>'
   +'<p class="muted" style="font-size:.9rem">Adaptive practice. Questions you miss come back after 1, 3, 7, 14 and 30 days. Saved only in this browser'+(H.storageOK()?'':' (storage is blocked here, so progress will not persist)')+'.</p>'
   +'<div class="th-grid"><div class="th-tile"><b>'+due.length+'</b><span>due for review</span></div><div class="th-tile"><b>'+seenN+'/'+QUESTIONS.length+'</b><span>questions seen</span></div><div class="th-tile"><b>'+sk+'</b><span>day streak</span></div></div>'
   +'<div class="th-row"><button class="btn" id="th-daily">'+(done?'Daily 5 done today: practice again':'Start today\u2019s 5 questions')+'</button>'
   +'<button class="btn alt" id="th-due" '+(due.length?'':'disabled')+'>Review due items'+(due.length?' ('+Math.min(due.length,10)+')':'')+'</button></div>'
   +'<div class="th-row"><label for="th-topic"><b>Practice a topic:</b></label><select id="th-topic"><option value="">Choose a topic</option>'+ts.map(function(o){return'<option value="'+H.esc(o.t)+'">'+H.esc(o.t)+' ('+o.total+')</option>'}).join('')+'</select><button class="btn alt" id="th-tgo">Start 10</button></div>';
  if(weak.length)html+='<h4 style="margin:12px 0 4px">Weakest topics so far</h4><table class="th-t">'+weak.map(function(o){return'<tr><td>'+H.esc(o.t)+'</td><td class="n">'+o.c+'/'+o.n+' ('+o.pct+'%)</td><td><div class="th-bar '+(o.pct<60?'lo':o.pct<80?'mid':'')+'"><i style="width:'+o.pct+'%"></i></div></td></tr>'}).join('')+'</table>';
  if(mm.length)html+='<details style="margin-top:10px"><summary><b>Questions I miss most</b></summary><ol style="margin:6px 0;padding-left:20px;font-size:.9rem">'+mm.map(function(q){return'<li>'+H.esc(q.q.length>140?q.q.slice(0,137)+'\u2026':q.q)+' <span class="muted">('+st.q[q.id].m+' missed)</span></li>'}).join('')+'</ol></details>';
  html+='<details style="margin-top:8px"><summary>My data</summary><div class="th-row"><button class="btn alt" id="th-exp">Download my progress (CSV)</button><button class="btn alt" id="th-rst">Reset my progress</button></div><p class="muted" style="font-size:.82rem">The CSV lists only question ids, topics and counts. Send it to the module director if asked; it contains no patient information.</p></details></section>';
  card.insertAdjacentHTML('afterend',html);
  document.getElementById('th-daily').onclick=function(){startSet(list(daily.ids),'daily')};
  document.getElementById('th-due').onclick=function(){startSet(list(H.dueIds().slice(0,10)),'review')};
  document.getElementById('th-tgo').onclick=function(){var t=document.getElementById('th-topic').value;if(t)startSet(shuffle(QUESTIONS.filter(function(q){return q.t===t})).slice(0,10),'topic')};
  document.getElementById('th-exp').onclick=function(){var b=new Blob([H.exportCSV()],{type:'text/csv'});var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='periop_quiz_progress.csv';document.body.appendChild(a);a.click();a.remove()};
  document.getElementById('th-rst').onclick=function(){if(confirm('Erase your saved quiz progress in this browser?')){H.reset();home()}};
};
home();
/* deep links: ?q=<id> and ?topic=<name> */
(function(){var p=new URLSearchParams(location.search),q=p.get('q'),t=p.get('topic');
  if(q&&byId[q])startSet([byId[q]],'single');
  else if(t&&QUESTIONS.some(function(x){return x.t===t}))startSet(shuffle(QUESTIONS.filter(function(x){return x.t===t})).slice(0,10),'topic')})();
})();
