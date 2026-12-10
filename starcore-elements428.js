/* STAR CORE 4.2.28 - Elemental sword schools, original choreography. */
(function(root){
'use strict';
const H=(t,r,m,k='normal',s=-.12,o=0)=>[t,r,m,k,s,o],M=(a,b,v,s=0)=>[a,b,v,s],E=(t,k,...v)=>[t,k,...v];
const A=(name,desc,time,plan)=>({name,desc,time,plan}),K=(label,color,description,rival,arts)=>({label,icon:label,color,description,name:label+'属性',rival,arts});
const kits={
fire:K('炎','#ff814b','突進・燃焼・爆発。',[155,.1,.9],[
 A('火走り','短い炎の突進',.31,{move:[M(0,.17,240)],hits:[H(.12,8,.94)],spin:1}),
 A('紅蓮突破','三段突進と爆炎',.8,{move:[M(0,.6,290)],hits:[H(.15,18,.62),H(.38,20,.65,'spin',-.6)],fx:[E(.61,'blast',0,105,1.15)],spin:2}),
 A('火柱昇斬','跳躍する火柱',.83,{jump:495,hits:[H(.16,20,.95,'air',-1)],fx:[E(.42,'blast',0,75,.75)],launch:true,spin:2}),
 A('爆炎叩き','予告地点を爆破',.78,{fx:[E(.13,'mark',110,90),E(.58,'detonate',1.85)],hits:[H(.18,5,.55)]}),
 A('灼熱車輪','走りながら四回転',.86,{move:[M(0,.65,225)],hits:[H(.13,10,.5,'spin',-1),H(.32,12,.55,'spin',-1),H(.51,15,.6,'spin',-1),H(.72,23,.95,'finisher',-1)],spin:4}),
 A('炎牙','三方向の火炎刃',.48,{fx:[E(.16,'fan',.35,.8,420,3)]}),
 A('火燕降斬','跳躍突進から着地斬り',.95,{jump:460,move:[M(0,.43,220)],dive:.35,land:[35,1.6,'heavy',-1,0],flip:2}),
 A('逆火返し','退いて爆炎を置き反撃',.68,{move:[M(0,.2,-245),M(.27,.53,290)],fx:[E(.08,'mark',0,70),E(.54,'detonate',1.2)],hits:[H(.42,18,.95,'heavy')]})
]),
ice:K('氷','#84eaff','滑走・凍結・砕氷。',[145,-.3,.8],[
 A('氷滑り','滑走しながら広く斬る',.33,{move:[M(0,.23,235)],hits:[H(.15,9,.85,'normal',-.65)]}),
 A('氷晶陣','氷柱を連続展開',.72,{fx:[E(.16,'blast',65,54,.7),E(.31,'fan',1.57,.7,350,3),E(.54,'blast',0,120,1.05)],spin:1}),
 A('凍牙突き','突進して鋭い氷槍',.48,{move:[M(0,.27,270)],fx:[E(.24,'beam',225,22,1.15)]}),
 A('氷山落とし','反転から砕氷着地',.92,{jump:430,dive:.32,land:[45,1.75,'heavy',-1,0],flip:1}),
 A('氷輪舞','円を描き回転斬り',.83,{move:[M(0,.2,115,165),M(.2,.48,140,-165)],hits:[H(.15,24,.7,'spin',-1),H(.44,30,.82,'spin',-1),H(.67,36,1.15,'finisher',-1)],spin:3}),
 A('氷結壁','氷晶三つを破裂させる',.83,{fx:[E(.13,'mark',65,52,-.55),E(.22,'mark',80,52,0),E(.31,'mark',65,52,.55),E(.67,'detonate',.77)]}),
 A('氷燕','後退ジャンプで氷刃',.76,{jump:405,move:[M(0,.36,-215)],fx:[E(.31,'fan',.3,.9,490,3)],flip:-1}),
 A('極寒旋撃','敵をまとめて粉砕',.66,{fx:[E(.23,'pull',0,112,.42),E(.46,'blast',0,105,1.42)],spin:2})
]),
thunder:K('雷','#ffe96c','高速の突き・狭い電撃・連鎖。',[205,.65,.77],[
 A('電光突き','高速踏み込み突き',.24,{move:[M(0,.12,350)],hits:[H(.10,18,.87,'normal',.56)]}),
 A('雷光奔流','三段の直線雷撃',.62,{fx:[E(.12,'beam',240,18,.63),E(.28,'beam',270,19,.66),E(.47,'beam',300,24,.87)],move:[M(0,.18,170)]}),
 A('閃雷昇撃','稲妻の跳躍突進',.69,{jump:500,move:[M(0,.25,270)],hits:[H(.11,12,.65,'air',.2),H(.35,25,1.1,'air',-.3)],launch:true,spin:1}),
 A('迅雷往復','前進と後退で二度斬り',.55,{move:[M(0,.19,380),M(.24,.43,-365)],hits:[H(.12,15,.74,'normal',.55),H(.37,16,.95,'finisher',.2,Math.PI)]}),
 A('落雷標','予告地点に落雷',.74,{fx:[E(.11,'mark',150,70),E(.47,'detonate',1.7),E(.58,'beam',200,18,.65)]}),
 A('稲妻三連','扇状の高速電撃',.5,{fx:[E(.13,'fan',.4,.72,650,3),E(.31,'beam',205,18,.77)]}),
 A('雷輪','電撃の四回転',.69,{hits:[H(.10,9,.5,'spin',-1),H(.25,15,.55,'spin',-1),H(.40,20,.6,'spin',-1)],fx:[E(.55,'blast',0,112,.92)],spin:4}),
 A('影雷','横へ回避して突進',.61,{move:[M(0,.16,0,275),M(.16,.42,355,-100)],hits:[H(.33,32,1.28,'heavy',.55)]})
]),
wind:K('風','#8cebd0','高速回転・跳躍・長距離移動。',[145,-1,.78],[
 A('風輪斬','動きながら全周斬り',.33,{move:[M(0,.23,180)],hits:[H(.11,10,.81,'spin',-1)],spin:2}),
 A('大旋風','走りながら五回転',1.0,{move:[M(0,.76,245)],hits:[H(.12,13,.46,'spin',-1),H(.30,17,.5,'spin',-1),H(.48,19,.55,'spin',-1),H(.66,24,.62,'spin',-1),H(.84,34,.93,'finisher',-1)],spin:5}),
 A('上昇竜巻','高く飛び敵を巻き上げる',.99,{jump:555,move:[M(0,.35,125)],hits:[H(.13,15,.5,'spin',-1),H(.35,20,.65,'spin',-1),H(.68,30,1,'air',-1)],spin:4,launch:true,flip:1}),
 A('逆風輪','退きながら引き寄せ反転',.8,{move:[M(0,.26,-240),M(.3,.63,255)],fx:[E(.19,'pull',0,120,.45)],hits:[H(.53,24,1.3,'finisher',-1)],spin:-3}),
 A('真空刃','長距離の三方向風刃',.55,{fx:[E(.18,'fan',.36,.85,590,3)]}),
 A('風穴','中心に吸い寄せ全周斬り',.76,{fx:[E(.13,'pull',0,155,.35),E(.33,'pull',0,125,.35),E(.56,'blast',0,118,1.1)],spin:3}),
 A('風翼滑空','弧を描く跳躍斬り',.86,{jump:450,move:[M(0,.32,295,85),M(.32,.61,200,-85)],hits:[H(.22,15,.72,'air',-.5),H(.51,24,1.12,'air',-.5)],flip:1}),
 A('突風返し','後方に風刃を放ち前進',.58,{move:[M(0,.33,330)],fx:[E(.09,'wave',Math.PI,.95,500)],hits:[H(.31,25,.95,'finisher')]})
]),
water:K('水','#4ebaff','波乗り滑走と引き潮。',[178,-.35,.83],[
 A('水面斬り','滑り込んで広く斬る',.32,{move:[M(0,.2,215,65)],hits:[H(.13,15,.84,'normal',-.48)]}),
 A('奔流乗り','大波の長距離突進',.88,{move:[M(0,.69,320)],hits:[H(.17,17,.62,'normal',-.3),H(.39,21,.65,'spin',-1)],fx:[E(.69,'fan',.48,1.0,450,3)],spin:2}),
 A('水龍昇斬','跳び上がり水刃を放つ',.86,{jump:480,move:[M(0,.36,170)],hits:[H(.17,14,.75,'air',-.5)],fx:[E(.52,'fan',.5,.8,400,3)],flip:1,launch:true}),
 A('引き潮','後退し敵を引き寄せる',.78,{move:[M(0,.33,-210)],fx:[E(.21,'pull',0,145,.45),E(.53,'blast',0,105,1.15)],hits:[H(.4,18,.68,'finisher',-.3)]}),
 A('渦潮','水を集めて多段回転',.9,{fx:[E(.15,'pull',0,135,.32),E(.4,'pull',0,110,.35),E(.68,'blast',0,114,1.1)],hits:[H(.24,10,.48,'spin',-1)],spin:4}),
 A('水鏡返し','後退して二本の水刃',.57,{move:[M(0,.21,-195)],fx:[E(.17,'wave',-.22,.83,490),E(.34,'wave',.22,.91,490)]}),
 A('滝落とし','急降下で周囲に水流',.93,{jump:450,dive:.34,land:[36,1.45,'air',-1,0],wave:true,flip:2}),
 A('潮流横断','横移動し二方向を薙ぐ',.7,{move:[M(0,.25,180,200),M(.25,.48,180,-200)],hits:[H(.17,19,.75,'normal',-.4,.65),H(.43,27,1.05,'finisher',-.5,-.65)]})
]),
stone:K('岩','#d8b892','重い一撃・落下・地割れ。',[138,-.65,1.22],[
 A('岩刃叩き','重い剣で薙ぐ',.43,{hits:[H(.21,12,1.28,'heavy',-.35)]}),
 A('大地粉砕','高く跳び大きな着地衝撃',1.07,{jump:480,dive:.43,land:[60,2.0,'heavy',-1,0],flip:2}),
 A('岩柱斬り','地面から岩柱を突き上げる',.77,{hits:[H(.27,20,1.1,'heavy',.2)],fx:[E(.48,'blast',105,73,1.1)],launch:true}),
 A('地割れ','直線に衝撃波を走らせる',.83,{fx:[E(.4,'beam',270,29,1.7)],hits:[H(.36,8,.6,'heavy')]}),
 A('大岩旋撃','重い二段薙ぎ',.87,{hits:[H(.24,32,1.03,'heavy',-1),H(.62,40,1.38,'heavy',-1)],spin:2}),
 A('砕岩連打','三度地面を強打',.98,{fx:[E(.25,'blast',50,73,.65),E(.49,'blast',70,83,.75),E(.78,'blast',95,102,1.1)]}),
 A('岩燕落下','跳び込んで叩きつける',.91,{jump:410,move:[M(0,.35,155)],dive:.27,land:[45,1.83,'heavy',-.8,0],flip:1}),
 A('鉄壁返し','退いて強い一撃を返す',.77,{move:[M(0,.18,-115),M(.35,.5,130)],hits:[H(.49,44,1.85,'heavy',-.2)]})
]),
blast:K('爆','#ffae65','予告・時限爆発・爆風跳躍。',[195,-.2,.94],[
 A('火花斬り','前方に小さな爆発',.35,{hits:[H(.12,3,.59)],fx:[E(.22,'blast',55,53,.6)]}),
 A('時限爆裂','爆発地点を三つ仕掛ける',.98,{fx:[E(.13,'mark',100,70,-.48),E(.25,'mark',145,82,0),E(.37,'mark',100,70,.48),E(.79,'detonate',.95)]}),
 A('爆風跳躍','地面を爆破し跳び上がる',.83,{jump:550,fx:[E(.12,'blast',0,105,.93)],hits:[H(.38,22,1.1,'air',-1)],spin:2,launch:true}),
 A('落星爆破','遠くで時間差の大爆発',.86,{fx:[E(.13,'mark',210,108),E(.64,'detonate',1.85)]}),
 A('連鎖爆破','前方に順次爆発',.79,{fx:[E(.17,'blast',45,54,.65),E(.36,'blast',115,63,.78),E(.55,'blast',185,76,1.03)]}),
 A('爆風退避','爆弾を置き後方へ跳ぶ',.72,{jump:375,move:[M(0,.36,-290)],fx:[E(.09,'mark',0,95),E(.53,'detonate',1.35)],flip:-1}),
 A('爆裂回転','二段回転から爆発',.77,{hits:[H(.17,20,.68,'spin',-1),H(.39,20,.75,'spin',-1)],fx:[E(.59,'blast',0,122,1.16)],spin:3}),
 A('爆裂飛刃','扇状に爆風を飛ばす',.56,{fx:[E(.17,'fan',.39,.92,440,3),E(.36,'blast',78,65,.6)]})
]),
blade:K('刃','#e9eef6','往復する飛刃と扇状射撃。',[235,.4,.78],[
 A('往復飛刃','投げた刃が手元に戻る',.36,{fx:[E(.11,'return',0,.82,570)],hits:[H(.10,-12,.38)]}),
 A('三重回転刃','三本の往復飛刃',.76,{fx:[E(.17,'return',-.36,.68,515),E(.27,'return',0,.77,570),E(.37,'return',.36,.68,515)]}),
 A('斬月乱舞','近くを三度斬る',.68,{hits:[H(.10,12,.62,'normal',-.1,-.4),H(.28,18,.67,'normal',-.1,.4),H(.49,28,1.04,'finisher',-.4)],spin:2}),
 A('燕返し飛刃','後退し往復刃を投げる',.65,{move:[M(0,.27,-215)],fx:[E(.18,'return',-.2,.91,600),E(.34,'return',.2,.91,600)]}),
 A('刃の扇','五方向の飛刃',.56,{fx:[E(.19,'fan',.24,.62,560,5)]}),
 A('双月交差','横移動し交差飛刃',.78,{move:[M(0,.25,65,160),M(.25,.53,65,-150)],fx:[E(.16,'wave',.35,.96,550),E(.44,'wave',-.35,1.05,550)]}),
 A('空転飛刃','跳躍・着地斬り・飛刃',.92,{jump:450,dive:.35,land:[28,1.22,'air',-.65,0],wave:true,spin:2,flip:2}),
 A('貫通月刃','長い直線の貫通斬撃',.59,{fx:[E(.2,'beam',305,25,1.38)]})
]),
leaf:K('草','#99df72','蔓の引き寄せと葉刃。',[174,-.4,.82],[
 A('蔓刃','前方の敵を引く',.34,{fx:[E(.13,'pull',45,83,.78)],hits:[H(.19,6,.36)]}),
 A('葉刃の庭','敵を集めて連続葉刃',.94,{fx:[E(.14,'pull',0,150,.37),E(.39,'pull',0,128,.44),E(.71,'blast',0,123,1.15)],spin:3}),
 A('蔓縄跳び','跳躍しながら引き寄せ',.81,{jump:440,move:[M(0,.22,150)],fx:[E(.15,'pull',65,94,.65)],hits:[H(.48,19,1.07,'air',-.5)],flip:1}),
 A('茨の罠','茨の範囲を作り斬る',.9,{fx:[E(.11,'mark',130,98),E(.36,'pull',110,95,.42),E(.69,'detonate',1.15)]}),
 A('木葉車輪','移動しながら葉の回転',.8,{move:[M(0,.55,195)],hits:[H(.13,15,.55,'spin',-1),H(.35,20,.67,'spin',-1),H(.59,27,1.02,'finisher',-1)],spin:4}),
 A('葉雨','五方向の葉刃から直線刃',.67,{fx:[E(.16,'fan',.32,.56,430,5),E(.44,'wave',0,1.0,480)]}),
 A('蔓返し','後退し敵を引き込み斬る',.76,{move:[M(0,.28,-205)],fx:[E(.24,'pull',65,115,.48)],hits:[H(.52,28,1.24,'heavy',-.5)]}),
 A('根走り','地面を走る三段の葉刃',.67,{fx:[E(.13,'blast',55,46,.58),E(.3,'blast',115,52,.69),E(.47,'blast',175,61,.91)]})
]),
light:K('光','#fff2ac','正確な光線と長距離放射。',[265,.72,.8],[
 A('光刃突き','細い光線で斬る',.32,{fx:[E(.13,'beam',175,13,.83)],hits:[H(.10,-10,.3,'normal',.5)]}),
 A('日輪光剣','三方向から中央強光線',.82,{fx:[E(.16,'beam',245,15,.68,-.32),E(.34,'beam',245,15,.68,.32),E(.59,'beam',315,25,1.18)]}),
 A('光柱','上昇斬りから前方光線',.78,{jump:490,hits:[H(.17,15,.83,'air',-.2)],fx:[E(.46,'beam',230,19,1.03)],launch:true}),
 A('天光落とし','遠くの一点へ光柱',.8,{fx:[E(.14,'mark',175,78),E(.54,'detonate',1.7)]}),
 A('光輪','周囲に光刃を放射',.64,{fx:[E(.22,'fan',Math.PI/2,.67,490,5),E(.42,'blast',0,95,.93)],spin:2}),
 A('閃光横断','横移動して直線光',.67,{move:[M(0,.2,60,270),M(.22,.46,120,-120)],fx:[E(.28,'beam',270,15,1.32)]}),
 A('陽光返し','後退し光線で反撃',.71,{move:[M(0,.24,-225)],fx:[E(.19,'wave',Math.PI,.67,510),E(.49,'beam',250,18,1.21)]}),
 A('光芒連射','小光刃を三度射出',.63,{fx:[E(.12,'wave',-.12,.6,690),E(.3,'wave',.12,.66,690),E(.46,'wave',0,.83,720)]})
]),
shadow:K('闇','#bc93ef','後退・奇襲・吸い寄せ。',[150,-.55,.91],[
 A('残影斬り','横に踏み出し斬る',.32,{move:[M(0,.12,-135,145),M(.12,.24,250,-120)],hits:[H(.19,13,.95,'normal',-.25)]}),
 A('暗黒引斬','引き込んで交差する二撃',.86,{move:[M(0,.18,-160),M(.35,.60,260)],fx:[E(.15,'pull',0,150,.42),E(.40,'pull',45,110,.45)],hits:[H(.46,20,.86,'heavy',-.5,-.5),H(.66,30,1.1,'finisher',-.5,.5)]}),
 A('影跳び','後方宙返りから急襲',.83,{jump:435,move:[M(0,.23,-210),M(.28,.58,345)],hits:[H(.49,30,1.28,'air',-.35)],flip:-2}),
 A('影溜まり','暗い領域で引き寄せ爆発',.9,{fx:[E(.12,'mark',100,94),E(.39,'pull',100,100,.52),E(.70,'detonate',1.24)]}),
 A('影輪','逆回転から二方向斬り',.75,{move:[M(0,.24,-125),M(.24,.52,210)],hits:[H(.17,20,.71,'spin',-1),H(.4,25,.82,'spin',-1),H(.58,32,1.03,'finisher',-1)],spin:-3}),
 A('影刃','交差する往復飛刃',.65,{fx:[E(.16,'return',-.4,.78,475),E(.34,'return',.4,.82,475)]}),
 A('黒月落とし','跳び暗い衝撃波で着地',.94,{jump:480,move:[M(0,.42,180)],dive:.35,land:[46,1.5,'air',-1,0],flip:2}),
 A('影突き','一度退いて長い貫通突き',.63,{move:[M(0,.2,-230),M(.22,.48,460)],hits:[H(.43,37,1.55,'heavy',.66)]})
])};
const commands=['9','7','3','1','UU','DD','RR','LL','RU','LD','D3','U7'];
const compatible={
fire:'cross vault spiral sweep moonfall backflip comet cyclone reverse pierce finalcutter windwheel',
ice:'crescent vault quake sweep moonfall backflip rebound cyclone reverse pierce starfan reversewheel',
thunder:'rise cross vault sweep rebound phantom comet pierce drillblade reverse finalcutter starfan',
wind:'rise crescent vault spiral rebound backflip cyclone windwheel skywheel reversewheel finalcutter starfan',
water:'crescent cross vault sweep rebound backflip comet cyclone reverse windwheel finalcutter starfan',
stone:'rise cross meteor quake sweep moonfall backflip cyclone reverse hammerfall finalcutter pierce',
blast:'rise vault meteor quake moonfall backflip phantom cyclone hammerfall finalcutter starfan sweep',
blade:'crescent cross vault rebound backflip comet reverse pierce cutterflurry finalcutter starfan drillblade',
leaf:'rise crescent cross sweep rebound backflip phantom cyclone reverse windwheel starfan skywheel',
light:'rise cross vault spiral rebound phantom comet pierce starfan finalcutter drillblade reverse',
shadow:'crescent cross moonfall rebound backflip phantom reverse pierce reversewheel finalcutter drillblade cyclone'};
const ids=k=>kits[k]?.arts.map((_,i)=>'el428_'+k+'_'+i)||[];
function commandMap(k,base){if(!kits[k])return {...base};const out={},a=ids(k),other=compatible[k].split(' ');let j=0;for(const key of Object.keys(base)){const i=commands.indexOf(key);out[key]=i>=0?a[2+i%6]:other[j++%other.length];}return out;}
const names={"fire":"焔牙斬|紅蓮焔龍・獄炎突破|炎獄昇龍|焔天爆界|灼滅紅蓮輪|三叉獄炎刃|焔翼落星|逆焔滅斬","ice":"氷華閃|絶零奥義・銀晶氷陣|凍牙穿刃|氷獄天墜|白銀氷輪|永久氷華壁|氷燕散華|絶零砕界","thunder":"紫電一閃|雷帝奥義・天雷奔流|閃雷昇天|迅雷双閃|天罰雷陣|三叉雷牙|轟雷輪舞|影雷疾駆","wind":"風牙旋刃|風神奥義・滅空大旋風|蒼天竜巻|逆嵐天輪|真空三日月|虚空風獄|天翼滑空|烈風燕返し","water":"蒼波閃|海皇奥義・蒼龍奔流|蒼龍昇天|深淵逆潮|大海渦獄|水鏡双刃|天瀑墜斬|潮龍交叉","stone":"岩王砕牙|地皇奥義・天崩地裂|岩柱昇撃|大地断層|震界双輪|三重地鳴|巨岩墜星|不動鉄壁斬","blast":"爆牙閃|爆皇奥義・終焉三連爆|爆翼昇天|紅星大爆界|轟爆連鎖|爆影退避|爆滅螺旋|爆裂星刃","blade":"銀月帰刃|銀翼奥義・三重月輪|月影乱斬|双燕帰刃|五芒月刃|双月交叉|空転銀月斬|月光貫穿","leaf":"翠蔓牙|翠皇奥義・千葉刃庭|翠蔓翔斬|茨獄結界|翠葉旋刃|万葉刃雨|翠蔓引斬|根刃地走","light":"聖光穿牙|天照奥義・日輪神光剣|黎明光柱|天光裁き|極光五芒輪|閃光天渡|陽光反界|星芒三連","shadow":"黒影一閃|冥王奥義・暗黒断界|幻影天翔|虚無影界|黒月螺旋|双影帰刃|冥月墜星|無影貫牙"};
for(const [key,list] of Object.entries(names))list.split('|').forEach((name,i)=>{kits[key].arts[i].name=name;});
// 4.2.43: three-beat elemental chains, distinct charged attacks and bounded passives.
const follow443={
 fire:[A('紅焔返し','踏み込み返し斬り',.32,{move:[M(0,.13,105)],hits:[H(.12,12,.90,'normal',-.3)]}),A('焔牙爆裂','最後に火柱',.43,{hits:[H(.13,16,.65,'finisher',-.35)],fx:[E(.27,'blast',48,52,.75)]})],
 ice:[A('銀晶返し','滑走逆斬り',.32,{move:[M(0,.15,80,75)],hits:[H(.13,14,.83,'normal',-.5)]}),A('氷華砕閃','氷晶粉砕',.44,{hits:[H(.16,19,.85,'finisher',-.5)],fx:[E(.29,'blast',46,60,.65)]})],
 thunder:[A('紫電二牙','二連突き',.29,{hits:[H(.08,12,.45,'normal',.30),H(.21,16,.52,'normal',.40)]}),A('轟雷穿閃','稲妻追撃',.40,{hits:[H(.12,14,.65,'finisher',.25)],fx:[E(.25,'beam',135,16,.78)]})],
 wind:[A('旋風返し','逆回転',.33,{hits:[H(.14,13,.82,'spin',-1)],spin:-1}),A('双嵐輪','二段風輪',.45,{hits:[H(.10,12,.45,'spin',-1),H(.30,22,.92,'finisher',-1)],spin:2})],
 water:[A('蒼波返し','横滑り水刃',.33,{move:[M(0,.18,80,-90)],hits:[H(.14,14,.89,'normal',-.4)]}),A('潮龍一閃','波刃',.43,{hits:[H(.13,12,.62,'finisher',-.4)],fx:[E(.27,'wave',0,.78,390)]})],
 stone:[A('岩牙返し','重い返し斬り',.39,{hits:[H(.20,10,1.06,'heavy',-.25)]}),A('断岩砕撃','岩片',.49,{hits:[H(.19,22,1.05,'finisher',-.4)],fx:[E(.32,'blast',38,45,.50)]})],
 blast:[A('火花返し','小爆発',.34,{hits:[H(.12,7,.67,'normal')],fx:[E(.23,'blast',38,42,.48)]}),A('紅星爆閃','時間差爆発',.47,{fx:[E(.10,'mark',45,56),E(.32,'detonate',1.12)],hits:[H(.18,13,.45,'finisher')]})],
 blade:[A('返月刃','左右月刃',.33,{hits:[H(.13,12,.72,'normal',-.4,-.45)],fx:[E(.18,'wave',.30,.43,455)]}),A('双月帰刃','二本の帰還刃',.44,{fx:[E(.12,'return',-.25,.64,500),E(.23,'return',.25,.65,500)]})],
 leaf:[A('翠葉返し','葉刃と蔓',.34,{hits:[H(.14,12,.76,'normal',-.4)],fx:[E(.22,'pull',48,58,.36)]}),A('翠輪開花','引き寄せて薙ぐ',.45,{fx:[E(.10,'pull',0,82,.34)],hits:[H(.29,20,1.0,'finisher',-1)],spin:1})],
 light:[A('閃光返し','交差光刃',.32,{fx:[E(.10,'beam',115,12,.56,-.22),E(.22,'beam',115,12,.50,.22)]}),A('日輪穿牙','集中光線',.43,{hits:[H(.13,10,.43,'finisher',.2)],fx:[E(.25,'beam',175,18,.99)]})],
 shadow:[A('影牙返し','横へ抜ける逆斬り',.33,{move:[M(0,.14,75,-100)],hits:[H(.15,13,.89,'normal',-.4)]}),A('黒月断斬','引力から交差斬り',.45,{fx:[E(.10,'pull',0,80,.36)],hits:[H(.26,23,1.05,'finisher',-.55)],spin:-1})]
};
const charged443={
 fire:['三段突進と連鎖炎柱',[E(.47,'blast',45,60,.42),E(.67,'blast',0,105,1.23)]],
 ice:['氷柱・氷刃・砕氷',[E(.12,'blast',65,54,.52),E(.24,'blast',40,56,.48),E(.37,'fan',1.15,.58,350,3),E(.62,'blast',0,120,1.13)]],
 thunder:['交差紫電と集中雷撃',[E(.12,'beam',240,18,.55,-.20),E(.26,'beam',270,19,.57,.20),E(.48,'beam',300,24,1.10)]],
 wind:['吸引回転と風刃',[E(.08,'pull',0,125,.22),E(.87,'fan',.45,.42,490,3)]],
 water:['水龍突進・波刃・水柱',[E(.52,'wave',0,.48,430),E(.69,'fan',.48,.74,450,3),E(.81,'blast',0,90,.55)]],
 stone:['大地粉砕と地割れ',[E(.17,'mark',0,92),E(.70,'detonate',.65),E(.90,'beam',165,25,.58)]],
 blast:['三つの時限爆弾と爆風',[E(.13,'mark',100,70,-.48),E(.25,'mark',145,82,0),E(.37,'mark',100,70,.48),E(.73,'detonate',1.03),E(.89,'blast',0,92,.58)]],
 blade:['帰還刃と交差月光刃',[E(.15,'return',-.36,.65,515),E(.25,'return',0,.75,570),E(.35,'return',.36,.65,515),E(.59,'fan',.30,.42,540,2)]],
 leaf:['蔓で集め葉刃の嵐',[E(.14,'pull',0,150,.35),E(.39,'pull',0,128,.39),E(.53,'fan',.65,.45,400,3),E(.77,'blast',0,123,1.15)]],
 light:['交差光線と集中神光線',[E(.12,'beam',245,15,.51,-.32),E(.28,'beam',245,15,.53,.32),E(.43,'beam',225,15,.44,-.12),E(.65,'beam',315,25,1.15)]],
 shadow:['引力と交差斬り・黒月崩壊',[E(.15,'pull',0,150,.42),E(.40,'pull',45,110,.45),E(.78,'blast',0,95,.52)]]
};
const passive443={
 fire:['燃焼・攻撃力低下','scorch',.36],ice:['凍結・砕氷・水氷連携','chill',.38],thunder:['連鎖・感電・水雷連携','shock443',.48],
 wind:['突風で吹き飛ばす','gust',1.05],water:['水濡れで鈍化、氷・雷と連携','wet',.65],stone:['装甲破砕で被ダメージ増加','crack',.90],
 blast:['時間差で周囲も巻き込む爆発','fuse',1.80],blade:['裂傷の継続ダメージ','bleed',.70],leaf:['蔓による鈍化・小回復','root443',.70],
 light:['光印で次の一撃を強化・浄化','mark443',.90],shadow:['呪いで攻撃力と移動速度低下','curse',.85]
};
for(const [k,[desc,fx]] of Object.entries(charged443)){kits[k].arts[1].desc=desc;kits[k].arts[1].plan.fx=fx;}
for(const [k,d] of Object.entries(passive443))kits[k].description=d[0]+'。';
function quick443(k,step){return follow443[k]?.[step-1]||null;}
function proc443(k,v,now,strong=false,owner=0,power=2){
 const d=passive443[k];if(!d||!v||!Number.isFinite(now)||v['cd443_'+k]>now)return null;
 v['cd443_'+k]=now+d[2];const before=v[d[1]]||0,ret={key:k,tag:d[0].split('・')[0]};
 switch(k){
 case 'fire':v.scorchStacks443=Math.min(3,(before>now?v.scorchStacks443||0:0)+(strong?2:1));v.scorch=now+2.4;ret.tag='燃焼';break;
 case 'ice':if(v.wet>now){v.wet=0;v.chill=now+2;ret.tag='水氷連携';}else{v.chill=now+1;ret.tag='冷却';}break;
 case 'thunder':if(v.wet>now){v.wet=0;v.shock443=now+2;ret.tag='水雷連携';}else{v.shock443=now+.85;ret.tag='感電';}break;
 case 'wind':v.gust=now+.25;ret.push=strong?50:26;ret.tag='突風';break;
 case 'water':v.wet=now+2.6;ret.tag='水濡れ';break;
 case 'stone':v.crack=now+1.8;ret.tag='装甲破砕';break;
 case 'blast':if(v.fuseAt443>now)return null;v.fuse=now+.65;v.fuseAt443=now+.65;v.fuseOwner443=owner;v.fusePower443=Math.min(1.6,Math.max(.55,power*.30));ret.tag='起爆印';break;
 case 'blade':if(!(v.bleed>now))v.bleedNext443=now+.55;v.bleed=now+1.8;v.bleedOwner443=owner;v.bleedPower443=Math.min(.45,Math.max(.18,power*.08));ret.tag='裂傷';break;
 case 'leaf':v.root443=now+1.25;ret.heal=.16;ret.tag='蔓縛り';break;
 case 'light':v.mark443=now+1.4;ret.cleanse=true;ret.tag='光印';break;
 case 'shadow':v.curse=now+2.25;ret.tag='呪い';break;
 }return ret;
}
function bonus443(v,now){return !v?1:v.mark443>now?1.18:v.crack>now?1.12:1;}
function consume443(v,now){if(v?.mark443>now)v.mark443=0;}
function speed443(v,now){if(!v)return 1;return Math.min(v.wet>now?.78:1,v.root443>now?.72:1,v.curse>now?.86:1,v.shock443>now?.80:1,v.chill>now?.86:1);}
function power443(v,now,field=false){if(!v)return 1;return Math.min(v.curse>now?.80:1,!field&&v.scorch>now?.82:1);}
function ticks443(v,now){const out=[];if(!v)return out;if(v.fuseAt443>0&&v.fuseAt443<=now){out.push({kind:'fuse',owner:v.fuseOwner443,power:v.fusePower443});v.fuseAt443=0;v.fuse=0;}if(v.bleed>now&&v.bleedNext443<=now){out.push({kind:'bleed',owner:v.bleedOwner443,power:v.bleedPower443});v.bleedNext443=now+.55;}return out;}
function active443(v,now){return Object.entries(passive443).filter(([k,d])=>v?.[d[1]]>now).map(([k])=>k);}
function mobility443(q){return !q?1:q.quick?.84:q.plan?.land?.length?.22:q.plan?.fx?.some(e=>e[1]==='mark')?.32:.40;}
function motion443(charging,heavy,attacking,spin){return spin?.95:charging?.80:heavy?.58:attacking?.96:1;}
function dodge443(x,y){return Math.hypot(x,y)<.16?'jump':'dash';}
function commandGate443(q,d,now){if(q.travelGate){if(d===null){q.travelGate=false;q.last=null;q.neutral=true;}return false;}return now-(q.startedAt??-Infinity)>=115;}

// 4.2.30: preserve attack identity while limiting elemental range creep.
function tuneReach(key,plan){
 const ranged=['light','blade'].includes(key),cap=ranged?245:210;
 for(const h of plan.hits||[])h[1]=Math.min(key==='stone'?42:34,h[1]);
 if(plan.land)plan.land[0]=Math.min(key==='stone'?42:34,plan.land[0]);
 for(const e of plan.fx||[]){
  if(e[1]==='beam'){e[2]=Math.min(cap,e[2]);e[3]=Math.min(e[3],key==='stone'?28:25);}
  else if(['mark','blast','pull'].includes(e[1])){
   e[2]=Math.min(ranged?175:150,e[2]);e[3]=Math.min(key==='stone'?110:100,e[3],cap-e[2]);
  }
 }
}
for(const [k,kit] of Object.entries(kits)){
 for(const art of kit.arts)tuneReach(k,art.plan);
 kit.rival[0]=Math.min(['light','blade'].includes(k)?205:175,kit.rival[0]);
}
for(const [k,arts] of Object.entries(follow443))for(const a of arts)tuneReach(k,a.plan);
const api={kits,ids,commandMap,quick443,passive443,proc443,bonus443,consume443,speed443,power443,ticks443,active443,mobility443,motion443,dodge443,commandGate443};if(typeof module==='object'&&module.exports)module.exports=api;else root.StarCoreElements428=api;
})(typeof globalThis==='object'?globalThis:this);
