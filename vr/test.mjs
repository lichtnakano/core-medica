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
for(const [i,it] of t.ends.entries()){
 it.holder=ARMS[i+1];it.holder.engaged=true;it.rel={p:new V3(),q:new QT()};
}
for(const n of [2,-1]){
 ARMS[2].tip.set(0,2,0);
 for(let i=0;i<=Math.abs(n)*60;i++){
 t.sync(.016);const a=Math.PI+Math.sign(n)*i*Math.PI/30;
 ARMS[1].tip.set(2*Math.cos(a),2,2*Math.sin(a));t.step(.016);
 }
 assert(t.pull);ARMS[1].tip.x=-7;t.step(.016);
}
assert(t.done());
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
left.c.y=9; GAME.state='play'; t.sync(1/72);assert(t.tightTime>0);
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
assert(obj.holder===other && !probe.holding && obj.mesh.visible);
GAME.start('tar3');
const block=GM.task.items[0];
block.c.set(-6.5,1,-2);block.q.identity();
probe.tip.set(-6.5,1,2);probe.q.identity();probe.holding=block;block.holder=probe;
block.rel={p:new V3(),q:new QT()};
assert(sweepItem(probe)>0);assert(probe.tip.z<-.3);
GAME.start('camc');GM.task.phase='touch';const reached=GM.task.targets[0];
probe.tip.copy(reached.position);probe.engaged=true;GM.task.step(.016);
assert(reached.visible&&reached.userData.hit&&GM.task.ti===1&&GM.task.targets[1].visible);
SCOPE.ins=SCOPE.maxIns;SCOPE.update(.016);assert(SCOPE.tip.y>=.699);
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
`;
new Function("THREE","assert",setup+code+checks)(THREE,assert);
