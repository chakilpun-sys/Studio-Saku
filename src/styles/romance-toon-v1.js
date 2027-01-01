/* Studio Saku style adapter v1. It consumes script-v0 only; visual identity lives here. */
(function (root) {
  'use strict';
  const T = root.THREE;
  const mat = (color, roughness=0.62, metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});
  const sphere = new T.SphereGeometry(1,24,18);
  const capsule = (r,h,radial=12) => new T.CapsuleGeometry(r,h,5,radial);
  function add(parent, geo, material, pos, scale=[1,1,1], rot=[0,0,0]) {
    const m = new T.Mesh(geo, material); m.position.set(...pos); m.scale.set(...scale); m.rotation.set(...rot); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
  }
  function makeCharacter(character,index) {
    const girl=index===0, skin=mat(girl?'#c98563':'#a96c50',.58), hair=mat(girl?'#211b22':'#211b22',.4), shirt=mat('#f7f0e5',.48), navy=mat('#26364b',.72), accent=mat(girl?'#c47b91':'#7894b2',.45), white=mat('#fffdf8',.2), iris=mat('#4c3028',.24), black=mat('#17151a',.18), blush=new T.MeshStandardMaterial({color:'#e88b8d',roughness:.8,transparent:true,opacity:.32});
    const rootGroup=new T.Group(); rootGroup.position.set(girl?-.68:.68,0,0); rootGroup.rotation.y=girl?.44:-.44; rootGroup.userData.name=character.name;
    const body=new T.Group(); rootGroup.add(body);
    // Stylized school uniform with a recognizably human silhouette, not primitive block people.
    add(body,capsule(.31,.46),shirt,[0,1.24,0],[1,1,.72]);
    add(body,new T.SphereGeometry(.13,18,12),skin,[0,1.52,0],[.82,.65,.72]);
    // collar and tie/scarf details
    add(body,new T.ConeGeometry(.085,.13,4),shirt,[-.12,1.48,.17],[1,1,.6],[0,0,-.28]);
    add(body,new T.ConeGeometry(.085,.13,4),shirt,[.12,1.48,.17],[1,1,.6],[0,0,.28]);
    add(body,new T.BoxGeometry(.065,.22,.025),accent,[0,1.31,.222],[1,1,1],[0,0,.02]);
    add(body,new T.SphereGeometry(.034,10,8),accent,[0,1.18,.236],[1,.7,.35]);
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
      add(body,new T.CylinderGeometry(.34,.47,.48,22,1,false),navy,[0,.88,0],[1,1,.76]);
      for(let i=-2;i<=2;i++) add(body,new T.BoxGeometry(.012,.39,.012),mat('#46536a',.8),[i*.13,.88,.34-Math.abs(i)*.012]);
    } else {
      for(const side of [-1,1]) add(body,capsule(.115,.55),navy,[side*.145,.57,0],[1,1,.95]);
    }
    for(const side of [-1,1]) add(body,new T.SphereGeometry(.13,18,12),mat('#f5f2eb',.48),[side*.15,.12,.08],[1,.56,1.35]);
    // Large smooth head, expressive eyes, brows and soft cheek tint inspired by the reference's readable faces.
    const head=new T.Group(); head.position.set(0,1.82,0); body.add(head);
    add(head,sphere,skin,[0,0,0],[.43,.47,.355]);
    add(head,sphere,hair,[0,.19,-.035],[.45,.31,.37]);
    add(head,sphere,hair,[0,.055,-.265],[.405,.36,.15]);
    // fringe locks over forehead; distinct silhouette without borrowing V8 character designs
    for(const [x,y,sx,sy,rz] of [[-.18,.17,.18,.105,-.16],[.02,.20,.19,.105,0],[.21,.16,.15,.11,.20]]) add(head,sphere,hair,[x,y,.205],[sx,sy,.11],[0,0,rz]);
    if(girl){
      add(head,sphere,hair,[-.37,-.22,-.08],[.105,.46,.17],[0,0,-.06]);
      add(head,sphere,hair,[.37,-.20,-.08],[.105,.44,.17],[0,0,.06]);
      add(head,sphere,hair,[.02,-.05,-.28],[.18,.38,.19],[.08,0,.04]);
    } else {
      add(head,sphere,hair,[.08,.22,.205],[.29,.09,.12],[0,0,-.16]);
    }
    const eyes=[];
    for(const side of [-1,1]){
      const eye=new T.Group(); eye.position.set(side*.15,.055,.295); head.add(eye); eyes.push(eye);
      add(eye,sphere,white,[0,0,0],[.105,.13,.047]);
      add(eye,sphere,iris,[side*.012,-.005,.039],[.058,.078,.028]);
      add(eye,sphere,black,[side*.012,-.006,.06],[.035,.055,.018]);
      add(eye,sphere,white,[-.012,.028,.078],[.018,.022,.01]);
      const brow=add(head,new T.CapsuleGeometry(.022,.11,3,8),hair,[side*.15,.215,.302],[1,1,.8],[0,0,Math.PI/2-side*.12]);
      brow.userData.brow=true;
      add(head,sphere,blush,[side*.235,-.115,.296],[.05,.024,.012]);
    }
    add(head,sphere,skin,[0,-.06,.34],[.052,.045,.055]);
    const mouthGroup=new T.Group(); mouthGroup.position.set(0,-.205,.326); head.add(mouthGroup);
    const mouth=add(mouthGroup,sphere,mat('#713944',.38),[0,0,0],[.075,.027,.018]);
    add(mouthGroup,sphere,mat('#f2a5a4',.5),[0,-.014,.018],[.04,.009,.005]);
    const notebook=new T.Group(); notebook.visible=!girl; body.add(notebook);
    add(notebook,new T.BoxGeometry(.24,.31,.045),mat('#a66f4e',.65),[.02,0,0]);
    add(notebook,new T.BoxGeometry(.205,.28,.012),mat('#f7e7c8',.8),[.025,0,.028]);
    for(let i=0;i<3;i++) add(notebook,new T.BoxGeometry(.13,.006,.004),mat('#8293a3',.8),[.02,.07-i*.055,.037]);
    notebook.position.set(.35,.99,.30); notebook.rotation.set(-.08,0,-.12);
    rootGroup.userData.rig={body,head,eyes,mouth,mouthBase:[mouth.scale.x,mouth.scale.y,mouth.position.y],arms,notebook,index};
    return rootGroup;
  }
  function updateCharacter(actor,time,mood,speaking){
    const rig=actor.userData.rig; if(!rig) return;
    const breath=1+Math.sin(time*2.1+rig.index)*.012;
    rig.body.scale.y=breath;
    rig.head.rotation.z=(mood==='shy'?.035:mood==='sad'?-.035:0)+Math.sin(time*1.2+rig.index)*.012;
    rig.head.rotation.x=mood==='sad'?.04:0;
    const blink=((time+1.3+rig.index*.7)%(4.1+rig.index*.43))<.14;
    rig.eyes.forEach(e=>{e.scale.y=blink?.12:1;});
    const amount=speaking?(0.55+0.45*Math.abs(Math.sin(time*17))):0.18;
    rig.mouth.scale.x=rig.mouthBase[0]*(mood==='shy'?.8:mood==='hopeful'?1.25:1);
    rig.mouth.scale.y=rig.mouthBase[1]*(speaking?0.8+amount*1.5:(mood==='hopeful'?1.2:.9));
    rig.arms[0].rotation.z=-.13+(speaking?Math.sin(time*3)*.035:0);
    if(rig.index===1) rig.notebook.rotation.z=-.12+(speaking?Math.sin(time*2.3)*.03:0);
  }
  root.RomanceToonV1={makeCharacter,updateCharacter,styleName:'Romance Toon 1'};
})(window);
