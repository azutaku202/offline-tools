/* STAR CORE temporary copy gear; original weapon designs. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.StarCoreGear445=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const e=(t,kind,r,power,opt={})=>({t,kind,r,power,...opt}),m=(name,time,...events)=>({name,time,events});
const kits={
 gearHammer:{name:'ハンマー',icon:'槌',color:'#ffc16e',seconds:25,mobility:.82,range:112,normal:[m('星槌横振り',.37,e(.15,'arc',94,1.28,{cos:-.25,break:true})),m('反転打',.39,e(.17,'arc',103,1.35,{cos:-.45,break:true})),m('大地砕き',.55,e(.27,'burst',110,1.65,{break:true,push:45}))],heavy:m('鬼神大槌',.94,e(.41,'arc',120,1.82,{break:true,cos:-.2}),e(.65,'burst',125,.85,{break:true,push:52})),air:m('落星槌',.52,e(.24,'burst',105,1.65,{break:true,push:45}))},
 gearCutter:{name:'カッター',icon:'刃',color:'#f7e281',seconds:28,mobility:.96,range:174,normal:[m('月牙投刃',.36,e(.09,'return',158,.74,{radius:14,speed:440})),m('双刃返し',.37,e(.12,'return',172,.82,{radius:14,speed:460})),m('カッターめった斬り',.56,e(.10,'arc',75,.55),e(.23,'arc',78,.55),e(.39,'arc',88,.92,{push:20}))],heavy:m('ファイナルカッター',.86,e(.12,'arc',76,.56),e(.33,'arc',82,.67),e(.56,'arc',96,1.12),e(.61,'shot',195,.75,{radius:17,speed:480})),air:m('空月返刃',.46,e(.15,'return',145,1.05,{radius:16,speed:440}))},
 gearNinja:{name:'忍者',icon:'忍',color:'#aaafff',seconds:30,mobility:1,range:160,normal:[m('手裏剣',.28,e(.08,'shot',150,.72,{radius:9,speed:550})),m('忍び二連',.34,e(.08,'shot',145,.48,{off:-.15,radius:9,speed:540}),e(.20,'shot',145,.55,{off:.15,radius:9,speed:540})),m('影抜け斬り',.46,e(.08,'lunge',45,0),e(.23,'arc',84,1.23,{cos:-.5}))],heavy:m('分身三方手裏剣',.72,e(.12,'lunge',55,0),e(.23,'shot',190,.65,{off:-.33,radius:11,speed:570}),e(.25,'shot',195,.8,{radius:11,speed:570}),e(.27,'shot',190,.65,{off:.33,radius:11,speed:570}),e(.49,'arc',84,.62)),air:m('忍空落とし',.41,e(.14,'shot',158,.94,{radius:13,speed:520}),e(.30,'arc',68,.5))},
 gearBeam:{name:'ビーム',icon:'光',color:'#f6d0ff',seconds:26,mobility:.90,range:182,normal:[m('光鞭',.37,e(.15,'line',124,1.02,{radius:22})),m('波動光弾',.4,e(.14,'shot',175,.95,{radius:17,speed:420})),m('環状光波',.51,e(.25,'burst',97,1.30))],heavy:m('収束ビーム',.83,e(.32,'line',210,.90,{radius:19}),e(.49,'line',210,.74,{radius:24}),e(.65,'line',210,.70,{radius:29})),air:m('空中ビーム',.44,e(.13,'shot',162,.87,{radius:20,speed:410}),e(.27,'shot',148,.55,{off:.20,radius:13,speed:440}))},
 gearParasol:{name:'パラソル',icon:'傘',color:'#ff9cb7',seconds:32,mobility:.95,range:103,normal:[m('傘突き',.33,e(.13,'line',98,.95,{radius:19})),m('傘回し',.40,e(.16,'burst',79,1.10)),m('開傘反撃',.50,e(.04,'guard',0,0,{seconds:.26}),e(.30,'arc',105,1.32,{cos:-.35,push:26}))],heavy:m('パラソルシールド',.78,e(.04,'guard',0,0,{seconds:.38}),e(.45,'burst',115,1.52,{push:45})),air:m('傘落とし',.51,e(.04,'float',0,0),e(.24,'burst',91,1.15,{push:18}))},
 gearHand:{name:'ハンド',icon:'掌',color:'#ffd9a1',seconds:27,mobility:.91,range:76,normal:[m('掌打',.31,e(.11,'arc',72,1.02)),m('引き込み',.36,e(.14,'grab',72,.72,{pull:true})),m('背負い投げ',.54,e(.18,'grab',77,1.55,{push:110}))],heavy:m('旋風投げ',.84,e(.23,'grab',81,1.85,{push:145,throwBurst:true}),e(.60,'burst',85,.55)),air:m('空中投げ',.52,e(.17,'grab',76,1.38,{push:100}))},
 gearSpear:{name:'スピア',icon:'槍',color:'#9ff2d8',seconds:28,mobility:.94,range:146,normal:[m('一文字突き',.31,e(.11,'line',137,1.05,{radius:15})),m('双連突き',.39,e(.11,'line',140,.61,{radius:15}),e(.26,'line',140,.66,{radius:16})),m('槍旋風',.46,e(.19,'burst',100,1.32))],heavy:m('流星三連槍',.74,e(.12,'lunge',37,0),e(.24,'line',145,.67,{radius:17}),e(.39,'line',151,.69,{radius:18}),e(.57,'line',155,1.0,{radius:21})),air:m('天空槍',.48,e(.12,'line',135,.83,{radius:20}),e(.30,'arc',104,.68))},
 gearWhip:{name:'ウィップ',icon:'鞭',color:'#f0bb8c',seconds:30,mobility:.97,range:149,normal:[m('鞭打',.34,e(.13,'line',143,1.0,{radius:19})),m('巻き取り',.42,e(.16,'grab',140,.76,{pull:true})),m('大回転鞭',.48,e(.23,'arc',145,1.25,{cos:-.65,push:28}))],heavy:m('螺旋捕縛',.75,e(.18,'grab',160,.72,{pull:true}),e(.42,'burst',103,1.15),e(.60,'arc',132,.65,{cos:-.25})),air:m('空中鞭',.46,e(.18,'arc',145,1.2,{cos:-.4}))},
 gearYoyo:{name:'ヨーヨー',icon:'輪',color:'#a5c9ff',seconds:29,mobility:.96,range:164,normal:[m('スロー',.34,e(.08,'return',143,.74,{radius:15,speed:470})),m('横回転',.41,e(.16,'arc',115,1.10,{cos:-.7})),m('アラウンドワールド',.53,e(.10,'burst',85,.56),e(.34,'burst',121,1.02))],heavy:m('ギャラクシーループ',.78,e(.12,'return',178,.64,{radius:18,speed:430,off:-.25}),e(.27,'return',178,.64,{radius:18,speed:430,off:.25}),e(.56,'burst',102,1.05)),air:m('空輪スイング',.43,e(.12,'return',148,.88,{radius:17,speed:420}),e(.29,'arc',80,.50))},
 gearArtist:{name:'アーティスト',icon:'筆',color:'#b0e7a1',seconds:30,mobility:.91,range:130,normal:[m('彩筆なぎ',.35,e(.13,'arc',95,1.0,{cos:-.3})),m('絵の具弾',.41,e(.15,'shot',145,.93,{radius:19,speed:350})),m('ペイント設置',.48,e(.18,'paint',96,.43,{radius:43,ticks:2}))],heavy:m('虹彩アトリエ',.88,e(.20,'paint',88,.52,{radius:48,ticks:3,off:-.43}),e(.30,'paint',115,.52,{radius:44,ticks:3,off:.43}),e(.61,'arc',105,.85,{cos:-.5})),air:m('彩雨',.53,e(.20,'paint',68,.50,{radius:47,ticks:2}))}
};

// Additional directional and charged aerial techniques. All distances are in arena units.
const extra450={
 gearHammer:{
 dash:m('彗星ハンマー',.60,e(.06,'lunge',42,0),e(.27,'arc',104,1.30,{cos:-.55,break:true,push:32})),
 dashheavy:m('地裂大旋風',.92,e(.10,'lunge',34,0),e(.29,'burst',86,.67,{break:true}),e(.59,'burst',118,1.50,{break:true,push:50})),
 airheavy:m('天墜メテオ槌',.77,e(.12,'drop',0,0),e(.38,'burst',116,1.80,{break:true,push:52}))},
 gearCutter:{
 dash:m('月輪スライド',.49,e(.06,'lunge',40,0),e(.20,'arc',90,.87,{cos:-.4}),e(.31,'return',145,.63,{radius:13,speed:460})),
 dashheavy:m('双月チャクラム',.82,e(.18,'return',175,.68,{off:-.28,radius:14,speed:425}),e(.22,'return',175,.68,{off:.28,radius:14,speed:425}),e(.57,'arc',81,.75)),
 airheavy:m('空裂ファイナルカッター',.80,e(.10,'arc',75,.54),e(.28,'drop',0,0),e(.42,'burst',91,1.05),e(.47,'shot',168,.70,{radius:15,speed:470}))},
 gearNinja:{
 dash:m('疾風影渡り',.47,e(.04,'phase',0,0,{seconds:.16}),e(.09,'lunge',55,0),e(.22,'arc',82,1.12,{cos:-.55})),
 dashheavy:m('影縫い乱舞',.78,e(.04,'phase',0,0,{seconds:.20}),e(.12,'lunge',44,0),e(.24,'shot',155,.56,{off:-.20,radius:10,speed:540}),e(.26,'shot',155,.56,{off:.20,radius:10,speed:540}),e(.49,'arc',90,1.05)),
 airheavy:m('天影手裏剣雨',.72,e(.14,'shot',154,.54,{off:-.32,radius:11,speed:470}),e(.16,'shot',168,.68,{radius:11,speed:500}),e(.18,'shot',154,.54,{off:.32,radius:11,speed:470}),e(.47,'arc',74,.66))},
 gearBeam:{
 dash:m('流星光鞭',.50,e(.08,'lunge',23,0),e(.19,'arc',109,.79,{cos:-.2}),e(.28,'shot',151,.62,{radius:16,speed:420})),
 dashheavy:m('プリズム光砲',.86,e(.30,'shot',187,1.30,{radius:24,speed:420}),e(.32,'shot',138,.52,{off:-.30,radius:12,speed:450}),e(.34,'shot',138,.52,{off:.30,radius:12,speed:450})),
 airheavy:m('天空光輪',.75,e(.10,'float',0,0),e(.24,'burst',83,.62),e(.43,'burst',113,1.05),e(.51,'shot',148,.55,{radius:16,speed:440}))},
 gearParasol:{
 dash:m('傘スライド',.50,e(.03,'guard',0,0,{seconds:.28}),e(.10,'lunge',38,0),e(.29,'line',102,1.12,{radius:20,push:22})),
 dashheavy:m('花傘旋風',.84,e(.03,'guard',0,0,{seconds:.32}),e(.25,'burst',76,.55),e(.42,'burst',94,.60),e(.62,'burst',109,.91,{push:30})),
 airheavy:m('天蓋降下',.86,e(.03,'float',0,0,{seconds:.52}),e(.21,'shot',121,.55,{off:-.22,radius:13,speed:340}),e(.23,'shot',121,.55,{off:.22,radius:13,speed:340}),e(.56,'drop',0,0),e(.70,'burst',98,1.0,{push:30}))},
 gearHand:{
 dash:m('疾走つかみ',.53,e(.06,'lunge',35,0),e(.23,'grab',80,1.22,{push:84})),
 dashheavy:m('星砕き・巴投げ',.86,e(.10,'lunge',29,0),e(.30,'grab',81,1.60,{push:150,throwBurst:true}),e(.62,'burst',76,.63)),
 airheavy:m('天落し一本背負い',.78,e(.14,'grab',77,.72,{pull:true}),e(.32,'drop',0,0),e(.48,'grab',83,1.48,{push:122,throwBurst:true}))},
 gearSpear:{
 dash:m('疾風貫槍',.50,e(.06,'lunge',43,0),e(.22,'line',126,1.27,{radius:16,push:24})),
 dashheavy:m('星穿らせん槍',.86,e(.08,'lunge',30,0),e(.25,'line',132,.64,{radius:20}),e(.43,'line',145,.70,{radius:20}),e(.64,'line',155,1.10,{radius:22,push:45})),
 airheavy:m('天翔槍輪',.78,e(.12,'float',0,0),e(.24,'burst',91,.64),e(.40,'drop',0,0),e(.59,'burst',113,1.40,{push:40}))},
 gearWhip:{
 dash:m('流星リール',.54,e(.13,'gather',126,0),e(.25,'grab',133,.87,{pull:true}),e(.38,'arc',88,.55)),
 dashheavy:m('星鎖引き寄せ',.86,e(.12,'gather',155,0),e(.28,'grab',149,.83,{pull:true}),e(.58,'burst',100,1.38,{push:22})),
 airheavy:m('天輪ウィップ',.73,e(.11,'float',0,0),e(.26,'arc',132,.75,{cos:-.7}),e(.45,'arc',144,1.12,{cos:-.8,push:25}))},
 gearYoyo:{
 dash:m('ブレイクスピン',.57,e(.06,'lunge',29,0),e(.19,'burst',74,.53),e(.37,'burst',98,1.03,{push:22})),
 dashheavy:m('銀河ループスロー',.86,e(.13,'return',166,.70,{off:-.22,radius:16,speed:430}),e(.23,'return',166,.70,{off:.22,radius:16,speed:430}),e(.58,'burst',108,.88)),
 airheavy:m('ゲイザー・スパイラル',.78,e(.08,'float',0,0),e(.21,'burst',80,.61),e(.39,'burst',98,.72),e(.57,'return',151,.91,{radius:17,speed:450}))},
 gearArtist:{
 dash:m('彩走ペイント',.56,e(.08,'lunge',28,0),e(.18,'paint',35,.37,{radius:34,ticks:2}),e(.36,'arc',91,.98,{cos:-.45})),
 dashheavy:m('星獣キャンバス',.92,e(.26,'paint',110,.52,{radius:46,ticks:3,style:'beast'}),e(.44,'shot',132,.86,{radius:22,speed:310,style:'beast'}),e(.65,'arc',91,.64)),
 airheavy:m('虹の彫刻落とし',.82,e(.08,'float',0,0),e(.25,'paint',78,.40,{radius:40,ticks:2,style:'statue'}),e(.39,'drop',0,0),e(.58,'burst',108,1.35,{push:35}))}
};
for(const [k,v] of Object.entries(extra450))Object.assign(kits[k],v);
function inputMode(hold,magnitude,air,id){const heavy=hold>=.36;if(air>3)return heavy?'airheavy':'air';if(magnitude>=.38)return heavy?'dashheavy':'dash';if(id==='gearHammer'&&heavy)return hold<.70?'hammer1':hold<1.05?'hammer2':'heavy';return heavy?'heavy':'normal';}
function damageMode(mode){return mode==='air'||mode==='airheavy'?'air':mode==='heavy'||mode==='dashheavy'||mode==='hammer1'||mode==='hammer2'?'heavy':'normal';}


// Alternate close-range Cutter chain; separate projectile, whip and aerial behavior.
kits.gearCutter.close=[
 m('カッターめった斬り',.30,e(.06,'arc',65,.48,{cos:-.30}),e(.18,'arc',72,.56,{cos:-.30})),
 m('月刃追撃',.32,e(.08,'arc',73,.55,{cos:-.35}),e(.21,'arc',78,.66,{cos:-.25})),
 m('ファイナルカッター',.76,e(.05,'arc',70,.45),e(.16,'lift',0,0,{speed:250}),e(.30,'arc',82,.60,{cos:-.4}),e(.37,'drop',0,0),e(.55,'burst',87,1.02,{push:24}),e(.57,'shot',148,.63,{radius:14,speed:420}))
];
kits.gearCutter.normal[2]=m('円月回収',.44,e(.12,'return',158,.91,{radius:15,speed:430}));
kits.gearCutter.heavy=m('溜め月輪',.66,e(.21,'return',180,1.42,{radius:19,speed:435}),e(.43,'arc',72,.66,{cos:-.25}));
kits.gearBeam.normal[0]=m('ビームウィップ',.36,e(.12,'arc',103,.61,{cos:.18,off:-.32}),e(.20,'arc',107,.55,{cos:.18,off:.32}));
kits.gearBeam.heavy=m('波動ビーム',.72,e(.30,'shot',195,1.65,{radius:24,speed:380,pierce:true}));
kits.gearBeam.air=m('ビームマシンガン',.53,e(.10,'shot',120,.42,{off:-.30,radius:10,speed:360}),e(.16,'shot',127,.42,{off:-.10,radius:10,speed:360}),e(.22,'shot',127,.42,{off:.10,radius:10,speed:360}),e(.28,'shot',120,.42,{off:.30,radius:10,speed:360}));
kits.gearBeam.normal[2]=m('キャプチャービーム',.49,e(.15,'grab',73,1.28,{push:95}));
kits.gearYoyo.dash=m('ブレイクスピン',.59,e(.03,'lunge',45,0),e(.12,'burst',65,.39),e(.26,'burst',77,.44),e(.43,'burst',91,.88,{push:22}));
kits.gearYoyo.airheavy=m('ゲイザースパイラル',.84,e(.05,'lift',0,0,{speed:210}),e(.15,'burst',67,.47),e(.33,'burst',83,.55),e(.56,'burst',104,1.05));
kits.gearWhip.normal[0]=m('ウィップ',.34,e(.11,'line',137,1.0,{radius:17}),e(.12,'gather',108,0));
kits.gearWhip.normal[1]=m('巻き取り投げ',.46,e(.17,'grab',137,.78,{pull:true}),e(.32,'grab',73,.64,{push:80,throwBurst:true}));
kits.gearParasol.air=m('パラソルダイブ',.62,e(.04,'float',0,0,{seconds:.20}),e(.22,'drop',0,0),e(.42,'burst',86,1.27,{push:25}));


// Weapon-specific move behavior. Range and timing tuned for STAR CORE's arena.
const hammerFlip=(name,power,range,time,flame)=>m(name,time,
 e(.08,'arc',47,.20,{cos:-.2,flame}),e(.36,'arc',range,power,{cos:-.15,break:true,push:45,flame,tip:1.16}),e(.53,'burst',Math.min(107,range),.46,{break:true,flame}));
Object.assign(kits.gearHammer,{
 hammer1:hammerFlip('鬼殺し火炎ハンマー・壱',1.85,101,.80,true),
 hammer2:hammerFlip('鬼殺し火炎ハンマー・弐',2.35,110,.89,true),
 heavy:hammerFlip('鬼殺し火炎ハンマー',3.00,120,1.05,true),
 dash:m('ジャイアントスイング',.60,e(.03,'lunge',42,0),e(.12,'burst',79,.43,{break:true}),e(.28,'burst',93,.61,{break:true}),e(.44,'burst',103,.92,{break:true,push:32})),
 dashheavy:m('ぐりぐりハンマー',.86,e(.06,'phase',0,0,{seconds:.16}),e(.14,'burst',73,.45,{break:true}),e(.30,'burst',80,.46,{break:true}),e(.46,'burst',86,.46,{break:true}),e(.64,'burst',102,.83,{break:true,push:30})),
 air:m('大車輪',.50,e(.09,'burst',78,.61,{break:true}),e(.29,'burst',95,1.12,{break:true})),
 airheavy:m('極・大車輪',.77,e(.08,'burst',75,.44),e(.23,'burst',86,.47),e(.36,'drop',0,0),e(.53,'burst',104,1.36,{break:true,push:40}))
});
Object.assign(kits.gearNinja,{
 close:[
  m('はたき斬り',.27,e(.08,'arc',65,.95,{cos:-.25})),
  m('忍者連斬',.36,e(.08,'arc',71,.50,{cos:-.2}),e(.22,'arc',78,.66,{cos:-.25})),
  m('影・四連斬',.56,e(.06,'arc',66,.42),e(.17,'arc',70,.42),e(.28,'arc',74,.45),e(.43,'arc',88,.90,{push:26}))
 ],
 heavy:m('煙幕の術',.73,e(.04,'phase',0,0,{seconds:.19}),e(.18,'burst',86,.68,{smoke:true}),e(.39,'burst',101,1.21,{smoke:true,push:37})),
 dash:m('隠密斬り',.53,e(.03,'phase',0,0,{seconds:.14}),e(.06,'lunge',44,0),e(.17,'arc',69,.45,{cos:-.55}),e(.30,'arc',82,.95,{cos:-.65,push:22})),
 dashheavy:m('いづなおとし',.88,e(.06,'lunge',35,0),e(.21,'catch',75,.42,{hold:.60}),e(.29,'lift',0,0,{speed:235}),e(.47,'drop',0,0),e(.65,'throw',83,1.68,{push:120,throwBurst:true,smoke:true})),
 air:m('ニンジャキック',.49,e(.04,'lunge',32,0),e(.12,'drop',0,0),e(.30,'arc',78,1.30,{cos:-.30,push:36})),
 airheavy:m('桜吹雪の術',.81,e(.05,'lift',0,0,{speed:170}),e(.19,'burst',83,.57,{petals:true}),e(.37,'burst',95,.64,{petals:true}),e(.52,'drop',0,0),e(.62,'burst',103,1.02,{petals:true,push:34}))
});
Object.assign(kits.gearHand,{
 normal:[
  m('パワーパンチ',.31,e(.11,'arc',68,1.03,{cos:-.18})),
  m('つかみ投げ',.43,e(.08,'catch',74,.36,{hold:.38}),e(.29,'throw',75,1.04,{push:92})),
  m('ジャイアントスイング',.66,e(.10,'catch',76,.42,{hold:.51}),e(.27,'orbit',0,0,{sweep:3.7,seconds:.23}),e(.48,'throw',82,1.40,{push:124,throwBurst:true}))
 ],
 heavy:m('地獄車',.83,e(.10,'catch',81,.45,{hold:.66}),e(.22,'orbit',0,0,{sweep:5.4,seconds:.34}),e(.60,'throw',83,1.82,{push:152,throwBurst:true})),
 dash:m('ダッシュつかみ',.59,e(.05,'lunge',34,0),e(.20,'catch',77,.36,{hold:.36}),e(.42,'throw',79,1.38,{push:105})),
 dashheavy:m('巴投げ',.82,e(.08,'lunge',30,0),e(.23,'catch',80,.50,{hold:.48}),e(.57,'throw',81,1.72,{push:135,reverse:true,throwBurst:true})),
 air:m('空中つかみ落とし',.58,e(.10,'catch',77,.35,{hold:.42}),e(.20,'drop',0,0),e(.43,'throw',80,1.37,{push:94})),
 airheavy:m('天落し一本背負い',.85,e(.13,'catch',80,.46,{hold:.63}),e(.34,'drop',0,0),e(.61,'throw',84,1.80,{push:126,throwBurst:true}))
});
Object.assign(kits.gearSpear,{
 normal:[
  m('スピアスラスト',.30,e(.10,'line',124,1.08,{radius:14})),
  m('百れつスピア',.42,e(.07,'line',126,.38,{radius:15}),e(.19,'line',134,.41,{radius:15}),e(.31,'line',138,.49,{radius:16})),
  m('きゅうしょ突き',.46,e(.19,'line',143,1.51,{radius:17,push:29}))
 ],
 heavy:m('スピアコプター',1.15,e(.03,'lift',0,0,{speed:160}),e(.06,'float',0,0,{seconds:.82}),e(.16,'burst',71,.45,{rotor:true}),e(.34,'burst',82,.47,{rotor:true}),e(.52,'burst',86,.49,{rotor:true}),e(.74,'burst',92,.72,{rotor:true})),
 dash:m('スピアスロー',.55,e(.13,'shot',170,1.13,{radius:13,speed:375,lob:27,style:'javelin'})),
 dashheavy:m('トリプルスロー',.80,e(.20,'shot',174,.76,{off:-.25,radius:13,speed:365,lob:26,style:'javelin'}),e(.22,'shot',188,1.02,{radius:14,speed:390,lob:28,style:'javelin'}),e(.24,'shot',174,.76,{off:.25,radius:13,speed:365,lob:26,style:'javelin'})),
 air:m('スピアバラージュ',.61,e(.04,'float',0,0,{seconds:.38}),e(.13,'shot',142,.65,{radius:13,speed:410,lob:8,style:'javelin'}),e(.28,'shot',150,.70,{radius:13,speed:420,lob:8,style:'javelin'})),
 airheavy:m('ムーンドロップ',.79,e(.09,'drop',0,0),e(.30,'line',95,.86,{radius:22,push:20}),e(.48,'burst',94,1.22,{break:true,push:38}))
});
Object.assign(kits.gearArtist,{
 normal:[
  m('ブラシスラッシュ',.34,e(.11,'arc',89,1.03,{cos:-.3})),
  m('ペイントショット',.40,e(.12,'shot',139,.98,{radius:18,speed:350,style:'paint'})),
  m('ペイントトラップ',.52,e(.19,'paint',70,.47,{radius:41,ticks:2}))
 ],
 heavy:m('ペインター',.91,e(.13,'paint',52,.39,{radius:35,ticks:2,style:'canvas'}),e(.38,'shot',116,1.02,{spawnAt:52,radius:20,speed:220,pierce:true,style:'paintling'})),
 dash:m('ブラシスライド',.56,e(.06,'lunge',27,0),e(.17,'paint',30,.36,{radius:30,ticks:2}),e(.34,'arc',88,1.12,{cos:-.50})),
 dashheavy:m('創造と破壊',1.02,e(.14,'arc',68,.49,{sculpture:true}),e(.37,'arc',84,.62,{sculpture:true,cos:-.40}),e(.65,'burst',104,1.48,{sculpture:true,break:true,push:40})),
 air:m('空中ペイント',.55,e(.14,'paint',63,.50,{radius:38,ticks:2}),e(.28,'shot',108,.68,{radius:16,speed:320,style:'paint'})),
 airheavy:m('彫刻落とし',.87,e(.10,'float',0,0,{seconds:.23}),e(.28,'paint',59,.50,{radius:39,ticks:2,style:'statue'}),e(.34,'drop',0,0),e(.61,'burst',101,1.35,{sculpture:true,push:30}))
});

const ids=Object.keys(kits);
function get(w,now){return w&&kits[w.kind]&&w.until>now?w:null;}
function equip(kind,now){return kits[kind]?{kind,until:now+kits[kind].seconds,uses:-1,next:now,chain:0,chainUntil:0,action:null,guardUntil:0}:null;}
function select(w,now,mode){const k=kits[w.kind];if(!k)return null;if(mode==='close'&&k.close)return k.close[now<=w.chainUntil&&w.chainType==='close'?w.chain%3:0];if(mode==='hammer1'||mode==='hammer2')return k[mode]||k.heavy;if(mode==='airheavy')return k.airheavy||k.air;if(mode==='dashheavy')return k.dashheavy||k.heavy;if(mode==='dash')return k.dash||k.normal[0];if(mode==='air')return k.air;if(mode==='heavy')return k.heavy;return k.normal[now<=w.chainUntil&&w.chainType!=='close'?w.chain%3:0];}
function start(w,now,mode,angle,zone){if(!get(w,now)||w.next>now+1e-8||w.action)return null;const move=select(w,now,mode);if(mode==='normal'||mode==='close'){w.chain=(now<=w.chainUntil&&w.chainType===mode?w.chain+1:1)%3;w.chainType=mode;w.chainUntil=now+move.time+.65;}else{w.chain=0;w.chainUntil=0;w.chainType=null;}w.next=now+move.time;w.action={name:move.name,mode,angle,zone,start:now,end:w.next,index:0,events:move.events};return w.action;}
function due(w,now,zone){const a=w?.action;if(!a)return [];if(a.zone!==zone||!get(w,now)){w.action=null;return [];}const out=[];while(a.index<a.events.length&&a.events[a.index].t<=now-a.start+1e-8)out.push({...a.events[a.index++],angle:a.angle,mode:a.mode});if(now>=a.end-1e-8)w.action=null;return out;}
function contains(a,b,angle,ev){const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),r=b.r||14;if(ev.kind==='burst')return d<=ev.r+r;if(d>ev.r+r)return false;const x=dx*Math.cos(angle)+dy*Math.sin(angle),y=-dx*Math.sin(angle)+dy*Math.cos(angle);if(ev.kind==='line')return x>=-r&&x<=ev.r+r&&Math.abs(y)<=ev.radius+r;return d<r||x/d>=(ev.cos??.08);}
function destructible(o){return !!o&&!o.dead&&['rock','tree','wall','ruin','hay','crystal','rubble'].includes(o.kind);}
function guarded(w,now,angle,from){return !!get(w,now)&&w.kind==='gearParasol'&&w.guardUntil>now&&Math.cos(from-angle)>.25;}
return {kits,ids,get,equip,select,start,due,contains,destructible,guarded,inputMode,damageMode};
});
