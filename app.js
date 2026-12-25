'use strict';
// ── 商品資料（改商品只要改這裡）──
// wall：曬衣繩後面的牆色；edge：平鋪照邊緣的牆色，網頁的底色跟著它接下去；sun、sunC、sky：那個時間的太陽方向、陽光、天光
const SIZES=[{n:'小',cm:25,add:0},{n:'大',cm:43,add:100}];
const SHIP={store:{n:'超商取貨',fee:65},home:{n:'宅配到府',fee:130}};
const FREE=1000,MAX=10;
const GOODS=[
 {id:'sea',time:'05:40',n:'海口',p:180,t:'天剛亮，浪一層一層推上岸。',c:['日出','晴天'],wall:['#F6C7A0','#F3D58A'],edge:['#EEBD9A','#EDCD84'],sun:[-.80,.24,.56],sunC:[1.57,1.16,.88],sky:[.47,.47,.56]},
 {id:'plaid',time:'07:10',n:'便當巾',p:200,t:'包鐵便當的那種格子布，中間煎了一顆蛋。',c:['紅格','綠格','墨綠格'],wall:['#A9CFD2','#F2C3B5','#EBCB9E'],edge:['#AED8DD','#F0C1B5','#EDCDA0'],sun:[-.70,.42,.58],sunC:[1.53,1.33,1.04],sky:[.42,.49,.58]},
 {id:'grille',time:'09:00',n:'鐵窗花',p:220,t:'太陽照進老公寓，窗台上的鐵花一格一個樣子。',c:['窗綠','磚紅','墨黑'],wall:['#EDDBA0','#BFD8D2','#F0C27B'],edge:['#F2E3A8','#CDEBE8','#F3C780'],sun:[-.52,.60,.61],sunC:[1.44,1.35,1.18],sky:[.42,.5,.6]},
 {id:'tile',time:'12:00',n:'老磁磚',p:220,t:'中午玄關的花磚，赤腳踩上去是涼的。',c:['藍黃','綠紅'],wall:['#F0B9BE','#F3DDB0'],edge:['#F6C4CD','#F7E6BD'],sun:[-.10,.80,.59],sunC:[1.57,1.54,1.46],sky:[.42,.5,.62]},
 {id:'bean',time:'15:30',n:'紅豆湯',p:180,t:'下午一碗甜湯，湯圓先吃完。',c:['紅豆','花生'],wall:['#BCD6B6','#B9CFE0'],edge:['#CCEBC9','#C2DCF0'],sun:[.42,.64,.64],sunC:[1.44,1.34,1.15],sky:[.42,.48,.58]},
 {id:'leaf',time:'16:50',n:'龍眼葉',p:200,t:'太陽斜了，在龍眼樹下抬頭看。',c:['葉綠','夜色'],wall:['#E6B45C','#F1CFC0'],edge:['#EBB554','#EFCCBC'],sun:[.66,.44,.61],sunC:[1.53,1.25,.89],sky:[.43,.46,.52]},
 {id:'platform',time:'18:20',n:'月台',p:180,t:'下班的月台，車窗一格一格亮著。',c:['橘車','雨天'],wall:['#A9B4DC','#F2C9A8'],edge:['#A6ACDA','#ECBEA0'],sun:[.80,.24,.57],sunC:[1.57,1,.69],sky:[.47,.44,.56]},
 {id:'ridge',time:'19:05',n:'稜線',p:200,sold:true,t:'天黑以前，山一座比一座淡。',c:['月夜'],wall:['#C9BEDC'],edge:['#C0BAED'],sun:[.72,.2,.68],sunC:[.78,.51,.48],sky:[.62,.58,.74]}
];

// ── 購物車與金額 ──
const KEY='shop-demo-cart';
const find=id=>GOODS.find(g=>g.id===id);
const parse=k=>{const [id,c,s]=k.split('|'),g=find(id);return g&&!g.sold&&g.c[c]&&SIZES[s]?{k,g,c:+c,s:+s,price:g.p+SIZES[s].add}:null};
function clean(raw){ // 存在瀏覽器的資料可能過期或被改過，只留有效的
  const out={};if(raw&&typeof raw==='object')for(const k in raw){const q=Math.floor(raw[k]);if(parse(k)&&q>0)out[k]=Math.min(q,MAX)}return out}
function total(cart,ship){const sub=Object.entries(cart).reduce((n,[k,q])=>n+parse(k).price*q,0),fee=!sub||sub>=FREE?0:SHIP[ship].fee;return{sub,fee,sum:sub+fee}}
let cart={},ship='store';
try{const s=JSON.parse(localStorage.getItem(KEY))||{};cart=clean(s.cart);if(Object.hasOwn(SHIP,s.ship))ship=s.ship}catch{}
const count=()=>Object.values(cart).reduce((a,b)=>a+b,0),items=()=>Object.keys(cart).map(parse);
function save(){try{localStorage.setItem(KEY,JSON.stringify({cart,ship}))}catch{}}
// 自我檢查：金額算錯時會在主控台報錯
console.assert(total({'sea|0|0':1},'store').sum===245,'運費');
console.assert(total({'grille|0|1':3},'home').sum===1090,'宅配未滿額');
console.assert(total({'plaid|0|0':5},'home').sum===1000,'滿額免運');
console.assert(Object.keys(clean({'sea|0|0':99,'x|0|0':1,'ridge|0|0':1,'sea|9|0':1,'sea|0|1':-2})).length===1,'清理');

// ── 小工具 ──
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement,main=$('#main'),stage=$('#stage'),cv=$('#line'),bag=$('.bag');
const still=matchMedia('(prefers-reduced-motion:reduce)'),clamp=(x,a,b)=>x<a?a:x>b?b:x;
const nt=n=>'NT$'+n.toLocaleString('en-US'),say=t=>$('#say').textContent=t;
const src=(kind,g,c=0,small='')=>`img/${kind}-${g.id}-${c}${small}.webp`;
const photo=(kind,g,c,sizes,alt='',eager)=>`<img src="${src(kind,g,c,'-s')}" srcset="${src(kind,g,c,'-s')} 620w,${src(kind,g,c)} 1000w" sizes="${sizes}" width="1000" height="1250" alt="${alt}" ${eager?'':'loading="lazy"'} decoding="async">`;
const label=i=>`${i.g.c[i.c]}・${SIZES[i.s].n} ${SIZES[i.s].cm} 公分`;
const stepper=(q,attr='')=>`<div class="qty" ${attr}><button type="button" data-d="-1" aria-label="少一條" ${q<=1?'disabled':''}>−</button><output>${q}</output><button type="button" data-d="1" aria-label="多一條" ${q>=MAX?'disabled':''}>＋</button></div>`;
const facts=`<dl class="facts"><div><dt>材質</dt><dd>純棉，四邊車縫</dd></div><div><dt>尺寸</dt><dd>${SIZES.map(s=>`${s.n} ${s.cm} × ${s.cm} 公分`).join('<br>')}</dd></div><div><dt>清洗</dt><dd>可以機洗，深色第一次請分開洗</dd></div><div><dt>運費</dt><dd>${Object.values(SHIP).map(s=>`${s.n} ${nt(s.fee)}`).join('<br>')}<br>滿 ${nt(FREE)} 免運</dd></div><div><dt>退換貨</dt><dd>收到後 7 天內可以退貨，請保持沒有用過</dd></div></dl>`;
const wall=c=>root.style.setProperty('--wall',c);
let shown=count();const badge=n=>{if(n!==undefined){$('#count').textContent=shown=n}};badge(shown);

// ── 曬衣繩 ──
const tint=h=>'#'+[1,3,5].map(i=>Math.round((parseInt(h.slice(i,i+2),16)+255)/2).toString(16).padStart(2,'0')).join('');
const pick={}; // 每一款最後看的是哪個配色
var L=null,cur=0,at='',seen=true,touched=false;
try{L=window.ClothLine&&ClothLine(cv,GOODS.map(g=>({time:g.time,tex:src('p',g),wall:g.wall[0],paint:tint(g.wall[0]),sun:[...g.sun],sunC:g.sunC,skyC:g.sky})),{peg:'img/peg.webp',leaf:'img/leaf.webp',onFrame:s=>{const i=clamp(Math.round(s),0,7);if(at==='home'&&i!==cur)turn(i)}})}catch(e){console.warn(e)}
const wallOf=i=>L?L.css(i):GOODS[i].edge[pick[GOODS[i].id]||0];
// 不支援 3D 的瀏覽器：同一個位置改放平鋪照
const poster=()=>{if(L)return;let i=$('img',stage);if(!i){i=new Image;i.alt='';stage.append(i)}i.src=src('a',GOODS[cur],pick[GOODS[cur].id]||0)};
const run=()=>{if(!L)return;const go=seen&&(at==='home'||at==='p')&&!still.matches;go?L.start():L.stop()};
const settle=n=>{if(L&&still.matches)L.step(n)}; // 減少動態時不連續播放，只畫出停下來的樣子
// 布、繩子、時間要放在畫面哪裡。手機和電腦、首頁和商品頁各一種
function look(sec=0){
  const W=stage.clientWidth,H=stage.clientHeight,ph=W<900;const pad=Math.max(32,Math.min(64,W*.036));let z,top,cx=W/2,wide=1,slots;
  if(at==='p'){
    if(ph){top=150;z=H-272}else{top=H*.13;z=Math.min(W*.41,H*.74,(W-2*pad-172-Math.max(400,W*.36))/.91);cx=Math.max(W*.325,pad+148+z*.41);wide=2*(W-cx)/W}
    slots=[-1.7,-.7,.7,1.7,0].map(k=>[cx+k*W*.2,-H*.5,W*.3]);
  }else if(ph){
    const h=Math.min(W*.335,190,innerHeight*.36),w=h*.64;top=58+h*.86;z=Math.max(170,Math.min(W*.66,(H-top-174)/.96));const y=top-h*.36;
    slots=[-1.72,-.72,.72,1.72,0].map(k=>[W/2+k*w,y,h]);
  }else{
    top=H*.14;z=Math.min(H*.65,W*.37);const h=Math.min(H*.6,((W-z)/2-pad-22)/1.24),w=h*.62,y=top+z*.5,c=z/2+22+h*.62;
    slots=[[W/2-c-w/2,y,h],[W/2-c+w/2,y,h],[W/2+c-w/2,y,h],[W/2+c+w/2,y,h]];
  }
  for(const [k,v] of [['rope',top],['cloth',z],['cx',cx]])root.style.setProperty('--'+k,v+'px');
  if(L){L.look({zoom:z,top,cx,wide,slots},still.matches?0:sec);if(!L.on)L.step(1)}
}
function turn(i){ // 換到第 i 個時間
  const back=i<cur;cur=i;const g=GOODS[i];wall(wallOf(i));poster();if(at!=='home')return;
  const n=$('.now');n.classList.remove('l','r');void n.offsetWidth;n.classList.add(back?'l':'r');
  $('.name',n).textContent=g.n;$('.name',n).href='#/p/'+g.id;$('.price',n).textContent=g.sold?'這一批賣完了':nt(g.p)+' 起';
  const b=$('#take');b.disabled=!!g.sold;b.textContent=g.sold?'已售完':'放進購物車';
  $$('.rail input')[i].checked=true;
}
function goTo(i){touched=true;if(L){if(still.matches){L.jump(i);turn(i);L.ready(i).then(()=>L.step(60))}else L.go(i)}else turn(i)}
function fly(i){ // 布自己摺起來，飛進購物車
  const end=()=>{badge(count());bag.classList.remove('hit');void bag.offsetWidth;bag.classList.add('hit')};
  if(!L||!L.on||L.st.fold)return end();
  const a=cv.getBoundingClientRect(),b=bag.getBoundingClientRect();if(a.bottom<a.height*.45)return end();
  L.foldTo(i,b.left+b.width/2-a.left,b.top+b.height/2-a.top,end);
}
function put(k,q){const had=cart[k]||0;cart[k]=Math.min(had+q,MAX);save();const n=cart[k]-had,msg=n===q?`已放進 ${n} 條`:`同一款最多 ${MAX} 條，這次放進 ${n} 條`;say(msg);return msg}

if(L){
  let d=null,px=0,py=0,pt=0;const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  cv.onpointerdown=e=>{if(e.button)return;touched=true;const [x,y]=pos(e);d={x,y,s:L.st.s,lx:x,lt:e.timeStamp,v:0,far:0,cloth:L.grab(x,y)};cv.setPointerCapture(e.pointerId);cv.classList.add('held');if(at==='home'){L.st.want=L.st.s;L.st.drag=true}};
  cv.onpointermove=e=>{const [x,y]=pos(e),dt=Math.max(1,e.timeStamp-pt)/1000;
    if(!d){if(e.pointerType==='mouse')L.hover(x,y,(x-px)/dt,(y-py)/dt);px=x;py=y;pt=e.timeStamp;return}
    d.far=Math.max(d.far,Math.hypot(x-d.x,y-d.y));L.pull(x,y);
    if(at==='home'){const u=L.st.gap*L.st.zoom;const s=d.s-(x-d.x)/u*.92;L.st.want=s<0?s*.35:s>7?7+(s-7)*.35:s;const t=Math.max(1,e.timeStamp-d.lt);d.v+=((x-d.lx)/t-d.v)*.35;d.lx=x;d.lt=e.timeStamp}};
  const up=e=>{if(!d)return;const o=d;d=null;L.drop();cv.classList.remove('held');
    if(at==='home'){L.st.drag=false;const u=L.st.gap*L.st.zoom;if(e.timeStamp-o.lt>90)o.v=0;const dx=o.lx-o.x,from=Math.round(o.s);L.st.vel=clamp(-o.v*1000/u,-7,7);L.go(from-(Math.abs(o.v)>.3?Math.sign(o.v):Math.abs(dx)>cv.clientWidth*.18?Math.sign(dx):0))}
    if(e.type==='pointerup'&&o.far<7&&o.cloth&&at==='home')location.hash='#/p/'+GOODS[cur].id};
  cv.onpointerup=cv.onpointercancel=up;
  // 手機切到別的程式太久，系統會收走畫布：先換成照片，拿回來再重開
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();L.stop();L=null;document.body.classList.add('flat');poster()});
  cv.addEventListener('webglcontextrestored',()=>location.reload());
}else document.body.classList.add('flat');
new IntersectionObserver(e=>{seen=e[0].isIntersecting;run()}).observe(stage);
new ResizeObserver(()=>{if(at==='home'||at==='p')look()}).observe(stage);
still.addEventListener('change',run);

// ── 首頁 ──
function home(){
  document.title='摺日手帕（示範網站）';
  const big=g=>g.id==='grille'||g.id==='leaf',tl=find('tile');
  main.innerHTML=`<section class="hero"><h1 tabindex="-1">把一天<br>摺進口袋</h1>
   <div class="now"><a class="name" href="#/"></a><p class="price"></p><button type="button" class="btn" id="take"></button></div>
   <fieldset class="rail"><legend class="sr">換一個時間</legend>${GOODS.map((g,i)=>`<label><input type="radio" name="t" value="${i}"><img src="${src('t',g)}" width="44" height="44" alt=""><span class="sr">${g.time} ${g.n}</span></label>`).join('')}</fieldset></section>
  <section class="head"><h2>全部八款</h2><p><span>從清晨 5:40 的海口，</span><span>排到晚上 7:05 的稜線。</span></p></section>
  <ul class="quilt">${GOODS.map(g=>`<li class="${big(g)?'xl ':''}q-${g.id}" style="--c:${g.edge[0]}"><a href="#/p/${g.id}">${photo('a',g,0,big(g)?'(min-width:900px) 50vw,100vw':'(min-width:900px) 25vw,50vw')}<div>${digits(g.time)}<h3>${g.n}</h3><p>${g.sold?'已售完':nt(g.p)+' 起'}</p></div></a></li>`).join('')}
   <li class="size"><div><h3>兩種尺寸</h3><p>小 ${SIZES[0].cm} 公分，摺兩次就能放進口袋。<br>大 ${SIZES[1].cm} 公分，加 ${nt(SIZES[1].add)}。</p></div><div class="scale" role="img" aria-label="小條和大條照實際比例畫在一起"><img src="${src('p',tl)}" width="430" height="430" alt="" loading="lazy" decoding="async"><img src="${src('p',tl)}" width="250" height="250" alt="" loading="lazy" decoding="async"><span>${SIZES[1].cm} 公分</span><span>${SIZES[0].cm} 公分</span></div></li></ul>
  <section class="uses"><div class="say"><h2>包便當<br>墊冰茶<br>塞口袋</h2><p>大條四個角拉起來，剛好在便當盒上面打一個結。</p></div>
   ${[['bento','紅格手帕鋪在桌上，放著木便當盒、筷子和橘子','(min-width:900px) 50vw,100vw'],['tea','藍黃手帕墊在一杯冰茶下面','(min-width:900px) 25vw,50vw'],['pocket','摺好的手帕從牛仔襯衫口袋露出一角','(min-width:900px) 25vw,50vw']].map(([k,a,z])=>`<img class="u-${k}" src="img/e-${k}-s.webp" srcset="img/e-${k}-s.webp 700w,img/e-${k}.webp 1200w" sizes="${z}" width="1200" height="1500" alt="${a}" loading="lazy" decoding="async">`).join('')}</section>
  <section class="cloth"><img src="${src('d',find('grille'))}" width="1000" height="1000" alt="手帕布邊的特寫，看得到棉布的織紋和車線" loading="lazy" decoding="async"><div><h2>純棉，<br>四邊車縫</h2>${facts}</div></section>`;
  const i=cur;cur=-1;turn(i);$('.now').classList.remove('l','r');
  $('#take').onclick=()=>{touched=true;const g=GOODS[cur];put([g.id,pick[g.id]||0,0].join('|'),1);fly(cur)};
  const rail=$('.rail');rail.onchange=e=>goTo(+e.target.value);
  rail.onpointermove=e=>{if(!(e.buttons&1))return;const r=rail.getBoundingClientRect(),i=clamp(Math.floor((e.clientX-r.left)/r.width*8),0,7);if(!$$('input',rail)[i].checked){$$('input',rail)[i].checked=true;goTo(i)}};
}

// ── 商品頁 ──
function product(g){
  document.title=g.n+'｜摺日手帕（示範網站）';
  const i=GOODS.indexOf(g),nx=GOODS[(i+1)%8],st={c:pick[g.id]||0,s:0,q:1};
  main.innerHTML=`<section class="prod"><a class="back" href="#/">← 全部花色</a><div class="info">
    <div class="ttl">${digits(g.time)}<h1 tabindex="-1">${g.n}</h1><p>${g.t}</p></div>
    <div id="f"><fieldset><legend>配色</legend><div class="opts dye">${g.c.map((c,k)=>`<label><input type="radio" name="c" value="${k}" ${k===st.c?'checked':''}><img src="${src('t',g,k)}" width="64" height="64" alt=""><span>${c}</span></label>`).join('')}</div></fieldset>
    <fieldset><legend>尺寸</legend><div class="opts cm">${SIZES.map((s,k)=>`<label><input type="radio" name="s" value="${k}" ${k?'':'checked'}><span><i style="--k:${s.cm}"></i>${s.n} ${s.cm} 公分</span></label>`).join('')}</div></fieldset>
    ${g.sold?'':`<fieldset><legend>數量</legend><div id="q">${stepper(1)}</div></fieldset>`}</div></div>
    <div class="bar"><p class="price" id="price"></p><button type="button" id="add" class="btn" ${g.sold?'disabled':''}>${g.sold?'已售完':'放進購物車'}</button><p id="added" hidden><b></b><a href="#/cart">看購物車</a></p></div></section>
   <section class="shots"></section>
   <section class="cloth only"><div><h2>細節</h2>${facts}</div></section>
   <a class="next" href="#/p/${nx.id}" style="--c:${nx.edge[0]}"><div><span>下一條</span>${digits(nx.time)}<b>${nx.n}</b></div>${photo('a',nx,0,'(min-width:900px) 50vw,100vw')}</a>`;
  const price=()=>$('#price').textContent=nt((g.p+SIZES[st.s].add)*st.q);
  const dye=first=>{pick[g.id]=st.c;const w=g.wall[st.c];
    if(L){L.color(i,w,tint(w),first);if(!first||st.c)L.swap(i,src('p',g,st.c));L.preload(src('p',g,st.c)).then(()=>settle(60))}
    wall(wallOf(i));poster();
    $('.shots').style.setProperty('--c',g.edge[st.c]);
    $('.shots').innerHTML=photo('a',g,st.c,'(min-width:900px) 50vw,100vw',`${g.n}手帕，${g.c[st.c]}，攤平的樣子`)+`<img src="${src('d',g,st.c)}" width="1000" height="1000" alt="布邊和織紋的特寫" loading="lazy" decoding="async"><div><img src="${src('c',g,st.c)}" width="840" height="630" alt="摺好的樣子" loading="lazy" decoding="async"></div>`};
  price();dye(true);
  $('#f').onchange=e=>{st[e.target.name]=+e.target.value;$('#added').hidden=true;price();if(e.target.name==='c')dye()};
  const q=$('#q');if(q)q.onclick=e=>{const b=e.target.closest('button');if(b){st.q+=+b.dataset.d;q.innerHTML=stepper(st.q);price();(q.querySelector(`[data-d="${b.dataset.d}"]:enabled`)||$('button:enabled',q)).focus()}};
  $('#add').onclick=()=>{$('#added b').textContent=put([g.id,st.c,st.s].join('|'),st.q);$('#added').hidden=false;fly(i)};
}

// ── 購物車、確認頁 ──
const steps=n=>`<ol class="steps">${['購物車','確認內容','付款'].map((t,i)=>`<li ${i===n?'aria-current="step"':''}>${i+1} ${t}</li>`).join('')}</ol>`;
const pile=()=>{const a=items().slice(-6);return`<div class="pile" aria-hidden="true" style="--n:${a.length}">${a.map((x,i)=>`<img src="${src('c',x.g,x.c)}" width="840" height="630" alt="" style="--i:${i}">`).join('')}</div>`};
const sums=t=>`<p class="l"><span>商品小計</span><span>${nt(t.sub)}</span></p><p class="l"><span>運費（${SHIP[ship].n}）</span><span>${t.fee?nt(t.fee):'免運'}</span></p><p class="l total"><span>合計</span><span id="sum">${nt(t.sum)}</span></p>`;
const tone=()=>{const a=items(),x=a[a.length-1];wall(x?x.g.edge[x.c]:'#EEBD9A')};
const empty=()=>`<section class="page none"><h1 tabindex="-1">購物車是空的</h1><p>八條手帕都還在曬衣繩上。</p><a class="btn" href="#/">去挑手帕</a></section>`;

function cartPage(){
  document.title='購物車｜摺日手帕（示範網站）';tone();
  const a=items();if(!a.length)return main.innerHTML=empty();
  const t=total(cart,ship),left=FREE-t.sub;
  main.innerHTML=`<section class="page">${steps(0)}<h1 tabindex="-1">購物車</h1><div class="cols"><ul class="rows">${a.map(i=>`<li data-k="${i.k}"><a href="#/p/${i.g.id}" tabindex="-1" aria-hidden="true" style="--c:${i.g.edge[i.c]}"><img src="${src('c',i.g,i.c,'-s')}" alt="" width="280" height="210"></a><div class="what"><h2>${i.g.n}</h2><p>${label(i)}</p></div><b class="cost">${nt(i.price*cart[i.k])}</b><div class="ctl">${stepper(cart[i.k],`role="group" aria-label="${i.g.n}數量"`)}<button type="button" class="del" aria-label="刪除${i.g.n}">刪除</button></div></li>`).join('')}</ul>
  <div class="sum">${pile()}<p class="free">${left>0?`再買 <b>${nt(left)}</b> 就免運`:'<b>已經免運</b>'}</p><div class="thread" aria-hidden="true"><i style="--p:${Math.min(1,t.sub/FREE)}"></i></div>
  <fieldset><legend>怎麼收貨</legend><div class="opts ship">${Object.entries(SHIP).map(([k,s])=>`<label><input type="radio" name="ship" value="${k}" ${k===ship?'checked':''}><span>${s.n}<em>${left>0?nt(s.fee):'免運'}</em></span></label>`).join('')}</div></fieldset>
  ${sums(t)}<a class="btn" href="#/check">下一步，確認內容</a></div></div></section>`;
  main.onclick=e=>{const b=e.target.closest('.rows button');if(!b)return;const k=b.closest('li').dataset.k;
    if(b.dataset.d)cart[k]=clamp(cart[k]+ +b.dataset.d,1,MAX);else delete cart[k];
    save();badge(count());cartPage();say(count()?`合計 ${nt(total(cart,ship).sum)}`:'購物車是空的');
    const row=$$('.rows li').find(x=>x.dataset.k===k);
    (row?row.querySelector(`[data-d="${b.dataset.d}"]:enabled`)||$('.qty button:enabled',row):$('h1',main)).focus({preventScroll:true})};
  main.onchange=e=>{if(e.target.name==='ship'){ship=e.target.value;save();cartPage();$(`[value=${ship}]`,main).focus({preventScroll:true})}};
}

function check(){
  document.title='確認內容｜摺日手帕（示範網站）';tone();
  const a=items();if(!a.length)return main.innerHTML=empty();
  main.innerHTML=`<section class="page">${steps(1)}<h1 tabindex="-1">付款前再看一次</h1><div class="cols"><div class="look">
  <section><h2>共 ${count()} 條</h2><ul class="lines">${a.map(i=>`<li><img src="${src('t',i.g,i.c)}" alt="" width="56" height="56"><p><b>${i.g.n}</b> × ${cart[i.k]}<br>${label(i)}</p><b>${nt(i.price*cart[i.k])}</b></li>`).join('')}</ul><a class="back" href="#/cart">改數量或刪除</a></section>
  <section><h2>${SHIP[ship].n}</h2><p>${ship==='store'?'正式網站會在這裡選取貨門市。':'正式網站會在這裡填收件地址。'}示範不收集姓名、電話和地址。</p></section>
  <section><h2>退換貨</h2><p>收到後 7 天內可以退貨，請保持沒有用過、包裝完整。</p></section></div>
  <div class="sum">${pile()}${sums(total(cart,ship))}<label class="agree"><input type="checkbox" id="ok" aria-describedby="err"><span>內容和退換貨說明都看過了</span></label><p class="err" id="err" role="alert"></p><button type="button" id="pay" class="btn">前往付款（示範）</button><p>按下去不會扣款，也不會成立訂單。</p></div></div></section>`;
  $('#ok').onchange=()=>$('#err').textContent='';
  $('#pay').onclick=()=>{if(!$('#ok').checked){$('#err').textContent='請先勾選上面這一格';$('#ok').focus();return}$('#end').showModal()};
}

// ── 換頁 ──
let listY=0;
function route(first){
  const was=at,high=scrollY<stage.clientHeight*.6;if(was==='home')listY=scrollY;
  main.onclick=main.onchange=null;say('');
  const p=location.hash.split('/'),g=p[1]==='p'&&find(p[2]);
  at=g?'p':p[1]==='cart'||p[1]==='check'?p[1]:'home';document.body.dataset.at=at;
  const i=g?GOODS.indexOf(g):cur,near=first!==true&&high&&(was==='home'||was==='p');
  if(g&&i!==cur){if(L){if(near&&Math.abs(i-L.st.s)<1.6&&!still.matches)L.go(i);else{L.jump(i);L.ready(i).then(()=>{if(!still.matches)L.unfurl(i)})}}cur=i}
  ({p:()=>product(g),cart:cartPage,check,home})[at]();
  if(at==='home'||at==='p'){look(near?.9:0);if(L)L.ready(cur).then(()=>settle(200))}
  run();
  main.classList.remove('in');void main.offsetWidth;main.classList.add('in');
  if(first!==true){scrollTo(0,at==='home'?listY:0);$('h1',main).focus({preventScroll:true})}
}
$('#end button').onclick=()=>$('#end').close();
$('.logo').innerHTML=`摺${digits('日')}手帕`;$('.logo').onclick=()=>{listY=0;scrollTo(0,0)};
// 有些預覽視窗不認 # 連結，統一由這裡換頁
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();location.hash=a.getAttribute('href')}});
onhashchange=route;route(true);
// 第一次進來：布從繩子上抖開，再往旁邊滑一點點，讓人知道可以左右拉
if(L)L.ready(cur).then(()=>{cv.classList.add('on');if(at!=='home'&&at!=='p')return;wall(wallOf(cur));if(still.matches)return L.step(200);L.unfurl(cur);
  setTimeout(()=>{if(touched||at!=='home'||scrollY>80)return;L.st.target=.17;setTimeout(()=>{if(!touched)L.go(0)},620)},2100)});
if(L)GOODS.forEach((g,i)=>setTimeout(()=>L&&L.preload(src('p',g)),1200+i*160));
