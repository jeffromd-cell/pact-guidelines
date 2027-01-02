/* Odyssey add-on: quiz tie-ins at the end of each finished stage, completion tracking, and #pick=p1,p2,p3 deep links. */
(function(){
'use strict';
var H=window.TMHub;if(!H||typeof stageCard!=='function')return;
var T=(H.data.tagTopic)||{};
var _stageCard=stageCard;
stageCard=function(pi,si){
  var html=_stageCard(pi,si);
  try{
    var id=S.sel[pi],p=pat(id),st=STAGES[si],g=p.stages[si];
    if(done(id,st.k)){var topic=T[g.tag];if(topic){var m=H.miniHTML(id+'.'+st.k,topic,3);if(m)html+=m}}
  }catch(e){}
  return html;
};
var _render=render;
render=function(a){_render(a);if(S.phase==='debrief')H.complete('ody')};
var m=/^#pick=([p0-9,]+)$/.exec(location.hash);
if(m&&S.phase==='select'&&!(S.sel&&S.sel.length)){
  var ids=m[1].split(',').filter(function(x){return pat(x)}).slice(0,3);
  if(ids.length){S.sel=ids;render();try{toast('Preselected '+ids.map(function(x){return pat(x).name}).join(', ')+' for this topic. Change your cohort if you like.')}catch(e){}}
}
})();
