/* script-v0 -> internal semantic shot/performance plan; no renderer or style details. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ACTIONS=new Set(['still','shared_pause','look_down_at_prop','small_smile','small_nod','hold_prop_close']);
function compile(scene){
  const events=[];
  for(const line of scene.lines){
    events.push({type:'dialogue',start_second:line.start_second,end_second:line.end_second,focus_id:line.speaker_id,listener_id:scene.characters.find(c=>c.id!==line.speaker_id).id,shot:'character',action:line.gesture||'still',gaze_target:line.gaze_target||'partner',mood:line.mood,intent:line.intent||'explain',line});
  }
  for(const beat of scene.beats||[]){
    events.push({type:'beat',start_second:beat.start_second,end_second:beat.end_second,focus_id:beat.focus_id,listener_id:null,shot:beat.focus_id==='both'?'two_shot':'reaction',action:beat.action,gaze_target:beat.gaze_target,mood:'neutral',intent:null,kind:beat.kind});
  }
  events.sort((a,b)=>a.start_second-b.start_second||a.end_second-b.end_second);
  const boundaries=[...new Set(events.flatMap(e=>[e.start_second,e.end_second]))].sort((a,b)=>a-b);
  function at(time){
    const t=clamp(Number(time)||0,0,scene.duration_seconds);
    const event=events.find(e=>t>=e.start_second&&t<e.end_second);
    if(event)return {...event};
    return {type:'silence',start_second:t,end_second:t,focus_id:'both',listener_id:null,shot:'two_shot',action:'shared_pause',gaze_target:'partner',mood:'neutral',intent:null};
  }
  return {events,boundaries,at};
}
root.StudioDirector={compile,ACTIONS};
})(window);
