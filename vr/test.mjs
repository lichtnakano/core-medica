// node vr/test.mjs (Three.js r160 required). No WebGL or headset required.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import assert from 'node:assert/strict';
assert.equal(THREE.REVISION,'160');
const html=readFileSync(new URL('index.html',import.meta.url),'utf8');
const code=html.split("import * as THREE from 'three';")[1].split('</script>')[0]
  .replace(/^const renderer = .*$/m,'')
  .replace(/function envMap\(\)[\s\S]*?\n\}\nenvMap\(\);/,'function envMap(){}');
const setup=String.raw`
const noop=()=>{};
const fake=new Proxy(noop,{get:(o,k)=>k==='width'?50:fake,apply:()=>fake});
const element=()=>({style:{},getContext:()=>fake,addEventListener:noop});
globalThis.document={createElement:element,getElementById:element};
globalThis.window={addEventListener:noop,innerWidth:1200,innerHeight:900};
const renderer={xr:{setReferenceSpaceType:noop,addEventListener:noop,getReferenceSpace:()=>({}),getSession:()=>session},shadowMap:{},setPixelRatio:noop,setSize:noop,setAnimationLoop:noop,render:(scene,camera)=>{scene.updateMatrixWorld();assert(camera===eye);assert(scene===ES);assert(UI.open?VR.pause.visible&&VR.pause.children[0].visible:overlay.visible)}};
`;
const checks=String.raw`
S.sound=false;
assert.equal(TASK_ORDER.length,14);
UI.show('list'); UI.drawMenu();
for (const id of TASK_ORDER){
 GAME.start(id);GAME.countT=0;
 for(let i=0;i<4;i++) GAME.tick(.016,.016,false);
 UI.drawHud();GAME.render(true);
 assert(Number.isFinite(scoreTask(GM.task,GM.m,GM.ws,false).score));
 for (const a of GM.task.arms)assert(ARMS[a].tip.toArray().every(Number.isFinite));
 console.log(id,'ok');
}
GAME.start('camc');GAME.state='play';INPUT.mode='xr';
const sources=['left','right'].map((handedness,i)=>({handedness,gripSpace:{x:i*.3-.15},targetRaySpace:{x:0},gamepad:{buttons:[{value:0},{value:0}],axes:[]}}));
const session={inputSources:sources};
const frame={getPose:o=>({transform:{position:{x:o.x,y:-.3,z:-.4},orientation:new QT().setFromAxisAngle(AXX,o.angle??1.2)}}),getViewerPose:()=>({transform:{position:new V3(),orientation:new QT()}})};
GAME.recenter(frame);
const tick=()=>{readXR(frame);GAME.tick(.016,.016,true)};
tick();
for(const i of [0,1]){
 const src=sources[i],arm=ARMS[i+1],p=arm.tip.clone(),q=arm.q.clone();
 assert(arm.engaged);
 src.gripSpace.x+=.02;src.gripSpace.angle=1.32;src.gamepad.buttons[0].value=.9;tick();
 assert(Math.abs(arm.tip.distanceTo(p)-1)<.001);assert(arm.closed);assert(arm.q.angleTo(q)>.1);
 const stop=arm.tip.clone();
 src.gamepad.buttons[1].value=1;src.gripSpace.x+=.05;tick();assert(!arm.engaged);
 src.gamepad.buttons[1].value=0;tick();assert(arm.tip.distanceTo(stop)<.001);
 session.inputSources=[sources[1-i]];tick();assert(!arm.engaged);
 src.gripSpace.x-=.13; session.inputSources=sources;tick();assert(arm.tip.distanceTo(stop)<.001);
}
console.log('xr OK');
GAME.start('rail');let t=GM.task;
t.finishPass({E:new V3(),X:new V3()});assert.equal(t.si,0);
for (const s of t.st){t.finishPass({E:s.a,X:s.b});t.sync()}
assert(t.done());
GAME.start('knot');t=GM.task;
{
 const [a,b]=t.ends,l=ARMS[1],r=ARMS[2];
 a.holder=l;l.engaged=r.engaged=true;
 a.rel=b.rel={p:new V3(),q:new QT()};
 r.tip.set(0,2.5,1);r.dir.set(-1,0,0);r.q.setFromAxisAngle(AXY,-Math.PI/2);
 const center=r.midline(.54,new V3());
 for(const n of [2,-1]){
   b.holder=null;r.tip.set(0,2.5,1);
   l.tip.copy(center).addScaledVector(AXY,1.6);
   // 右手だけのロールや逆向きの第2投を数えない
   for(let i=0;i<=72;i++){
     r.q.setFromAxisAngle(AXY,-Math.PI/2).multiply(new QT().setFromAxisAngle(AXZ,i/72*2*Math.PI));
     t.step(1/72);
   }
   assert(t.angle<.001);
   if(n<0)for(let i=0;i<=60;i++){
     const phase=i*Math.PI/30;
     l.tip.copy(center).addScaledVector(AXY,1.6*Math.cos(phase)).addScaledVector(AXZ,1.6*Math.sin(phase));
     t.step(1/72);assert(!t.pull);
   }
   for(let i=0;i<=Math.abs(n)*60;i++){
     const phase=Math.sign(n)*i*Math.PI/30;
     l.tip.copy(center).addScaledVector(AXY,1.6*Math.cos(phase)).addScaledVector(AXZ,1.6*Math.sin(phase));
     t.step(1/72);t.sync(1/72);
   }
   assert(t.pull && a.cord.pins.size>=16);
   assert(!t.catchEnd);l.tip.set(-4,2,1);t.step(.016);assert(t.pull);
   b.holder=r;r.tip.set(1,2,1);t.step(.016);assert(t.catchEnd);
   r.tip.set(3,2,1);t.step(.016);
 }
 assert(t.done());
}
GAME.start('hernia');t=GM.task;
ARMS[1].engaged=ARMS[2].engaged=true;
for(const [,p] of t.landmarks){ARMS[2].tip.copy(p);for(let i=0;i<16;i++)t.step(.016)}
for(let phase=1;phase<=4;phase++){
 assert.equal(t.phase,phase);
 const cut=phase%2===1;
 ARMS[1].closed=true;ARMS[1].tip.copy(t.tab.position);t.step(.016);ARMS[1].tip.y=2;
 ARMS[2].closed=cut;
 for(let i=-4;i<=4;i++){ARMS[2].tip.set(i,cut?1:1.18,cut?-3.2:-1.3);t.step(.016)}
}
assert(t.done());console.log('3 tasks passed');
GAME.start('knot');t=GM.task;
const [left,right]=t.ends;
for(const hz of [36,72,90,120]){
 left.cord.reset=true;
 for(let i=0;i<hz;i++)t.sync(1/hz);
 assert(left.cord.p[0].equals(left.eyelet.position));
 assert(left.cord.p.at(-1).equals(left.c));
 assert(left.cord.p.slice(1,-1).every(p=>p.y>=.046));
 assert(left.cord.mesh.geometry.attributes.position.array.every(Number.isFinite));
}
left.c.y=16; GAME.state='play'; t.sync(1/72);assert(t.tightTime>0);
const a=ARMS[1];
a.tip.set(0,3,0);a.q.identity();a.dir.set(0,0,1);
const ball={graspDist:p=>p.distanceTo(new V3(0,3,-.5))};
assert(GRAB.margin(a,ball)<.065);
a.tip.y+=.38;assert(GRAB.margin(a,ball)>.21);
a.tip.y=.23;a.jaw=1;assert(ENV.push(a)>.1);
assert(a.jawPoint(-1,1,new V3()).y>.11);
GAME.start('ep2');t=GM.task;
t.prog=.75;t.step(.016);assert.equal(t.prog,0);
const previous=t.fill;t.next();assert(!previous.visible);
GAME.start('rail');t=GM.task;
const pair=t.st[0];t.finishPass({E:pair.a,X:pair.b});
t.N.c.set(20,3,0); GAME.state='play'; t.sync(.02);assert(t.tightTime>0);
assert(t.strand.mesh.geometry.attributes.normal.array.every(Number.isFinite));
GAME.start('hernia');t=GM.task;
S.assist=false;t.phase=1;t.lift=true;t.pieces.forEach(p=>p.visible=true);
HAND.L.present=true;a.tip.set(-5,2,0);a.closed=true;a.engaged=true;
const b=ARMS[2];b.engaged=true;b.closed=false;b.tip.set(-4,1,-3.2);
t.step(.016);b.closed=true;t.step(.016);assert.equal(t.index,1);
b.tip.x=-3;t.step(.016);assert.equal(t.index,1);
assert(t.pieces[1].geometry.attributes.position.array.some((x,i)=>x!==t.pieces[1].userData.rest[i]));
b.closed=false;t.step(.016);b.closed=true;t.step(.016);assert.equal(t.index,2);
GAME.state='play';HAND.L.present=HAND.R.present=false;
for(let i=0;i<36;i++)GAME.tick(1/72,1/72,true);
assert.equal(GAME.state,'pause');
console.log('Suture / jaws / energy / traction / precision / tracking passed');
// 両手の追跡喪失で一時停止した場面。メニューを表示しても術野は描画する。
GAME.render(true);
assert(!VR.pause.visible);
assert(VR.pause.children[0].matrixWorld.elements.every(Number.isFinite));
GAME.resume();
const spec={CAD:[20,30],LND:[10,30],MAR:[20,45],MCS:[13,29],TUG:[32,60]};
const checkArm=ARMS[1];
for(const [type,[mm,deg]] of Object.entries(spec)){
  checkArm.setType(type);
  assert.equal(checkArm.T.jaw*10,mm);
  assert(Math.abs(2*checkArm.T.open/DEG-deg)<1e-6);
  checkArm.port.set(0,0,-17);
  for(let i=0;i<90;i++){
    const f=i/89;
    checkArm.place(new V3(Math.sin(i*.27),1,0),new QT().setFromEuler(new THREE.Euler(f*2-.8,.65*Math.sin(i*.14),f*6.28)));
    checkArm.jaw=f;
    checkArm.render();checkArm.group.updateMatrixWorld(true);
    const root=checkArm.headPos(new V3());
    assert(checkArm.bridge.localToWorld(new V3(0,0,LINK)).distanceTo(root)<1e-6);
    assert(checkArm.socket.localToWorld(new V3()).distanceTo(checkArm.wristPos(new V3()))<1e-6);
    assert(checkArm.midline(1,new V3()).distanceTo(checkArm.tip)<1e-6);
    assert(Math.abs(checkArm.jA.rotation.x-checkArm.jB.rotation.x+f*deg*DEG)<1e-6);
    for(const part of [checkArm.socket,checkArm.bridge,checkArm.head]){
      assert(Math.abs(part.matrixWorld.determinant()-1)<1e-6);
      part.traverse(o=>{
        assert(o.matrixWorld.elements.every(Number.isFinite));
        if(o.isMesh)assert.equal(o.frustumCulled,false);
      });
    }
    if(i===0)checkArm.group.traverse(o=>{
      if(!o.isMesh)return;
      const g=o.geometry;
      assert(g.attributes.position.array.every(Number.isFinite));
      if(g.index)assert(g.index.array.every(j=>j<g.attributes.position.count));
    });
  }
}
console.log('5 model dimensions, 450 wrist poses and mesh indices passed');
GAME.start('knot');GAME.state='play';
const probe=ARMS[1],obj=GM.task.ends[0];
probe.q.identity();probe.qCmd.identity();probe.tip.set(-2,.3,1.4);
probe.engaged=probe.active=probe.closed=true;probe.jaw=0;
probe.holding=obj;obj.holder=probe;obj.rel=attachRel(probe,obj.c,obj.q);
for(const y of [-2,-7,-12,1,3,-7]){
  probe.cmd.set(-2,y,1.4);GAME.step(.016);obj.sync();
  assert(obj.c.y>=obj.r, 'held object fell through board');
  assert(probe.tip.y>=.1199);
  assert(obj.mesh.position.equals(obj.c)&&obj.mesh.visible);
  const predicted=new V3();relPose(probe,obj.rel,predicted,null);
  assert(predicted.distanceTo(obj.c)<.00001);
}
const other=ARMS[2];
other.engaged=other.closed=true;other._wasClosed=false;
other.q.identity();other.tip.copy(obj.c);other.tip.z+=.5;
GRAB.update();
assert(!S.assist && obj.holder===probe && obj.partner===other && other.support===obj);
const gripPosition=obj.c.clone();
other.tip.y+=2;probe.tip.x-=3;GRAB.update();
probe.closed=false;GRAB.update();
assert(obj.c.distanceTo(gripPosition)<1e-6 && !obj.partner && !other.support);
assert(obj.holder===other && !probe.holding && obj.mesh.visible);
GAME.start('tar3');
const block=GM.task.items[0];
block.c.set(-6.5,1,-2);block.q.identity();
probe.tip.set(-6.5,1,2);probe.q.identity();probe.holding=block;block.holder=probe;
block.rel={p:new V3(),q:new QT()};
assert(sweepItem(probe)>0);assert(probe.tip.z<-.3);
switchScene('camc',true);GAME.start('camc');GM.task.phase='touch';const reached=GM.task.targets[0];
SCOPE.set(new V3(0,22,24),reached.position,16,{cone:75,maxIns:34});
probe.tip.copy(reached.position);probe.engaged=true;GM.task.step(.016);
assert(reached.visible&&reached.userData.hit&&GM.task.ti===1&&GM.task.targets[1].visible);
SCOPE.ins=SCOPE.maxIns;SCOPE.update(.016);assert(SCOPE.tip.y>=.699);
switchScene('camc',false);
console.log('Floor, handoff, wall, completed targets and camera passed');
INPUT.mode='emu'; S.assist=true;
for(const id of TASK_ORDER){
 GAME.start(id);GAME.countT=0;
 for(let frame=0;frame<100;frame++){
   for(const [side,sign] of [['L',-1],['R',1]]){
     HAND[side].pos.set(sign*(.16+.11*Math.sin(frame*.13)),-.3+.16*Math.cos(frame*.1),-.36+.06*Math.sin(frame*.25));
   }
   GAME.tick(1/72,1/72,false);
   for(const o of GM.objs){
     if(o.sync)o.sync();
     if(o.mesh){
       assert(o.mesh.parent===ES && o.mesh.visible);
       assert(o.mesh.position.toArray().every(Number.isFinite));
       assert(o.mesh.quaternion.toArray().every(Number.isFinite));
     }
   }
   for(const k of GM.task.arms)assert(ARMS[k].group.visible&&ARMS[k].tip.toArray().every(Number.isFinite));
 }
}
console.log('14 tasks / 1400 simulated frames passed');
GAME.start('knot'); GAME.state='play';
const beforeView=SCOPE.tip.clone(),beforeObj=GM.task.ends[0].c.clone();
SCOPE.ins+=2;SCOPE.roll=.2;SCOPE.update(0);
INPUT.mode='xr';HAND.R.sp=true;HAND.L.sp=false;
for(let i=0;i<53;i++)CTRL.update(1/72,true);
assert(SCOPE.tip.distanceTo(beforeView)<1e-6);
assert(GM.task.ends[0].c.equals(beforeObj));
assert.equal(GAME.state,'play');
console.log('View reset retained task and object positions');
const savedTime=GM.time;
let requested=false;
GAME.suspendGraphics({preventDefault(){requested=true}});
assert(requested && GAME.graphicsLost);
GAME.frame(1000,frame);
GAME.pauseToggle();
assert.equal(GAME.state,'pause');
assert.equal(GM.time,savedTime);
GAME.restoreGraphics();
assert(!GAME.graphicsLost);
assert.equal(GAME.state,'pause');
assert(GM.task.ends[0].c.equals(beforeObj));
console.log('Simulated WebGL interruption preserved the paused task');
// 円の半径と課題の2点だけから目標運動を独立に組み立てる。finishPassは直接呼ばない。
function drive(id,hz,reverse=false){
  GAME.start(id);GAME.state='play';S.assist=false;
  const t=GM.task,N=t.N,a=ARMS[1],n=t.sf.n;
  a.engaged=a.closed=true;a.holding=N;N.holder=a;N.graspAngle=2.52;
  for(const s of t.st){
    const d=s.b.clone().sub(s.a).normalize(),l=s.a.distanceTo(s.b)/2,h=Math.sqrt(N.R*N.R-l*l);
    const c=s.a.clone().lerp(s.b,.5).addScaledVector(n,h);
    const x=d.clone().multiplyScalar(-l/N.R).addScaledVector(n,-h/N.R);
    const y=d.clone().multiplyScalar(-h/N.R).addScaledVector(n,l/N.R);
    const axis=x.clone().cross(y).normalize();
    const q=new QT().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,axis));
    const advance=(ang)=>new QT().setFromAxisAngle(axis,-ang).multiply(q);
    const exit=2*Math.asin(l/N.R);
    N.graspAngle=2.52;N.c.copy(c);N.q.copy(advance(-.042));N.snapshot();N.state='held';
    const grip=N.pt(N.graspAngle,new V3()).sub(c).applyQuaternion(N.q.clone().invert());
    N.rel={p:grip.clone().negate(),q:new QT()};
    function move(ang){
      a.q.copy(advance(ang));a.tip.copy(grip).applyQuaternion(a.q).add(c);
      t.step(1/hz);
    }
    const step=2.7/hz;
    for(let angle=0;angle<exit+.25;angle+=step)move(angle);
    assert(N.tis?.X && N.tis.E.distanceTo(s.a)<.002 && N.tis.X.distanceTo(s.b)<.002,id+' crossing');
    assert(!t.done());
    if(reverse){
      for(let angle=exit+.2;angle>-.1;angle-=step)move(angle);
      assert(!N.tis && !t.si && !t.errs.length);
      return;
    }
    for(let angle=exit+.25;angle<2.7;angle+=step)move(angle);
    assert(N.tis.blocked && N.tis.angle<N.graspAngle && !t.done());
    // 円弧の検査では把持点だけを露出部へ移す。実際の両手間の受け渡しは下の試験で確認。
    N.graspAngle=.28;grip.set(N.R*Math.cos(.28),N.R*Math.sin(.28),0);
    N.rel.p.copy(grip).negate();
    for(let angle=N.tis.angle;angle<Math.PI+exit+.11;angle+=step)move(angle);
    assert.equal(t.si,t.st.indexOf(s)+1,id);
    assert(!N.tis);
  }
  assert(t.done() && !t.tears && Math.max(...t.errs)<.002);
}
for(const id of ['andv','atw','bdnd','rail']){
  drive(id,72,true);
  for(const hz of [36,72,90])drive(id,hz);
}
console.log('99 complete simulated needle arcs plus 4 reversed arcs passed');

// 左右の手の順序、受け取りの撤回、同時解放、練習時の自動受け渡し。
for(const from of [1,2])for(const mode of ['release','cancel','both','practice']){
  GAME.start('knot');GAME.state='play';S.assist=mode==='practice';
  const src=ARMS[from],dst=ARMS[3-from],it=GM.task.ends[0];
  it.c.y=3;
  for(const arm of [src,dst]){
    arm.q.identity();arm.engaged=true;arm.jaw=0;arm.tip.copy(it.c);arm.tip.z+=.36;
  }
  src.closed=true;GRAB.update();assert(it.holder===src);
  dst.closed=true;GRAB.update();assert.equal(GM.m.drops,0);
  if(S.assist){assert(it.holder===dst && !src.holding);continue;}
  assert(it.holder===src && it.partner===dst);
  src.closed=mode==='cancel';dst.closed=mode==='release';
  GRAB.update(null,GM.task.onRelease.bind(GM.task));
  assert(!it.partner && !dst.support);
  assert(it.holder===(mode==='both'?null:mode==='cancel'?src:dst));
  assert.equal(GM.m.drops,mode==='both'?1:0);
}
S.assist=false;
GAME.start('ss30');GAME.state='play';t=GM.task;
for(const target of t.targets){
  const idx=t.ti;const angle=target.userData.k==='F'?-30:30;
  probe.engaged=true;probe.q.identity();probe.jaw=0;
  probe.tip.copy(target.position);probe.tip.y+=angle<0?.1:-.1;
  SCOPE.angle=SCOPE.angleTarget=-angle;SCOPE.update(0);t.step(.016);assert.equal(t.ti,idx);
  SCOPE.angle=SCOPE.angleTarget=angle;SCOPE.update(0);t.step(.016);assert.equal(t.ti,idx+1);
}
assert(t.done());
GAME.start('emc');t=GM.task;
for(const s of t.shells){
  assert(Math.abs(s.sh.geometry.parameters.thetaStart-s.holeR)<1e-6);
  assert(axisOf(s.sh.quaternion,AXY).distanceTo(s.dir)<1e-6);
  probe.prevTip.copy(s.c).addScaledVector(s.dir,-4);probe.tip.copy(s.c);
  assert(checkShell(probe)>1 && probe.tip.distanceTo(s.c)>2.6);
  probe.prevTip.copy(s.c).addScaledVector(s.dir,4);probe.tip.copy(s.c);
  assert.equal(checkShell(probe),0);
}
GAME.start('andv');t=GM.task;
const pad=t.pad,base=t.st[0].a,idx=pad.index(base);
for(const a of [ARMS[1],ARMS[2]])a.extraPen=0;
probe.jaw=0;probe.tip.copy(base);probe.q.identity();probe.extraPen=.45;
for(let i=0;i<10;i++)pad.update(t,.016);
assert(pad.depth[idx]>.04);
probe.extraPen=0;
for(let i=0;i<50;i++)pad.update(t,.016);
assert.equal(pad.depth[idx],0);
assert(pad.mesh.geometry.attributes.normal.array.every(Number.isFinite));
SCOPE.dir.set(0,0,-1);SCOPE.port.set(0,6.5,10);SCOPE.ins=24;SCOPE.update(.02);
assert(surfSigned(t.sf,SCOPE.tip)>.46);
GAME.start('ep2');t=GM.task;t.list[0].k='L';
probe.energy='coag';probe.closed=false;probe.jaw=1;probe.q.identity();
probe.tip.copy(t.list[0].p);probe.tip.y=.9;t.step(.02);assert.equal(t.prog,0);
probe.jaw=0;probe.closed=true;probe.tip.y=.14;
for(let i=0;i<74;i++)t.step(1/72);
assert.equal(t.ti,1);
GAME.start('knot');t=GM.task;
const strand=t.ends[0].cord;
strand.p[0].set(-.1,.2,0);strand.p[1].set(.1,.2,0);
strand.p[6].set(0,.21,-.1);strand.p[7].set(0,.21,.1);
const pinned=new Map([[0,strand.p[0]]]);
strand.separate(0,strand.p,6,.086,pinned,pinned);
assert(strand.p[0].equals(new V3(-.1,.2,0)));
assert(strand.p[6].y>.22 && strand.p[1].y<.2);
const pin0=new V3(0,.3,0),pin1=new V3(1,.3,0);
strand.update(.02,pin0,pin1,()=>0,[[17,new V3(0,5,0)]]);
assert.equal(strand.strain,0);
strand.update(.02,pin0,pin1,()=>0,[[17,new V3(0,7,0)]]);
assert(Math.abs(strand.strain-((6.7+Math.hypot(6.7,1))/strand.length-1))<1e-6);
GAME.start('rail');t=GM.task;
const tipVertex=new V3().fromBufferAttribute(t.N.mesh.children[0].geometry.attributes.position,0);
assert(tipVertex.distanceTo(new V3(t.N.R,0,0))<1e-6);
for(const hz of [36,72,90]){
 t.N.resetThread();
 for(let k=0;k<hz;k++)t.N.stepThread(1/hz,p=>t.floorY(p));
 assert(t.N.threadBody.p[0].distanceTo(t.N.pt(Math.PI,new V3()))<1e-7);
 assert(t.N.threadBody.p.slice(1).every(p=>p.y>=t.floorY(p)+.046));
}
GAME.start('camc');GAME.state='play';INPUT.mode='xr';GAME.recenter(frame);
for(const src of sources){src.gamepad.buttons[0].value=0;src.gamepad.buttons[1].value=0;}
tick();tick();
const saveTip=probe.tip.clone();sources[0].gripSpace.x+=.55;
tick();assert(!probe.engaged && probe.tip.distanceTo(saveTip)<1e-6);
tick();assert(probe.engaged && probe.tip.distanceTo(saveTip)<1e-6);
for(const id of TASK_ORDER){
 UI.show('intro',{id});UI.drawMenu();
 assert(UI.buttons.some(b=>b.id==='precise'));assert(UI.buttons.some(b=>b.id==='start'));
 for(const b of UI.buttons)assert(b.x>=0 && b.y>=0 && b.x+b.w<=1280 && b.y+b.h<=960);
}
assert(scoreKey('rail',false)!==scoreKey('rail',true));
console.log('Bimanual release, 30-degree scope, apertures, pad, camera stop, energy, threads, tracking spike and menus passed');

// 連続縫合の最初の一針。両鉗子の目標位置・姿勢、開閉のみを入力する。
function bimanualPass(hz){
  GAME.start('rail'); GAME.state='play';S.assist=false;
  const T=GM.task,N=T.N,s=T.st[0],L=ARMS[1],R=ARMS[2];
  const l=.85,h=Math.sqrt(N.R**2-l*l);
  const C=s.c.clone().addScaledVector(AXY,h),x=new V3(0,-h,l).normalize(),y=new V3(0,l,h).normalize();
  const axis=x.clone().cross(y),Q=new QT().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,axis));
  const pose=ang=>new QT().setFromAxisAngle(axis,-ang).multiply(Q);
  function command(arm,ang,at,closed){
    const dir=new V3(arm===L?1:-1,0,0);
    const radial=new V3(Math.cos(at),Math.sin(at),0).applyQuaternion(pose(ang));
    arm.qCmd.copy(basisQ(dir,radial));arm.cmd.copy(C).addScaledVector(radial,N.R).addScaledVector(dir,.27);
    arm.active=arm.engaged=true;arm.closed=closed;arm.jaw=closed?0:1;
  }
  const step=()=>GAME.step(1/hz);
  // 初期状態は拾い上げた直後の姿勢。物体の把持と受け渡しはゲームの接触判定に任せる。
  N.c.copy(C);N.q.copy(pose(-.08));N.snapshot();
  command(L,-.08,2.86,true);step();assert.equal(N.holder?.id,1);
  for(let i=1;i<=hz;i++){command(L,-.08+2.58*i/hz,2.86,true);step();}
  assert(N.tis?.X && !T.si);
  command(R,2.50,.28,true);step();
  assert.equal(N.partner?.id,2);
  const pos=N.c.clone();L.closed=false;L.jaw=1;step();
  assert(!N.partner && N.holder===R && N.c.distanceTo(pos)<1e-4);
  for(let i=1;i<=hz;i++){command(R,2.50+2.55*i/hz,.28,true);step();}
  assert.equal(T.si,1);
  assert.equal(T.tears,0);
  assert.equal(T.passLog.length,1);
  assert(Math.max(T.passLog[0].entry,T.passLog[0].exit)<.05);
  assert.equal(T.pad.scars.length,2);
}
for(const hz of [36,72,90])bimanualPass(hz);
console.log('Full game step: bilateral jaw contact, needle transfer and first stitch at 36 / 72 / 90 Hz passed');

for(const hz of [36,72,90]){
 S.assist=hz===72;
 const cached=JSON.stringify(DB);
 GAME.start('rail',true);
 HAND.R.hi=false;HAND.L.sp=false;
 let both=false;
 for(let i=0;i<13*hz;i++){
   GAME.tick(1/hz,1/hz,false);
   if(GM.task.N.partner)both=true;
   if(i%15===0)UI.drawHud();
 }
 assert(both && GM.task.si===1 && GM.task.N.holder===ARMS[2]);
 assert(!GM.task.tears && GM.task.strand.mesh.visible);
 for(let i=0;i<hz*.35;i++)GAME.tick(1/hz,1/hz,false);
 assert(!GAME.demo && !GM.task && UI.page==='intro' && UI.data.id==='rail');
 assert.equal(JSON.stringify(DB),cached);
}
console.log('In-game demonstration passed at 36, 72 and 90 Hz, scores unchanged');
// 写真を基にした練習台と既存の練習台で、説明・判定・成績を混在させない。
for(const [id,opt] of Object.entries(alternatives)){
 const key=scoreKey(id,true);
 for(const flag of [true,false]){
   switchScene(id,flag);UI.drawMenu();
   assert.equal(TASKS[id],flag?opt.old:opt.photo);
   assert.equal(scoreKey(id,true)===key,!flag);
   GAME.start(id);GAME.countT=0;
   for(let i=0;i<4;i++)GAME.tick(1/72,1/72,false);
   UI.drawHud();GAME.render(true);
   ES.traverseVisible(o=>{
     if(!o.isMesh)return;
     assert(o.matrixWorld.elements.every(Number.isFinite),id);
     assert(o.geometry.attributes.position.array.every(Number.isFinite),id);
   });
 }
}
console.log('5 alternative workstations and independent score keys passed');
GAME.start('rail');t=GM.task;
assert.equal(t.st.length,7);assert.equal(t.marks.length,12);
for(let i=0;i<5;i++){
 const s=t.st[i],next=t.st[i+1];
 assert.equal(s.b.z,next.a.z);
 t.finishPass({E:s.a,X:s.b});t.lightMarks();
 assert.equal(t.si,i+1);
}
const anchor=t.st[5];assert.equal(anchor.ma,t.st[6].ma);
t.finishPass({E:anchor.a,X:anchor.b});assert(!t.done());
t.finishPass({E:anchor.b,X:anchor.a});assert(!t.done());
t.finishPass({E:anchor.a,X:anchor.b});assert(t.done());
assert.equal(t.stitches.length,6);
for(const st of t.stitches){
 const {uv,position}=st.mesh.geometry.attributes;
 assert.equal(uv.count,position.count);assert(uv.array.every(Number.isFinite));
 assert(Math.abs(uv.getX(6)-uv.getX(0)-1)<1e-6);
 assert(st.mesh.visible&&!st.mesh.frustumCulled);
}
GAME.start('rail');t=GM.task;
t.N.c.set(2,5,4.83);t.N.q.setFromAxisAngle(AXZ,1.27);t.N.state='free';
for(let i=0;i<60;i++)t.step(1/72);
assert.equal(t.N.state,'rest');
for(let i=0;i<=24;i++){
 const p=t.N.pt(i*Math.PI/24,new V3());
 assert(p.y>=t.floorY(p)+.079);
}
console.log('Alternating stitches, twice through last pair, braided mesh, free needle on pad edge passed');
GAME.start('camc');t=GM.task;
t.remaining=.01;t.step(.02);assert.equal(t.results[0],false);assert.equal(GM.m.missed,1);
for(let i=1;i<10;i++){
 const target=t.targets[i];
 assert.equal(t.ti,i);assert(target.visible);
 SCOPE.set(new V3(0,14,26),target.position,13.1,{cone:76,maxIns:39});
 t.step(.35);assert.equal(t.ti,i);
 if(i===1){
   SCOPE.ins-=10;SCOPE.update(.01);t.step(.1);assert.equal(t.hold,0);
   SCOPE.ins+=10;SCOPE.update(.01);t.step(.35);
 }
 t.step(.26);assert(!target.visible&&target.userData.hit);
}
assert(t.done());assert.equal(t.results.filter(Boolean).length,9);
GAME.start('clc');t=GM.task;
for(const target of t.targets){
 const a=ARMS[target.userData.arm];
 for(const id of [1,2])ARMS[id].engaged=false;
 a.place(target.position.clone().addScaledVector(AXY,2.525),basisQ(new V3(0,-1,0),AXX));
 a.engaged=true;a.jaw=0;ENV.push(a);t.step(.016);
 assert(target.userData.hit && target.visible && !target.userData.arrows.visible);
}
assert(t.done());
GAME.start('emc');t=GM.task;
for(const s of t.shells){
 SCOPE.set(PORTS.cam,s.c,8);SCOPE.ins=SCOPE.maxIns;SCOPE.update(.016);
 assert(SCOPE.tip.distanceTo(s.c)>3.29);
}
GAME.start('rr4');t=GM.task;
assert.equal(t.rings.length,1);
const ring=t.rings[0],wire=t.w,diag={corr:new V3()};
assert(!t.done());
for(let i=1;i<=450;i++){
 const s=.3+(wire.len-.6)*i/450;
 ringOnWire(ring,wire.at(s,new V3()),basisQ(wire.tanAt(s,new V3()),AXZ),diag);
 assert(!diag.off&&ring.c.toArray().every(Number.isFinite));
 assert(Math.abs(s-ring.s)<.01);
}
assert(t.done());
GAME.start('rtt');t=GM.task;
for(const [i,ring] of t.rings.entries()){
 const w=t.posts[i],end=w.at(w.len,new V3());
 ring.wire=null;t.onOff(ring,ARMS[1]);t.onGrab(ring,ARMS[2]);
 ring.c.copy(end);basisQ(w.tanAt(w.len,new V3()),AXZ,ring.q);
 assert.equal(tryThread(ring,t.posts),w);
 for(let j=0;j<70;j++)t.step(1/72);
 assert(ring.placed&&ring.transferred&&ring.mesh.visible);
}
assert(t.done()&&!t.failTr);
console.log('Focus acquisition, timeout, 8 domes, camera stop, entire wire path and 3 post transfers passed');
for(const hz of [36,72,90]){
 S.assist=hz===72;
 const cached=JSON.stringify(DB);
 GAME.start('knot',true);HAND.R.hi=false;HAND.L.sp=false;t=GM.task;
 let wrapped=false,caught=false;
 for(let i=0;i<hz*14.5;i++){
   GAME.tick(1/hz,1/hz,false);
   if(t.pull && !t.ends[1].holder)wrapped=true;
   if(t.catchEnd){assert(wrapped);caught=true;}
 }
 assert(caught && t.round===1 && GM.m.drops===0 && GM.m.coll===0);
 assert.equal(t.tightTime,0);
 for(let i=0;i<hz*.6;i++)GAME.tick(1/hz,1/hz,false);
 assert(!GAME.demo && !GM.task && UI.page==='intro' && UI.data.id==='knot');
 assert.equal(JSON.stringify(DB),cached);
}
console.log('First knot throw from controller commands at 36 / 72 / 90 Hz, no drops or score changes');
`;
new Function("THREE","assert",setup+code+checks)(THREE,assert);
