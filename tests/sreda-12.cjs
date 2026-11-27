// Драка окружением: выбор приёма по предмету и направлению, варианты без повтора подряд, траектории различимы.
const assert=require('assert');
const S=require('../Game/src/sreda.js');
const wall={type:'stena',box:{minX:4.44,maxX:4.66,minZ:-20,maxZ:10},h:2.64};
const table={type:'stol',box:{minX:-2.5,maxX:-1.2,minZ:-10,maxZ:-9},h:.74};
const win={type:'okno',box:{minX:4.30,maxX:4.46,minZ:-10.3,maxZ:-7.3}};
const feats=[wall,table,win];
const P=(x,z)=>({x,z});

// 1. Враг у стены, бьём в сторону стены — стена.
let c=S.pickContext(P(2.6,0),P(3.6,0),feats,null);assert(c&&c.type==='stena',`ждали стену, вышло ${c&&c.type}`);
// 2. Та же пара, но стена ЗА игроком — не стена (толкать в себя нельзя).
c=S.pickContext(P(4.0,0),P(3.0,0),feats,null);assert(!c||c.type!=='stena','стена за игроком не должна выбираться');
// 3. Далеко от всего — обычный удар (null).
c=S.pickContext(P(0,4),P(0,3),[wall],null);assert.strictEqual(c,null,'посреди комнаты приёма окружения нет');
// 4. Окно рядом — окно приоритетнее стены.
c=S.pickContext(P(2.7,-8.8),P(3.7,-8.8),feats,null);assert(c&&c.type==='okno',`ждали окно, вышло ${c&&c.type}`);
// 5. Стол сбоку от врага, игрок держит направление к столу — стол.
c=S.pickContext(P(-1.8,-7.6),P(-1.8,-8.4),feats,{x:0,z:-1,active:true});assert(c&&c.type==='stol',`ждали стол, вышло ${c&&c.type}`);
// 6. Типов не меньше 4, у каждого 2–3 варианта.
const types=Object.keys(S.MOVES);assert(types.length>=4);for(const t of types)assert(S.MOVES[t].length>=2&&S.MOVES[t].length<=3,t);
// 7. 10 повторов: вариантов ≥2 и подряд не повторяется (на любом зерне).
for(const t of types){for(let seed=1;seed<40;seed++){let x=seed;const rng=()=>{x=(x*16807)%2147483647;return x/2147483647;};const mem={last:null};const ids=[];for(let i=0;i<10;i++)ids.push(S.pickVariant(t,mem,rng,{feature:{closed:true}}).id);
  assert(new Set(ids).size>=2,`${t}: один вариант на 10 повторов`);for(let i=1;i<ids.length;i++)assert(ids[i]!==ids[i-1],`${t}: повтор подряд ${ids[i]}`);}}
// 8. Варианты одного типа различимы движением тела: поза в момент удара или конечная точка отличаются заметно.
for(const t of types){const ctx={type:t,q:P(4.44,0),n:P(-1,0),dir:P(1,0),feature:{box:t==='stol'?table.box:wall.box,h:.74,closed:true}};const e=P(3.4,0);
  const sig=S.MOVES[t].map(m=>{const path=S.planPath(m,ctx,e,.5);const a=S.sample(m,path,m.hitAt*.6,1),b=S.sample(m,path,m.dur,1);return[a.y,a.rx,a.rz,b.x,b.y,b.rx,b.rz].map(v=>+v.toFixed(2));});
  for(let i=0;i<sig.length;i++)for(let j=i+1;j<sig.length;j++){const d=sig[i].reduce((s,v,k)=>s+Math.abs(v-sig[j][k]),0);assert(d>.5,`${t}: варианты ${i} и ${j} почти одинаковы (${d.toFixed(2)})`);}}
// 9. Удар о предмет случается внутри приёма и ровно столько раз, сколько заявлено.
for(const t of types)for(const m of S.MOVES[t]){const ctx={type:t,q:P(4.44,0),n:P(-1,0),dir:P(1,0),feature:{box:wall.box,h:.74,closed:true}};const path=S.planPath(m,ctx,P(3.4,0),0);assert.strictEqual(S.sample(m,path,m.dur,1).impacts,m.hits.length,m.id);assert.strictEqual(S.sample(m,path,0,1).impacts,0,m.id);}
console.log('sreda-12: OK');
