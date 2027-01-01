/* Script-v0 -> deterministic local scene runtime. No network calls, APIs or posting. */
(function(root){
'use strict';
const T=root.THREE;
const Director=root.StudioDirector;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function validate(s){
  const errors=[]; if(!s||typeof s!=='object'||Array.isArray(s))return ['naskah harus berupa objek JSON'];
  const required=['contract_version','scene_id','episode','duration_seconds','setting','characters','blocking','lines'],optional=['dramatic_arc','beats'];
  if(Object.keys(s).some(k=>!required.includes(k)&&!optional.includes(k))||required.some(k=>!(k in s)))errors.push('kunci naskah harus persis sesuai script-v0');
  if(s.contract_version!=='0.1')errors.push('contract_version harus 0.1');
  if(!Number.isFinite(s.duration_seconds)||s.duration_seconds<10||s.duration_seconds>15)errors.push('durasi harus 10–15 detik');
  if(!Array.isArray(s.characters)||s.characters.length!==2)errors.push('harus tepat dua tokoh');
  if(!Array.isArray(s.lines)||s.lines.length<2)errors.push('minimal dua cue dialog');
  if(!s.episode||Object.keys(s.episode).sort().join('|')!=='episode|narrator_pov|season'||!['girl','boy'].includes(s.episode.narrator_pov)||!Number.isInteger(s.episode.season)||s.episode.season<1||!Number.isInteger(s.episode.episode)||s.episode.episode<1||s.episode.episode>30)errors.push('episode atau POV tidak sah');
  if(typeof s.scene_id!=='string'||!s.scene_id.trim()||typeof s.setting!=='string'||!s.setting.trim()||typeof s.blocking!=='string'||!s.blocking.trim())errors.push('scene_id, setting, dan blocking wajib terisi');
  if(s.dramatic_arc!==undefined&&(!s.dramatic_arc||Object.keys(s.dramatic_arc).sort().join('|')!=='after|desire|tension|turn'||Object.values(s.dramatic_arc).some(v=>typeof v!=='string'||!v.trim())))errors.push('dramatic_arc harus mengisi desire, tension, turn, after');
  const chars=Array.isArray(s.characters)?s.characters:[], ids=chars.map(c=>c&&c.id);
  if(new Set(ids).size!==2||ids.some(id=>typeof id!=='string'||!id.trim()))errors.push('ID tokoh harus unik dan terisi');
  chars.forEach((c,i)=>{if(!c||Object.keys(c).sort().join('|')!=='id|name|role|voice_hint'||!c.name||!c.role||c.voice_hint!=='device-choice')errors.push('data tokoh '+(i+1)+' tidak sesuai script-v0')});
  let last=-1;const spoken=new Set();
  const intervals=[];
  (Array.isArray(s.lines)?s.lines:[]).forEach((l,i)=>{const allowed=['speaker_id','start_second','end_second','text','mood','intent','gaze_target','gesture'];if(!l||Object.keys(l).some(k=>!allowed.includes(k))||['speaker_id','start_second','end_second','text','mood'].some(k=>!(k in l))||!ids.includes(l.speaker_id)||!Number.isFinite(l.start_second)||!Number.isFinite(l.end_second)||l.start_second<last||l.start_second>=l.end_second||l.end_second>s.duration_seconds||!String(l.text||'').trim()||!['neutral','shy','hopeful','sad'].includes(l.mood)||l.intent!==undefined&&!['ask_gently','hide_feeling','admit_care','reassure','invite','accept','deflect','confess','explain','thank'].includes(l.intent)||l.gaze_target!==undefined&&!['partner','prop','down','away'].includes(l.gaze_target)||l.gesture!==undefined&&!['still','look_down_at_prop','small_smile','small_nod','hold_prop_close'].includes(l.gesture)){errors.push('cue '+(i+1)+' tidak sah atau bertumpuk')}else{last=l.end_second;spoken.add(l.speaker_id);intervals.push({start:l.start_second,end:l.end_second,label:'line '+(i+1)})}});
  if(s.beats!==undefined&&!Array.isArray(s.beats))errors.push('beats harus berupa array');
  (Array.isArray(s.beats)?s.beats:[]).forEach((b,i)=>{const keys=['start_second','end_second','kind','focus_id','action','gaze_target'];if(!b||Object.keys(b).sort().join('|')!==keys.sort().join('|')||!Number.isFinite(b.start_second)||!Number.isFinite(b.end_second)||b.start_second<0||b.start_second>=b.end_second||b.end_second>s.duration_seconds||!['opening','reaction','silence','closing'].includes(b.kind)||!(b.focus_id==='both'||ids.includes(b.focus_id))||!['still','shared_pause','look_down_at_prop','small_smile','small_nod','hold_prop_close'].includes(b.action)||!['partner','prop','down','away'].includes(b.gaze_target)){errors.push('beat '+(i+1)+' tidak sah')}else intervals.push({start:b.start_second,end:b.end_second,label:'beat '+(i+1)})});
  intervals.sort((a,b)=>a.start-b.start);for(let i=1;i<intervals.length;i++)if(intervals[i].start<intervals[i-1].end)errors.push(intervals[i].label+' bertumpuk dengan '+intervals[i-1].label);
  if(ids.some(id=>!spoken.has(id)))errors.push('kedua tokoh harus berbicara');
  return errors;
}
function makeRoom(scene){
  const T=window.THREE,group=new T.Group();
  const material=(color,roughness=.75,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const box=(w,h,d,color,x,y,z,roughness=.8)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),material(color,roughness));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m};
  const floor=new T.Mesh(new T.PlaneGeometry(12,14),material('#8f8980',.76));floor.rotation.x=-Math.PI/2;floor.position.set(0,-.03,-1);floor.receiveShadow=true;group.add(floor);
  box(7,5,.18,'#c5c2b5',0,2.45,-3.9);box(.18,5,8,'#aeb7b5',-3.5,2.45,-.2);box(.18,5,8,'#b9bdb8',3.5,2.45,-.2);
  // Rain-dimmed windows and a corridor perspective, with simple actual 3D architecture.
  for(let i=0;i<3;i++){
    const z=-3.79, x=-2.25+i*1.5;
    box(1.28,1.75,.045,'#72939a',x,2.9,z,.62);box(1.34,.09,.08,'#d9d7cc',x,2.9,z+.04);box(.08,1.82,.08,'#d9d7cc',x,2.9,z+.04);
    box(.025,1.62,.03,'#d9e1db',x,2.9,z+.09,.2);
  }
  for(let i=0;i<5;i++){
    const z=-2.8+i*1.35; box(.04,1.35,.82,'#878d8c',-3.37,1.55,z);box(.04,1.35,.82,'#909391',3.37,1.55,z);
  }
  // Warm ceiling lights, dark framing and rain streaks outside the glass.
  for(let i=0;i<3;i++){const z=-3.1+i*2.05;const lamp=box(.72,.06,.26,'#ffdda2',0,4.65,z,.2);lamp.material=new T.MeshBasicMaterial({color:'#ffe3b1'})}
  const rainMat=new T.MeshBasicMaterial({color:'#dce8e5',transparent:true,opacity:.42});
  for(let i=0;i<22;i++){const r=new T.Mesh(new T.BoxGeometry(.012,.16+(i%3)*.06,.012),rainMat);r.position.set(-2.95+(i%11)*.58,2.05+Math.floor(i/11)*.72,-3.72);r.userData.rain=i;group.add(r)}
  // Soft colored reflection pools add warmth without image textures or external files.
  const puddleMat=new T.MeshBasicMaterial({color:'#c6b59a',transparent:true,opacity:.12,side:T.DoubleSide});
  for(let i=0;i<4;i++){const p=new T.Mesh(new T.CircleGeometry(.42+i*.08,24),puddleMat);p.rotation.x=-Math.PI/2;p.scale.set(1.5,.36,1);p.position.set(-1.4+i*.92,.005,-1.25+i*.34);group.add(p)}
  return group;
}
function wrapWords(ctx,text,maxWidth){const words=String(text).toUpperCase().split(/\s+/),lines=[];let line='';for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word}else line=test}if(line)lines.push(line);return lines.slice(0,3)}
function create(canvas,scene,ui){
  const direction=Director.compile(scene);
  const W=720,H=1280,renderer=new T.WebGLRenderer({canvas:ui.glCanvas,antialias:false,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:false});
  const gl=renderer.getContext(),debugInfo=gl.getExtension('WEBGL_debug_renderer_info'),rendererName=debugInfo?gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL):'';
  const softwareRaster=/swiftshader|llvmpipe|software raster/i.test(rendererName),RENDER_W=softwareRaster?360:540,RENDER_H=softwareRaster?640:960;
  renderer.setPixelRatio(1);renderer.setSize(RENDER_W,RENDER_H,false);renderer.shadowMap.enabled=false;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
  const world=new T.Scene();world.background=new T.Color('#9fa9a8');world.fog=new T.Fog('#b5b9b2',9,18);
  const camera=new T.PerspectiveCamera(36,W/H,.1,50);camera.position.set(0,1.65,6.0);camera.lookAt(0,1.34,0);
  const hemi=new T.HemisphereLight('#e7eff5','#414951',1.05);world.add(hemi);
  const key=new T.DirectionalLight('#ffe5c8',1.65);key.position.set(-3.5,6.7,5);key.castShadow=false;world.add(key);
  const rim=new T.DirectionalLight('#9fc6d4',1.0);rim.position.set(3,4,-4);world.add(rim);
  world.add(makeRoom(scene));
  const actors=scene.characters.map((c,i)=>window.RomanceToonV1.makeCharacter(c,i));actors.forEach(a=>world.add(a));
  // contact shadows on floor for the two students
  const shMat=new T.MeshBasicMaterial({color:'#262323',transparent:true,opacity:.22,depthWrite:false});
  for(const a of actors){const sh=new T.Mesh(new T.CircleGeometry(.46,24),shMat);sh.rotation.x=-Math.PI/2;sh.position.set(a.position.x,.015,.06);sh.scale.set(1.3,.55,1);world.add(sh)}
  const ctx=canvas.getContext('2d',{alpha:false});canvas.width=W;canvas.height=H;
  const student=scene.characters;
  function activeLine(t){return scene.lines.find(l=>t>=l.start_second&&t<l.end_second)||null}
  function moodFor(i,t){const d=direction.at(t);return d.focus_id===student[i].id?d.mood:'neutral'}
  function drawOverlay(t){
    ctx.clearRect(0,0,W,H);ctx.drawImage(ui.glCanvas,0,0,W,H);
    const line=activeLine(t);const pad=54, base=H-212;
    const grad=ctx.createLinearGradient(0,H-360,0,H);grad.addColorStop(0,'rgba(12,17,25,0)');grad.addColorStop(.35,'rgba(12,17,25,.82)');grad.addColorStop(1,'rgba(12,17,25,.96)');ctx.fillStyle=grad;ctx.fillRect(0,H-360,W,360);
    ctx.textAlign='center';ctx.lineJoin='round';
    if(line){const i=student.findIndex(c=>c.id===line.speaker_id),name=student[i].name.toUpperCase();ctx.font='800 35px system-ui';const lines=wrapWords(ctx,line.text,W-pad*2);const startY=base-(lines.length-1)*42;const nameY=Math.max(pad+90,startY-48);ctx.font='800 22px system-ui';ctx.lineWidth=5;ctx.strokeStyle='rgba(14,15,20,.9)';ctx.strokeText(name,W/2,nameY);ctx.fillStyle='#f2cf8e';ctx.fillText(name,W/2,nameY);ctx.font='800 35px system-ui';lines.forEach((txt,j)=>{ctx.lineWidth=8;ctx.strokeStyle='rgba(9,11,15,.96)';ctx.strokeText(txt,W/2,startY+j*46);ctx.fillStyle='#fffaf1';ctx.fillText(txt,W/2,startY+j*46)});
    }
    ctx.font='700 18px system-ui';ctx.fillStyle='#f2d49f';ctx.textAlign='left';ctx.fillText(scene.setting.toUpperCase(),pad,62);
    const progress=clamp(t/scene.duration_seconds,0,1);ctx.fillStyle='rgba(255,255,255,.24)';ctx.fillRect(0,0,W,5);ctx.fillStyle='#f0c987';ctx.fillRect(0,0,W*progress,5);
    ctx.textAlign='right';ctx.fillStyle='rgba(255,255,255,.8)';ctx.font='600 18px system-ui';ctx.fillText(`${t.toFixed(1)} / ${scene.duration_seconds.toFixed(0)} s`,W-pad,62);
  }
  function cameraState(t){
    const d=direction.at(t);
    if(d.shot==='two_shot')return {mode:'wide',position:new T.Vector3(0,1.62,5.95),target:new T.Vector3(0,1.34,0),fov:36};
    const idx=student.findIndex(c=>c.id===d.focus_id),safeIdx=idx<0?0:idx,x=safeIdx===0?-.58:.58;
    return {mode:d.shot+'-'+safeIdx,position:new T.Vector3(safeIdx===0?-.92:.92,1.91,3.65),target:new T.Vector3(x,1.80,0),fov:36};
  }
  function shot(t){
    let state=cameraState(t),boundary=null;
    const boundaries=direction.boundaries;
    for(const b of boundaries){if(t<b||t-b>.28)continue;const from=cameraState(Math.max(0,b-.001)),to=cameraState(Math.min(scene.duration_seconds,b+.001));if(from.mode!==to.mode)boundary={b,from,to};}
    if(boundary){const u=smooth((t-boundary.b)/.28);state={position:boundary.from.position.clone().lerp(boundary.to.position,u),target:boundary.from.target.clone().lerp(boundary.to.target,u),fov:boundary.from.fov+(boundary.to.fov-boundary.from.fov)*u,mode:boundary.to.mode};}
    camera.fov=state.fov;camera.position.copy(state.position);camera.lookAt(state.target);
  }
  function renderAt(t){t=clamp(t,0,scene.duration_seconds);const line=activeLine(t),plan=direction.at(t);actors.forEach((a,i)=>{const performance=plan.focus_id===student[i].id?plan:(plan.listener_id===student[i].id?{...plan,action:'listen',gaze_target:'partner'}:{...plan,action:'still'});window.RomanceToonV1.updateCharacter(a,t,moodFor(i,t),!!line&&line.speaker_id===student[i].id,performance);a.position.y=.015+Math.sin(t*2+i)*.008});
    const room=world.children.find(o=>o.userData.rain!==undefined); world.traverse(o=>{if(o.userData&&o.userData.rain!==undefined)o.position.y=2.05+Math.floor(o.userData.rain/11)*.72+Math.sin(t*2.8+o.userData.rain)*.025});
    shot(t);renderer.render(world,camera);drawOverlay(t);return line;
  }
  function destroy(){renderer.dispose();}
  return {renderAt,activeLine,direction,destroy,duration:scene.duration_seconds,width:W,height:H};
}
root.SceneMachine={validate,create};
})(window);
