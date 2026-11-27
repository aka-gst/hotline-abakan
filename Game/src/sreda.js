// Драка окружением (как у Борна): одна кнопка удара, приём выбирает то, что рядом с врагом.
// Чистая логика без three.js: выбор приёма по ближайшему предмету окружения и направлению,
// варианты без повтора подряд, траектория тела врага во времени. Рисует и применяет game.js.
(function(root,factory){
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.HA_SREDA=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const PI=Math.PI;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const easeIn=t=>t*t, easeOut=t=>1-(1-t)*(1-t), smooth=t=>t*t*(3-2*t);

  // Тип окружения: как далеко от врага ищем, насколько он должен быть «за» врагом, приоритет, подпись.
  const TYPES=Object.freeze({
    okno:  {reach:2.00,cone:.25,bonus:.70,label:'В ОКНО'},
    dver:  {reach:1.80,cone:-1, bonus:.45,label:'ДВЕРЬЮ'},
    stol:  {reach:1.65,cone:-.2,bonus:.30,label:'О СТОЛ'},
    predmet:{reach:1.60,cone:-1,bonus:.50,label:'ПРЕДМЕТОМ'},
    stena: {reach:1.90,cone:.30,bonus:0,  label:'В СТЕНУ'}
  });
  const CONTEXT_RANGE=1.95; // дальше этого J — обычный удар

  // Варианты. Время в секундах. hits — моменты удара о предмет (доли hitAt).
  // approach: push — разгон к предмету; drag — сперва на себя, потом туда; arc — над полом.
  // post: slump — сполз по стене; bounce — отлетел и упал; lie — лёг на стол; roll — перелетел на ту сторону;
  //       through — вылетел наружу; stagger — пошатнулся.
  const MOVES=Object.freeze({
    stena:[
      {id:'stena_vpechatal',title:'ВПЕЧАТАЛ В СТЕНУ',anim:'Punch_Right',enemyAnim:'HitRecieve_2',dur:.86,hitAt:.30,hits:[1],approach:'push',lift:.05,tiltX:-.55,tiltZ:0,spin:0,post:'slump',dmg:2,freeze:.13,zoom:7,roll:.05,follow:.55},
      {id:'stena_dvazhdy',title:'ГОЛОВОЙ О СТЕНУ ×2',anim:'Punch_Left',enemyAnim:'HitRecieve',dur:1.02,hitAt:.50,hits:[.48,1],approach:'drag',lift:0,tiltX:-.25,tiltZ:.55,spin:0,post:'bounce',dmg:2,freeze:.10,zoom:6,roll:-.07,follow:.35},
      {id:'stena_s_razbega',title:'С РАЗБЕГА В СТЕНУ',anim:'Kick_Right',enemyAnim:'HitRecieve_2',dur:.92,hitAt:.36,hits:[1],approach:'arc',lift:.38,tiltX:-.85,tiltZ:.15,spin:0,post:'slump',dmg:3,freeze:.16,zoom:8,roll:.09,follow:.9}
    ],
    stol:[
      {id:'stol_licom',title:'ЛИЦОМ О СТОЛ',anim:'Punch_Right',enemyAnim:'HitRecieve_2',dur:1.00,hitAt:.40,hits:[1],approach:'drag',lift:.15,tiltX:1.25,tiltZ:.1,spin:0,post:'lie',dmg:2,freeze:.14,zoom:7,roll:.06,follow:.5},
      {id:'stol_cherez',title:'ЧЕРЕЗ СТОЛ',anim:'Kick_Left',enemyAnim:'Death',dur:1.05,hitAt:.42,hits:[1],approach:'arc',lift:.75,tiltX:-PI,tiltZ:0,spin:.6,post:'roll',dmg:2,freeze:.12,zoom:6,roll:-.08,follow:.4},
      {id:'stol_spinoy',title:'СПИНОЙ НА СТОЛ',anim:'Kick_Right',enemyAnim:'HitRecieve',dur:.96,hitAt:.38,hits:[1],approach:'arc',lift:.45,tiltX:-1.35,tiltZ:-.1,spin:0,post:'lie',dmg:2,freeze:.15,zoom:8,roll:.05,follow:.55}
    ],
    dver:[
      {id:'dver_zahlopnul',title:'ЗАХЛОПНУЛ ДВЕРЬЮ',anim:'Interact',enemyAnim:'HitRecieve_2',dur:.90,hitAt:.40,hits:[1],approach:'push',lift:0,tiltX:-.45,tiltZ:.35,spin:0,post:'bounce',dmg:2,freeze:.14,zoom:7,roll:.07,follow:.2,door:'slam'},
      {id:'dver_o_kosyak',title:'О КОСЯК',anim:'Punch_Left',enemyAnim:'HitRecieve',dur:.84,hitAt:.32,hits:[1],approach:'drag',lift:0,tiltX:-.2,tiltZ:-.6,spin:0,post:'slump',dmg:2,freeze:.12,zoom:6,roll:-.06,follow:.45,door:'jamb'},
      {id:'dver_vyshib',title:'ВЫШИБ ДВЕРЬЮ',anim:'Kick_Right',enemyAnim:'Death',dur:.98,hitAt:.30,hits:[1],approach:'push',lift:.2,tiltX:-.9,tiltZ:0,spin:0,post:'bounce',dmg:2,freeze:.15,zoom:8,roll:.08,follow:.6,door:'burst'}
    ],
    okno:[
      {id:'okno_vybrosil',title:'В ОКНО',anim:'Kick_Right',enemyAnim:'Death',dur:1.20,hitAt:.36,hits:[1],approach:'arc',lift:.55,tiltX:-.9,tiltZ:.2,spin:.8,post:'through',dmg:99,freeze:.18,zoom:9,roll:.10,follow:.6},
      {id:'okno_spinoy',title:'СПИНОЙ В ОКНО',anim:'Punch_Right',enemyAnim:'Death',dur:1.15,hitAt:.32,hits:[1],approach:'push',lift:.25,tiltX:-1.2,tiltZ:-.15,spin:0,post:'through',dmg:99,freeze:.16,zoom:8,roll:-.09,follow:.8}
    ],
    predmet:[
      {id:'predmet_shvyrnul',title:'ШВЫРНУЛ',anim:'Punch_Right',enemyAnim:'HitRecieve_2',dur:.80,hitAt:.34,hits:[1],approach:'none',lift:0,tiltX:-.35,tiltZ:.45,spin:0,post:'stagger',dmg:1,freeze:.11,zoom:5,roll:.05,follow:0,item:'throw'},
      {id:'predmet_o_golovu',title:'РАЗБИЛ О ГОЛОВУ',anim:'Sword_Slash',enemyAnim:'HitRecieve_2',dur:.86,hitAt:.30,hits:[1],approach:'none',lift:0,tiltX:.5,tiltZ:-.35,spin:0,post:'bounce',dmg:2,freeze:.15,zoom:7,roll:-.07,follow:.7,item:'smash'}
    ]
  });

  // Ближайшая точка прямоугольника к точке.
  function closestOnBox(p,b){return{x:clamp(p.x,b.minX,b.maxX),z:clamp(p.z,b.minZ,b.maxZ)};}

  // features: [{type, box:{minX,maxX,minZ,maxZ}, h?, ref?, closed?, point?}]
  // dir — направление толчка: ввод игрока, если он держит направление, иначе от игрока к врагу.
  function pickContext(player,enemy,features,inputDir){
    const dx=enemy.x-player.x,dz=enemy.z-player.z,dist=Math.hypot(dx,dz);
    if(dist>CONTEXT_RANGE)return null;
    let dir=(inputDir&&inputDir.active)?{x:inputDir.x,z:inputDir.z}:{x:dx/(dist||1),z:dz/(dist||1)};
    let best=null;
    for(const f of features||[]){
      const T=TYPES[f.type];if(!T)continue;
      let q,d,n;
      if(f.type==='predmet'){
        // предмет хватают со стола рядом с игроком или рядом с врагом
        const dp=Math.hypot(f.point.x-player.x,f.point.z-player.z),de=Math.hypot(f.point.x-enemy.x,f.point.z-enemy.z);
        d=Math.min(dp,de);if(d>T.reach)continue;q={x:f.point.x,z:f.point.z};n={x:-dir.x,z:-dir.z};
      }else{
        q=closestOnBox(enemy,f.box);const vx=q.x-enemy.x,vz=q.z-enemy.z;d=Math.hypot(vx,vz);
        if(d>T.reach)continue;
        const ux=d>.04?vx/d:dir.x,uz=d>.04?vz/d:dir.z;
        if(T.cone>-1&&ux*dir.x+uz*dir.z<T.cone)continue;
        // предмет не должен стоять между игроком и врагом (иначе толкаем «в себя»)
        if(f.type!=='dver'&&((q.x-player.x)*dx+(q.z-player.z)*dz)<0)continue;
        n={x:-ux,z:-uz};
      }
      const score=d-T.bonus;
      if(!best||score<best.score)best={type:f.type,feature:f,q,n,dist:d,score,dir};
    }
    return best;
  }

  // Выбор варианта: случайно, но не тот же, что был в прошлый раз (глобально), и не запрещённый обстановкой.
  function pickVariant(type,memory,rng=Math.random,ctx=null){
    const all=MOVES[type]||[];
    let pool=all.filter(m=>m.id!==memory.last);
    if(ctx&&type==='dver'){pool=pool.filter(m=>m.door!=='burst'||ctx.feature?.closed);}
    if(!pool.length)pool=all.filter(m=>m.id!==memory.last);
    if(!pool.length)return null;
    const m=pool[Math.floor(rng()*pool.length)%pool.length];
    memory.last=m.id;memory.count=(memory.count||0)+1;memory.byType=memory.byType||{};memory.byType[type]=m.id;
    return m;
  }

  // Точки траектории: старт тела, точка удара (тело у предмета), конец (тело на полу в свободном месте).
  function planPath(move,ctx,enemy,jitter=0){
    const q=ctx.q,n=ctx.n,type=ctx.type;
    const body=type==='stol'?.15:.34;
    let impact={x:q.x+n.x*body,z:q.z+n.z*body};
    if(type==='predmet')impact={x:enemy.x,z:enemy.z};
    let end={x:q.x+n.x*.55,z:q.z+n.z*.55};
    // отскок уходит вбок от игрока, а не ему под ноги
    if(move.post==='bounce'){const sd=jitter<.5?-1:1,tx=-n.z*sd,tz=n.x*sd;end={x:q.x+n.x*.7+tx*(.95+jitter*.3),z:q.z+n.z*.7+tz*(.95+jitter*.3)};}
    if(move.post==='stagger')end={x:enemy.x-ctx.dir.x*(-.45),z:enemy.z-ctx.dir.z*(-.45)};
    if(move.post==='roll'||move.post==='through'){const b=ctx.feature.box,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;const fx=cx+(cx-q.x),fz=cz+(cz-q.z);const far=move.post==='through'?1.9:.55;end={x:fx-n.x*far,z:fz-n.z*far};}
    const h=type==='stol'?(ctx.feature.h||.75):0;
    return{start:{x:enemy.x,z:enemy.z},impact,end,h,n};
  }

  // Поза тела врага в момент t (секунды). Возвращает позицию, высоту и наклоны;
  // impacts — сколько ударов о предмет уже случилось к этому моменту.
  function sample(move,path,t,side=1){
    const ha=move.hitAt,D=move.dur,S=path.start,I=path.impact,E=path.end;
    const out={x:S.x,z:S.z,y:0,rx:0,rz:0,ry:0,impacts:0,phase:'approach',u:0};
    const hitTimes=move.hits.map(h=>h*ha);
    out.impacts=hitTimes.filter(h=>t>=h).length;
    if(t<ha){
      const u=clamp(t/ha,0,1);out.u=u;
      let k;
      if(move.approach==='drag'){ // на себя, потом в предмет
        k=u<.35?-.35*Math.sin(u/.35*PI/2):lerp(-.35,1,easeIn((u-.35)/.65));
      }else if(move.approach==='none'){k=u<.8?0:(u-.8)/.2*.15;}
      else k=easeIn(u);
      if(move.hits.length>1){ // двойной: к стене, отскок, снова к стене
        const h1=move.hits[0];
        if(u<h1)k=easeIn(u/h1);else{const v=(u-h1)/(1-h1);k=1-.42*Math.sin(PI*v);}
      }
      out.x=lerp(S.x,I.x,k);out.z=lerp(S.z,I.z,k);
      out.y=(move.approach==='arc'?Math.sin(PI*clamp(u,0,1))*move.lift:0)+(path.h&&k>.6?path.h*smooth((k-.6)/.4)*(move.post==='lie'?1:.6):0);
      out.rx=move.tiltX*easeIn(u)*.6;out.rz=move.tiltZ*side*u*.6;out.ry=move.spin*side*easeIn(u);
      return out;
    }
    const v=clamp((t-ha)/Math.max(.01,D-ha),0,1);out.u=1+v;out.phase='post';
    out.rx=move.tiltX;out.rz=move.tiltZ*side;out.ry=move.spin*side;
    switch(move.post){
      case 'slump':{const w=easeOut(v);out.x=lerp(I.x,E.x,w*.4);out.z=lerp(I.z,E.z,w*.4);out.y=-.42*smooth(v);out.rx=move.tiltX*(1-.35*v);break;}
      case 'bounce':{const w=easeOut(v);out.x=lerp(I.x,E.x,w);out.z=lerp(I.z,E.z,w);out.y=Math.sin(PI*Math.min(1,v*1.6))*.18;out.rx=lerp(move.tiltX,-1.45,smooth(v));break;}
      case 'lie':{const w=smooth(clamp((v-.55)/.45,0,1));out.x=lerp(I.x,E.x,w);out.z=lerp(I.z,E.z,w);out.y=lerp(path.h||.75,0,w);out.rx=lerp(move.tiltX,move.tiltX>0?1.5:-1.5,smooth(Math.min(1,v*2)));break;}
      case 'roll':{const w=smooth(v);out.x=lerp(I.x,E.x,w);out.z=lerp(I.z,E.z,w);out.y=(path.h||.75)*(1-w)+Math.sin(PI*w)*.55;out.rx=lerp(move.tiltX*.4,move.tiltX*1.45,w);break;}
      case 'through':{const w=easeOut(v);out.x=lerp(I.x,E.x,w);out.z=lerp(I.z,E.z,w);out.y=move.lift+.45-1.9*v*v;out.rx=lerp(move.tiltX,-1.55,v);break;}
      default:{const w=easeOut(v);out.x=lerp(I.x,E.x,w*.6);out.z=lerp(I.z,E.z,w*.6);out.rx=move.tiltX*(1-v);out.rz=move.tiltZ*side*(1-v);}
    }
    return out;
  }

  // Канал двери: насколько открыта дверь в момент t (null — не трогаем).
  function doorOpenAt(move,t,startOpen){
    if(!move.door||move.door==='jamb')return null;const ha=move.hitAt,D=move.dur;
    if(move.door==='burst')return t<ha?startOpen:1;
    // slam: распахнуть, захлопнуть на голову, отскок
    if(t<ha*.55)return lerp(startOpen,1,smooth(t/(ha*.55)));
    if(t<ha)return lerp(1,.12,easeIn((t-ha*.55)/(ha*.45)));
    return lerp(.12,.75,easeOut(clamp((t-ha)/(D-ha),0,1)));
  }

  // Канал предмета: доля пути от стола до головы (0..1); для smash — сперва к руке игрока.
  function itemAt(move,t){
    if(!move.item)return null;const ha=move.hitAt;
    if(move.item==='throw')return{fly:clamp((t-ha*.35)/(ha*.65),0,1),inHand:t<ha*.35};
    return{fly:clamp(t/ha,0,1),inHand:true};
  }

  return{TYPES,MOVES,CONTEXT_RANGE,pickContext,pickVariant,planPath,sample,doorOpenAt,itemAt,closestOnBox};
});
