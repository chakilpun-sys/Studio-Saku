/* Studio Saku style adapter v1. It consumes script-v0 only; visual identity lives here. */
(function (root) {
  'use strict';
  const T = root.THREE;
  const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
  const mat = (color, roughness=0.62, metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});
  const sphere = new T.SphereGeometry(1,24,18);
  const capsule = (r,h,radial=12) => new T.CapsuleGeometry(r,h,5,radial);
  function add(parent, geo, material, pos, scale=[1,1,1], rot=[0,0,0]) {
    const m = new T.Mesh(geo, material); m.position.set(...pos); m.scale.set(...scale); m.rotation.set(...rot); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
  }
  function makeCharacter(character,index) {
    const girl=index===0, skin=mat(girl?'#c98563':'#ad7459',.82), hair=mat(girl?'#302a31':'#283039',.78), shirt=mat('#eee9dc',.86), navy=mat('#293e52',.82), accent=mat(girl?'#9d5e70':'#668b91',.72), white=mat('#fffaf0',.42), iris=mat('#49352d',.4), black=mat('#17171a',.32), blush=new T.MeshStandardMaterial({color:'#d98783',roughness:.9,transparent:true,opacity:.24});
    const rootGroup=new T.Group(); rootGroup.position.set(girl?-.58:.58,0,0); rootGroup.rotation.y=girl?.40:-.40; rootGroup.userData.name=character.name;
    const body=new T.Group(); rootGroup.add(body);
    // Stylized school uniform with a recognizably human silhouette, not primitive block people.
    add(body,capsule(.30,.52),shirt,[0,1.23,0],[1,1,.78]);
    add(body,new T.SphereGeometry(.13,18,12),skin,[0,1.52,0],[.82,.65,.72]);
    // collar and tie/scarf details
    add(body,new T.ConeGeometry(.085,.13,4),shirt,[-.12,1.48,.17],[1,1,.6],[0,0,-.28]);
    add(body,new T.ConeGeometry(.085,.13,4),shirt,[.12,1.48,.17],[1,1,.6],[0,0,.28]);
    add(body,new T.BoxGeometry(.055,.25,.028),accent,[0,1.30,.236],[1,1,1],[0,0,.02]);
    add(body,new T.SphereGeometry(.032,10,8),accent,[0,1.15,.25],[1,.7,.35]);
    // arms, soft sleeves, hands stay by each character's own body
    const arms=[];
    for (const side of [-1,1]) {
      const arm=new T.Group(); arm.position.set(side*.31,1.39,0); arm.rotation.z=side*-.13; body.add(arm); arms.push(arm);
      add(arm,capsule(.085,.38,10),shirt,[side*.025,-.18,.015],[1,1,.92]);
      add(arm,capsule(.063,.22,10),skin,[side*.055,-.44,.035],[1,1,.88]);
      add(arm,sphere,skin,[side*.055,-.56,.05],[.08,.085,.075]);
    }
    // skirt for Sari; trousers for Bima
    if (girl) {
      add(body,new T.CylinderGeometry(.33,.43,.43,24,1,false),navy,[0,.87,0],[1,1,.76]);
      for(let i=-2;i<=2;i++) add(body,new T.BoxGeometry(.012,.34,.012),mat('#43566b',.86),[i*.12,.87,.32-Math.abs(i)*.012]);
      // Knee socks and longer legs keep the school-age silhouette from reading as a floating skirt.
      for(const side of [-1,1]) add(body,capsule(.074,.30,10),navy,[side*.145,.36,.005],[1,1,.92]);
    } else {
      for(const side of [-1,1]) add(body,capsule(.105,.67),navy,[side*.145,.52,0],[1,1,.92]);
    }
    for(const side of [-1,1]) add(body,new T.SphereGeometry(.12,18,12),mat('#28333d',.72),[side*.15,.105,.10],[1,.52,1.3]);
    // Large smooth head, expressive eyes, brows and soft cheek tint inspired by the reference's readable faces.
    const head=new T.Group(); head.position.set(0,1.89,0); body.add(head);
    add(head,sphere,skin,[0,0,0],[.395,.425,.34]);
    add(head,sphere,hair,[0,.175,-.035],[.414,.28,.355]);
    add(head,sphere,hair,[0,.045,-.257],[.378,.325,.145]);
    // fringe locks over forehead; distinct silhouette without borrowing V8 character designs
    for(const [x,y,sx,sy,rz] of [[-.16,.15,.16,.09,-.16],[.02,.18,.17,.09,0],[.19,.14,.14,.095,.20]]) add(head,sphere,hair,[x,y,.194],[sx,sy,.10],[0,0,rz]);
    if(girl){
      add(head,sphere,hair,[-.34,-.20,-.08],[.09,.41,.15],[0,0,-.06]);
      add(head,sphere,hair,[.34,-.18,-.08],[.09,.39,.15],[0,0,.06]);
      add(head,sphere,hair,[.02,-.055,-.27],[.16,.34,.17],[.08,0,.04]);
    } else {
      add(head,sphere,hair,[.07,.20,.19],[.27,.075,.11],[0,0,-.16]);
    }
    const eyes=[];
    for(const side of [-1,1]){
      const eye=new T.Group(); eye.position.set(side*.14,.045,.282); head.add(eye); eyes.push(eye);
      add(eye,sphere,white,[0,0,0],[.086,.105,.039]);
      add(eye,sphere,iris,[side*.01,-.004,.032],[.049,.064,.023]);
      add(eye,sphere,black,[side*.01,-.005,.05],[.029,.044,.015]);
      add(eye,sphere,white,[-.01,.024,.064],[.014,.017,.008]);
      const brow=add(head,new T.CapsuleGeometry(.018,.10,3,8),hair,[side*.14,.19,.287],[1,1,.8],[0,0,Math.PI/2-side*.12]);
      brow.userData.brow=true;
      add(head,sphere,blush,[side*.215,-.105,.276],[.043,.019,.01]);
    }
    add(head,sphere,skin,[0,-.055,.316],[.046,.04,.05]);
    const mouthGroup=new T.Group(); mouthGroup.position.set(0,-.19,.302); head.add(mouthGroup);
    const mouth=add(mouthGroup,sphere,mat('#713944',.76),[0,0,0],[.066,.023,.016]);
    add(mouthGroup,sphere,mat('#d88988',.78),[0,-.012,.016],[.035,.007,.004]);
    const notebook=new T.Group(); notebook.visible=!girl; body.add(notebook);
    add(notebook,new T.BoxGeometry(.24,.31,.045),mat('#a66f4e',.65),[.02,0,0]);
    add(notebook,new T.BoxGeometry(.205,.28,.012),mat('#f7e7c8',.8),[.025,0,.028]);
    for(let i=0;i<3;i++) add(notebook,new T.BoxGeometry(.13,.006,.004),mat('#8293a3',.8),[.02,.07-i*.055,.037]);
    notebook.position.set(.30,.97,.32); notebook.rotation.set(-.08,0,-.12);
    rootGroup.userData.rig={body,head,eyes,mouth,mouthBase:[mouth.scale.x,mouth.scale.y,mouth.position.y],arms,notebook,index};
    return rootGroup;
  }
  function updateCharacter(actor,time,mood,speaking,performance={}){
    const rig=actor.userData.rig; if(!rig) return;
    const breath=1+Math.sin(time*2.1+rig.index)*.012;
    rig.body.scale.y=breath;
    const action=performance.action||'still',gaze=performance.gaze_target||'partner',span=Math.max(.001,(performance.end_second||time)-(performance.start_second||time));
    const beat=clamp((time-(performance.start_second||time))/span,0,1),nod=Math.sin(Math.PI*beat);
    rig.head.rotation.z=(mood==='shy'?.032:mood==='sad'?-.03:0)+Math.sin(time*1.2+rig.index)*.009;
    rig.head.rotation.x=(gaze==='down'||gaze==='prop'?.10:0)+(mood==='sad'?.035:mood==='hopeful'?.012:0)+(action==='look_down_at_prop'?.08:0)+(action==='small_nod'?nod*.06:0)+(speaking?Math.sin(time*2.4+rig.index)*.012:0);
    rig.head.rotation.y=gaze==='away'?(rig.index===0?-.08:.08):gaze==='prop'?(rig.index===0?.035:-.035):0;
    rig.body.rotation.z=speaking?Math.sin(time*2.0+rig.index)*.012:Math.sin(time*1.1+rig.index)*.006;
    const blink=((time+1.3+rig.index*.7)%(4.1+rig.index*.43))<.14;
    rig.eyes.forEach(e=>{e.scale.y=blink?.12:1;});
    const amount=speaking?(0.55+0.45*Math.abs(Math.sin(time*17))):0.18;
    rig.mouth.scale.x=rig.mouthBase[0]*(action==='small_smile'?1.35:(mood==='shy'?.9:mood==='hopeful'?1.08:1));
    rig.mouth.scale.y=rig.mouthBase[1]*(speaking?0.8+amount*1.5:(action==='small_smile'?1.15:.92));
    rig.arms[0].rotation.z=-.13+(speaking?Math.sin(time*2.7+rig.index)*.045:0);
    rig.arms[1].rotation.z=.13+(speaking?Math.sin(time*2.2+rig.index)*.025:0);
    if(rig.index===1){const close=action==='hold_prop_close';rig.notebook.position.set(close?.25:.30,close?1.04:.97,close?.34:.32);rig.notebook.rotation.z=-.12+(speaking?Math.sin(time*2.3)*.03:0)+(action==='small_nod'?.015:0);}
  }
  root.RomanceToonV1={makeCharacter,updateCharacter,styleName:'Romance Toon 1'};
})(window);
