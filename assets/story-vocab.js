"use strict";

// Numbers refer to existing Elder word IDs, even if a story teaches them first.
// Keep other IDs stable across saves. In particular, 橋 and 箸 are different words.
const STORY_VOCAB = {
  ice: ["氷","こおり","koori","ice","Hold the o for two beats. 氷は要りますか asks if you’d like ice."],
  howMany: ["いくつ","いくつ","ikutsu","how many items?","Answer with an item counter such as 一つ or 二つ.",["幾つ"]],
  afterThat: ["そのあと","そのあと","sono ato","after that","そのあとは asks what comes next. Give the next step in the route.",["その後"]],
  youreWelcome: ["どういたしまして","どういたしまして","dou itashimashite","you’re welcome","Use this to respond to a thank-you.",["どう致しまして"]],
  tokyo: ["東京","とうきょう","toukyou","Tokyo","Hold both long vowels. 東京まで means as far as Tokyo."],
  kyoto: ["京都","きょうと","kyouto","Kyoto","Listen for the long kyo at the start. Tokyo starts with a long to."],
  aisle: ["通路側","つうろがわ","tsuurogawa","aisle side","通路 is the passage. Add 側 to ask for an aisle seat."],
  payment: ["お支払い","おしはらい","oshiharai","payment (polite)","When you hear お支払いは, give the payment method followed by で."],
  dineIn: ["店内","てんない","tennai","inside the shop","店内で means for here when ordering food."],
  takeout: ["持ち帰り","もちかえり","mochikaeri","takeout","You may hear お持ち帰り. Say 持ち帰りで to ask for your food to go.",["お持ち帰り","おもちかえり","omochikaeri"]],
  bridge: ["橋","はし","hashi","bridge","Look for 橋 on a map. Chopsticks sound similar but are written 箸."],
  cross: ["渡ります","わたります","watarimasu","cross (polite)","橋を渡ります means “I’ll cross the bridge.” Say を as o."],
  forest: ["森","もり","mori","forest","森 contains three trees. Look for it on the forest route."],
  through: ["通ります","とおります","toorimasu","go through (polite)","Hold the first o. 森を通ります means “I’ll go through the forest.”"],
  first: ["先に","さきに","saki ni","first / ahead of time","先に食べましょう suggests eating before doing something else."],
  eat: ["食べましょう","たべましょう","tabemashou","let’s eat","食事をします means “have a meal.” Answer with 食べましょう to suggest eating."],
  boat: ["船","ふね","fune","boat","Use に before the verb when you board a boat or train."],
  board: ["乗りましょう","のりましょう","norimashou","let’s get on board","乗ります means “I’ll board.” Change ます to ましょう to invite someone."],
  hut: ["小屋","こや","koya","hut","小屋で means “at the hut.” で marks where you do something."],
  rest: ["休みましょう","やすみましょう","yasumimashou","let’s rest","休みますか asks about taking a break. ここで means “here.”"],
  top: ["上まで","うえまで","ue made","up to the top","上 means “up” or “above.” まで tells you how far."],
  climb: ["登りましょう","のぼりましょう","noborimashou","let’s climb","登ります means “I’ll climb.” Listen for the invitation ending ましょう."],
  sun: ["太陽","たいよう","taiyou","sun","太陽の扉 is the sun door. の links two nouns."],
  door: ["扉","とびら","tobira","door / gate","Listen for 月 or 太陽 before の扉 to tell the doors apart."],
  open: ["開けます","あけます","akemasu","open something (polite)","扉を開けます means “I’ll open the door.” Add か to ask a question."],
  heavy: ["重い","おもい","omoi","heavy","荷物が重いです means “The luggage is heavy.”"],
  carry: ["持ちましょうか","もちましょうか","mochimashou ka","shall I carry it?","持ちます means “I’ll carry it.” The ending ましょうか makes an offer."],
  put: ["置いてください","おいてください","oite kudasai","please put it down","置いて comes from 置く, to put. Say ここに first to specify where."],
  together: ["一緒に","いっしょに","issho ni","together","Pause for the small っ. Add 行きましょう to invite someone along."],
  go: ["行きましょう","いきましょう","ikimashou","let’s go","行きます means “I’ll go.” With ましょう you invite someone to join you."],
  turn: ["曲がってください","まがってください","magatte kudasai","please turn","Put 右に or 左に first to say which way to turn."],
  seat: ["席","せき","seki","seat","どの席 means “which seat.” Listen for it at restaurants and stations."],
  window: ["窓側","まどがわ","madogawa","window side","窓 is a window. Add 側 to ask for the window side."],
  when: ["いつ","いつ","itsu","when","次の船はいつですか asks when the next boat is."],
  tickets: ["二枚","にまい","nimai","two flat things / tickets","枚 counts flat things like tickets. 二人 counts people."],
  coat: ["コート","こーと","kooto","coat","Hold the o for the long mark ー. コートをどうぞ offers your coat."],
  offer: ["どうぞ","どうぞ","douzo","go ahead / here you are","Use this to offer something or to let someone go first."],
  warm: ["温かい","あたたかい","atatakai","warm to the touch","Put 温かい before a drink or meal to describe its temperature."],
  hurts: ["痛い","いたい","itai","painful / it hurts","羽が痛いです means “My wing hurts.”"],
  okay: ["大丈夫","だいじょうぶ","daijoubu","okay / all right","大丈夫ですか asks “Are you okay?” 大丈夫です can also politely decline an offer."],
  stay: ["います","います","imasu","be present (person or animal)","ここにいます means “I’m here” or “I’ll stay here.”"],
  speak: ["話してください","はなしてください","hanashite kudasai","please speak","Use ゆっくり first to ask someone to speak slowly."],
  home: ["ただいま","ただいま","tadaima","I’m home","The person arriving says this. The person at home answers おかえりなさい."],
  welcome: ["おかえりなさい","おかえりなさい","okaerinasai","welcome home","Say this back when you hear ただいま.",["お帰りなさい"]],
  meet: ["また会えて","またあえて","mata aete","to see you again (before “I’m glad”)","また means “again.” 会えて gives the reason for being glad."],
  glad: ["うれしいです","うれしいです","ureshii desu","I’m glad","Put また会えて first to say you’re glad to see someone again.",["嬉しいです"]],
  wait: ["待ってください","まってください","matte kudasai","please wait","ちょっと means “a moment.” Put it before this request."],
  family: ["家族","かぞく","kazoku","family","家族です means “They’re family.”"],
  star: ["星","ほし","hoshi","star","星がいいです means “I’d like a star.”"],
  rabbit: ["うさぎ","うさぎ","usagi","rabbit","Use うさぎです to say “It’s a rabbit.”",["兎"]],
  cat: ["猫","ねこ","neko","cat","猫ですか asks “Is it a cat?”"],
  doIt: ["やります","やります","yarimasu","I’ll do it","私がやります emphasizes that you’ll be the one to do it."],
  red: ["赤","あか","aka","red (color name)","赤にします means “I’ll take red.” Before a noun use 赤い."],
  blue: ["青","あお","ao","blue (color name)","青にします means “I’ll take blue.” Before a noun use 青い."],
  cold: ["冷たい","つめたい","tsumetai","cold to the touch","Use this for a cold drink. For cold weather, use 寒い."],
  understood: ["わかりました","わかりました","wakarimashita","I understand / got it","Use this after someone explains something to you.",["分かりました"]],
  enough: ["けっこうです","けっこうです","kekkou desu","no more, thank you","With いいえ first, this politely declines an offer.",["結構です"]],
  bag: ["かばん","かばん","kaban","bag for carrying things","A handbag or schoolbag is a かばん. A checkout bag is a ふくろ.",["鞄"]],
  color: ["何色","なにいろ","nani iro","what color","Add でしたか to ask about the color of something someone saw."],
  drank: ["飲みました","のみました","nomimashita","drank (polite)","何を飲みましたか asks what someone drank. Listen for the past ending ました."],
  car: ["号車","ごうしゃ","gousha","train car (after a number)","一号車 is car one. 何号車 asks which car. 番線 is for a platform."],
  was: ["でしたか","でしたか","deshita ka","was it? (polite ending)","The past of です is でした. Add か to turn it into a question."],
  bought: ["買いました","かいました","kaimashita","bought (polite)","買います means “buy.” Change ます to ました for the past."]
};

const FORK_WORDS = [
  ["bridge","cross","forest","through"], ["first","eat","boat","board"],
  ["hut","rest","top","climb"], [49,"sun","door","open"]
];
const GUARDIAN_WORDS = [
  [83,"heavy","carry",21,"put"], ["together","go",25,"turn"],
  [66,"seat","window",69], [59,"when",51,"tickets",15],
  ["coat","offer","warm",11], ["hurts","okay",21,"stay"],
  [90,"speak",91,69], ["home","welcome","meet","glad"]
];
const FRIEND_WORDS = {
  thanks:1, tomorrow:47, yes:2, no:3, please:69, pass:"okay", now:45, wait:"wait",
  together:"together", here:21, friend:8, family:"family", moon:49, star:"star",
  rabbit:"rabbit", cat:"cat", left:26, right:25, you:"offer", me:"doIt", red:"red", blue:"blue",
  tea:11, water:10, price:19, pick:61, one:67, two:68, hot:"warm", cold:"cold",
  station:28, shop:23, again:91, understand:"understood", morning:86, night:88
};
const REGION_WORDS = [[0,2,3,1],[19,11,15,"enough"],[28,20,91,25,26]];
const WITNESS_WORDS = [["bag","color"],[18,"drank"],["car","was"],[18,"bought"]];
