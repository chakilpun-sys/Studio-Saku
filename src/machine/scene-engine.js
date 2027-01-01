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
  const floor=new T.Mesh(new T.PlaneGeometry(12,14),material('#70746e',.56));floor.rotation.x=-Math.PI/2;floor.position.set(0,-.03,-1);floor.receiveShadow=true;group.add(floor);
  // Corridor shell in cool rain-muted tones so the warm key light still reads on the students.
  box(7,5,.18,'#94a4a2',0,2.45,-3.9);box(.18,5,8,'#7d8f8f',-3.5,2.45,-.2);box(.18,5,8,'#899795',3.5,2.45,-.2);
  // painted wainscot (dado) and chair rail along the back and side walls
  box(7,.80,.05,'#5c7678',0,.60,-3.80,.7);box(7,.07,.09,'#d3ccba',0,1.03,-3.79,.5);box(7,.11,.07,'#4c6264',0,.15,-3.80,.7);
  box(.05,.80,8,'#5c7678',-3.41,.60,-.2,.7);box(.05,.80,8,'#5c7678',3.41,.60,-.2,.7);
  box(.06,.07,8,'#d3ccba',-3.40,1.03,-.2,.5);box(.06,.07,8,'#d3ccba',3.40,1.03,-.2,.5);
  // Rain-dimmed windows with mullions, a corridor view and rain streaks on the glass.
  for(let i=0;i<2;i++){
    const z=-3.79, x=-2.25+i*1.5;
    box(1.28,1.75,.045,'#5b818c',x,2.92,z,.34);box(1.34,.09,.08,'#d6d2c4',x,2.92,z+.04);box(.08,1.82,.08,'#d6d2c4',x,2.92,z+.04);
    box(1.28,.055,.07,'#d6d2c4',x,2.92,z+.045,.6);box(.05,1.75,.07,'#d6d2c4',x,2.92,z+.045,.6);
    box(.025,1.62,.03,'#c5d6d6',x-.28,2.92,z+.09,.2);box(.025,1.0,.03,'#b3caca',x+.36,2.62,z+.09,.2);
  }
  // Classroom door on the back wall (centre-right), with frosted pane and handle.
  box(1.04,2.14,.07,'#6e8688',1.05,1.06,-3.78,.6);
  box(1.18,.10,.10,'#cfc7b4',1.05,2.17,-3.77,.5);box(.10,2.20,.10,'#cfc7b4',.46,1.08,-3.77,.5);box(.10,2.20,.10,'#cfc7b4',1.64,1.08,-3.77,.5);
  box(.42,.66,.03,'#b7cfd0',1.05,1.58,-3.73,.22);
  box(.035,.15,.05,'#c2bbab',1.41,1.02,-3.72,.32);
  box(.34,.05,.05,'#d9d7cc',.72,.30,-3.70,.6);
  // Round wall clock between the window and the door (hands fixed, stylised).
  {const cz=-3.745,cx=.20,cy=3.44;const rim=box(0,0,0,'#39494d',cx,cy,cz,.5);rim.geometry=new T.CylinderGeometry(.17,.17,.05,28);rim.rotation.x=Math.PI/2;
   const face=box(0,0,0,'#f2ecdc',cx,cy,cz+.03,.8);face.geometry=new T.CylinderGeometry(.145,.145,.02,28);face.rotation.x=Math.PI/2;
   const h1=box(.014,.10,.012,'#2c3538',cx-.012,cy+.030,cz+.045,.6);h1.rotation.z=.55;
   const h2=box(.018,.075,.012,'#2c3538',cx+.040,cy-.012,cz+.045,.6);h2.rotation.z=-1.15;
   const dot=box(0,0,0,'#2c3538',cx,cy,cz+.05,.6);dot.geometry=new T.CylinderGeometry(.016,.016,.012,12);dot.rotation.x=Math.PI/2;}
  // Cork notice board with paper sheets on the left of the back wall.
  box(1.40,.90,.05,'#9b7551',-1.10,2.02,-3.80,.86);
  box(1.48,.06,.07,'#cbbb9e',-1.10,2.49,-3.79,.55);box(1.48,.06,.07,'#cbbb9e',-1.10,1.55,-3.79,.55);
  box(.06,.96,.07,'#cbbb9e',-1.82,2.02,-3.79,.55);box(.06,.96,.07,'#cbbb9e',-.38,2.02,-3.79,.55);
  const notices=[[-.30,.20,.28,.36,'#f2ead6',-.05,.10],[.06,.24,.30,.38,'#e6ecec',.04,.03],[.36,.14,.26,.34,'#f5eedf',-.03,-.08],[-.24,-.14,.30,.26,'#e9dfc6',.07,.02],[.14,-.16,.34,.24,'#e2b5a6',.02,-.05]];
  for(const n of notices){const p=box(n[2],n[3],.012,n[4],-1.10+n[0],2.02+n[1],-3.765,.9);p.castShadow=false;p.rotation.z=n[5];}
  // Bank of student lockers along the left wall (louver slits and handles modelled, no textures).
  for(let i=0;i<6;i++){
    const z=-2.55+i*.60;
    box(.36,1.30,.56,'#4d6c70',-3.23,1.04,z,.48);
    box(.03,1.14,.47,'#5c8489',-3.045,1.04,z,.42);
    box(.03,.028,.30,'#263a3d',-3.028,1.44,z,.8);box(.03,.028,.30,'#263a3d',-3.028,1.39,z,.8);
    box(.03,.11,.035,'#c8c1b0',-3.022,1.02,z-.16,.34);
    box(.03,.035,.10,'#d9d5c8',-3.026,1.62,z,.6);
  }
  // Right wall: a long trophy/display shelf with small frames gives the corridor depth.
  box(.08,.09,3.2,'#d3ccba',3.39,2.32,-1.2,.55);
  for(let i=0;i<4;i++){const z=-2.45+i*.78;box(.05,.40,.34,'#a98c62',3.34,2.10,z,.6);box(.03,.30,.24,'#e7e2d2',3.31,2.10,z,.85);}
  // Warm ceiling lights, dark framing and rain streaks outside the glass.
  for(let i=0;i<3;i++){const z=-3.1+i*2.05;const lamp=box(.72,.06,.26,'#ffdda2',0,4.65,z,.2);lamp.material=new T.MeshBasicMaterial({color:'#ffe3b1'})}
  const rainMat=new T.MeshBasicMaterial({color:'#dce8e5',transparent:true,opacity:.42});
  for(let i=0;i<22;i++){const r=new T.Mesh(new T.BoxGeometry(.012,.16+(i%3)*.06,.012),rainMat);r.position.set(-2.95+(i%11)*.58,2.05+Math.floor(i/11)*.72,-3.72);r.userData.rain=i;group.add(r)}
  // Soft wet-floor sheen pools (cool window tint) instead of image textures.
  const puddleMat=new T.MeshBasicMaterial({color:'#cbdad8',transparent:true,opacity:.10,side:T.DoubleSide,depthWrite:false});
  for(let i=0;i<5;i++){const p=new T.Mesh(new T.CircleGeometry(.40+i*.07,24),puddleMat);p.rotation.x=-Math.PI/2;p.scale.set(1.65,.34,1);p.position.set(-1.5+i*.80,.004,-1.05+i*.36);group.add(p)}
  return group;
}
function wrapWords(ctx,text,maxWidth){const words=String(text).toUpperCase().split(/\s+/),lines=[];let line='';for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word}else line=test}if(line)lines.push(line);return lines.slice(0,3)}
function create(canvas,scene,ui){
  const direction=Director.compile(scene);
  if(T.ColorManagement)T.ColorManagement.legacyMode=false; // treat hex colours as sRGB, work in linear light
  const W=720,H=1280,renderer=new T.WebGLRenderer({canvas:ui.glCanvas,antialias:false,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:false});
  const gl=renderer.getContext(),debugInfo=gl.getExtension('WEBGL_debug_renderer_info'),rendererName=debugInfo?gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL):'';
  // Software raster (phone / CI without GPU): stay moderate so a 12 s scene renders inside the free runner budget.
  const softwareRaster=/swiftshader|llvmpipe|software raster/i.test(rendererName),RENDER_W=(softwareRaster||window.STUDIO_LOWRES)?540:720,RENDER_H=(softwareRaster||window.STUDIO_LOWRES)?960:1280;
  renderer.setPixelRatio(1);renderer.setSize(RENDER_W,RENDER_H,false);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  if('outputEncoding' in renderer&&T.sRGBEncoding)renderer.outputEncoding=T.sRGBEncoding;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  const world=new T.Scene();world.background=new T.Color('#718083');world.fog=new T.Fog('#8a999a',10,20);
  // Image-based fill light generated locally from a procedural canvas (no files, no network).
  try{const pm=new T.PMREMGenerator(renderer);pm.compileEquirectangularShader();world.environment=pm.fromEquirectangular(window.RomanceToonV1.envTexture()).texture;pm.dispose();}catch(e){world.environment=null;}
  const camera=new T.PerspectiveCamera(31.5,W/H,.1,60);camera.position.set(0,1.25,5.35);camera.lookAt(0,0.62,0);
  const hemi=new T.HemisphereLight('#e6eef8','#4a4038',.36);world.add(hemi);
  const key=new T.DirectionalLight('#ffe0c4',2.42);key.position.set(-2.7,5.0,4.6);key.target.position.set(0,1.05,0);key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-1.6;key.shadow.camera.right=1.6;key.shadow.camera.top=2.4;key.shadow.camera.bottom=-.6;key.shadow.camera.near=.5;key.shadow.camera.far=14;key.shadow.bias=-.0006;key.shadow.normalBias=.018;key.shadow.radius=3;
  world.add(key);world.add(key.target);
  const fill=new T.DirectionalLight('#b6cfe4',.24);fill.position.set(3.2,2.4,3.2);world.add(fill);
  const rim=new T.DirectionalLight('#a9d0e2',.95);rim.position.set(2.6,3.8,-3.4);world.add(rim);
  world.add(makeRoom(scene));
  const actors=scene.characters.map((c,i)=>window.RomanceToonV1.makeCharacter(c,i));actors.forEach(a=>world.add(a));
  // soft ambient-occlusion blob under each student (real key-light shadows are also enabled)
  const shMat=new T.MeshBasicMaterial({color:'#1d1c1e',transparent:true,opacity:.20,depthWrite:false});
  for(const a of actors){const sh=new T.Mesh(new T.CircleGeometry(.36,24),shMat);sh.rotation.x=-Math.PI/2;sh.position.set(a.position.x,.012,.05);sh.scale.set(1.05,.52,1);world.add(sh)}
  const ctx=canvas.getContext('2d',{alpha:false});canvas.width=W;canvas.height=H;
  const student=scene.characters;
  function activeLine(t){return scene.lines.find(l=>t>=l.start_second&&t<l.end_second)||null}
  function moodFor(i,t){const d=direction.at(t);return d.focus_id===student[i].id?d.mood:'neutral'}
  function drawOverlay(t){
    ctx.clearRect(0,0,W,H);ctx.drawImage(ui.glCanvas,0,0,W,H);
    // gentle cinematic vignette (no HUD, no progress bar, no timecode: the frame must read as a film still)
    const vg=ctx.createRadialGradient(W/2,H*.44,H*.30,W/2,H*.5,H*.72);vg.addColorStop(0,'rgba(8,10,14,0)');vg.addColorStop(1,'rgba(8,10,14,.38)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    const line=activeLine(t);const pad=58,base=H-196;
    // caption plate + gradient exist only while a line is on screen, fading in/out with the voice
    if(line){
      const fadeIn=smooth(clamp((t-line.start_second)/.09,0,1)),fadeOut=smooth(clamp((line.end_second-t)/.12,0,1)),capA=Math.min(fadeIn,fadeOut);
      ctx.save();ctx.globalAlpha=capA;
      const grad=ctx.createLinearGradient(0,H-330,0,H);grad.addColorStop(0,'rgba(10,13,19,0)');grad.addColorStop(.4,'rgba(10,13,19,.74)');grad.addColorStop(1,'rgba(10,13,19,.95)');ctx.fillStyle=grad;ctx.fillRect(0,H-330,W,330);
      ctx.textAlign='center';ctx.lineJoin='round';ctx.textBaseline='alphabetic';
      const i=student.findIndex(c=>c.id===line.speaker_id),name=student[i].name.toUpperCase();
      ctx.font='800 34px system-ui';const lines=wrapWords(ctx,line.text,W-pad*2);const startY=base-(lines.length-1)*43;const nameY=Math.max(pad+140,startY-52);
      ctx.font='800 21px system-ui';try{ctx.letterSpacing='3px'}catch(e){}ctx.lineWidth=5;ctx.strokeStyle='rgba(12,13,18,.9)';ctx.strokeText(name,W/2,nameY);ctx.fillStyle='#f0cb8c';ctx.fillText(name,W/2,nameY);try{ctx.letterSpacing='0px'}catch(e){}
      ctx.font='800 34px system-ui';lines.forEach((txt,j)=>{ctx.lineWidth=8;ctx.strokeStyle='rgba(8,10,14,.96)';ctx.strokeText(txt,W/2,startY+j*47);ctx.fillStyle='#fff9ef';ctx.fillText(txt,W/2,startY+j*47)});
      ctx.restore();
    }
    // location card that breathes in at the opening and fades away, like a scene title
    const fade=t<.45?smooth(t/.45):(t>2.2?clamp((2.75-t)/.55,0,1):1);
    if(fade>.001){
      ctx.save();ctx.globalAlpha=fade;ctx.textAlign='center';ctx.font='700 25px system-ui';try{ctx.letterSpacing='6px'}catch(e){}
      const label=scene.setting.toUpperCase();const tw=ctx.measureText(label).width;const ly=128;
      ctx.shadowColor='rgba(0,0,0,.75)';ctx.shadowBlur=14;ctx.fillStyle='#f6e7c8';ctx.fillText(label,W/2,ly);ctx.shadowBlur=0;
      ctx.strokeStyle='rgba(246,231,200,.65)';ctx.lineWidth=2;const gap=tw/2+26,len=70;
      if(W/2-gap-len>40){ctx.beginPath();ctx.moveTo(W/2-gap,ly-9);ctx.lineTo(W/2-gap-len,ly-9);ctx.moveTo(W/2+gap,ly-9);ctx.lineTo(W/2+gap+len,ly-9);ctx.stroke();}
      ctx.restore();
    }
  }
  function cameraState(t){
    const d=direction.at(t);
    const segEnd=d.end_second==null?scene.duration_seconds:d.end_second,u=clamp((t-(d.start_second||0))/Math.max(.001,segEnd-(d.start_second||0)),0,1);
    // subtle handheld breathing + slow push-in inside every shot so the frame never feels frozen
    const dx=.010*Math.sin(t*.62+.4)+.004*Math.sin(t*1.31+1.7),dy=.004*Math.sin(t*.97+.2);
    // two shot: both students framed from the knees up, a little closer than the empty-corridor establishing view
    if(d.shot==='two_shot')return {mode:'wide',position:new T.Vector3(dx*.6,1.235+dy,4.58-.10*u),target:new T.Vector3(0,.775,0),fov:31.5};
    // character shot: medium close-up centred on the eyes of the speaking/listening student
    const idx=student.findIndex(c=>c.id===d.focus_id),safeIdx=idx<0?0:idx;
    const actor=actors[safeIdx],fr=actor.userData.framing||{eyeY:1.6};
    const ax=actor.position.x,ey=fr.eyeY;
    if(d.shot==='reaction')return {mode:'reaction-'+safeIdx,position:new T.Vector3(ax*.20+dx,ey+.008+dy,1.80-.06*u),target:new T.Vector3(ax*.74,ey-.058,0),fov:29};
    return {mode:d.shot+'-'+safeIdx,position:new T.Vector3(ax*.30+dx,ey+.012+dy,1.96-.16*u),target:new T.Vector3(ax*.84,ey-.068,0),fov:29.5};
  }
  function shot(t){
    let state=cameraState(t),boundary=null;
    const boundaries=direction.boundaries;
    for(const b of boundaries){if(t<b||t-b>.28)continue;const from=cameraState(Math.max(0,b-.001)),to=cameraState(Math.min(scene.duration_seconds,b+.001));if(from.mode!==to.mode)boundary={b,from,to};}
    if(boundary){const u=smooth((t-boundary.b)/.28);state={position:boundary.from.position.clone().lerp(boundary.to.position,u),target:boundary.from.target.clone().lerp(boundary.to.target,u),fov:boundary.from.fov+(boundary.to.fov-boundary.from.fov)*u,mode:boundary.to.mode};}
    camera.fov=state.fov;camera.position.copy(state.position);camera.lookAt(state.target);
  }
  function lipAt(t,line){const LS=typeof window!=='undefined'&&window.STUDIO_LIPSYNC;if(!LS||!line||!LS.open||!LS.open.length)return null;const lf=LS.fps||24,idx=clamp(Math.floor(t*lf+1e-4),0,LS.open.length-1);return {open:LS.open[idx]||0,wide:(LS.wide&&LS.wide[idx])||0};}
  function renderAt(t){t=clamp(t,0,scene.duration_seconds);const line=activeLine(t),plan=direction.at(t),lip=line?lipAt(t,line):null;actors.forEach((a,i)=>{const speaking=!!line&&line.speaker_id===student[i].id;const performance=plan.focus_id===student[i].id?plan:(plan.listener_id===student[i].id?{...plan,action:'listen',gaze_target:'partner'}:{...plan,action:'still'});if(speaking&&lip)performance.lip=lip;window.RomanceToonV1.updateCharacter(a,t,moodFor(i,t),speaking,performance);});
    const room=world.children.find(o=>o.userData.rain!==undefined); world.traverse(o=>{if(o.userData&&o.userData.rain!==undefined)o.position.y=2.05+Math.floor(o.userData.rain/11)*.72+Math.sin(t*2.8+o.userData.rain)*.025});
    shot(t);renderer.render(world,camera);drawOverlay(t);return line;
  }
  function destroy(){renderer.dispose();}
  return {renderAt,activeLine,direction,destroy,duration:scene.duration_seconds,width:W,height:H};
}
root.SceneMachine={validate,create};
})(window);
