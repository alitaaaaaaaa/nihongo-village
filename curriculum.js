// Keep the original eighteen word IDs so existing collections stay valid.
const chapterTitles = [
 ['面包店的第一张名牌','布置文具店','给动物写名牌','咖啡馆开张'],
 ['给节拍屋送邮票','小小的「っ」','长音留一拍','拗音合一拍'],
 ['找回标牌的读音','翻开小镇日历','看懂车站指示','认识我的家人'],
 ['集市采购清单','蔬菜摊开市','给衣橱添新衣','挑选家中用品'],
 ['修好食堂的留言板','说说今天的安排','我的东西在哪里','昨天和明天'],
 ['在小镇度过第一天','餐厅里的请求','出门问路','拜访与告别']
];
// Fields are spelling, kana, romanization, meaning, and optional word tiles.
const additions = [
`ケーキ|けーき|kēki|蛋糕
いぬ|いぬ|inu|狗
ミルク|みるく|miruku|奶
バター|ばたー|batā|黄油
たまご|たまご|tamago|鸡蛋
ペン|ぺん|pen|笔
ノート|のーと|nōto|笔记本
はさみ|はさみ|hasami|剪刀
えんぴつ|えんぴつ|enpitsu|铅笔
けしゴム|けしごむ|keshigomu|橡皮擦
シール|しーる|shīru|贴纸
インク|いんく|inku|墨水
クレヨン|くれよん|kureyon|蜡笔
うさぎ|うさぎ|usagi|兔子
きつね|きつね|kitsune|狐狸
くま|くま|kuma|熊
パンダ|ぱんだ|panda|熊猫
さる|さる|saru|猴子
とり|とり|tori|鸟
リス|りす|risu|松鼠
ぞう|ぞう|zō|大象
ジュース|じゅーす|jūsu|果汁
アイス|あいす|aisu|冰激凌
プリン|ぷりん|purin|布丁
サラダ|さらだ|sarada|沙拉
スープ|すーぷ|sūpu|汤
チーズ|ちーず|chīzu|奶酪
パスタ|ぱすた|pasuta|意大利面
ココア|ここあ|kokoa|可可饮料`,
`ほん|ほん|hon|书
かさ|かさ|kasa|雨伞
みみ|みみ|mimi|耳朵
さかな|さかな|sakana|鱼
かばん|かばん|kaban|包
がっこう|がっこう|gakkō|学校
きっぷ|きっぷ|kippu|票
ざっし|ざっし|zasshi|杂志
コップ|こっぷ|koppu|杯子
ベッド|べっど|beddo|床
せっけん|せっけん|sekken|肥皂
らっぱ|らっぱ|rappa|喇叭
ポケット|ぽけっと|poketto|口袋
おじいさん|おじいさん|ojīsan|爷爷、老爷爷
おにいさん|おにいさん|onīsan|哥哥
おねえさん|おねえさん|onēsan|姐姐
くうき|くうき|kūki|空气
とけい|とけい|tokei|钟表
せんせい|せんせい|sensei|老师
タクシー|たくしー|takushī|出租车
プール|ぷーる|pūru|游泳池
きゃく|きゃく|kyaku|客人
しゅみ|しゅみ|shumi|爱好
しゃしん|しゃしん|shashin|照片
きょねん|きょねん|kyonen|去年
ちゃわん|ちゃわん|chawan|饭碗
じしょ|じしょ|jisho|词典
りょこう|りょこう|ryokō|旅行
びょういん|びょういん|byōin|医院`,
`出口|でぐち|deguchi|出口
山|やま|yama|山
川|かわ|kawa|河流
木|き|ki|树
花|はな|hana|花
月曜日|げつようび|getsuyōbi|星期一
火曜日|かようび|kayōbi|星期二
木曜日|もくようび|mokuyōbi|星期四
金曜日|きんようび|kin'yōbi|星期五
土曜日|どようび|doyōbi|星期六
日曜日|にちようび|nichiyōbi|星期日
今日|きょう|kyō|今天
明日|あした|ashita|明天
東口|ひがしぐち|higashiguchi|东口
西口|にしぐち|nishiguchi|西口
南口|みなみぐち|minamiguchi|南口
北口|きたぐち|kitaguchi|北口
地下鉄|ちかてつ|chikatetsu|地铁
電車|でんしゃ|densha|电车
右|みぎ|migi|右边
左|ひだり|hidari|左边
父|ちち|chichi|父亲（自己的）
母|はは|haha|母亲（自己的）
兄|あに|ani|哥哥（自己的）
姉|あね|ane|姐姐（自己的）
弟|おとうと|otōto|弟弟
妹|いもうと|imōto|妹妹
祖父|そふ|sofu|祖父、外祖父
祖母|そぼ|sobo|祖母、外祖母`,
`みかん|みかん|mikan|橘子
ぶどう|ぶどう|budō|葡萄
いちご|いちご|ichigo|草莓
もも|もも|momo|桃子
バナナ|ばなな|banana|香蕉
にんじん|にんじん|ninjin|胡萝卜
たまねぎ|たまねぎ|tamanegi|洋葱
トマト|とまと|tomato|番茄
きゅうり|きゅうり|kyūri|黄瓜
なす|なす|nasu|茄子
だいこん|だいこん|daikon|白萝卜
じゃがいも|じゃがいも|jagaimo|土豆
キャベツ|きゃべつ|kyabetsu|卷心菜
シャツ|しゃつ|shatsu|衬衫
スカート|すかーと|sukāto|裙子
ズボン|ずぼん|zubon|裤子
コート|こーと|kōto|外套
くつ|くつ|kutsu|鞋子
くつした|くつした|kutsushita|袜子
ぼうし|ぼうし|bōshi|帽子
てぶくろ|てぶくろ|tebukuro|手套
つくえ|つくえ|tsukue|桌子
いす|いす|isu|椅子
かがみ|かがみ|kagami|镜子
タオル|たおる|taoru|毛巾
まくら|まくら|makura|枕头
さら|さら|sara|盘子
はし|はし|hashi|筷子
なべ|なべ|nabe|锅`,
`本を読みます|ほんをよみます|hon o yomimasu|读书|本/を/読みます
手を洗います|てをあらいます|te o araimasu|洗手|手/を/洗います
絵を描きます|えをかきます|e o kakimasu|画画|絵/を/描きます
音楽を聞きます|おんがくをききます|ongaku o kikimasu|听音乐|音楽/を/聞きます
映画を見ます|えいがをみます|eiga o mimasu|看电影|映画/を/見ます
七時に起きます|しちじにおきます|shichiji ni okimasu|七点起床|七時/に/起きます
八時に出ます|はちじにでます|hachiji ni demasu|八点出门|八時/に/出ます
学校へ行きます|がっこうへいきます|gakkō e ikimasu|去学校|学校/へ/行きます
家に帰ります|いえにかえります|ie ni kaerimasu|回家|家/に/帰ります
公園で遊びます|こうえんであそびます|kōen de asobimasu|在公园玩|公園/で/遊びます
バスに乗ります|ばすにのります|basu ni norimasu|乘公交车|バス/に/乗ります
友達と話します|ともだちとはなします|tomodachi to hanashimasu|和朋友说话|友達/と/話します
十時に寝ます|じゅうじにねます|jūji ni nemasu|十点睡觉|十時/に/寝ます
これは私の本です|これはわたしのほんです|kore wa watashi no hon desu|这是我的书|これは/私の/本です
机の上です|つくえのうえです|tsukue no ue desu|在桌子上|机/の/上です
椅子の下です|いすのしたです|isu no shita desu|在椅子下|椅子/の/下です
箱の中です|はこのなかです|hako no naka desu|在盒子里|箱/の/中です
駅の前です|えきのまえです|eki no mae desu|在车站前|駅/の/前です
店の隣です|みせのとなりです|mise no tonari desu|在商店旁边|店/の/隣です
あそこに猫がいます|あそこにねこがいます|asoko ni neko ga imasu|那边有一只猫|あそこに/猫が/います
ここに鍵があります|ここにかぎがあります|koko ni kagi ga arimasu|这里有钥匙|ここに/鍵が/あります
昨日は休みでした|きのうはやすみでした|kinō wa yasumi deshita|昨天是休息日|昨日/は/休みでした
朝ご飯を食べました|あさごはんをたべました|asagohan o tabemashita|吃过早饭了|朝ご飯/を/食べました
昨日は寒かったです|きのうはさむかったです|kinō wa samukatta desu|昨天很冷|昨日/は/寒かったです
明日は行きません|あしたはいきません|ashita wa ikimasen|明天不去|明日/は/行きません
今日は泳ぎません|きょうはおよぎません|kyō wa oyogimasen|今天不游泳|今日/は/泳ぎません
まだ寝ていません|まだねていません|mada nete imasen|还没睡|まだ/寝て/いません
明日も働きます|あしたもはたらきます|ashita mo hatarakimasu|明天也工作|明日/も/働きます
また来週会いましょう|またらいしゅうあいましょう|mata raishū aimashō|下周再见面吧|また/来週/会いましょう`,
`おはようございます|おはようございます|ohayō gozaimasu|早上好（礼貌）
こんにちは|こんにちは|konnichiwa|你好（日间）
こんばんは|こんばんは|konbanwa|晚上好
すみません|すみません|sumimasen|劳驾、对不起
お願いします|おねがいします|onegai shimasu|拜托您了
メニューをください|めにゅーをください|menyū o kudasai|请给我菜单
お水をください|おみずをください|omizu o kudasai|请给我水
これを二つください|これをふたつください|kore o futatsu kudasai|这个请给我两个
おすすめは何ですか|おすすめはなんですか|osusume wa nan desu ka|有什么推荐
辛いですか|からいですか|karai desu ka|辣吗
お会計をお願いします|おかいけいをおねがいします|okaikei o onegai shimasu|请结账
いただきます|いただきます|itadakimasu|我开动了
ごちそうさまでした|ごちそうさまでした|gochisōsama deshita|多谢款待（餐后）
トイレはどこですか|といれはどこですか|toire wa doko desu ka|洗手间在哪里
まっすぐ行ってください|まっすぐいってください|massugu itte kudasai|请直走
右に曲がってください|みぎにまがってください|migi ni magatte kudasai|请右转
左に曲がってください|ひだりにまがってください|hidari ni magatte kudasai|请左转
歩いて行けますか|あるいていけますか|aruite ikemasu ka|可以走过去吗
ここで降ります|ここでおります|koko de orimasu|我在这里下车
いくらですか|いくらですか|ikura desu ka|多少钱
もう一度お願いします|もういちどおねがいします|mō ichido onegai shimasu|请再说一次
お邪魔します|おじゃまします|ojama shimasu|进门时说打扰了
いらっしゃい|いらっしゃい|irasshai|欢迎你来
ただいま|ただいま|tadaima|我回来了
お帰りなさい|おかえりなさい|okaerinasai|欢迎回来
行ってきます|いってきます|itte kimasu|我出门了
行ってらっしゃい|いってらっしゃい|itte rasshai|出门路上小心
また明日|またあした|mata ashita|明天见
おやすみなさい|おやすみなさい|oyasuminasai|晚安`
];
const districts = additions.map((block, district) => {
 const ids = [0,1,2].map(offset => district * 3 + offset);
 const tiles = {};
 for (const line of block.split('\n')) {
  const [form,reading,roman,meaning,parts] = line.split('|');
  const id = words.push([form,reading,roman,meaning]) - 1;
  ids.push(id);
  if(parts) tiles[id] = parts.split('/');
 }
 return {ids,tiles,chapters:chapterTitles[district].map((title,index)=>({
  title, ids:ids.slice(index*8,index*8+8)
 }))};
});
