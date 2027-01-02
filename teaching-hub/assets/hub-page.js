/* Teaching Hub landing page: Start here path, continue button, daily status. */
(function(){
'use strict';
var H=window.TMHub;if(!H)return;var st=H.state(),E=H.esc;
var hero=document.querySelector('header.hero');if(!hero)return;document.body.classList.add('th-hubpage');
function status(k){return st.done[k]?'done':st.visits[k]?'started':'new'}
var steps=[
 {n:1,k:'ody',t:'Learn: follow a patient in Periop Odyssey',d:'Three fictional patients from clinic to discharge, with a short quiz check after each stage. About 45 to 60 minutes.',u:'../periop-odyssey/',b:'Open Odyssey'},
 {n:2,k:'quiz',t:'Test: take the quiz bank',d:'Timed expert questions. Misses link to the PACT guideline and Odyssey cases and come back on a spaced schedule.',u:'../periop-quiz/',b:'Open the quiz'},
 {n:3,k:'c1',t:'Apply: work a simulated consult',d:'Start with Case 1, then Cases 2 to 5 and the One-Day Knee (Case 6).',u:'../consult-simulator/lab/#case-1',b:'Open Case 1'}];
var cases=['c1','c2','c3','c4','c5','c6'].filter(function(k){return st.visits[k]}).length;
var dueN=H.dueIds().length,dl=H.daily(),sk=H.streak();
var next=steps.filter(function(s){return status(s.k)==='new'})[0]||steps[0];
var label={done:'Done',started:'Started',new:'Not started'};
var html='<section class="th-start" aria-labelledby="th-sh"><h2 id="th-sh" style="font:850 1.4rem var(--tm-head,Archivo,sans-serif);margin:0">Start here</h2>'
 +'<p style="margin:4px 0 0">A suggested path: learn, test, apply. Your progress is saved only in this browser.</p><ol>'
 +steps.map(function(s){var q=status(s.k);var extra=s.n===3&&cases?' '+cases+' of 6 cases opened.':s.n===2&&dueN?' '+dueN+' review items due.':'';
  return'<li class="'+(q==='done'?'done':'')+'"><div class="no">'+s.n+'</div><b>'+E(s.t)+'</b><p style="margin:4px 0;font-size:.9rem">'+E(s.d)+'</p><div class="st">'+label[q]+E(extra)+'</div><a class="th-btn'+(s===next?' pri':'')+'" href="'+s.u+'">'+(q==='new'?s.b:'Continue')+'</a></li>'}).join('')
 +'</ol><div class="th-row" style="margin-top:12px"><a class="th-btn" href="../periop-quiz/">'+(dl.done?'Daily 5 done today':'Today\u2019s 5 quiz questions')+'</a>'+(sk?'<span>'+sk+'-day streak</span>':'')+(dueN?'<a class="th-btn" href="../periop-quiz/">Review '+dueN+' due</a>':'')+'<button class="th-btn" type="button" id="th-hsearch">Search the hub (/)</button></div></section>';
hero.insertAdjacentHTML('afterend',html);
document.getElementById('th-hsearch').onclick=H.openSearch;
})();
