/* Original hand-drawn pixel scenery. All drawing units are map pixels. */
(() => {
  const ink='#594244', wood='#976442', timber='#bb8756', grass='#b4d984';
  function brush(c) {
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)};
    const poly=(points,col)=>{ // Rasterize each row for crisp, stepped silhouettes.
      const ys=points.map(p=>p[1]);
      for(let y=Math.min(...ys);y<Math.max(...ys);y++){
        const hits=[];
        points.forEach(([x,a],i)=>{
          const [u,b]=points[(i+1)%points.length];
          if((a<=y+.5 && b>y+.5)||(b<=y+.5 && a>y+.5))hits.push(x+(u-x)*(y+.5-a)/(b-a));
        });
        hits.sort((a,b)=>a-b);
        for(let i=0;i<hits.length;i+=2)rect(Math.round(hits[i]),y,Math.round(hits[i+1])-Math.round(hits[i]),1,col);
      }
    };
    function blob(x,y,w,h,col) {
      rect(x+4,y,w-8,h,col);rect(x+2,y+2,w-4,h-4,col);rect(x,y+4,w,h-8,col);
    }
    return {rect,poly,blob};
  }
  function drawVillage(canvas) {
    canvas.width=600;canvas.height=260;
    const c=canvas.getContext('2d'), {rect:r,poly:p,blob:b}=brush(c);
    let seed=793;
    const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor((seed/4294967296)*n)};
    const clrs=['#82b774','#9ecb77','#c9e394','#c3df8b'];
    function tuft(x,y,col){r(x,y,2,2,col);r(x+3,y-2,2,3,col);r(x+6,y-1,1,2,col)}
    r(0,0,600,260,grass);
    for(let i=0;i<1200;i++)tuft(rand(600),rand(260),clrs[rand(4)]);
    function path(points,width) {
      for(const [w,col] of [[width+4,'#9cb977'],[width+2,'#d2b981'],[width,'#edcf95'],[width-4,'#f1d7a4']]){
        for(let i=1;i<points.length;i++){
          const [x,y]=points[i-1], [u,v]=points[i], steps=Math.max(Math.abs(u-x),Math.abs(v-y));
          for(let k=0;k<=steps;k+=2)b(Math.round((x+(u-x)*k/steps-w/2)/2)*2,Math.round((y+(v-y)*k/steps-w/2)/2)*2,w,w,col);
        }
      }
    }
    path([[-20,122],[80,122],[146,128],[209,117],[298,119],[356,124],[419,124],[480,115],[540,125],[620,110]],18);
    for(const x of [120,300,480]){
      path([[x,75],[x,98],[x+7,120],[x-8,149],[x-8,192],[x,218]],12);
    }
    path([[120,201],[116,218],[142,229],[212,223],[260,234],[300,224],[338,230]],12);
    function riverX(y){return Math.round((386+8*Math.sin(y/26)+9*Math.sin(y/69))/2)*2}
    for(let y=0;y<260;y+=2){
      const x=riverX(y),w=30+Math.round(6*Math.sin(y/20));
      r(x-5,y,w+11,2,'#91ba72');r(x-3,y,w+7,2,'#cdbd80');r(x-2,y,w+4,2,'#a98962');
      r(x,y,w,2,'#67b9b4');r(x+3,y,w-6,2,'#83cec6');r(x+4,y,2,2,'#ade1cf');
      if(rand(3)===0)r(x+7+rand(12),y,2+rand(7),1,'#c7e9d6');
    }
    function fence(x,y,n){
      r(x,y+3,n*8,2,'#9f835c');r(x,y+2,n*8,1,'#edd39e');r(x,y+7,n*8,2,'#a7855a');r(x,y+6,n*8,1,'#edc799');
      for(let i=0;i<=n;i++){r(x+i*8,y,3,10,'#a78258');r(x+i*8,y,2,8,'#ead2a6');r(x+i*8+1,y-1,1,1,'#f5dfa9')}
    }
    for(const [x,y,n] of [[6,96,6],[157,91,5],[240,83,2],[329,84,4],[515,84,6],[23,183,5],[328,190,4],[517,183,6],[148,233,4]])fence(x,y,n);
    function bridge(x,y,w){
      r(x,y-1,w,15,'#887658');r(x,y,w,12,'#c79b66');
      for(let i=1;i<w-2;i+=5){r(x+i,y,2,13,'#a67b52');r(x+i+2,y,1,11,'#ebc68c')}
      for(const a of [y-3,y+11]){r(x-1,a,w+2,3,wood);r(x,a,w,1,'#e2b57e');for(const off of [0,Math.floor(w/2),w-3]){r(x+off,a-3,3,7,wood);r(x+off,a-3,3,2,'#f3cf8e')}}
    }
    bridge(376,120,64);
    function tree(x,y,pink=false,s=1){
      c.save();c.translate(x,y);c.scale(s,s);
      const shades=pink?['#a87788','#d58d9f','#edabb6','#fac5c8','#ffe0cd']:['#608c62','#77a968','#93bf74','#abd484','#c9df93'];
      b(-12,0,28,8,'#9dc17b');r(-2,-8,7,14,'#896b4c');r(0,-5,2,10,'#b28a60');
      const lumps=[[-13,-26,18,18],[-5,-33,19,21],[5,-26,16,18],[-11,-17,26,15]];
      for(const [a,d,w,h] of lumps)b(a-1,d,w+2,h+2,shades[0]);
      for(const [a,d,w,h] of lumps){b(a,d,w,h,shades[1]);b(a,d,w-2,h-4,shades[2]);b(a+2,d+1,w-6,8,shades[3])}
      for(let i=0;i<12;i++){const a=-7+rand(18),d=-22+rand(14);r(a,d,3,2,shades[3]);r(a+1,d-1,2,1,shades[4])}
      c.restore();
    }
    function flower(x,y,col){r(x,y+1,1,4,'#76a56c');r(x-2,y+3,2,1,'#76a56c');r(x-2,y,5,2,col);r(x-1,y-1,3,4,col);r(x,y,1,1,'#efb74d')}
    for(const [x,y] of [[22,77],[57,147],[182,66],[180,185],[208,37],[351,53],[358,213],[440,77],[548,154],[550,216],[57,228],[227,208],[450,222]]){
      for(let i=0;i<15;i++)flower(x+rand(23),y+rand(13),['#fff0c3','#ec9baa','#e9aeab'][rand(3)]);
    }
    const trees=[[0,29,1],[29,19,0],[57,23,1],[162,20,0],[188,30,1],[212,15,0],[247,20,0],[335,18,1],[355,21,0],[432,17,0],[517,19,1],[546,22,1],[574,14,0],[597,34,0],[18,73,0],[50,82,1],[202,91,1],[224,76,0],[355,77,1],[560,79,0],[585,87,1],[9,163,1],[36,170,0],[193,160,0],[212,171,1],[347,157,0],[575,166,1],[590,154,0],[6,235,0],[31,244,1],[56,253,0],[188,252,1],[217,256,0],[351,248,1],[437,250,0],[539,248,1],[564,236,1],[590,248,0]];
    for(const [x,y,t] of trees)tree(x,y,t);
    function window(x,y,w=12,h=14){
      r(x-1,y-1,w+2,h+2,wood);r(x,y,w,h,'#b9dee0');r(x+2,y+1,2,h-2,'#e0ebe0');r(x+Math.floor(w/2),y,2,h,timber);r(x,y+Math.floor(h/2),w,2,timber);r(x-2,y+h,w+4,2,'#b4875f');
    }
    function stairs(x,y){r(x-10,y,20,3,'#ad9576');r(x-12,y+2,24,2,'#dfcbaa');r(x-13,y+4,26,2,'#bca082')}
    function roof(x,y,w,h,colors){
      const [dark,mid,light,tile]=colors;
      p([[x+8,y],[x+w-8,y],[x+w,y+h],[x,y+h]],dark);
      for(let j=2;j<h-2;j+=4){
        const dx=Math.ceil(8*(1-j/h));
        r(x+dx,y+j,w-2*dx,3,mid);r(x+dx,y+j,w-2*dx,1,light);
        for(let k=dx+4+(j%8===2?0:3);k<w-dx-2;k+=7)r(x+k,y+j+1,1,2,tile);
      }
      r(x+8,y,w-16,2,light);r(x-1,y+h-2,w+2,3,dark);r(x,y+h-2,w,1,mid);
    }
    const palettes=[['#945653','#d87869','#ed9d80','#bd685f'],['#78637c','#a18ab3','#bda1c5','#947a9e'],['#575e72','#768498','#9aa5ac','#657387'],['#9c684e','#dd9369','#f2bb86','#c98062'],['#586f66','#7ba397','#a5c5ac','#6e9183']];
    function building(x,y,k){
      c.save();c.translate(x,y);
      b(-32,-1,69,10,'#94b574');stairs(0,3);
      if(k===3){ // Canvas awning, crates, colourful fresh produce.
        r(-28,-35,56,38,wood);r(-25,-32,50,20,'#ad805c');r(-23,-29,45,16,'#83654f');
        for(let i=0;i<8;i++){const u=-32+i*8;p([[u+4,-42],[u+11,-42],[u+8,-24],[u,-24]],i%2?'#f2dfa6':'#db8874');r(u,-24,8,5,i%2?'#fff0c4':'#ec9e87');r(u+1,-19,6,2,i%2?'#d1ae82':'#c87c68')}
        for(let i=0;i<3;i++){r(-26+i*18,-4,16,8,wood);r(-25+i*18,-3,14,3,timber);for(let j=0;j<8;j++)b(-26+i*18+rand(10),-10+rand(5),6,6,['#e99270','#d9b75f','#98b65d'][i])}
      }else{
        r(-26,-29,52,32,wood);r(-24,-27,48,28,'#f5dca9');r(-24,-24,48,3,'#dbba8e');r(-24,-2,48,4,'#c39871');
        for(const u of [-23,-8,8,21])r(u,-27,2,28,timber);
        r(-6,-17,13,20,wood);r(-4,-15,9,17,'#805b4f');r(2,-8,2,2,'#eed494');
        window(-21,-17,10,10);window(12,-17,9,10);
        if(k===2){
          roof(-35,-43,70,17,palettes[k]);r(-17,-49,34,7,'#e8d0a9');roof(-25,-58,50,12,palettes[k]);r(-2,-64,4,6,'#96866c');
        }else{
          r(14,-51,7,15,wood);r(13,-51,9,3,'#bd927e');roof(-32,-47,64,23,palettes[k]);
          if(k===0){for(let i=0;i<8;i++){r(-23+i*6,-20,6,5,i%2?'#ffdfaa':'#d97b71');r(-22+i*6,-15,4,2,i%2?'#ffebc0':'#e28678')}}
          if(k===1){b(-7,-43,15,12,'#efcd95');r(1,-42,2,8,ink);r(3,-42,3,2,ink);r(-2,-36,4,3,ink)}
          if(k===4){r(-7,-45,16,10,'#ece5bf');r(0,-44,1,8,'#8a9278');r(-5,-42,4,1,'#b7ae8b');r(3,-42,4,1,'#b7ae8b')}
        }
      }
      c.restore();
    }
    building(120,79,0);building(300,79,1);building(480,79,2);building(120,187,3);building(300,187,4);
    // A plaza with a torii gate, stone paving and a pair of lanterns.
    const x=480,y=187;
    b(x-31,y-15,62,23,'#9fae87');b(x-29,y-16,58,22,'#d7ccb0');
    for(let i=0;i<18;i++)r(x-24+rand(47),y-12+rand(15),3,1,'#bdb79c');
    for(const u of [x-18,x+15]){r(u-1,y-41,7,43,'#a66653');r(u,y-40,4,42,'#d98060');r(u-2,y-3,9,6,'#777b74')}
    r(x-24,y-35,48,4,'#b56952');r(x-23,y-35,46,2,'#e4986d');r(x-2,y-41,4,7,'#a46850');
    p([[x-31,y-49],[x-22,y-46],[x+21,y-46],[x+32,y-49],[x+29,y-42],[x+20,y-40],[x-19,y-40],[x-28,y-42]],'#725f59');
    r(x-26,y-43,52,3,'#d28661');
    for(const u of [x-31,x+26]){r(u,y-14,4,14,'#969886');r(u-2,y-21,8,8,'#87877d');r(u,y-20,4,4,'#fff1b7');r(u-3,y-23,10,3,'#83877c');r(u,y-27,4,4,'#92978a')}
    // Tiny villagers, baskets and stepping stones give the paths a sense of scale.
    function walker(x,y,shirt,hair){r(x-3,y,2,2,ink);r(x+1,y,2,2,ink);r(x-4,y-5,8,5,shirt);r(x-3,y-10,6,5,'#f1be93');r(x-4,y-11,8,3,hair);r(x-4,y-10,2,4,hair);r(x+1,y-8,1,1,ink)}
    walker(152,125,'#839aac','#725947');walker(269,123,'#d68e86','#877054');walker(507,120,'#88ad94','#6e5547');walker(145,221,'#9b8ca8','#76513f');
    for(const [u,v] of [[73,111],[328,106],[536,113],[260,201]]){r(u,v,2,7,wood);r(u-4,v-4,11,6,wood);r(u-3,v-3,9,3,'#e6c999');r(u-1,v-2,5,1,'#a68256')}
  }
  const palette={k:'#5e4445',o:'#d58d54',a:'#f4bd77',w:'#fff2d2',c:'#f9d5bf',p:'#e7939a',g:'#92b983',d:'#659375',y:'#f1c75f',s:'#b195af',b:'#96704f',i:'#8cb5c0',l:'#d0dedd'};
  const sprites={
    cat:['   kk      kk   ','   kak    kwk   ','   kapkkkkpwk   ','  koaaawwwwwwk  ','  koaawwwwwwwk  ',' kwoakwwwkwwwak ',' kwwwwwwwwwoaak ','kkwppwwpwwppwwkk',' kwcwwkkkwwwcwk ','  kwwwwwwwwwwk  ','   kkppppppkk   ','    kpypyypk  kk','   kwwcywwwk koa','   kwwwwwwwwkkao','   kwaawwwowwkk ','    kkkk kkkk   '],
    bag:['    kkkkk   ','   kbwwwbk  ','  kkbbbbkk  ',' kkaaaaaaokk',' kooaaaaoook',' kaayyyyaook',' kooykkyoook',' koooyyooook',' koaaaaaaook','  kkkkkkkkk '],
    book:[' kk      kk ','kwwkk  kkwwk','kwwwwkkwwwwk','kwgwwkkwwgwk','kwwggkkggwwk','kwgwwkkwwgwk','kwwwwkkwwwwk','kddddkkddddk',' kkkkkkkkkk '],
    scroll:['   kkkkkkkk ','  kwwwwwwwak','  kwbbbbwaka','  kwwwwwwwk ','  kwbbbbwwk ','  kwwwwwwwk ','  kwbbbwwwk ',' kwwwwwwwwk ','kaakkkkkkkk ',' kkkkkkkk   '],
    star:['     kk     ','    kyyk    ','    kayk    ','kkkkawykkkk ','kaywwyyyayk ',' kyyyyyyyk  ','  kyyyyyk   ','  kyyayyk   ',' kaykkyyak  ',' kk    kk   '],
    leaf:['       kkkk','    kkkggdk','  kkgggwgdk',' kgggwggdk ',' kggwggddk ',' kdgggddk  ','  kkgdkk   ','  kbkk     ',' kbk       '],
    house:['     kk     ','    kook    ','   koaaok   ','  koaaaook  ',' koaaaaoook ','kkkkkkkkkkkk','  kwwwwwwk  ','  kwiikbwk  ','  kwiikbwk  ','  kkkkkkkk  '],
    sound:['     kk     ','    kik  k  ',' kkkwik   k ',' kiiwik k k ',' kiiwik k k ',' kkkwik   k ','    kik  k  ','     kk     '],
    coin:['   kkkkk   ','  kyyywak  ',' kyyaayyak ',' kywalkyak ',' kywalkyak ',' kywalkyak ',' kyyaayyak ','  kayyyak  ','   kkkkk   '],
    flag:['  kkkkkkk  ','  kppppppkk','  kpppwpkk ','  kppwwpk  ','  kppppppk ','  kbkkkkkk ','  kbk      ','  kbk      ',' kkbkk     ']
  };
  function drawSprite(canvas,type){
    const rows=sprites[type]||sprites.cat;canvas.width=18;canvas.height=18;
    const c=canvas.getContext('2d');const width=Math.max(...rows.map(row=>row.length));const a=Math.floor((18-width)/2),b=Math.floor((18-rows.length)/2);
    rows.forEach((row,y)=>[...row].forEach((key,x)=>{if(palette[key]){c.fillStyle=palette[key];c.fillRect(a+x,b+y,1,1)}}));
  }
  Object.assign(window,{drawVillage,drawSprite});
})();
