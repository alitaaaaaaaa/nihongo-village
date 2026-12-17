const $=s=>document.querySelector(s), main=$('#main'), modal=$('#modal'), body=$('#dialogBody');
const fresh={done:[],known:[],intro:false,sound:true,skills:{},reviews:{},chapters:[],cursors:{},practice:{},rounds:0,best:0,kanaSlow:true};
let state={...fresh},page='map',audio=null,run=null,script='平假名',group=0,kr='all',roman=true,bookMode='已收集',search='',toastTimer;
try{state={...fresh,...JSON.parse(localStorage.getItem('nihongo-village-v1')||'{}')}}catch{}
if(!state.expanded){
 for(let id=0;id<areas.length;id++){
  let offset=0;
  while(offset<3 && state.known.includes(id*3+offset))offset++;
  if(offset)state.cursors[id+'-0']=offset;
 }
 state.expanded=true;save();
}
function save(){try{localStorage.setItem('nihongo-village-v1',JSON.stringify(state))}catch{notice('此浏览器暂时只能保留本次游戏进度')}}
function notice(s){const t=$('#toast');t.textContent=s;t.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.style.display='none',2500)}
function stopAudio(){if(audio){audio.pause();audio=null}}
function speak(s,teaching=false){
 stopAudio();
 const folder=teaching?'kana-audio/':'audio/';
 const clip=new Audio(folder+encodeURIComponent(s)+'.m4a');
 audio=clip;
 clip.play().catch(()=>{if(audio===clip)notice('音频未能播放，请再点一次')});
}
function chime(){if(!state.sound)return;try{const c=new AudioContext();const g=c.createGain(),o=c.createOscillator();o.type='square';o.frequency.setValueAtTime(523,c.currentTime);o.frequency.setValueAtTime(784,c.currentTime+.07);g.gain.setValueAtTime(.025,c.currentTime);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.16);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.17);o.onended=()=>c.close()}catch{}}
const ic=t=>'<canvas class="icon" data-icon="'+t+'" aria-hidden="true"></canvas>';
function paint(){document.querySelectorAll('[data-icon]').forEach(c=>drawSprite(c,c.dataset.icon))}
function show(title,html){stopAudio();$('#dialogTitle').textContent=title;body.innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0;paint()}
function close(){modal.close()}
function nextArea(){return areas.findIndex((_,i)=>nextChapter(i)>=0)}
function go(p){page=p;stopAudio();document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.nav===p);b.setAttribute('aria-current',b.dataset.nav===p?'page':'false')});$('#sound').setAttribute('aria-pressed',state.sound);if(p==='map')map();if(p==='kana')kana();if(p==='book')book();paint()}
function heading(en,title,side=''){return '<div class="titleline"><div><div class="eyebrow">'+en+'</div><h1>'+title+'</h1></div>'+side+'</div>'}
function map(){
 const needsIntro=!state.intro && state.known.length===0;
 const next=nextArea(),done=state.chapters.length,quest=needsIntro?'初来乍到':next<0?'村庄巡游':chapterTitles[next][nextChapter(next)];
 main.innerHTML=heading('WORLD MAP','村庄地图','<span class="weather"><i>☀</i>　春日 · 晴</span>')+
 '<div class="layout"><section><div class="frame"><div class="paneltop"><span>✿　小镇全景</span><span class="en">SAKURA TOWN　<span class="dots">▪ ▪ ▪</span></span></div><div class="mapfield"><canvas class="village" aria-label="樱花、木桥和六栋学习建筑组成的像素村庄"></canvas>'+
 areas.map((a,i)=>'<button class="pin" data-area="'+i+'" style="left:'+([20,50,80][i%3])+'%;top:'+(i<3?41:81)+'%"><span>'+String(i+1).padStart(2,'0')+'</span>'+a[0]+(state.done.includes(i)?' ✓':'')+'</button>').join('')+
 '</div><div class="mapfoot"><span>✥　点击地点，开始探索</span><b>6 个地点</b></div></div><div class="frame guide"><div class="portrait">'+ic('cat')+'</div><div><div class="name">向导 · 麦麦</div><p>'+(done===24?'所有委托都完成啦！来参加村庄巡游，每轮到六个地点各做一道题。':'欢迎来到新手村，旅人！点一点地图上的建筑，和我一起收集日语单词吧。')+'</p></div></div></section>'+
 '<aside class="aside"><div class="frame card passport"><h2>'+ic('bag')+' 冒险手账</h2><div class="between"><b>已完成委托</b><span class="mono">'+done+' / 24</span></div><div class="meter"><span style="width:'+done/24*100+'%"></span></div></div>'+
 '<div class="frame card quest"><h2>'+ic('scroll')+' 当前委托</h2><h3>'+quest+'</h3><p>'+(needsIntro?'跟随麦麦，读懂进村后的第一句话。':next<0?'六站混合挑战，每轮换题，试着超过自己的纪录。':areas[next][2])+'</p><button class="primary" id="quest">'+(needsIntro?'领取入村委托':next<0?'开始巡游':'进入委托')+'</button></div>'+
 '<div class="frame card stamps"><h2>'+ic('star')+' 冒险印章</h2><div class="stampbar">'+areas.map((a,i)=>'<span title="'+a[0]+' · '+(state.done.includes(i)?'已获得':'待收集')+'" class="stamp '+(state.done.includes(i)?'on':'')+'">'+a[3]+'</span>').join('')+'</div></div></aside></div>'+
 '<h2 class="quickhead">旅人背包</h2><div class="quickgrid">'+[['book','假名手册','查五十音，听标准读音','kana'],['bag','我的词册','已收集 '+state.known.length+' / '+words.length+' 个词','book'],['scroll','入村指南','认识日语的基本组成','intro'],['flag','村庄巡游','六站混合挑战 · 已完成 '+state.rounds+' 轮','roam']].map(([i,t,s,p])=>'<button class="frame quick" data-quick="'+p+'">'+ic(i)+'<span><strong>'+t+'</strong><small>'+s+'</small></span></button>').join('')+'</div>';
 drawVillage($('.village'));$('#quest').onclick=()=>needsIntro?intro():next<0?roam():brief(next,nextChapter(next))
}
const introNotes=['「パン」是面包，用片假名书写。片假名常用来记录外来语。','「を」用平假名书写，在这里是助词，标记“吃”的对象，读 o。','「食べます」是“吃”的礼貌说法。汉字「食」与后面的平假名合成一个动词。'];
function intro(selected=0){
 show('入村指南','<div class="eyebrow">FIRST LETTER</div><h2 class="dialoghead">麦麦的第一封信</h2><p class="bodycopy">「吃面包」用日语怎么说？点词块，看看一句话里藏着几种文字。</p><div class="sentence">'+['パン','を','食べます。'].map((s,i)=>'<button data-part="'+i+'" class="'+(i===selected?'selected':'')+'">'+s+'</button>').join('')+'</div><p class="bodycopy">'+introNotes[selected]+'</p><p class="minor" style="margin-top:14px">罗马字用拉丁字母标注读音。这句话读作 pan o tabemasu。假名记录声音，汉字常提示词义，助词和词尾帮助表达语法关系。</p><div class="actions"><button class="listen" data-audio="パンを食べます。">▷ 听整句</button><button class="primary" id="arrive">去假名商店街</button></div>');
 $('#arrive').onclick=()=>{state.intro=true;save();go('map');area(0)}
}
function row(i){let w=words[i];return '<div class="lessonwords"><b>'+w[0]+'</b><span class="minor">'+w[1]+' · '+w[2]+' · '+w[3]+'</span><button class="listen" data-audio="'+w[1]+'" aria-label="听'+w[0]+'的读音">▷ 听音</button></div>'}
const chapterHints = [
 ['认出面包店里的平假名和片假名。','先看物品名的写法，再盖住词卡回想意思。','动物名有不同的写法。今天练习词卡上展示的这一种。','注意长音符号「ー」和小字「ュ」。'],
 ['一拍像一次均匀的轻敲。「ん」独占一拍。','小「っ」表示短暂停顿，也要给它留出一拍。','把长元音延长一拍。外来语里常用「ー」标出长音。','「きゃ」「しゅ」「ちょ」等拗音组合占一拍，小字不另外打拍。'],
 ['从标牌的整体读音记汉字。','星期几用「曜日（ようび）」。一起读出星期前面的汉字。','读方向时留意「口」在东口、西口等词中读「ぐち」。','向别人介绍自己的家人时，常用父、母、兄、姉等称呼。'],
 ['按照清单上的意思，找到对应商品。','认一认菜摊上的食材，帮店主摆好价签。','根据客人需要的衣物，选出相应商品。','新家缺少什么？把购物清单翻译成日语。'],
 ['助词「を」标记动作的对象，动词通常在句末。','「に」可标记时间，「で」可标记动作发生的场所。','「の」连接名词。「います」用于人和动物，「あります」常用于物品。','留意句尾，ました表示过去，ません表示否定。'],
 ['根据麦麦的提示，在日常场景选出合适的表达。','从入座到结账，练习向店员提出具体请求。','把问路、指路和乘车时的意思传达给对方。','出门、回家、拜访各有常用的问候语。']
];
function chapterKey(id,chapter){return id+'-'+chapter}
function completed(id,chapter){return state.chapters.includes(chapterKey(id,chapter))}
function nextChapter(id){return districts[id].chapters.findIndex((_,n)=>!completed(id,n))}
function area(id){
 run=null;
 const entries=districts[id].chapters.map((ch,n)=>{
  const key=chapterKey(id,n),count=state.cursors[key]||0;
  const label=completed(id,n)?'已完成 · 重玩':count?'继续 · '+count+'/'+ch.ids.length:'开始委托';
  return '<button class="choice chapter" data-chapter="'+n+'"><span><small>委托 '+(n+1)+'</small><strong>'+ch.title+'</strong></span><span>'+label+'</span></button>';
 }).join('');
 show(areas[id][0],'<div class="eyebrow">'+areas[id][1]+'</div><h2 class="dialoghead">'+areas[id][0]+'</h2><p class="minor">4 份委托 · 32 个词与表达 · 进度逐题保存</p>'+entries);
 body.querySelectorAll('[data-chapter]').forEach(b=>b.onclick=()=>brief(id,Number(b.dataset.chapter)));
}
function brief(id,chapter){
 const ch=districts[id].chapters[chapter],key=chapterKey(id,chapter);
 const offset=completed(id,chapter)?0:(state.cursors[key]||0);
 show(areas[id][0],'<div class="eyebrow">委托 '+(chapter+1)+' / 4</div><h2 class="dialoghead">'+ch.title+'</h2><p class="bodycopy">'+chapterHints[id][chapter]+'</p><div class="actions"><button class="primary" id="start">'+(offset?'从第 '+(offset+1)+' 题继续':'开始 · '+ch.ids.length+' 题')+'</button><button class="secondary" data-area="'+id+'">委托目录</button></div>'+ch.ids.map(row).join(''));
 $('#start').onclick=()=>{run={id,chapter,n:offset};question()};
}
function wordChoices(id,field,pool){
 const correct=words[id][field],others=Array.from(new Set(pool.filter(k=>k!==id).map(k=>words[k][field]))).filter(s=>s!==correct);
 return shuffle([correct,...shuffle(others).slice(0,3)]);
}
function morae(reading){
 const beats=[];
 for(const char of reading){
  if(beats.length && 'ゃゅょぁぃぅぇぉ'.includes(char))beats[beats.length-1]+=char;
  else beats.push(char);
 }
 return beats;
}
function task(id,chapter,n){
 const district=districts[id],ids=district.chapters[chapter].ids,word=ids[n],w=words[word];
 if(chapter===0 && n<3)return lessons[id].steps[n];
 if(id===1){const beats=morae(w[1]);return ['听词，按一次节拍垫表示一拍。',w[0],[],beats.length,beats.join('・')+'，共 '+beats.length+' 拍。','tap']}
 if(id===4)return ['按意思拼好日语句子。',w[3],district.tiles[word],0,w[0]+'。','build'];
 const field=id===2?1:id===0 && n%2===0?3:0;
 const choices=wordChoices(word,field,ids);
 const prompt=id===2?'给汉字标牌配上读音。':id===5?'你想表达下面的意思，该怎么说？':field===3?'读标签，选出它的意思。':'按清单挑出对应的日文标签。';
 return [prompt,field===0?w[3]:w[0],choices,choices.indexOf(w[field]),w[0]+'（'+w[1]+'） · '+w[3]];
}
function shuffle(arr){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function record(i,skill){if(!state.known.includes(i))state.known.push(i);state.skills[i]=Array.from(new Set([...(state.skills[i]||[]),skill]));save()}
function question(){
 let {id,chapter,n}=run,ch=districts[id].chapters[chapter],word=ch.ids[n],q=task(id,chapter,n),type=q[5],w=words[word],taps=0,tokens=[],answered=false;
 const audioButton=(id===1||id===0||id===3&&n===2)?'<button class="listen" data-audio="'+w[1]+'">▷ 听发音</button>':'';
 show(areas[id][0],'<div class="eyebrow">委托进度　'+(n+1)+' / '+ch.ids.length+'</div><h2 class="dialoghead">'+q[0]+'</h2><div class="focusword">'+q[1]+'</div>'+audioButton+'<div id="controls"></div><button class="listen clue-toggle" id="hint">看提示</button><div id="feedback" class="feedback" role="status"></div>');
 const c=$('#controls'),f=$('#feedback');
 const hint=$('#hint');
 function showClue(){
  hint.hidden=true;
  f.innerHTML=contextClue(word,false);
 }
 hint.onclick=showClue;
 function finish(ok){
  if(answered)return;
  if(!ok){showClue();return}
  hint.hidden=true;
  answered=true;chime();
  const key=chapterKey(id,chapter),last=n+1===ch.ids.length;
  if(!completed(id,chapter)){
   if(last){state.chapters.push(key);delete state.cursors[key];if(!state.done.includes(id))state.done.push(id)}
   else state.cursors[key]=n+1;
  }
  record(word,type==='build'||id===5?'使用':id===1?'节拍':'认读');
  c.querySelectorAll('button').forEach(b=>b.disabled=true);
  f.innerHTML=contextClue(word,true)+(id===1?'<small>'+q[4]+'</small>':'')+'<div class="actions"><button class="listen" data-audio="'+w[1]+'">▷ 听词卡</button><button class="primary" id="next">'+(last?'完成委托':'下一题')+'</button></div>';
  $('#next').onclick=()=>{if(!last){run.n++;question()}else{go('map');reward(id,chapter)}};
 }
 if(type==='tap'){c.innerHTML='<div class="actions"><button class="key" id="tap">♪　拍一下</button><button class="secondary" id="undo">重来</button><button class="primary" id="check">确认拍数</button></div><p class="feedback" id="beats">已打 0 拍</p>';$('#tap').onclick=()=>{$('#beats').textContent='已打 '+(++taps)+' 拍';chime()};$('#undo').onclick=()=>{taps=0;$('#beats').textContent='已打 0 拍'};$('#check').onclick=()=>finish(taps===q[3])}
 else if(type==='build'){let cards=shuffle(q[2]);if(cards.join('')===q[2].join(''))cards.reverse();c.innerHTML='<div class="focusword" id="assembly"></div><div class="tiles">'+cards.map(t=>'<button class="key">'+t+'</button>').join('')+'</div><div class="actions"><button class="secondary" id="undo">重排</button><button class="primary" id="check">交给店长</button></div>';c.querySelectorAll('.key').forEach(b=>b.onclick=()=>{tokens.push(b.textContent);b.disabled=true;$('#assembly').textContent=tokens.join('')});$('#undo').onclick=()=>{tokens=[];$('#assembly').textContent='';c.querySelectorAll('.key').forEach(b=>b.disabled=false)};$('#check').onclick=()=>finish(tokens.join('')===q[2].join(''))}
 else{c.innerHTML=q[2].map((t,k)=>'<button class="choice" data-k="'+k+'">'+t+'</button>').join('');c.querySelectorAll('button').forEach(b=>b.onclick=()=>{const ok=Number(b.dataset.k)===q[3];b.classList.add(ok?'good':'bad');b.disabled=true;finish(ok)})}
}
function reward(id,chapter){
 const ch=districts[id].chapters[chapter],next=nextChapter(id);
 show('委托完成','<h2 class="dialoghead">'+ch.title+' · 完成</h2><p class="bodycopy">8 张词卡已收进词册。'+areas[id][0]+'已完成 '+districts[id].chapters.filter((_,n)=>completed(id,n)).length+' / 4 份委托。</p><div class="actions"><button class="primary" id="onward">'+(next<0?'去村庄巡游':'下一份委托')+'</button><button class="secondary" data-return>回到地图</button></div>'+ch.ids.map(row).join(''));
 $('#onward').onclick=()=>next<0?roam():brief(id,next);
}
function krows(){return [kanaRows,voiced,glides][group].map(([s,r])=>Array.from(s).map((h,i)=>[h,r.split(' ')[i]]))}
function ktext(h){return script==='平假名'?h:kata(h)}
function kana(){
 const rows=krows(),shown=rows.flatMap((r,i)=>kr==='all'||i===Number(kr)?r:[]),cols=group===2?3:5;
 main.innerHTML=heading('KANA HANDBOOK','假名手册')+'<section class="frame pad"><div class="between"><h2 class="shorttitle">'+ic('book')+' 五十音图与扩展音</h2><button class="primary" id="quiz">练习本页</button></div><p class="minor">点选假名即可跟读。慢速跟读会完整示范两遍，中间留出停顿。清音表里的空格表示该位置没有现代常用假名。</p><div class="tabs">'+['平假名','片假名'].map(s=>'<button class="tab '+(s===script?'active':'')+'" data-script="'+s+'">'+s+'</button>').join('')+'</div><div class="tabs">'+['清音','浊音・半浊音','拗音'].map((s,i)=>'<button class="tab '+(i===group?'active':'')+'" data-group="'+i+'">'+s+'</button>').join('')+'</div><div class="actions"><label>范围 <select id="scope"><option value="all">全部行</option>'+rows.map((r,i)=>'<option value="'+i+'" '+(kr===String(i)?'selected':'')+'>'+ktext(r[0][0])+' 行</option>').join('')+'</select></label><label><input type="checkbox" id="slow" '+(state.kanaSlow?'checked':'')+'> 慢速跟读</label><label><input type="checkbox" id="roman" '+(roman?'checked':'')+'> 显示罗马字</label></div><div class="chart" style="grid-template-columns:repeat('+cols+',1fr)">'+shown.map(([h,r])=>h==='　'?'<span></span>':'<button class="kanaCell" data-audio="'+h+'"><strong>'+ktext(h)+'</strong>'+(roman?'<small>'+r+'</small>':'')+'</button>').join('')+'</div></section>';
 $('#slow').onchange=e=>{state.kanaSlow=e.target.checked;stopAudio();save()};$('#scope').onchange=e=>{kr=e.target.value;go('kana')};$('#roman').onchange=e=>{roman=e.target.checked;go('kana')};$('#quiz').onclick=()=>{const pool=shown.filter(x=>x[0]!=='　');kanaQuiz(shuffle(pool).slice(0,5),0,rows.flat().filter(x=>x[0]!=='　'))}
}
function kanaQuiz(list,n,pool){if(n===list.length){show('练习完成','<h2 class="dialoghead">本轮假名全部认出！</h2><p>共完成 '+n+' 个假名。可以换一行继续练习。</p><div class="actions"><button class="primary" data-return>返回手册</button></div>');return}const [h,r]=list[n],alts=shuffle(pool.filter(x=>x[1]!==r)).map(x=>x[0]).slice(0,2);show('假名练习','<div class="eyebrow">练习 '+(n+1)+' / '+list.length+'</div><h2 class="dialoghead">哪个假名读作 '+r+'？</h2><button class="listen" data-audio="'+h+'">▷ 听读音</button>'+shuffle([h,...alts]).map(s=>'<button class="choice" data-h="'+s+'">'+ktext(s)+'</button>').join('')+'<p class="feedback" role="status"></p>');body.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{if(b.dataset.h!==h){b.disabled=true;b.classList.add('bad');body.querySelector('.feedback').textContent='再听一次，试试另一张卡。';return}chime();body.querySelectorAll('.choice').forEach(x=>x.disabled=true);b.classList.add('good');body.querySelector('.feedback').innerHTML='<button class="primary" id="knext">'+(n===list.length-1?'完成练习':'下一题')+'</button>';$('#knext').onclick=()=>kanaQuiz(list,n+1,pool)})}
function book(){main.innerHTML=heading('WORD COLLECTION','我的词册','<span class="counttag">'+state.known.length+' / '+words.length+' 词</span>')+'<div class="frame pad"><div class="between"><h2 class="shorttitle">'+ic('bag')+' 随身单词卡</h2><button class="primary" id="review">开始复习</button></div><div class="tabs">'+['已收集','全部词条'].map(s=>'<button data-mode="'+s+'" class="tab '+(s===bookMode?'active':'')+'">'+s+'</button>').join('')+'</div><div class="actions"><input id="search" aria-label="查找单词" placeholder="查日文、中文或罗马字"></div><div class="wordgrid" id="wordlist"></div></div>';$('#search').value=search;$('#search').oninput=e=>{search=e.target.value;wordlist()};$('#review').onclick=review;wordlist()}
function wordlist(){let entries=words.map((w,i)=>[w,i]).filter(([w,i])=>(bookMode==='全部词条'||state.known.includes(i))&&w.some(x=>x.toLowerCase().includes(search.trim().toLowerCase())));$('#wordlist').innerHTML=entries.map(([w,i])=>'<article class="frame card"><span class="reading">'+w[1]+' · '+w[2]+'</span><h3>'+w[0]+'</h3><p>'+w[3]+'</p><p class="minor">'+(state.known.includes(i)?'已练习 · '+(state.skills[i]||[]).join('、'):'尚待收集')+'</p><button class="listen" data-audio="'+w[1]+'">▷ 听读音</button></article>').join('')||'<div><p class="bodycopy">'+(search?'没有找到这个词。':'词册还是空的。完成地图委托，收下第一张词卡！')+'</p><button class="secondary" data-nav="map">去村庄地图</button></div>'}
function review(){
 if(!state.known.length){show('词册复习','<h2 class="dialoghead">先收集第一张词卡</h2><p>完成一道地图委托题，就能回来复习。</p><div class="actions"><button class="primary" id="first">去面包店</button></div>');$('#first').onclick=()=>area(0);return}
 const list=shuffle(state.known).sort((a,b)=>(state.reviews[a]||0)-(state.reviews[b]||0)).slice(0,5);
 function card(n){if(n===list.length){show('复习完成','<h2 class="dialoghead">今天又熟悉了 '+n+' 个词！</h2><div class="actions"><button class="primary" data-route="book">回到词册</button></div>');return}
 let i=list[n],w=words[i],heard=false;show('听音复习','<div class="eyebrow">词卡 '+(n+1)+' / '+list.length+'</div><h2 class="dialoghead">听词，选出它的意思</h2><button id="hear" class="listen">▷ 播放日语</button><button id="reveal" class="listen">显示词形</button><span id="clue"></span>'+shuffle([w,...shuffle(words.filter(x=>x!==w)).slice(0,2)]).map(x=>'<button class="choice">'+x[3]+'</button>').join('')+'<p class="feedback" role="status"></p>');$('#hear').onclick=()=>{heard=true;speak(w[1])};$('#reveal').onclick=()=>{$('#clue').textContent='　'+w[0]+'（'+w[1]+'）'};body.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{b.disabled=true;if(b.textContent!==w[3]){b.classList.add('bad');body.querySelector('.feedback').innerHTML=contextClue(i,false);return}body.querySelectorAll('.choice').forEach(x=>x.disabled=true);b.classList.add('good');state.reviews[i]=Date.now();record(i,heard&&!$('#clue').textContent?'听辨':'认读');chime();body.querySelector('.feedback').innerHTML=contextClue(i,true)+'<div class="actions"><button class="primary" id="rnext">继续</button></div>';$('#rnext').onclick=()=>card(n+1)})}card(0)
}
function roam(){
 // Offer six different locations every round. Earlier mistakes get another turn.
 const ids=shuffle(districts.map(d=>{
  const priority=i=>(state.practice[i]?.missed?-1:state.practice[i]?.when||0);
  return shuffle(d.ids).sort((a,b)=>priority(a)-priority(b))[0];
 }));
 let score=0;
 function ask(n){
  if(n===ids.length){
   state.rounds++;state.best=Math.max(state.best,score);save();go('map');
   show('巡游结算','<h2 class="dialoghead">完成第 '+state.rounds+' 轮村庄巡游</h2><p class="bodycopy">本轮首答正确 '+score+' / 6，最佳 '+state.best+' / 6。下一轮会优先抽到刚才答错或较少练过的词。</p><div class="actions"><button class="primary" id="again">再巡游一轮</button><button class="secondary" data-return>回到地图</button></div>');
   $('#again').onclick=roam;return;
  }
  const id=ids[n],w=words[id],mode=(state.rounds+n)%3,field=mode===1?0:3;
  const choices=wordChoices(id,field,districts.find(d=>d.ids.includes(id)).ids);
  let missed=false;
  show('村庄巡游','<div class="eyebrow">第 '+(state.rounds+1)+' 轮 · '+(n+1)+' / 6</div><h2 class="dialoghead">'+['读日文，选意思','看释义，找日文','听读音，选意思'][mode]+'</h2><div class="focusword">'+(mode===2?'<button class="listen" data-audio="'+w[1]+'">▷ 听日语</button>':w[mode===1?3:0])+'</div>'+choices.map(s=>'<button class="choice">'+s+'</button>').join('')+'<p class="feedback" role="status"></p>');
  body.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{
   b.disabled=true;
   const feedback=body.querySelector('.feedback');
   if(b.textContent!==w[field]){missed=true;b.classList.add('bad');feedback.innerHTML=contextClue(id,false);return}
   if(!missed)score++;
   b.classList.add('good');body.querySelectorAll('.choice').forEach(x=>x.disabled=true);
   state.practice[id]={when:Date.now(),missed};record(id,mode===2?'听辨':'认读');chime();
   feedback.innerHTML=contextClue(id,true)+'<div class="actions"><button class="listen" data-audio="'+w[1]+'">▷ 跟读</button><button class="primary" id="tourNext">'+(n===5?'查看结果':'下一站')+'</button></div>';
   $('#tourNext').onclick=()=>ask(n+1);
  });
 }
 ask(0);
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.nav){go(d.nav);window.scrollTo(0,0)}else if(d.quick){if(d.quick==='intro')intro();else if(d.quick==='roam')roam();else{go(d.quick);window.scrollTo(0,0)}}else if(d.area!==undefined)area(Number(d.area));else if(d.part!==undefined)intro(Number(d.part));else if(d.audio)speak(d.audio,page==='kana' && state.kanaSlow);else if(d.script){script=d.script;go('kana')}else if(d.group!==undefined){group=Number(d.group);kr='all';go('kana')}else if(d.mode){bookMode=d.mode;go('book')}else if(d.return!==undefined)close();else if(d.route){close();go(d.route)}});
$('#sound').onclick=()=>{state.sound=!state.sound;save();$('#sound').setAttribute('aria-pressed',state.sound);if(state.sound)chime();notice('游戏音效已'+(state.sound?'开启':'关闭'))};$('#close').onclick=close;modal.addEventListener('close',()=>{stopAudio();go(page)});go('map');
