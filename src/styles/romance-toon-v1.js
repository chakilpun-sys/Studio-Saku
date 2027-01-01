/* Studio Saku — style adapter 01 "Semireal Toon".
   Original procedural 3D characters for offline three.js r149. No external assets, no network.
   Adult proportions (~7 heads), sculpted lathe/loft anatomy, layered hair, cloth and face rig.
   Consumes script-v0 through the director plan only. */
(function(root){
'use strict';
const T=root.THREE;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const PI=Math.PI, DEG=PI/180;
const V=(x,y,z)=>new T.Vector3(x,y,z);

/* ---------- procedural textures (canvas only, free, offline) ---------- */
let ASSETS=null;
function cvs(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function tex(canvas,rep){
  const t=new T.CanvasTexture(canvas);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  if(rep)t.repeat.set(rep[0],rep[1]);
  if(T.sRGBEncoding)t.encoding=T.sRGBEncoding;
  t.anisotropy=4;
  return t;
}
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function buildAssets(){
  if(ASSETS)return ASSETS;
  const A={};
  { // skin micro-mottling (near-white so material colour tints it)
    const c=cvs(256,256),x=c.getContext('2d');x.fillStyle='#ffffff';x.fillRect(0,0,256,256);
    const r=rng(7);
    for(let i=0;i<2600;i++){const px=r()*256,py=r()*256,rad=1+r()*3.0,a=.006+r()*.012;
      x.fillStyle=r()<.5?`rgba(150,90,70,${a})`:`rgba(255,225,205,${a})`;
      x.beginPath();x.arc(px,py,rad,0,7);x.fill();}
    A.skin=tex(c,[2,2]);
  }
  { // fabric weave
    const c=cvs(128,128),x=c.getContext('2d');x.fillStyle='#f2f2f2';x.fillRect(0,0,128,128);
    const r=rng(11);
    for(let i=0;i<128;i+=2){
      x.fillStyle=`rgba(90,90,90,${.05+.05*r()})`;x.fillRect(i,0,1,128);
      x.fillStyle=`rgba(255,255,255,${.10+.08*r()})`;x.fillRect(0,i,128,1);
    }
    for(let i=0;i<900;i++){const g=r()<.5?0:255;x.fillStyle=`rgba(${g},${g},${g},${.02+.03*r()})`;x.fillRect(r()*128,r()*128,2,2)}
    A.cloth=tex(c,[4,4]);
  }
  { // hair streaks (streaks run along V)
    const c=cvs(128,256),x=c.getContext('2d');const r=rng(23);x.fillStyle='#bdbdbd';x.fillRect(0,0,128,256);
    for(let i=0;i<110;i++){
      const px=r()*128,w=1+r()*3.2,g=Math.floor(110+r()*145);
      x.strokeStyle=`rgba(${g},${g},${g},.55)`;x.lineWidth=w;
      const y0=r()*256;x.beginPath();x.moveTo(px,y0);
      x.bezierCurveTo(px+(r()-.5)*8,y0+70,px+(r()-.5)*8,y0+150,px+(r()-.5)*12,y0+256);x.stroke();
    }
    A.hair=tex(c,[2,1]);
  }
  { // iris with limbal ring, radial fibres and pupil
    const c=cvs(128,128),x=c.getContext('2d');
    const g=x.createRadialGradient(64,64,10,64,64,64);
    g.addColorStop(0,'#050505');g.addColorStop(.33,'#0a0706');g.addColorStop(.40,'#7c5433');
    g.addColorStop(.62,'#5f3f27');g.addColorStop(.86,'#2a1b12');g.addColorStop(1,'#0f0b09');
    x.fillStyle=g;x.fillRect(0,0,128,128);
    const r=rng(5);
    for(let i=0;i<80;i++){
      const a=r()*7,rr=27+r()*24;
      x.strokeStyle=`rgba(${160+r()*60},${110+r()*40},${60+r()*30},${.22+.3*r()})`;x.lineWidth=1.5;
      x.beginPath();x.moveTo(64+Math.cos(a)*26,64+Math.sin(a)*26);x.lineTo(64+Math.cos(a)*rr,64+Math.sin(a)*rr);x.stroke();
    }
    A.iris=tex(c);A.iris.wrapS=A.iris.wrapT=T.ClampToEdgeWrapping;
  }
  { // soft cheek blush
    const c=cvs(128,64),x=c.getContext('2d');
    const g=x.createRadialGradient(64,32,2,64,32,62);
    g.addColorStop(0,'rgba(214,104,108,.85)');g.addColorStop(.5,'rgba(214,104,108,.35)');g.addColorStop(1,'rgba(214,104,108,0)');
    x.fillStyle=g;x.fillRect(0,0,128,64);
    A.blush=tex(c);A.blush.wrapS=A.blush.wrapT=T.ClampToEdgeWrapping;
  }
  { // equirect environment: soft overcast window light + warm ceiling
    const c=cvs(512,256),x=c.getContext('2d');
    const g=x.createLinearGradient(0,0,0,256);
    g.addColorStop(0,'#c9d8e4');g.addColorStop(.42,'#eef0ea');g.addColorStop(.55,'#f6e8d2');g.addColorStop(.75,'#8b8478');g.addColorStop(1,'#4c4640');
    x.fillStyle=g;x.fillRect(0,0,512,256);
    x.fillStyle='rgba(235,245,255,.95)';x.fillRect(60,70,60,80);x.fillRect(330,60,80,90);
    x.fillStyle='rgba(255,225,170,.85)';x.beginPath();x.arc(250,40,26,0,7);x.fill();
    A.env=tex(c);A.env.mapping=T.EquirectangularReflectionMapping;A.env.wrapS=A.env.wrapT=T.ClampToEdgeWrapping;
  }
  ASSETS=A;return A;
}

/* ---------- geometry helpers ---------- */
/* loft: smooth solid from elliptical cross-sections [y, rx, rz, zOffset, xOffset] (bottom -> top). */
function loft(sections,opt){
  opt=opt||{};
  const seg=opt.seg||32, cols=seg+1, rows=sections.length, ripple=opt.ripple||null;
  const pos=[],uv=[],idx=[];
  for(let i=0;i<rows;i++){
    const s=sections[i],t=i/(rows-1),z0=s[3]||0,x0=s[4]||0;
    for(let j=0;j<cols;j++){
      const a=PI+j/seg*PI*2, k=ripple?1+ripple(t,a):1;
      pos.push(x0+Math.sin(a)*s[1]*k, s[0], z0+Math.cos(a)*s[2]*k);
      uv.push(j/seg, 1-t);
    }
  }
  for(let i=0;i<rows-1;i++)for(let j=0;j<seg;j++){
    const a=i*cols+j,b=a+1,c=(i+1)*cols+j,d=c+1;
    idx.push(a,b,c,b,d,c);
  }
  if(opt.cap!==false){
    const capRing=(s,top)=>{
      const base=pos.length/3,z0=s[3]||0,x0=s[4]||0;
      pos.push(x0,s[0],z0);uv.push(.5,.5);
      for(let j=0;j<=seg;j++){
        const a=PI+j/seg*PI*2;
        pos.push(x0+Math.sin(a)*s[1],s[0],z0+Math.cos(a)*s[2]);uv.push(.5,.5);
      }
      for(let j=0;j<seg;j++){if(top)idx.push(base,base+1+j,base+2+j);else idx.push(base,base+2+j,base+1+j);}
    };
    if(sections[0][1]>.0015)capRing(sections[0],false);
    const last=sections[rows-1];
    if(last[1]>.0015)capRing(last,true);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  if(window.__STUDIO_DEBUG_NAN&&pos.some(v=>!isFinite(v)))console.warn('NAN loft',JSON.stringify(sections),'opt',JSON.stringify(Object.keys(opt||{})));
  return g;
}
/* strand: tapered tube along a Catmull-Rom path. Used for hair locks, brows, lashes, tie, placket. */
function strand(points,r0,r1,opt){
  opt=opt||{};
  const steps=opt.steps||14, radial=opt.radial||8, flat=opt.flat==null?1:opt.flat, bulge=opt.bulge||0;
  const ptsOK=points.filter((p,i)=>i===0||p.distanceToSquared(points[i-1])>1e-10);
  const curve=new T.CatmullRomCurve3(ptsOK,false,'catmullrom',.5);
  const pos=[],uv=[],idx=[],cols=radial+1;
  let prev=null;
  for(let i=0;i<=steps;i++){
    const t=i/steps,p=curve.getPointAt(t),tg=curve.getTangentAt(t);
    if(!isFinite(tg.x)||!isFinite(tg.y)||!isFinite(tg.z)||tg.lengthSq()<1e-10)tg.set(0,1,0);tg.normalize();
    const ref=Math.abs(tg.y)>.9?V(0,0,1):V(0,1,0);
    const side=new T.Vector3().crossVectors(tg,ref).normalize();
    if(prev&&side.dot(prev)<0)side.negate();
    prev=side.clone();
    const nrm=new T.Vector3().crossVectors(side,tg).normalize();
    const cap=Math.sqrt(Math.max(0,Math.min(1,t*steps/0.7,(1-t)*steps/0.7)));
    const rad=(lerp(r0,r1,t)+bulge*Math.sin(PI*t))*cap+0.0006;
    for(let j=0;j<cols;j++){
      const a=j/radial*PI*2,c=Math.cos(a)*rad,s=Math.sin(a)*rad*flat;
      pos.push(p.x+side.x*c+nrm.x*s,p.y+side.y*c+nrm.y*s,p.z+side.z*c+nrm.z*s);
      uv.push(j/radial,t);
    }
  }
  for(let i=0;i<steps;i++)for(let j=0;j<radial;j++){
    const a=i*cols+j,b=a+1,c=(i+1)*cols+j,d=c+1;
    idx.push(a,c,b,b,c,d);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  if(window.__STUDIO_DEBUG_NAN&&pos.some(v=>!isFinite(v)))console.warn('NAN strand',JSON.stringify(ptsOK.map(p=>[+p.x.toFixed(3),+p.y.toFixed(3),+p.z.toFixed(3)])),'r',r0,r1);
  return g;
}
const SPH=new T.SphereGeometry(1,22,16);
function add(parent,geo,mat,pos,scale,rot){
  const pa=geo.getAttribute&&geo.getAttribute('position');
  if(pa&&window.__STUDIO_DEBUG_NAN){for(let i=0;i<pa.count*3;i++)if(!isFinite(pa.array[i])){console.warn('NAN geo for material',mat&&mat.name,'count',pa.count);break;}}
  const m=new T.Mesh(geo,mat);
  if(pos)m.position.set(pos[0],pos[1],pos[2]);
  if(scale)m.scale.set(scale[0],scale[1],scale[2]);
  if(rot)m.rotation.set(rot[0],rot[1],rot[2]);
  m.castShadow=true;m.receiveShadow=true;
  parent.add(m);return m;
}
function ball(parent,mat,pos,scale,rot){return add(parent,SPH,mat,pos,scale,rot)}

/* ---------- materials ---------- */
function makeMats(cfg){
  const A=buildAssets();
  const std=o=>new T.MeshStandardMaterial(o);
  const cloth=o=>std(Object.assign({map:A.cloth,roughness:.86,metalness:0},o));
  const M={
    skin:std({color:cfg.skin,roughness:.78,map:A.skin,envMapIntensity:.10}),
    skinSoft:std({color:cfg.skin,roughness:1.0,map:A.skin,envMapIntensity:.0}),
    skinDeep:std({color:cfg.skinDeep,roughness:.66,map:A.skin}),
    lip:std({color:cfg.lip,roughness:.86,envMapIntensity:.03}),
    lipDeep:std({color:cfg.lipDeep,roughness:.82,envMapIntensity:.03}),
    teeth:std({color:'#ddd1c0',roughness:.55,envMapIntensity:.10}),
    mouth:std({color:'#34191d',roughness:.9}),
    hair:new T.MeshPhysicalMaterial({color:cfg.hair,roughness:.64,map:A.hair,clearcoat:.08,clearcoatRoughness:.68,envMapIntensity:.18,side:T.DoubleSide}),
    brow:std({color:cfg.brow,roughness:.62,side:T.DoubleSide}),
    lash:std({color:'#17110f',roughness:.6,side:T.DoubleSide}),
    shirt:cloth({color:cfg.girl?'#e9e3d7':'#bccad6',roughness:1.0,envMapIntensity:.30}),
    shirtShade:cloth({color:cfg.girl?'#cfc7b8':'#a3b2c0',roughness:1.0,envMapIntensity:.30}),
    accent:cloth({color:cfg.accent,side:T.DoubleSide}),
    navy:cloth({color:cfg.navy}),
    navyDark:cloth({color:cfg.navyDark}),
    sock:cloth({color:'#eae6da'}),
    shoe:std({color:'#1f2329',roughness:.4,envMapIntensity:.55}),
    sole:std({color:'#14161a',roughness:.82}),
    leather:std({color:'#31271f',roughness:.55}),
    metal:std({color:'#c2bbab',roughness:.32,metalness:.85}),
    button:std({color:'#e9e2cf',roughness:.32}),
    sclera:std({color:'#e4dccf',roughness:.36,envMapIntensity:.30}),
    iris:std({map:A.iris,roughness:.42,envMapIntensity:.20}),
    nostril:std({color:'#5a3b36',roughness:.9}),
    catchlight:new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false}),
    blush:new T.MeshBasicMaterial({map:A.blush,transparent:true,opacity:.16,depthWrite:false,toneMapped:false}),
    cover:std({color:'#9c6b4a',roughness:.58}),
    paper:std({color:'#f5ecd6',roughness:.86}),
    ink:std({color:'#7f93a6',roughness:.8}),
    label:std({color:'#efe2c4',roughness:.8})
  };
  for(const k in M)if(M[k]&&M[k].isMaterial)M[k].name=k;return M;
}

/* ---------- body builders ---------- */
function shoe(parent,M,x,z,sc,female){
  const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(sc);parent.add(g);
  add(g,loft([[.012,.048,.112,.036],[.044,.054,.124,.036],[.076,.047,.086,.014],[.098,.043,.058,-.010],[.116,.040,.050,-.018]],{seg:22}),M.shoe);
  ball(g,M.sole,[0,.014,.038],[.058,.017,.137]);
  ball(g,M.sole,[0,.020,-.068],[.050,.022,.048]);
  if(female)add(g,new T.BoxGeometry(.104,.013,.028),M.leather,[0,.082,.034]);
  else add(g,new T.BoxGeometry(.070,.010,.10),M.shoe,[0,.106,.002]);
  return g;
}
function buildArm(M,side,o){
  const shoulder=new T.Group();
  add(shoulder,loft(o.sleeve,{seg:24}),M.shirt);
  // soft rolled hem so the cuff blends into the upper arm instead of ending as a hard cut
  const hem=o.sleeve[0];add(shoulder,loft([[hem[0]-.008,hem[1]*1.005,hem[2]*1.005],[hem[0]-.002,hem[1]*1.04,hem[2]*1.04],[hem[0]+.008,hem[1]*1.015,hem[2]*1.015]],{seg:24,cap:false}),M.shirtShade);
  add(shoulder,loft([[-o.upper,o.rElbow*.97,o.rElbow*.97],[-o.upper*.62,(o.rElbow+o.rTop)/2,(o.rElbow+o.rTop)/2],[-o.sleeveLen*.62,o.rTop,o.rTop]],{seg:18}),M.skin);
  ball(shoulder,M.skin,[0,-o.upper+.004,0],[o.rElbow*.90,o.rElbow*.94,o.rElbow*.90]);
  const elbow=new T.Group();elbow.position.set(0,-o.upper,0);shoulder.add(elbow);
  add(elbow,loft([[-o.fore,o.rWrist,o.rWrist*.94],[-o.fore*.55,(o.rWrist+o.rElbow)/2*1.04,(o.rWrist+o.rElbow)/2*.98],[-o.fore*.10,o.rElbow*.97,o.rElbow*.97]],{seg:18}),M.skin);
  ball(elbow,M.skin,[0,-o.fore+.002,0],[o.rWrist*.98,o.rWrist*.72,o.rWrist*.96]);
  const hand=new T.Group();hand.position.set(0,-o.fore+.001,0);elbow.add(hand);
  const sf=o.sf;
  add(hand,loft([[-.090*sf,.016*sf,.030*sf],[-.055*sf,.017*sf,.038*sf],[-.016*sf,.0155*sf,.030*sf],[.008*sf,.013*sf,.023*sf]],{seg:16}),M.skin);
  const zs=[.027,.009,-.009,-.027],lens=[.050,.060,.056,.044];
  for(let i=0;i<4;i++){
    const z=zs[i]*sf,L=lens[i]*sf;
    add(hand,strand([V(0,-.078*sf,z),V(-side*.004*sf,-.078*sf-L*.45,z),V(-side*.011*sf,-.078*sf-L*.9,z*.97),V(-side*.016*sf,-.078*sf-L,z*.94)],.0074*sf,.0046*sf,{steps:8,radial:6}),M.skin);
  }
  add(hand,strand([V(0,-.028*sf,.030*sf),V(-side*.010*sf,-.052*sf,.044*sf),V(-side*.018*sf,-.078*sf,.049*sf)],.0086*sf,.0056*sf,{steps:8,radial:6}),M.skin);
  return {shoulder,elbow,hand,side};
}
function buildNotebook(M){
  const g=new T.Group();
  add(g,new T.BoxGeometry(.168,.232,.007),M.cover,[0,0,.0095]);
  add(g,new T.BoxGeometry(.168,.232,.007),M.cover,[0,0,-.0095]);
  add(g,new T.BoxGeometry(.156,.218,.016),M.paper);
  add(g,new T.BoxGeometry(.014,.234,.026),M.accent,[-.078,0,0]);
  add(g,new T.BoxGeometry(.062,.038,.002),M.label,[.032,.072,.014]);
  add(g,new T.BoxGeometry(.010,.232,.028),M.leather,[.058,0,0]);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  return g;
}

function buildFigure(cfg,M){
  const W=cfg.waistY,girl=cfg.girl,root=new T.Group(),LY=y=>y-W;
  const lower=new T.Group();root.add(lower);
  const torso=new T.Group();torso.position.set(0,W,0);root.add(torso);
  const arms=[];let notebook=null;
  if(girl){
    for(const s of [-1,1]){
      shoe(lower,M,s*.084,.026,.92,true);
      add(lower,loft([[.070,.034,.036,0,s*.080],[.14,.038,.042,0,s*.080],[.24,.046,.048,0,s*.080],[.34,.046,.046,0,s*.080],[.395,.048,.048,0,s*.080],[.407,.050,.050,0,s*.080]],{seg:20}),M.sock);
      add(lower,loft([[.415,.040,.044,0,s*.080],[.50,.049,.052,0,s*.080],[.60,.056,.058,0,s*.080],[.66,.060,.062,0,s*.080]],{seg:20}),M.skin);
    }
    const pl=(t,a)=>0.055*Math.pow(1-t,0.85)*Math.cos(16*a);
    add(lower,loft([[.585,.238,.178,0,0],[.66,.224,.166,0,0],[.78,.196,.144,0,0],[.90,.166,.120,0,0],[.985,.146,.102,0,0],[1.015,.140,.096,0,0]],{seg:80,ripple:pl}),M.navy);
    add(lower,loft([[.589,.2410,.1810,0,0],[.601,.2395,.1795,0,0]],{seg:80,cap:false,ripple:(t,a)=>0.055*Math.cos(16*a)}),M.navyDark);
    // blouse
    add(torso,loft([[.985,.134,.094,0,0],[1.05,.132,.095,0,0],[1.13,.137,.102,0,0],[1.20,.149,.109,0,0],[1.27,.152,.105,0,0],[1.315,.144,.096,0,0],[1.34,.120,.084,0,0],[1.36,.076,.069,0,0],[1.382,.052,.052,0,0]].map(r=>[r[0]-W,r[1],r[2],r[3],r[4]]),{seg:34}),M.shirt);
    // placket + buttons
    add(torso,strand([V(0,LY(1.00),.0975),V(0,LY(1.05),.0965),V(0,LY(1.13),.1045),V(0,LY(1.20),.1155),V(0,LY(1.27),.1105),V(0,LY(1.315),.0995),V(0,LY(1.34),.0865),V(0,LY(1.376),.070)],.011,.011,{flat:.3,steps:18}),M.shirtShade);
    const bz=[[1.06,.0975],[1.12,.1025],[1.18,.1115],[1.24,.1135],[1.30,.1035],[1.352,.079]];
    for(const b of bz)add(torso,SPH,M.button,[0,LY(b[0]),b[1]+.002],[.006,.006,.0038]);
    // collar stand + flaps
    add(torso,loft([[1.345,.063,.060],[1.388,.054,.054]].map(r=>[r[0]-W,r[1],r[2],0,0]),{seg:26,cap:false}),M.shirtShade);
    for(const s of [-1,1])add(torso,strand([V(s*.028,LY(1.388),.036),V(s*.060,LY(1.368),.062),V(s*.070,LY(1.346),.087),V(s*.036,LY(1.326),.105)],.021,.009,{flat:.26,bulge:.004,steps:10}),M.shirt);
    // ribbon bow
    ball(torso,M.accent,[0,LY(1.322),.107],[.013,.011,.009]);
    for(const s of [-1,1]){
      add(torso,strand([V(0,LY(1.322),.107),V(s*.026,LY(1.337),.110),V(s*.047,LY(1.323),.104),V(s*.030,LY(1.306),.107),V(s*.008,LY(1.316),.108)],.0085,.0045,{flat:.4,steps:12}),M.accent);
      add(torso,strand([V(s*.004,LY(1.318),.108),V(s*.014,LY(1.288),.112),V(s*.021,LY(1.256),.113)],.0075,.0045,{flat:.32,steps:8}),M.accent);
    }
    // chest pocket
    add(torso,new T.BoxGeometry(.060,.062,.006),M.shirtShade,[-.090,LY(1.243),.098],[1,1,1],[0,-.58,0]);
    // arms
    for(const s of [-1,1]){
      const a=buildArm(M,s,{upper:.24,fore:.215,rTop:.031,rElbow:.0275,rWrist:.022,sf:.86,sleeveLen:.135,
        sleeve:[[-.136,.038,.040],[-.126,.040,.042],[-.09,.042,.044],[-.035,.042,.044],[.000,.039,.041],[.012,.031,.033],[.020,.022,.024]]});
      a.shoulder.position.set(s*cfg.shoulderX,cfg.shoulderY-W,0);torso.add(a.shoulder);arms.push(a);
    }
  } else {
    for(const s of [-1,1]){
      shoe(lower,M,s*.094,.030,1.02,false);
      add(lower,loft([[.070,.062,.064,0,s*.094],[.16,.063,.067,0,s*.094],[.30,.064,.070,0,s*.094],[.46,.060,.066,0,s*.094],[.60,.068,.076,0,s*.094],[.78,.082,.088,0,s*.094],[.92,.088,.092,0,s*.094]],{seg:22}),M.navy);
      // pressed crease
      add(lower,strand([V(s*.094,.10,.063),V(s*.094,.30,.068),V(s*.094,.46,.065),V(s*.094,.62,.075)],.0035,.0028,{flat:.5,steps:8,radial:6}),M.navyDark);
    }
    add(lower,loft([[.84,.166,.104,0,0],[.92,.170,.110,0,0],[1.00,.158,.103,0,0],[1.065,.152,.100,0,0]],{seg:32}),M.navy);
    // shirt
    add(torso,loft([[.982,.165,.111,0,0],[1.04,.158,.108,0,0],[1.10,.154,.106,0,0],[1.20,.162,.110,0,0],[1.28,.172,.113,0,0],[1.345,.176,.113,0,0],[1.382,.176,.110,0,0],[1.412,.163,.104,0,0],[1.438,.140,.096,0,0],[1.460,.106,.083,0,0],[1.478,.074,.067,0,0],[1.492,.058,.056,0,0]].map(r=>[r[0]-W,r[1],r[2],r[3],r[4]]),{seg:34}),M.shirt);
    add(torso,strand([V(0,LY(.988),.1115),V(0,LY(1.04),.1085),V(0,LY(1.10),.1075),V(0,LY(1.20),.1135),V(0,LY(1.28),.1175),V(0,LY(1.35),.1175),V(0,LY(1.405),.1095),V(0,LY(1.44),.0955),V(0,LY(1.462),.078)],.0115,.0115,{flat:.3,steps:20}),M.shirtShade);
    const bz=[[1.03,.110],[1.10,.1085],[1.17,.111],[1.24,.1155],[1.31,.118],[1.372,.115]];
    for(const b of bz)add(torso,SPH,M.button,[0,LY(b[0]),b[1]+.002],[.007,.007,.004]);
    add(torso,loft([[1.445,.066,.061],[1.488,.056,.055]].map(r=>[r[0]-W,r[1],r[2],0,0]),{seg:26,cap:false}),M.shirtShade);
    for(const s of [-1,1])add(torso,strand([V(s*.028,LY(1.492),.038),V(s*.068,LY(1.470),.064),V(s*.076,LY(1.446),.090),V(s*.038,LY(1.426),.111)],.022,.009,{flat:.26,bulge:.004,steps:10}),M.shirt);
    // tie
    ball(torso,M.accent,[0,LY(1.441),.110],[.020,.017,.013]);
    add(torso,strand([V(0,LY(1.432),.115),V(0,LY(1.38),.122),V(0,LY(1.30),.124),V(0,LY(1.22),.121),V(0,LY(1.175),.119),V(0,LY(1.146),.118)],.014,.031,{flat:.22,bulge:.003,steps:16}),M.accent);
    // pocket
    add(torso,new T.BoxGeometry(.068,.070,.006),M.shirtShade,[.100,LY(1.30),.104],[1,1,1],[0,.56,0]);
    // arms
    for(const s of [-1,1]){
      const a=buildArm(M,s,{upper:.285,fore:.255,rTop:.038,rElbow:.0325,rWrist:.026,sf:1,sleeveLen:.150,
        sleeve:[[-.152,.042,.044],[-.12,.044,.046],[-.06,.045,.047],[-.004,.044,.046],[.010,.036,.038],[.020,.024,.026]]});
      a.shoulder.position.set(s*cfg.shoulderX,cfg.shoulderY-W,0);torso.add(a.shoulder);arms.push(a);
    }
    notebook=buildNotebook(M);
    notebook.position.set(.125,LY(1.215),.150);
    notebook.rotation.set(-.22,-.30,.08);
    torso.add(notebook);
  }
  return {root,lower,torso,arms,notebook,LY};
}

/* ---------- head / face ---------- */
function headSurfaceZ(cfg,x,y){
  const H=cfg.head;let a=H[0],b=H[H.length-1];
  for(let i=0;i<H.length-1;i++){if(y>=H[i][0]&&y<=H[i+1][0]){a=H[i];b=H[i+1];break;}}
  const t=clamp((y-a[0])/(b[0]-a[0]),0,1);
  const rx=lerp(a[1],b[1],t),rz=lerp(a[2],b[2],t),zc=lerp(a[3]||0,b[3]||0,t);
  const k=Math.max(0,1-(x/rx)*(x/rx));
  return zc+rz*Math.sqrt(k);
}
function buildHead(cfg,M){
  const e=cfg.eye,girl=cfg.girl;
  const head=new T.Group();
  add(head,loft(cfg.head,{seg:40}),M.skin);
  // nose
  add(head,loft(cfg.nose,{seg:20}),M.skinSoft);
  // alar wings (blend into the tip) + subtle nostrils
  const wing=girl?[.0086,-.0328,.0928,.0042,.0034,.0032]:[.0100,-.0348,.0972,.0050,.0040,.0038];
  const no=girl?[-.0426,.0994,.0066,.0013,.0007]:[-.0438,.1026,.0076,.0015,.0008];
  for(const s of [-1,1]){
    ball(head,M.nostril,[s*no[2],no[0],no[1]+.0008],[no[3],no[4],no[3]*1.1]);
  }
  // ears
  const ear=cfg.ear;
  for(const s of [-1,1]){
    ball(head,M.skin,[s*ear[0],ear[1],ear[2]],[ear[3],ear[4],ear[5]],[0,s*.28,-s*.10]);
    ball(head,M.skinDeep,[s*(ear[0]+.0030),ear[1]-.001,ear[2]+.0022],[ear[3]*.45,ear[4]*.55,ear[5]*.5],[0,s*.28,0]);
  }
  /* Eyelids are curved caps that hug the eyeball and rotate around the eye's x-axis:
     upper cap swings down to blink, lower cap lifts a little on a smile. */
  const UP=1.02,LOW=1.00,closeUp=1.06,raiseLow=-0.16;
  const eyes=[],lids=[],lows=[],brows=[];
  for(const s of [-1,1]){
    const eg=new T.Group();eg.position.set(s*e.sep,e.y,e.z);eg.rotation.z=s*e.tilt;head.add(eg);
    ball(eg,M.sclera,[0,0,0],[e.w,e.h,e.d]);
    add(eg,new T.CircleGeometry(1,40),M.iris,[0,.0002,e.d+.00045],[e.iris,e.iris,1]);
    add(eg,new T.CircleGeometry(1,14),M.catchlight,[-.0031,.0033,e.d+.00105],[.0017,.0017,1]);
    add(eg,new T.CircleGeometry(1,10),M.catchlight,[.0034,-.0024,e.d+.0010],[.0008,.0008,1]);
    eyes.push(eg);
    // upper lid
    const wU=e.w*1.095,hU=e.h*1.13,dU=e.d*1.17;
    const up=new T.Group();up.position.set(s*e.sep,e.y,e.z);up.rotation.z=s*e.tilt*.55;head.add(up);
    add(up,new T.SphereGeometry(1,26,10,0,PI*2,0,UP),M.skin,[0,0,0],[wU,hU,dU]);
    // lash line along the free edge of the upper lid
    const th=UP+.035,pts=[],span=1.22,N=12;
    for(let i=0;i<=N;i++){const phi=PI/2-span+2*span*i/N;pts.push(V(-Math.sin(th)*Math.cos(phi)*wU*1.01,Math.cos(th)*hU*1.02,Math.sin(th)*Math.sin(phi)*dU*1.012));}
    if(girl)pts.push(V(s*(wU*Math.sin(th)*.95+.0042),Math.cos(th)*hU+.0026,dU*Math.sin(th)*.58));
    add(up,strand(pts,girl?.0017:.00115,girl?.00075:.00065,{flat:.58,steps:20,radial:6}),M.lash);
    lids.push(up);
    // lower lid
    const lo=new T.Group();lo.position.set(s*e.sep,e.y,e.z);lo.rotation.z=s*e.tilt*.55;head.add(lo);
    add(lo,new T.SphereGeometry(1,24,8,0,PI*2,PI-LOW,LOW),M.skin,[0,0,0],[e.w*1.075,e.h*1.10,e.d*1.15]);
    lows.push(lo);
    // eyebrow
    const bx=s*.0105,by=cfg.browY,bz=headSurfaceZ(cfg,bx,by)+.0028;
    const bg=new T.Group();bg.position.set(bx,by,bz);head.add(bg);
    const k=cfg.browSize;
    add(bg,strand([V(0,0,0),V(s*.015*k,.0038,.0008),V(s*.030*k,.0052,.0004),V(s*.044*k,.0036,-.0008),V(s*.056*k,.0004,-.0026)],.0048*k,.0019*k,{flat:.5,bulge:.0011,steps:14,radial:7}),M.brow);
    brows.push(bg);
  }
  // mouth
  const mg=new T.Group();mg.userData.baseZ=headSurfaceZ(cfg,0,cfg.mouthY)+.0050;mg.position.set(0,cfg.mouthY,mg.userData.baseZ);head.add(mg);
  const ls=cfg.lipScale||1;
  const cav=ball(mg,M.mouth,[0,-.0016,-.0012],[.0158*ls,.0031,.0044]);
  const upL=ball(mg,M.lip,[-.0058*ls,.0021,.0006],[.0106*ls,.0022,.0036],[0,0,-.06]);
  const upR=ball(mg,M.lip,[.0058*ls,.0021,.0006],[.0106*ls,.0022,.0036],[0,0,.06]);
  const low=ball(mg,M.lip,[0,-.0031,.0007],[.0150*ls,.0029,.0040]);
  const teeth=ball(mg,M.teeth,[0,.0004,.0022],[.0122*ls,.0020,.0032]);teeth.visible=false;
  add(mg,strand([V(-.0142*ls,-.0008,.0026),V(-.0064,.0002,.0036),V(0,.0001,.0040),V(.0064,.0002,.0036),V(.0142*ls,-.0008,.0026)],.00046,.00046,{flat:.6,steps:12,radial:6}),M.lipDeep);
  const corners=[];
  for(const s of [-1,1])corners.push(ball(mg,M.lipDeep,[s*.0170*ls,-.0008,.0006],[.0023,.0018,.0026]));
  mg.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  // blush planes
  for(const s of [-1,1]){
    const bx=s*.046,by=-.020,bz=headSurfaceZ(cfg,bx,by)+.0016;
    const bm=new T.Mesh(new T.PlaneGeometry(1,1),M.blush);bm.position.set(bx,by,bz);bm.scale.set(.030,.019,1);bm.rotation.y=s*.52;bm.renderOrder=5;
    head.add(bm);
  }
  return {group:head,eyes,lids,lows,brows,closeUp,raiseLow,mouth:{group:mg,cav,upL,upR,low,corners,teeth},};
}

/* ---------- hair ---------- */
function hairLock(h,M,pts,r0,r1,opt){
  return add(h,strand(pts,r0,r1,Object.assign({steps:16,radial:8,flat:.85},opt||{})),M.hair);
}
function interpSec(sec,y){
  let a=sec[0],b=sec[sec.length-1];
  for(let i=0;i<sec.length-1;i++){if(y>=sec[i][0]&&y<=sec[i+1][0]){a=sec[i];b=sec[i+1];break;}}
  const t=clamp((y-a[0])/(b[0]-a[0]||1),0,1);
  return {rx:lerp(a[1],b[1],t),rz:lerp(a[2],b[2],t),z:lerp(a[3]||0,b[3]||0,t)};
}
function buildHair(cfg,M,head){
  const h=new T.Group();head.add(h);
  const girl=cfg.girl;
  if(girl){
    const grooves=22,capAmp=.015;
    add(h,loft([[.152,.022,.024,-.010],[.140,.056,.058,-.008],[.116,.080,.080,-.008],[.084,.095,.092,-.008],[.048,.100,.096,-.008],[.008,.098,.096,-.010],[-.036,.094,.090,-.016],[-.078,.084,.082,-.022],[-.112,.062,.064,-.030],[-.128,.036,.040,-.038]],{seg:64,ripple:(t,a)=>capAmp*(0.45+0.55*Math.sin(PI*Math.min(1,t*1.05)))*Math.cos(grooves*a+2.0*t)}),M.hair);
    const mass=[[-.455,.060,.020,-.100],[-.42,.104,.032,-.102],[-.34,.118,.036,-.100],[-.24,.112,.042,-.095],[-.16,.100,.050,-.082],[-.10,.104,.060,-.062],[.00,.102,.078,-.030],[.09,.090,.082,-.012],[.13,.066,.070,-.010]];
    add(h,loft(mass,{seg:64,ripple:(t,a)=>0.015*Math.cos(18*a)*Math.sqrt(Math.max(0,Math.sin(PI*clamp(t,.02,.98))))}),M.hair);
    // back surface strands (silhouette + sheen)
    for(const fx of [-.74,-.5,-.25,0,.25,.5,.74]){
      const pts=[];
      for(const y of [.06,-.02,-.10,-.19,-.28,-.36,-.42]){
        const s=interpSec(mass,y);
        pts.push(V(fx*s.rx*.86, y, s.z - s.rz*Math.sqrt(Math.max(.05,1-fx*fx))*.97));
      }
      pts.push(V(fx*.060,-.452,-.101));
      hairLock(h,M,pts,.0105,.0030,{flat:.7});
    }
    // side-swept fringe
    const fr=[[.038,.004,-.030,.052,.0112],[.042,.020,-.014,.062,.0104],[.034,-.010,-.050,.048,.0112],[.022,-.032,-.070,.040,.0104],[.008,-.052,-.087,.026,.0100],[.048,.060,.068,.038,.0100],[.054,.076,.086,.022,.0094],[.018,.050,.056,.046,.0100],[.030,.078,.094,.030,.0090]];
    for(const f of fr){
      const [xt,xo,xe,ye,r]=f, ze=headSurfaceZ(cfg,xe,ye)+.0055;
      hairLock(h,M,[V(xt,.150,-.012),V(lerp(xt,xo,.55),.132,.034),V(xo,.104,.070),V(xe,ye+.026,ze-.006),V(xe,ye,ze)],r,.0025);
    }
    // face-framing curtain locks
    for(const s of [-1,1]){
      hairLock(h,M,[V(s*.020,.132,.030),V(s*.060,.108,.064),V(s*.086,.052,.056),V(s*.089,-.012,.054),V(s*.080,-.078,.066),V(s*.066,-.135,.078)],.0145,.0028);
      hairLock(h,M,[V(s*.012,.130,.046),V(s*.046,.102,.076),V(s*.068,.046,.084),V(s*.070,-.020,.084),V(s*.063,-.085,.092),V(s*.050,-.145,.100)],.0135,.0028);
      hairLock(h,M,[V(s*.030,.126,.040),V(s*.072,.096,.058),V(s*.092,.040,.036),V(s*.094,-.020,.022),V(s*.090,-.080,.008),V(s*.080,-.130,-.010)],.0125,.0028);
      hairLock(h,M,[V(s*.026,.128,.020),V(s*.066,.104,.016),V(s*.086,.050,-.004),V(s*.084,-.010,-.020),V(s*.072,-.070,-.030),V(s*.052,-.128,-.026)],.0120,.0026);
    }
  } else {
    const grooves=24,capAmp=.017;
    add(h,loft([[.158,.016,.018,-.012],[.146,.052,.056,-.010],[.120,.078,.080,-.012],[.086,.090,.092,-.014],[.045,.096,.096,-.014],[.000,.094,.094,-.018],[-.040,.088,.088,-.024],[-.075,.072,.075,-.030],[-.090,.050,.055,-.034]],{seg:64,ripple:(t,a)=>capAmp*(0.4+0.6*Math.sin(PI*Math.min(1,t*1.05)))*Math.cos(grooves*a+1.4*t)}),M.hair);
    // top sweep locks (side part, left -> right)
    const tops=[[[ -.035,.148,-.018],[.008,.159,.012],[.050,.146,.034],[.080,.114,.040],[.090,.090,.030]],[[ -.030,.146,-.044],[.020,.160,-.028],[.068,.140,-.006],[.092,.108,.008],[.096,.070,.022]],[[ -.040,.148,.004],[.000,.162,.032],[.038,.150,.058],[.062,.120,.072]],[[ -.045,.142,-.062],[.006,.152,-.066],[.050,.136,-.062],[.074,.106,-.058]]];
    for(const t of tops)hairLock(h,M,t.map(p=>V(p[0],p[1],p[2])),.0135,.0036);
    // fringe
    const fr=[[-.042,-.066,-.080,.040,.0108],[-.025,-.050,-.062,.050,.0092],[-.004,-.026,-.034,.054,.0115],[.018,.002,-.004,.056,.0112],[.040,.032,.024,.058,.0104],[.056,.060,.052,.050,.0092]];
    for(const f of fr){
      const [xt,xo,xe,ye,r]=f, ze=headSurfaceZ(cfg,xe,ye)+.0045;
      hairLock(h,M,[V(xt,.151,-.014),V(lerp(xt,xo,.6),.132,.038),V(xo,.100,.078),V(xe,ye+.024,ze-.004),V(xe,ye,ze)],r,.0023);
    }
    // temple + sideburn + nape locks
    for(const s of [-1,1]){
      hairLock(h,M,[V(s*.066,.130,-.006),V(s*.092,.088,.020),V(s*.095,.040,.030),V(s*.090,.006,.022),V(s*.086,-.014,.024)],.0130,.0028);
      hairLock(h,M,[V(s*.078,.104,-.040),V(s*.097,.052,-.028),V(s*.092,.000,-.018),V(s*.082,-.030,-.008)],.0120,.0028);
      hairLock(h,M,[V(s*.060,.112,-.060),V(s*.086,.044,-.074),V(s*.080,-.028,-.070),V(s*.062,-.076,-.060)],.0130,.0030);
      hairLock(h,M,[V(s*.020,.102,-.086),V(s*.030,.040,-.098),V(s*.044,-.030,-.090),V(s*.034,-.090,-.050)],.0140,.0030);
    }
  }
  return h;
}

/* ---------- character configs (adult proportions, metres) ---------- */
const GIRL={girl:true,height:1.60,waistY:1.00,shoulderY:1.285,shoulderX:.132,headY:1.50,neckBase:1.345,lipScale:1.30,
  skin:'#d6aa90',skinDeep:'#b68a72',lip:'#9e575d',lipDeep:'#7c3c43',hair:'#44332f',brow:'#33262a',
  accent:'#b06874',navy:'#2f4259',navyDark:'#243548',
  eye:{sep:.0315,y:.007,z:.079,w:.0204,h:.0130,d:.0115,iris:.0105,lidH:.0122,lowH:.0080,tilt:.05},
  ear:[.074,-.006,-.006,.008,.020,.014],
  head:[[-.116,.020,.028,.042],[-.106,.040,.050,.030],[-.084,.057,.070,.016],[-.050,.069,.084,.006],[-.018,.075,.091,.003],[.010,.077,.093,0],[.045,.075,.091,0],[.080,.062,.078,-.004],[.104,.040,.052,-.008],[.118,.014,.017,-.010]],
  nose:[[.022,.0048,.0048,.0890],[.008,.0056,.0058,.0902],[-.006,.0066,.0066,.0920],[-.020,.0080,.0076,.0940],[-.032,.0096,.0084,.0955],[-.040,.0098,.0070,.0938],[-.046,.0074,.0044,.0898]],
  mouthY:-.0685,mouthZ:.0868,browY:.035,browSize:.92,
  neck:[[1.315,.060,.056,.004],[1.37,.047,.048,.002],[1.445,.047,.048,0]]};
const BOY={girl:false,height:1.76,waistY:1.06,shoulderY:1.395,shoulderX:.148,headY:1.645,neckBase:1.47,lipScale:1.16,
  skin:'#bd957d',skinDeep:'#9e7a66',lip:'#91524b',lipDeep:'#6d3934',hair:'#353a43',brow:'#202228',
  accent:'#5a878c',navy:'#2c3e54',navyDark:'#203045',
  eye:{sep:.0335,y:.008,z:.085,w:.0199,h:.0126,d:.0110,iris:.0101,lidH:.0116,lowH:.0078,tilt:.03},
  ear:[.082,.000,-.004,.009,.024,.016],
  head:[[-.124,.026,.034,.044],[-.116,.048,.060,.034],[-.096,.066,.080,.020],[-.060,.079,.092,.008],[-.020,.083,.097,.003],[.010,.084,.098,0],[.048,.082,.095,0],[.086,.068,.083,-.004],[.112,.044,.058,-.008],[.126,.014,.018,-.010]],
  nose:[[.028,.0052,.0050,.0925],[.012,.0062,.0062,.0945],[-.004,.0074,.0074,.0965],[-.020,.0090,.0086,.0985],[-.033,.0108,.0096,.1002],[-.042,.0112,.0080,.0982],[-.047,.0084,.0050,.0948]],
  mouthY:-.0765,mouthZ:.0958,browY:.042,browSize:1.08,
  neck:[[1.43,.066,.060,.004],[1.50,.054,.054,.002],[1.585,.052,.052,0]]};

function makeCharacter(character,index){
  const girl=index===0,cfg=girl?GIRL:BOY,M=makeMats(cfg),root=new T.Group();
  const fig=buildFigure(cfg,M);
  root.add(fig.root);
  const face=buildHead(cfg,M);
  face.group.position.set(0,cfg.headY-cfg.waistY,0);
  fig.torso.add(face.group);
  buildHair(cfg,M,face.group);
  add(fig.torso,loft(cfg.neck.map(s=>[s[0]-cfg.waistY,s[1],s[2],s[3],0]),{seg:22}),M.skin);
  face.group.rotation.order='YXZ';
  root.userData.rig={index,girl,cfg,root,lower:fig.lower,torso:fig.torso,head:face.group,face,arms:fig.arms,notebook:fig.notebook,blushMat:M.blush,phase:index*1.9};
  root.userData.framing={headY:cfg.headY,eyeY:cfg.headY+cfg.eye.y,chestY:cfg.shoulderY-.10,height:cfg.height,waistY:cfg.waistY};
  root.name=character&&character.name?character.name:(girl?'Sari':'Bima');
  root.position.set(girl?-.40:.40,0,0);root.rotation.y=girl?.36:-.36;
  return root;
}

/* ---------- acting layer (procedural, deterministic, driven by the same performance plan) ---------- */
function updateCharacter(actor,time,mood,speaking,performance){
  const rig=actor.userData&&actor.userData.rig;if(!rig)return;
  const p=performance||{},cfg=rig.cfg,face=rig.face,W=cfg.waistY,girl=cfg.girl,ph=rig.phase,t=time;
  const act=p.action||'still',gaze=p.gaze_target||'partner';
  const t0=p.start_second==null?t:p.start_second,t1=p.end_second==null?t+0.001:p.end_second;
  const beat=clamp((t-t0)/Math.max(.001,t1-t0),0,1);
  const nod=(act==='small_nod')?Math.pow(Math.sin(PI*beat),1.3):(act==='listen'?Math.pow(Math.max(0,Math.sin(t*2.4+ph)),3)*.34:0);
  const shy=mood==='shy'?1:0,sad=mood==='sad'?1:0,hopeful=mood==='hopeful'?1:0;
  const smile=act==='small_smile'?1:clamp((shy?.28:0)+(hopeful&&speaking?.35:0)+(hopeful?.15:0)+((act==='listen'&&(hopeful||shy))?.34:0),0,1);
  const worry=sad?.9:(shy?.15:0);
  const lip=speaking?(p.lip||null):null,hasLip=!!lip;
  // gamma < 1 lifts small openings (consonants, quiet vowels) so the mouth still reads at phone size
  const open=hasLip?Math.pow(clamp(+lip.open||0,0,1),.72):(speaking?Math.pow(clamp(.10+.62*Math.abs(Math.sin(t*12.3+ph*1.3))*(.62+.38*Math.abs(Math.sin(t*3.1+ph))),0,.85),.72):0);
  const wide=hasLip?clamp(+lip.wide||0,-1,1):0;

  /* breathing + torso */
  const br=Math.sin(t*1.85+ph);
  rig.torso.scale.set(1+.003*br,1+.010*br,1+.011*br);
  rig.torso.rotation.x=(gaze==='prop'?.04:0)+.006*Math.sin(t*.9+ph)+nod*.025+(sad?.03:0);
  rig.torso.rotation.z=.007*Math.sin(t*.7+ph)+(girl?.005*Math.sin(t*.5+ph):0)+(shy?(girl?.02:-.012):0);
  rig.torso.rotation.y=.014*Math.sin(t*.6+ph);

  /* head + neck */
  let hYaw=girl?.05:-.05,hPitch=girl?-.035:.035,eYaw=0,ePitch=0;
  if(gaze==='partner'){hYaw+=girl?.04:-.05;eYaw=girl?.05:-.05;ePitch=girl?-.015:.02;}
  else if(gaze==='prop'){hYaw+=girl?-.10:.10;hPitch+=.15;eYaw=girl?-.12:.13;ePitch=.24;}
  else if(gaze==='down'){hPitch+=.21;ePitch=.24;}
  else if(gaze==='away'){hYaw=girl?-.16:.14;hPitch=.04;eYaw=girl?-.16:.16;ePitch=0;}
  if(shy){hPitch+=.05;ePitch+=.04;}
  if(sad){hPitch+=.10;ePitch+=.05;}
  if(speaking){hPitch+=.010+.018*Math.sin(t*3.1+ph)+.010*Math.sin(t*1.3+ph);hYaw+=.016*Math.sin(t*1.7+ph);}
  if(act==='listen'){eYaw*=.85;}
  const roll=.012*Math.sin(t*.62+ph)+(shy?(girl?.065:-.03):0)+(sad?-.025:0)+(act==='listen'?.022*Math.sin(t*.9+ph*1.3):0);
  rig.head.rotation.set(hPitch+nod*.085,hYaw+.012*Math.sin(t*.8+ph*2),roll);

  /* eyes: gaze, blink, lids */
  const period=3.9+.37*rig.index,bth=((t+ph*.25)%period+period)%period;
  let blink=0;if(bth<.16)blink=Math.sin(PI*bth/.16);
  else if(bth>.27&&bth<.35)blink=Math.sin(PI*(bth-.27)/.08)*.75; // occasional double blink
  const lidLift=girl?.105:.095,browUp=act==='listen'?(.0012+.0010*Math.max(0,Math.sin(t*1.6+ph))):0;
  for(let k=0;k<2;k++){
    face.eyes[k].rotation.set(ePitch+.008*Math.sin(t*1.3+k+ph)+(speaking?.018*Math.sin(t*5.1+k):0),eYaw+.010*Math.sin(t*1.1+ph+k*2),0);
    face.lids[k].rotation.x=-lidLift+blink*face.closeUp-.014*smile+.026*sad+.010*shy+(speaking?.006*Math.sin(t*2.0+ph):0);
    face.lows[k].rotation.x=face.raiseLow*(smile+.35*hopeful)+.020*sad+(smile>.2?-.012*Math.sin(t*2.2+ph):0);
    const side=k===0?-1:1,bg=face.brows[k];
    bg.position.y=cfg.browY+smile*.0016+hopeful*.0022-worry*.0020+browUp+(speaking?.0012*Math.abs(Math.sin(t*2.6+ph)):0);
    bg.rotation.z=side*(hopeful*.045-worry*.20)+(speaking?.018*Math.sin(t*2.4+ph+k):0);
  }

  /* mouth */
  const m=face.mouth,sm=smile,wr=worry,ls=cfg.lipScale||1;
  const spread=sm*.17+Math.max(0,wide)*.13,round=Math.max(0,-wide)*.16;
  m.group.scale.x=1+spread-round-wr*.08;
  m.group.position.z=(m.group.userData.baseZ||0)+round*.0032;
  m.low.position.y=-.0031-open*.0142+sm*.0012-wr*.0010-round*.0010;
  m.low.scale.set(.0176*ls*(1-wr*.05),.0036*(1+open*.72),.0046);
  m.upL.position.y=.0022+sm*.0014+open*.0007;m.upR.position.y=m.upL.position.y;
  m.upL.position.x=-.0082*ls*(1+spread*.5-round*.3);m.upR.position.x=-m.upL.position.x;
  m.cav.scale.set(.0162*ls*(1+spread*.5-round*.5),.0032+open*.0122,.0044);
  m.cav.position.y=-.0016-open*.0078;
  const showTeeth=open>.07||sm>.45;m.teeth.visible=showTeeth;
  if(showTeeth){m.teeth.scale.set(.0128*ls*(1+spread*.45-round*.45),.0016+open*.0030+sm*.0008,.0032);m.teeth.position.set(0,.0002-open*.0010,.0026);}
  for(let k=0;k<2;k++){const s=k===0?-1:1;m.corners[k].position.y=sm*.0022-wr*.0028-open*.0007;m.corners[k].position.x=s*.0186*ls*(1+spread*.6-round*.4);}
  rig.blushMat.opacity=.09+.15*sm+.08*hopeful+.08*shy;

  /* arms */
  if(girl){
    for(const a of rig.arms){
      const s=a.side;let sx=-.06,sz=s*.11,ex=-.30;
      if(shy){sx=lerp(sx,-.15,shy);ex=lerp(ex,-.60,shy);sz=s*lerp(.11,.075,shy);}
      if(s===-1){
        const lift=Math.max(sm,hopeful?.8:0,speaking?.45:0);
        sx=lerp(sx,-.30,lift)+.04*Math.sin(t*1.9+ph);sz=s*lerp(.11,.02,lift);
        ex=lerp(ex,-.98,lift)+.07*Math.sin(t*2.1+ph);
      }
      a.shoulder.rotation.set(sx,0,sz);a.elbow.rotation.x=ex;
      a.hand.rotation.set(.08*Math.sin(t*1.1+ph+s),0,0);
    }
  } else {
    const c=gaze==='prop'?1:0;
    for(const a of rig.arms){
      if(a.side===1){
        a.shoulder.rotation.set(lerp(-.30,-.40,c)+.025*Math.sin(t*1.5+ph),.05,lerp(.16,.10,c));
        a.elbow.rotation.x=lerp(-1.40,-1.62,c)+.025*Math.sin(t*1.7+ph);
        a.hand.rotation.set(0,0,0);
      } else {
        const g=speaking?1:0;
        a.shoulder.rotation.set(lerp(-.05,-.14,g)+.03*Math.sin(t*2.0+ph),0,-.07);
        a.elbow.rotation.x=lerp(-.22,-.52,g)+.08*Math.sin(t*2.3+ph);
        a.hand.rotation.set(.06*Math.sin(t*1.2+ph),0,0);
      }
    }
    if(rig.notebook){
      rig.notebook.position.set(.125,(1.245+.045*c+.006*Math.sin(t*1.4+ph))-W,.150-.012*c);
      rig.notebook.rotation.set(-.22-.10*c,-.30+.06*c,.08);
    }
  }
}
let envTex=null;
function envTexture(){
  if(envTex)return envTex;
  const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#66727e');g.addColorStop(.4,'#c6d0d6');g.addColorStop(.5,'#ebdfcd');g.addColorStop(.58,'#77756c');g.addColorStop(1,'#2a2927');x.fillStyle=g;x.fillRect(0,0,512,256);
  const blob=(cx,cy,r,col)=>{const rg=x.createRadialGradient(cx,cy,0,cx,cy,r);rg.addColorStop(0,col);rg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=rg;x.fillRect(cx-r,cy-r,r*2,r*2);};
  blob(140,55,78,'rgba(255,230,185,.95)');blob(380,60,62,'rgba(255,224,175,.8)');blob(478,112,52,'rgba(155,195,215,.62)');blob(30,118,48,'rgba(160,185,200,.5)');
  envTex=new T.CanvasTexture(c);envTex.mapping=T.EquirectangularReflectionMapping;if('encoding' in envTex&&T.sRGBEncoding)envTex.encoding=T.sRGBEncoding;
  return envTex;
}
root.RomanceToonV1={makeCharacter,updateCharacter,styleName:'Semireal Toon 1',envTexture};
})(window);
