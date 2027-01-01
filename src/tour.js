/* ---------- デモと練習 ----------
   デモは本物のボタンと図面を疑似マウスで操作する。各ステップは単独で再生でき、始まりの状態を控えて「戻る」に使う。 */
const Tour=(()=>{
 const cur=$('cur'),ring=$('ring'),stage=$('stage'),bar=$('tour');
 let run=0,fast=false,paused=false,idx=0,steps=null,kind='',snaps=[],back=0,pos={x:innerWidth/2,y:innerHeight/2},timer=0,shots=null;
 let speed=1,voice=false;try{const o=JSON.parse(localStorage.getItem('arukeru.tour'))||{};speed=[.75,1,1.5,2].includes(o.speed)?o.speed:1;voice=!!o.voice}catch(e){}
 const keep=()=>{try{localStorage.setItem('arukeru.tour',JSON.stringify({speed,voice,seen:1}))}catch(e){}};
 const slim=()=>matchMedia('(max-width:859px)').matches,txt=t=>typeof t==='function'?t():t;
 const STOP={},chk=id=>{if(id!==run)throw STOP};
 const frame=()=>new Promise(r=>requestAnimationFrame(r));
 async function frames(n){const id=run;while(n--)await frame();chk(id)}
 /* 速さ・一時停止・早送りを反映して進む */
 async function anim(ms,f){const id=run;let t=0,p=performance.now();while(t<ms&&!fast){await frame();chk(id);const n=performance.now();if(!paused)t+=Math.min(n-p,100)*speed;p=n;f?.(Math.min(t/ms,1))}chk(id);f?.(1)}
 const wait=ms=>anim(ms);
 const put=()=>cur.style.transform=`translate(${pos.x-4}px,${pos.y-3}px)`;
 async function go(x,y,ms){const a={...pos},d=Math.hypot(x-a.x,y-a.y);await anim(ms||clamp(d*1.3,250,800),k=>{k=k<.5?2*k*k:1-(2-2*k)**2/2;pos={x:a.x+(x-a.x)*k,y:a.y+(y-a.y)*k};put()})}
 const mid=el=>{el.scrollIntoView({block:'nearest',inline:'nearest'});const r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
 async function click(el){if(!el)throw Error('デモの操作先が見つかりません');await go(...mid(el));cur.classList.add('dn');await wait(160);cur.classList.remove('dn');el.click();await wait(260)}
 const client=(x,y)=>{const r=c2.getBoundingClientRect();return[r.left+sx(x),r.top+sy(y)]};
 const fire=(t,x,y)=>c2.dispatchEvent(new PointerEvent(t,{pointerId:99,button:0,clientX:x,clientY:y,bubbles:true}));
 async function tap(x,y){await go(...client(x,y));cur.classList.add('dn');fire('pointerdown',pos.x,pos.y);await wait(130);fire('pointerup',pos.x,pos.y);cur.classList.remove('dn');await wait(260)}
 async function pull(x1,y1,x2,y2,ms=900){await go(...client(x1,y1));const a={...pos},b=client(x2,y2);cur.classList.add('dn');fire('pointerdown',a.x,a.y);await wait(150);await anim(ms,k=>{pos={x:a.x+(b[0]-a.x)*k,y:a.y+(b[1]-a.y)*k};put();fire('pointermove',pos.x,pos.y)});await wait(200);fire('pointerup',pos.x,pos.y);cur.classList.remove('dn');await wait(260)}
 async function set(el,v){await go(...mid(el));if(el.tagName==='INPUT'&&el.type!=='color'){v=String(v);for(let i=1;i<=v.length;i++){el.value=v.slice(0,i);await wait(90)}}el.value=v;await wait(200);el.dispatchEvent(new Event('change',{bubbles:true}));await wait(300)}
 const tool=k=>click($('tools').querySelector(`[data-k=${k}]`));
 const insp=t=>[...$('insp').querySelectorAll('button')].find(b=>b.textContent===t);
 async function place(k,x,y){await tool('item');await click($('pal').querySelector(`[data-k=${k}]`));await tap(x,y)}
 /* 図面を決まった範囲に合わせる。下は設定欄のぶん空ける */
 async function frameOn(x,y,w,d){await frames(2);const p=34,q=Math.min(150,H2*.33);V.s=Math.min((W2-p*2)/w,(H2-p-46-q)/d);V.x=x-(W2/V.s-w)/2;V.y=y-46/V.s;draw();await frames(1)}
 const sunTo=async(a,b,ms)=>{await anim(ms,k=>{$('sun').value=a+(b-a)*k;light()})};
 async function spin(ms,ang=1.1){tab('view');await frames(3);fit3();const o=cam.position.clone().sub(orb.target),h=Math.hypot(o.x,o.z),s=Math.atan2(o.x,o.z);await anim(ms,k=>{const a=s+ang*k;cam.position.set(orb.target.x+Math.sin(a)*h,o.y,orb.target.z+Math.cos(a)*h);orb.update();dirty=true})}
 async function stand(x,y,r,p=0){if(!walking)startWalk();else tab('view');me={x:x/1000,z:y/1000,yaw:rad(r),pit:p};await frames(2);draw()}
 async function walk(P,v=1500){for(const[x,y]of P){const a={x:me.x,z:me.z,w:me.yaw},bx=x/1000,bz=y/1000,d=Math.hypot(bx-a.x,bz-a.z),t=Math.atan2(bx-a.x,a.z-bz);let dw=(t-a.w)%(2*Math.PI);if(dw>Math.PI)dw-=2*Math.PI;if(dw<-Math.PI)dw+=2*Math.PI;
  await anim(Math.abs(dw)*650,k=>{me.yaw=a.w+dw*k;draw()});await anim(d*1e6/v,k=>{me.x=a.x+(bx-a.x)*k;me.z=a.z+(bz-a.z)*k;draw()})}}
 const turn=(deg,ms)=>{const a=me.yaw;return anim(ms,k=>{me.yaw=a+rad(deg)*k;draw()})};
 /* 読み上げ。終わるまで次へ進まない */
 function say(t){if(!voice||!self.speechSynthesis)return Promise.resolve();return new Promise(r=>{try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/3D/g,'スリーディー'));u.lang='ja-JP';u.rate=clamp(speed*1.05,.7,2);const v=speechSynthesis.getVoices().find(v=>v.lang.replace('_','-')==='ja-JP');if(v)u.voice=v;u.onend=u.onerror=r;setTimeout(r,t.length*330/speed+2500);speechSynthesis.speak(u)}catch(e){r()}})}
 const hush=()=>{try{speechSynthesis.cancel()}catch(e){}};

 /* 写真のかわりに、アプリの立体から部屋の絵を作る */
 const VIEW=[['入口から',650,2300,163,-.16],['窓側から',700,6050,24,-.2],['ユニットバス',1480,1820,42,-.42]];
 function truth(){const s=samples()[1];for(const i of s.items)if(i.type==='bed')i.w=1200;return s}
 function shoot(){if(shots)return shots;if(!gl)return shots=VIEW.map(v=>[v[0],'']);const S0=S,cam0=[cam.position.clone(),cam.rotation.clone(),cam.aspect,cam.fov,cam.near,cam.far],w0=walking,m0=me;S=truth();walking=true;me={x:1,z:3,yaw:0,pit:0};build();gl.setPixelRatio(1);gl.setSize(640,480,false);
  shots=VIEW.map(([n,x,y,r,p])=>{cam.position.set(x/1000,1.5,y/1000);cam.rotation.set(p,-rad(r),0);cam.fov=72;cam.aspect=4/3;cam.near=.05;cam.updateProjectionMatrix();lamp.position.copy(cam.position);gl.render(scene,cam);return[n,c3.toDataURL('image/jpeg',.85)]});
  S=S0;walking=w0;me=m0;cam.position.copy(cam0[0]);cam.rotation.copy(cam0[1]);[,,cam.aspect,cam.fov,cam.near,cam.far]=cam0;cam.updateProjectionMatrix();gl.setPixelRatio(Math.min(devicePixelRatio||1,2));gl.setSize(W3,H3,false);build();return shots}
 const figs=()=>'<div class="ph">'+shoot().map(([n,u])=>`<figure><img src="${u}" alt="${n}見た部屋"><figcaption>${n}</figcaption></figure>`).join('')+'</div>';
 const REPLY=()=>{const s=samples()[1];s.name='ホテルの部屋';return clean(s)};
 const board=h=>{stage.innerHTML=h;stage.hidden=false;stage.scrollTop=0};
 const pin=i=>{$('pin')?.remove();if(i==null)return;const d=document.createElement('div');d.id='pin';const[n,u]=shoot()[i];d.innerHTML=`<img src="${u}" alt="">元の写真：${n}`;$('view').append(d)};
 /* なぞる元になる図面の絵 */
 function planImage(){const c=document.createElement('canvas');c.width=1000;c.height=760;const q=c.getContext('2d');q.fillStyle='#fffdf6';q.fillRect(0,0,1000,760);q.strokeStyle='#333';q.lineWidth=12;q.strokeRect(150,130,500,400);q.strokeRect(650,130,250,400);q.fillStyle='#fffdf6';q.fillRect(642,370,16,90);q.fillRect(300,522,200,16);q.lineWidth=3;q.strokeRect(300,526,200,8);
  q.fillStyle='#333';q.font='30px sans-serif';q.textAlign='center';q.fillText('洋室',400,330);q.fillText('書斎',775,330);q.lineWidth=2;q.beginPath();q.moveTo(150,80);q.lineTo(650,80);for(const x of[150,650]){q.moveTo(x,62);q.lineTo(x,98)}q.stroke();q.fillText('5,000',400,66);return new Promise(r=>c.toBlob(r,'image/png'))}
 const ix=x=>S.under.x+x/1000*S.under.w,iy=y=>S.under.y+y/760*S.under.d;

 const HOUSE=[
  [()=>'何もない図面から、小さな家を作ります。'+(slim()?'図面と立体は、下のタブで切り替えます。':'左が図面、右が立体です。'),async()=>{await frameOn(0,0,9000,5400);await wait(600)}],
  ['「部屋」を選んで、図面の上をドラッグ。壁と床と天井がまとめてできます。',async()=>{await frameOn(0,0,9000,5400);await tool('room');await pull(0,0,5400,3600,1300)}],
  ['選んだ部屋の名前や寸法、床の種類は、下の欄で変えられます。',async()=>{await frameOn(0,0,9000,5400);await tap(1000,800);await set($('f-name'),'LDK');await wait(300)}],
  ['隣にもう1部屋。辺をくっつけると、間の壁は1枚にまとまります。',async()=>{await frameOn(0,0,9000,5400);await tool('room');await pull(5400,0,9000,3600,1100);await set($('f-name'),'寝室');await set($('f-floor'),'dark')}],
  ['玄関と洗面所も足して、間取りの完成です。',async()=>{await frameOn(0,0,9000,5400);await tool('room');await pull(0,3600,2700,5400,700);await set($('f-name'),'玄関');await tool('room');await pull(2700,3600,5400,5400,700);await set($('f-name'),'洗面所');await set($('f-floor'),'white')}],
  ['「ドア」を選んで壁をタップ。通れる穴が開きます。',async()=>{await frameOn(0,0,9000,5400);for(const[x,y]of[[1350,5400],[2700,4500],[5400,3000]]){await tool('door');await tap(x,y)}await tool('open');await tap(1350,3600)}],
  ['窓も同じ。床まである掃き出し窓も選べます。',async()=>{await frameOn(0,0,9000,5400);await tool('full');await tap(1300,0);await tool('window');await tap(7200,0);await tool('window');await tap(9000,1800)}],
  ['「置く」から家具を選んで、図面に置きます。',async()=>{await frameOn(0,0,9000,5400);await place('kitchen',4050,400);await place('table',4000,1900);await place('bed',7800,1080)}],
  ['向きは、赤い丸をドラッグするか「90°回す」で変えます。',async()=>{await frameOn(0,0,9000,5400);await place('tv',320,1900);const o=S.items.at(-1),q=o.d/2+22/V.s;await pull(o.x,o.y+q,o.x+q+500,o.y,800);await place('sofa',2050,1900);await click(insp('90°回す'))}],
  ['立体は、回して眺められます。日差しのつまみで、朝から夕方まで光の入り方も変わります。',async()=>{await spin(4200);await go(...mid($('sun')));await sunTo(13,7,1300);await sunTo(7,17.5,2600);await sunTo(17.5,13,900)}],
  ['「中を歩く」を押すと、自分の目線で家に入れます。',async()=>{tab('view');await frames(3);await click($('bWalk'));await stand(1350,5050,0);await wait(500);await walk([[1350,3200],[2900,3050]]);await turn(-75,1100)}],
  [()=>slim()?'このまま寝室へ。外から見ていた部屋の広さを、中から確かめられます。':'このまま寝室へ。図面の赤い印が、いまいる場所です。',async()=>{await stand(2900,3050,0);await walk([[5400,3050],[6150,2750]]);await turn(-45,900);await wait(700)},()=>stand(2900,3050,0)]
 ];
 const PHOTO=[
  ['泊まった部屋を、写真から立体にします。入口、窓側、水回りの3枚があれば始められます。',async()=>{board(figs()+'<p>写真のかわりに、アプリで描いた絵を使っています</p>');await wait(2200)}],
  ['「写真から作る」を開いて、AIへの依頼文をコピーします。',async()=>{await click($('bPhoto'));await wait(400);await click($('bPrompt'));await wait(700)}],
  ['写真と依頼文をAIのチャットに送ると、間取りのデータが返ってきます。',async()=>{board('<div class="chat"><div class="me"><div class="ph">'+shoot().map(v=>`<img src="${v[1]}" alt="">`).join('')+'</div>添付した写真の場所を、歩ける3D空間にします。写っているものから間取りを推定し…</div><div class="ai">写真から推定した間取りデータです。<pre></pre></div><p style="margin:0">AIとのやりとりの再現です</p></div>');await wait(900);const p=stage.querySelector('pre'),t=REPLY();await anim(3200,k=>{p.textContent=t.slice(0,R(t.length*k));p.scrollTop=1e6});await wait(600)}],
  ['返ってきたデータを貼って読み込むと、部屋が立体になります。',async()=>{await click($('bPhoto'));const a=$('aiIn'),t=REPLY();await go(...mid(a));await anim(700,k=>{a.value=t.slice(0,R(t.length*k))});await wait(400);await click($('bAi'));await frames(3);await spin(3000,.8)}],
  ['写真と同じ場所に立って見比べます。ベッドが、写真より少し大きいようです。',async()=>{const v=VIEW[0];tab('view');await frames(2);await stand(v[1],v[2],v[3],v[4]);pin(0);await wait(3000)}],
  ['写真からの寸法は推定です。実際に測った幅、1200ミリに直します。',async()=>{await frameOn(0,2600,3300,2600);const b=S.items.find(i=>i.type==='bed');await tap(b.x,b.y+150);await set($('f-w'),1200);await wait(700)}],
  ['これで写真とそろいました。窓側からも見比べます。',async()=>{const v=VIEW[0];tab('view');await frames(2);await stand(v[1],v[2],v[3],v[4]);pin(0);await wait(2200);const w=VIEW[1];await stand(w[1],w[2],w[3]-25,w[4]);pin(1);await turn(25,1500);await wait(1600)}]
 ];
 const TRACE=[
  ['チラシやフロア図の画像があれば、上からなぞって作れます。まず画像を下に敷きます。',async()=>{await click($('bPhoto'));await go(...mid($('bImg')));await wait(500);const b=await planImage();await useImg(new File([b],'plan.png',{type:'image/png'}));await frames(2);await wait(600)}],
  ['長さが分かる2点の間をドラッグして、実際の長さを入れると縮尺が合います。',async()=>{setTool('scale');await frames(2);fit();await frames(2);await pull(ix(150),iy(80),ix(650),iy(80),1000);await set($('lenV'),5000);await click($('bLen'));await frames(2)}],
  ['あとは「部屋」で、線の上をなぞるだけです。',async()=>{await frames(2);fit();await frames(2);await tool('room');await pull(ix(150),iy(130),ix(650),iy(530),1100);await set($('f-name'),'洋室');await tool('room');await pull(ix(650),iy(130),ix(900),iy(530),900);await set($('f-name'),'書斎')}],
  ['ドアと窓も、図面の位置に合わせて置きます。',async()=>{await frames(2);fit();await frames(2);await tool('door');await tap(ix(650),iy(415));await tool('full');await tap(ix(400),iy(530));await place('desk',ix(775),iy(190))}],
  ['画像だった図面が、歩ける部屋になりました。船内図やフロアマップでも同じように作れます。',async()=>{await spin(2600,.8);await stand(ix(400),iy(480),0);await walk([[ix(430),iy(415)],[ix(760),iy(415)]]);await turn(-90,1000);await wait(500)}]
 ];
 const pc=()=>!matchMedia('(pointer:coarse)').matches,padB=k=>$('pad').querySelector(`[data-k=${k}]`);
 /* 操作ボタン（スマホでは左下の丸）を押している様子を見せながら動く */
 async function press(k,f){if(pc()){await go(...mid(padB(k)));cur.classList.add('dn');show=k;await f();show=null}else{const q=mid(st),d={arrowup:[0,-36],arrowdown:[0,36]}[k]||[0,0];await go(...q);cur.classList.add('dn');kn.style.transform=`translate(${d[0]}px,${d[1]}px)`;pos={x:q[0]+d[0],y:q[1]+d[1]};put();await f();kn.style.transform=''}cur.classList.remove('dn');await wait(250)}
 async function swipe(deg,ms){const r=c3.getBoundingClientRect(),x=r.left+r.width*(deg>0?.72:.3),y=r.top+r.height*.45,w=r.width*.42*(deg>0?-1:1),a=me.yaw;await go(x,y);cur.classList.add('dn');await wait(200);await anim(ms,k=>{k=k*k*(3-2*k);pos={x:x+w*k,y};put();me.yaw=a+rad(deg)*k;draw()});cur.classList.remove('dn');await wait(300)}
 const WALK=[
  ['「ここに立つ」を選んで、図面の立ちたい場所をタップします。',async()=>{await frames(2);fit();await frames(2);await tool('stand');await tap(4095,6500);await wait(900)}],
  [()=>pc()?'歩くのは、キーボードの上下の矢印キーか、左下のボタン。押している間だけ進みます。':'歩くのは、左下の丸。進みたい方へ倒している間だけ進みます。',async()=>{await stand(4095,6500,0);await press('arrowup',()=>walk([[4095,3450]],1400));await press('arrowdown',()=>anim(900,k=>{me.z=3.45+.7*k;draw()}))},()=>stand(4095,6500,0)],
  [()=>(pc()?'向きを変えるには、立体の画面を':'向きを変えるには、画面を')+'横にドラッグします。上下に動かすと、見上げたり見下ろしたりできます。',async()=>{await stand(4095,3450,0);await swipe(-80,1700);await swipe(80,1500);const r=c3.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.4;await go(x,y);cur.classList.add('dn');await anim(1500,k=>{const q=Math.sin(k*Math.PI);pos={x,y:y+r.height*.2*q};put();me.pit=.45*q});cur.classList.remove('dn')},()=>stand(4095,3450,0)],
  [()=>pc()?'左右の矢印キーでも回れます。矢印キーだけで、どこへでも行けます。':'曲がりたい方を向いてから、また丸で進みます。',async()=>{await stand(4095,3450,0);if(pc()){await press('arrowleft',()=>turn(-90,1400))}else await swipe(-90,1500);await press('arrowup',()=>walk([[2900,3450]],1400))},()=>stand(4095,3450,0)],
  ['行きたい所の床をタップしても、そこまで歩きます。',async()=>{const r=c3.getBoundingClientRect(),q=new THREE.Vector3(2.95,0,3.75);await frames(2);q.project(cam);await go(r.left+(q.x+1)/2*r.width,r.top+(1-q.y)/2*r.height);cur.classList.add('dn');await wait(200);cur.classList.remove('dn');const a={...me};await anim(1100,k=>{me.x=a.x+(2.95-a.x)*k;me.z=a.z+(3.75-a.z)*k;draw()});await wait(500)},()=>stand(4095,3450,-75,-.35)],
  ['図面をタップしたままドラッグすると、立つ場所と向く方向を一度に決められます。',async()=>{await frames(2);fit();await frames(2);await tool('stand');await pull(6300,3050,7900,1500,1100);await wait(1500)}],
  ['速さは、走る、車も選べます。目線の高さは、子どもにも変えられます。',async()=>{await stand(6300,3050,45);const e=$('eye');await set(e,'1');await wait(1300);await set(e,'1.55');await go(...mid($('spd')));await wait(900)},()=>stand(6300,3050,45)],
  ['戻るときは「歩くのをやめる」。'+'部屋の外から見る画面に戻ります。',async()=>{await stand(6300,3050,45);await wait(300);await click($('bWalk'));await wait(1200)},()=>stand(6300,3050,45)]
 ];
 const DEMO={house:['デモで作った家',HOUSE],photo:['デモで作ったホテルの部屋',PHOTO],trace:['図面からなぞった部屋',TRACE],walk:['歩き方の練習用の家',WALK,()=>samples()[0]]};
 const T$=k=>()=>$('tools').querySelector(`[data-k=${k}]`);
 const TRY=[
  ['道具の「部屋」を押してください。',()=>tool_()==='room',T$('room')],
  ['図面の上をドラッグして、部屋を1つ描いてください。大きさは自由です。',()=>S.rooms.length>0,()=>tool_()==='room'?null:T$('room')(),{x:500,y:500,w:5000,d:3600,t:'このあたりをドラッグ'}],
  ['「ドア」を押してから、壁をタップしてください。',()=>S.openings.some(o=>o.type==='door'),()=>tool_()==='door'?null:T$('door')()],
  ['次は「窓」。ドアとは別の壁に付けてみましょう。',()=>S.openings.some(o=>o.type==='window'),()=>tool_()==='window'?null:T$('window')()],
  ['「置く」を押して好きな家具を選び、部屋の中をタップしてください。',()=>S.items.length>0,()=>$('dPal').open||tool_()==='item'?null:T$('item')()],
  ['できました。「中を歩く」を押してください。',()=>walking,()=>document.querySelector('main').dataset.tab==='plan'&&$('tabs').offsetParent?$('tabs').children[1]:$('bWalk')],
  [matchMedia('(pointer:coarse)').matches?'画面を横になぞって、向きを変えてみてください。':'立体の画面を横にドラッグして、向きを変えてみてください。←→キーでも変わります。',()=>{if(!walking)return false;home??=[me.x,me.z,me.yaw];return Math.abs(me.yaw-home[2])>.6},()=>null],
  [matchMedia('(pointer:coarse)').matches?'左下の丸を上に倒して、少し歩いてみてください。':'矢印キーの上か、左下の「前へ」で少し歩いてみてください。床をクリックしても進みます。',()=>{if(!walking)return false;home??=[me.x,me.z];return Math.hypot(me.x-home[0],me.z-home[1])>1.2},()=>null]
 ];
 let home=null;const tool_=()=>$('tools').querySelector('[aria-pressed=true]')?.dataset.k;

 /* ---- 案内バー ---- */
 const size=()=>document.body.style.setProperty('--tour',(bar.hidden?0:bar.offsetHeight)+'px');
 const ob=new ResizeObserver(size);ob.observe(bar);
 function card(text,btns,n=0,of=0){bar.hidden=false;bar.replaceChildren();if(of){const b=document.createElement('div');b.className='bar';b.innerHTML=Array.from({length:of},(_,i)=>`<i class="${i<=n?'on':''}"></i>`).join('');bar.append(b)}const p=document.createElement('p');p.textContent=text;p.setAttribute('aria-live','polite');const c=document.createElement('div');c.className='ctl';c.append(...btns);bar.append(p,c);size()}
 const B=(t,f,c='',l)=>{const b=document.createElement('button');b.textContent=t;b.className=c;b.onclick=f;if(l)b.setAttribute('aria-label',l);return b};
 function controls(){const sp=document.createElement('select');sp.id='tourSpeed';sp.setAttribute('aria-label','デモの速さ');for(const v of[.75,1,1.5,2])sp.add(new Option(v+'倍速',v));sp.value=speed;sp.onchange=()=>{speed=+sp.value;keep()};
  const pl=B(paused?'再生':'一時停止',pause,'main');pl.id='tourPlay';const o=[B('戻る',prev),pl,B('次へ',next),sp];if(self.speechSynthesis){const v=B('声',()=>{voice=!voice;v.setAttribute('aria-pressed',voice);keep();voice?say(txt(steps[idx][0])):hush()});v.setAttribute('aria-pressed',voice);v.setAttribute('aria-label','読み上げ');o.push(v)}o.push(B('終了',()=>end(false)));return o}
 function pause(){paused=!paused;const b=$('tourPlay');if(b)b.textContent=paused?'再生':'一時停止';try{paused?speechSynthesis.pause():speechSynthesis.resume()}catch(e){}}
 const unpause=()=>{if(paused)pause()};
 function next(){unpause();hush();fast=true}
 function prev(){unpause();play(Math.max(0,idx-1))}
 function tidy(){for(const d of document.querySelectorAll('dialog[open]'))d.close();stage.hidden=true;pin();stopWalk();P.clear();drag=null;ghost=null;guide=null;cur.classList.remove('dn');$('aiIn').value='';$('sun').value=13;$('eye').value='1.55';show=null;kn.style.transform='';sel=null;setTool('select');inspect();tab('plan')}
 async function play(from){
  const id=++run;hush();
  try{for(idx=from;idx<steps.length;idx++){
    fast=false;tidy();
    if(snaps[idx]!==undefined){S=JSON.parse(snaps[idx]);DB.list[DB.cur]=S}else snaps[idx]=JSON.stringify(S);last=JSON.stringify(S);undo=[];redo=[];refresh();await steps[idx][2]?.();
    const[t0_,f]=steps[idx],t=txt(t0_);card(t,controls(),idx,steps.length);await frames(3);
    const spoken=say(t);await wait(700);let read=wait(Math.max(600,t.length*95-700));await Promise.all([f(),read]);await Promise.race([spoken,(async()=>{while(!fast&&id===run)await frame()})()]);chk(id);await wait(650)}
   done()
  }catch(e){if(e===STOP||id!==run)return;console.error(e);tidy();card('デモが途中で止まりました：'+(e.message||e),[B('終了',()=>end(false),'main')])}}
 function done(){$('shield').hidden=true;cur.hidden=true;pin();stopWalk();
  card(kind==='walk'?'歩き方は以上です。どの空間でも同じ操作で歩けます。':'これで完成です。この空間を残して、続きを編集することもできます。',[kind==='walk'?B('自分で歩いてみる',()=>{end(true);startWalk()},'main'):B('残して編集する',()=>end(true),'main'),B('もう一度',()=>start(kind)),...(kind==='house'?[B('自分でやってみる',()=>{end(false);practice()})]:[]),B('消して戻る',()=>end(false))])}
 function start(k){
  if(demo)end(false);if(kind==='try')quit();$('dDemo').close();document.activeElement?.blur();save();back=DB.cur;kind=k;steps=DEMO[k][1];snaps=[];paused=false;demo=true;keep();
  const s0=DEMO[k][2]?.()||blank('');s0.name=DEMO[k][0];DB.list.push(s0);open(DB.list.length-1);document.body.classList.add('touring');$('shield').hidden=false;cur.hidden=false;pos={x:innerWidth/2,y:innerHeight/2};put();play(0)}
 function end(stay){
  if(!demo)return;run++;hush();tidy();demo=false;kind='';document.body.classList.remove('touring');$('shield').hidden=true;cur.hidden=true;bar.hidden=true;size();
  if(stay){if(S.under&&pic[S.under.id])try{localStorage.setItem(KI+S.under.id,pic[S.under.id].src)}catch(e){}save();listSpaces();refresh()}
  else{DB.list.splice(DB.cur,1);DB.cur=clamp(back,0,DB.list.length-1);S=DB.list[DB.cur];open(DB.cur)}}
 /* ---- 自分でやってみる ---- */
 function practice(){
  if(demo)end(false);$('dDemo').close();keep();kind='try';home=null;add(blank('はじめての部屋'));tab('plan');setTool('select');V={x:0,y:0,s:1};V.s=Math.min(W2/6200,H2/5400);V.x=3000-W2/V.s/2;V.y=0;draw();let n=-1;
  const go_=()=>{n++;home=null;if(n>=TRY.length){ring.hidden=true;guide=null;clearInterval(timer);card('これで基本は全部です。部屋を増やしたり、トンネルを掘ったり、自由にどうぞ。',[B('続ける',quit,'main'),B('家のデモを見る',()=>start('house'))],n,TRY.length);say(bar.querySelector('p').textContent);return}
   guide=TRY[n][3]||null;card(TRY[n][0],[B('とばす',go_),B('練習を終える',quit)],n,TRY.length);say(TRY[n][0]);draw()};
  clearInterval(timer);timer=setInterval(()=>{const s=TRY[n];if(!s)return;if(s[1]()){go_();return}const el=document.querySelector('dialog[open]')?null:s[2]();ring.hidden=!el;if(el){if(el.closest('#tools')&&el.dataset.seen!==String(n)){el.dataset.seen=n;el.scrollIntoView({inline:'center',block:'nearest'})}const r=el.getBoundingClientRect();Object.assign(ring.style,{left:r.left-4+'px',top:r.top-4+'px',width:r.width+8+'px',height:r.height+8+'px'})}},150);go_()}
 function quit(){clearInterval(timer);hush();kind='';ring.hidden=true;guide=null;bar.hidden=true;size();draw()}
 function pick(k){k==='try'?practice():DEMO[k]&&start(k)}
 $('dDemo').querySelector('.pick').onclick=e=>{const b=e.target.closest('button');if(b)pick(b.dataset.d)};
 $('bDemo').onclick=()=>{if(kind==='try')quit();$('dDemo').showModal()};
 $('shield').onclick=pause;
 return{start:pick,end,get at(){return{idx,demo,kind,paused}},
  key(e){if(!demo)return false;if(/SELECT|BUTTON/.test(e.target.tagName)&&e.key!=='Escape')return true;const k=e.key;if(k==='ArrowRight')next();else if(k==='ArrowLeft')prev();else if(k===' ')pause();else if(k==='Escape')end(false);else return true;e.preventDefault();return true},
  boot(){const h=location.hash.match(/^#demo-(house|photo|trace|walk|try)$/);if(h)return setTimeout(()=>pick(h[1]),400);let seen=false;try{seen=!!localStorage.getItem('arukeru.tour')}catch(e){}
   if(!seen){kind='hello';card('はじめての方へ。何もない図面から家ができるまでを、約1分半のデモで見られます。',[B('デモを見る',()=>{kind='';start('house')},'main'),B('自分でやってみる',()=>{kind='';practice()}),B('閉じる',()=>{keep();quit()})])}}};
})();
