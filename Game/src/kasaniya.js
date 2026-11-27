// Касания: левый стик — движение, справа шесть кнопок одного размера.
// Слой ничего не знает о внутренностях игры: он нажимает те же клавиши (WASD, J, K, L, SPACE, F, E),
// что и клавиатура, поэтому у телефона и клавиатуры одна и та же логика боя.
(function(){
  'use strict';
  const coarse=()=>window.matchMedia&&matchMedia('(pointer:coarse)').matches;
  function key(code,down){window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code,bubbles:true}));}
  const BUTTONS=[
    ['KeyL','БЛОК',true],['Space','УКЛОН',false],['KeyE','БРОСОК',false],
    ['KeyK','ТЯЖЁЛЫЙ',false],['KeyJ','УДАР',false],['KeyF','ДЕЙСТВИЕ',false]
  ];
  function build(){
    if(document.getElementById('tk'))return;
    document.body.classList.add('touch');
    wordsMode();
    const root=document.createElement('div');root.id='tk';
    root.innerHTML='<div id="tkStick"><i></i></div><div id="tkButtons">'+BUTTONS.map(([k,t])=>`<button type="button" data-k="${k}"${k==='KeyJ'?' class="main"':''}>${t}</button>`).join('')+'</div>';
    document.body.appendChild(root);
    const stick=root.querySelector('#tkStick'),knob=stick.querySelector('i'),held=new Set();let sid=null,cx=0,cy=0;
    function setDir(dx,dz){const want=new Set();if(Math.hypot(dx,dz)>.28){const a=Math.atan2(dz,dx),sx=Math.cos(a),sz=Math.sin(a);if(sx>.38)want.add('KeyD');if(sx<-.38)want.add('KeyA');if(sz>.38)want.add('KeyS');if(sz<-.38)want.add('KeyW');}
      for(const k of ['KeyW','KeyA','KeyS','KeyD'])if(want.has(k)!==held.has(k)){key(k,want.has(k));if(want.has(k))held.add(k);else held.delete(k);}}
    function move(t){const R=stick.offsetWidth/2;let dx=(t.clientX-cx)/R,dz=(t.clientY-cy)/R;const l=Math.hypot(dx,dz);if(l>1){dx/=l;dz/=l;}knob.style.transform=`translate(${dx*R*.55}px,${dz*R*.55}px)`;setDir(dx,dz);}
    stick.addEventListener('touchstart',e=>{e.preventDefault();const t=e.changedTouches[0];sid=t.identifier;const r=stick.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height/2;move(t);},{passive:false});
    stick.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches)if(t.identifier===sid)move(t);},{passive:false});
    const end=e=>{for(const t of e.changedTouches)if(t.identifier===sid){sid=null;knob.style.transform='';setDir(0,0);}};
    stick.addEventListener('touchend',end);stick.addEventListener('touchcancel',end);
    for(const b of root.querySelectorAll('#tkButtons button')){const k=b.dataset.k;
      b.addEventListener('touchstart',e=>{e.preventDefault();b.classList.add('on');key(k,true);},{passive:false});
      const up=e=>{e.preventDefault();b.classList.remove('on');key(k,false);};
      b.addEventListener('touchend',up,{passive:false});b.addEventListener('touchcancel',up,{passive:false});}
  }
  // На сенсоре подсказки называют кнопки словами с экрана, а не клавишами клавиатуры.
  const RULES=[[/SHIFT\s*—\s*[^·.]+·\s*/g,''],[/SHIFT\s*—\s*[^.]+\.\s*/g,''],
    [/J — быстрый · K — тяжёлый/g,'УДАР — быстрый · ТЯЖЁЛЫЙ'],[/SPACE — УКЛОН/g,'УКЛОН'],[/SPACE \/ J/g,'УДАР'],[/SPACE \/ R/g,'УКЛОН'],
    [/WASD/g,'СТИК'],[/(^|[^A-Za-z0-9])J(?![A-Za-z0-9])/g,'$1УДАР'],[/(^|[^A-Za-z0-9])K(?![A-Za-z0-9])/g,'$1ТЯЖЁЛЫЙ'],[/(^|[^A-Za-z0-9])L(?![A-Za-z0-9])/g,'$1БЛОК'],
    [/SPACE/g,'УКЛОН'],[/(^|[^A-Za-z0-9])F(?![A-Za-z0-9])/g,'$1ДЕЙСТВИЕ'],[/(^|[^A-Za-z0-9])E(?![A-Za-z0-9])/g,'$1БРОСОК']];
  const KEYS_RE=/WASD|SHIFT|SPACE|(^|[^A-Za-z0-9])[JKLFE](?![A-Za-z0-9])/;
  function words(t){if(!KEYS_RE.test(t))return t;for(const [re,to] of RULES)t=t.replace(re,to);return t;}
  function fixNode(n){if(n.nodeType===3){const w=words(n.nodeValue);if(w!==n.nodeValue)n.nodeValue=w;}else if(n.nodeType===1&&n.id!=='tk'&&n.tagName!=='SCRIPT')for(const c of n.childNodes)fixNode(c);}
  function wordsMode(){
    const keys=document.querySelector('.keys');
    if(keys)keys.innerHTML='<b>СТИК</b> движение <b>УДАР</b> быстрый <b>ТЯЖЁЛЫЙ</b> тяжёлый/свалить <b>БЛОК</b> блок/parry <b>УКЛОН</b> уклон <b>ДЕЙСТВИЕ</b> контекст <b>БРОСОК</b> бросить трубу';
    fixNode(document.body);
    new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')fixNode(m.target);else for(const n of m.addedNodes)fixNode(n);}})
      .observe(document.body,{childList:true,subtree:true,characterData:true});
  }
  if(coarse())build();
  window.addEventListener('touchstart',build,{once:true,passive:true});
  window.HA_TOUCH={build,words};
})();
