"use strict";

// The order of chapters, routes and phrase pairs is part of the save format.
// Each reply includes a model, reading, meaning and alternate ways to say it.
const DAWN = [
  {
    site:"Reed Crossing", note:"River", title:"The bell without a sound",
    scene:"Hana catches a falling bell in her apron. It should have woken the whole village. Four little footprints lead away from the empty tower.",
    line:"橋を渡りますか？ 森を通りますか？|Hashi o watarimasu ka? Mori o toorimasu ka?|Shall we cross the bridge or go through the forest?",
    roads:[
      {name:"Reed Otter",place:"The bridge",moves:["drift","nip","chime","wind","rush"],
       reply:["橋を渡ります。","hashi o watarimasu","I’ll cross the bridge.",["はしをわたります","橋","はし","hashi","hashi wo watarimasu","橋を渡りましょう","はしをわたりましょう","hashi o watarimashou"]],
       arrival:"A little otter blocks the bridge. It’s carrying a tower of parcels. The top one hums.",
       accord:"You lift the parcel together. The otter shakes out its paws and taps the River note on the railing.",
       win:"The otter dives over the railing. A parcel splits open and the River note rolls to your feet."},
      {name:"Maple Tanuki",place:"The forest",moves:["chime","drift","nip","wind","rush"],
       reply:["森を通ります。","mori o toorimasu","I’ll go through the forest.",["もりをとおります","森","もり","mori","mori wo toorimasu","森を通りましょう","もりをとおりましょう","mori o toorimashou"]],
       arrival:"A tanuki with a maple leaf on its head has drawn the same crossroads eleven times. Each map points a different way.",
       accord:"The tanuki finds its den. A dozen little paws drum the River note against the floor.",
       win:"The tanuki vanishes in a flurry of maps. On the back of the last one is the River note."}
    ]
  },
  {
    site:"Tide Market", note:"Tide", title:"Supper for a shadow",
    scene:"The market is wide awake. Every bowl of soup reflects the same empty chair. Somewhere a spoon is tapping in time with the waves.",
    line:"先に食事をしますか？ 船に乗りますか？|Saki ni shokuji o shimasu ka? Fune ni norimasu ka?|Shall we eat first or take the boat?",
    roads:[
      {name:"Ember Cat",place:"The noodle shop",moves:["veil","drift","nip","chime","leap"],
       reply:["先に食べましょう。","saki ni tabemashou","Let’s eat first.",["さきにたべましょう","食べましょう","たべましょう","tabemashou","先に食べます","さきにたべます","saki ni tabemasu","食事をしましょう","しょくじをしましょう","shokuji o shimashou"]],
       arrival:"A cat in a cook’s apron guards the stove. It has set the table for two hundred. You and Hana are the only customers.",
       accord:"The cat settles into the spare chair. When it purrs, every bowl in the shop sings the Tide note.",
       win:"The cat ducks under a table. The last pot boils over, whistling the Tide note."},
      {name:"Anchor Crab",place:"The ferry",moves:["wind","rush","drift","steal","nip"],
       reply:["船に乗りましょう。","fune ni norimashou","Let’s take the boat.",["ふねにのりましょう","船に乗ります","ふねにのります","fune ni norimasu","船","ふね","fune"]],
       arrival:"The ferry is tied up with a hundred knots. A crab in a captain’s cap is stamping tickets with both claws.",
       accord:"The crab slips an extra ticket into your hand. Punching it makes the sound of the Tide note.",
       win:"The crab loosens its grip. The boat swings against the dock and knocks the Tide note free."}
    ]
  },
  {
    site:"Cloud Steps", note:"Wind", title:"The weight of one feather",
    scene:"The mountain path has lifted clean off the ground. A trail of feathers runs up the right side. Warm light spills from a hut on the left.",
    line:"小屋で休みますか？ 上まで登りますか？|Koya de yasumimasu ka? Ue made noborimasu ka?|Rest in the hut or climb to the top?",
    roads:[
      {name:"Snow Hare",place:"The mountain hut",moves:["ice","nip","wind","rush","drift"],
       reply:["ここで休みましょう。","koko de yasumimashou","Let’s rest here.",["ここでやすみましょう","休みましょう","やすみましょう","yasumimashou","ここで休みます","ここでやすみます","koko de yasumimasu"]],
       arrival:"A shivering hare has built a nest of woolly hats. The kettle beside it is frozen solid.",
       accord:"The hare pulls a hat over each ear. The kettle whistles again. You can hear the Wind note in the steam.",
       win:"The hare leaps into a snowbank. A gust tears through the hut and rattles the Wind note out of the kettle."},
      {name:"Kite Crane",place:"The summit",moves:["steal","wind","rush","chime","drift"],
       reply:["上まで登りましょう。","ue made noborimashou","Let’s climb to the top.",["うえまでのぼりましょう","登りましょう","のぼりましょう","noborimashou","上まで登ります","うえまでのぼります","ue made noborimasu"]],
       arrival:"A crane is tethered to the summit by a single strand of kite string. It lashes out whenever anyone reaches for the knot.",
       accord:"You untie the string together. The crane circles the mountain once and sings the Wind note down to you.",
       win:"The knot snaps. The crane flies off without a sound, but its last feather carries the Wind note."}
    ]
  },
  {
    site:"Bell Tower", note:"Dawn", title:"One voice short",
    scene:"Three notes settle inside the bell. At the top of the tower a voice calls from behind two painted doors. It sounds like yours.",
    line:"月の扉と太陽の扉、どちらを開けますか？|Tsuki no tobira to taiyou no tobira, dochira o akemasu ka?|Which door will you open, the moon or the sun?",
    roads:[
      {name:"Moon Dragon",place:"The moon door",moves:["ice","chime","wind","rush","steal","drift"],
       reply:["月の扉を開けます。","tsuki no tobira o akemasu","I’ll open the moon door.",["つきのとびらをあけます","月の扉","つきのとびら","tsuki no tobira","月","つき","tsuki","月がいいです","つきがいいです","tsuki ga ii desu"]],
       arrival:"A dragon moves its mouth in silence. Then a thousand words tumble out at once. It has forgotten how to wait for an answer.",
       accord:"The dragon lets you set the pace. For the first time in a hundred years, it hears someone answer. It gives you the Dawn note.",
       win:"The torrent of words breaks. One last sound hangs in the air. It is the Dawn note."},
      {name:"Sun Phoenix",place:"The sun door",moves:["veil","nip","wind","rush","chime","leap"],
       reply:["太陽の扉を開けます。","taiyou no tobira o akemasu","I’ll open the sun door.",["たいようのとびらをあけます","太陽の扉","たいようのとびら","taiyou no tobira","太陽","たいよう","taiyou","太陽がいいです","たいようがいいです","taiyou ga ii desu"]],
       arrival:"A phoenix has flown around the world looking for the village. Its nest is still here. Nobody has been awake to welcome it home.",
       accord:"The phoenix folds its burning wings and steps over the threshold. The Dawn note is tucked under its heart.",
       win:"A single ember lands in the empty nest. It rings with the Dawn note."}
    ]
  }
];

const DAWN_LINES = [
  // prompt | reading | meaning, objective, accepted reply, two decoys, coaching, response
  ["この荷物、重いです。|Kono nimotsu, omoi desu.|This luggage is heavy.",
   "Offer to carry it.",["持ちましょうか。","mochimashou ka","Shall I carry it?",["もちましょうか","荷物を持ちましょうか","にもつをもちましょうか","nimotsu o mochimashou ka","持ちますよ","もちますよ","mochimasu yo"]],
   [5,6],"The ending ましょうか makes an offer.","助かります！|Tasukarimasu!|That’s a big help!"],
  ["どこに置きましょうか？|Doko ni okimashou ka?|Where shall I put it?",
   "Point out where to set the parcel down. Ask for it here.",["ここに置いてください。","koko ni oite kudasai","Please put it here.",["ここにおいてください","ここにお願いします","ここにおねがいします","koko ni onegaishimasu","ここです","koko desu"]],
   [3,7],"ここに gives the destination. 置いて means to put something down.","ここですね。|Koko desu ne.|Right here, then."],
  ["道に迷いました。|Michi ni mayoimashita.|I’ve lost my way.",
   "Invite the tanuki to walk with you.",["一緒に行きましょう。","issho ni ikimashou","Let’s go together.",["いっしょにいきましょう","一緒に行きませんか","いっしょにいきませんか","issho ni ikimasen ka"]],
   [1,6],"一緒に means together. ましょう invites someone to join you.","はい、ぜひ！|Hai, zehi!|Yes, please!"],
  ["次はどっちですか？|Tsugi wa docchi desu ka?|Which way next?",
   "The sign points right. Give directions.",["右に曲がってください。","migi ni magatte kudasai","Turn right, please.",["みぎにまがってください","右にまがってください","右です","みぎです","migi desu","右","みぎ","migi"]],
   [4,9],"右 is right. 曲がってください asks someone to turn.","あっ、家が見えます！|A, ie ga miemasu!|Oh, I can see my house!"],
  ["何名様ですか？|Nanmei sama desu ka?|How many people?",
   "There are two of you. Ask for a table.",["二人です。","futari desu","There are two of us.",["ふたりです","2人です","二人","ふたり","futari","二人ですお願いします","ふたりですおねがいします","futari desu onegaishimasu"]],
   [7,12],"二人 counts two people. 二つ counts two things.","二名様ですね。|Nimei sama desu ne.|A party of two."],
  ["どの席がいいですか？|Dono seki ga ii desu ka?|Which seats would you like?",
   "Ask for seats by the window.",["窓側をお願いします。","madogawa o onegaishimasu","By the window, please.",["まどがわをおねがいします","窓側でお願いします","まどがわでおねがいします","madogawa de onegaishimasu","窓側がいいです","まどがわがいいです","madogawa ga ii desu"]],
   [9,1],"窓 means window. The ending 側 means side.","こちらへどうぞ。|Kochira e douzo.|Right this way."],
  ["今日の船はもう出ました。|Kyou no fune wa mou demashita.|Today’s boat has already left.",
   "Ask when the next boat leaves.",["次の船はいつですか？","tsugi no fune wa itsu desu ka","When is the next boat?",["つぎのふねはいつですか","次はいつですか","つぎはいつですか","tsugi wa itsu desu ka","次の船は何時ですか","つぎのふねはなんじですか","tsugi no fune wa nanji desu ka"]],
   [4,13],"次の means next. いつ asks when.","明日の朝です。|Ashita no asa desu.|Tomorrow morning."],
  ["切符は何枚ですか？|Kippu wa nanmai desu ka?|How many tickets?",
   "Buy two tickets. Use the counter for flat objects.",["二枚ください。","nimai kudasai","Two tickets, please.",["にまいください","2枚ください","二枚お願いします","にまいおねがいします","nimai onegaishimasu","切符を二枚ください","きっぷをにまいください","kippu o nimai kudasai"]],
   [4,5],"枚 counts flat things such as tickets. 二枚 is にまい.","はい、二枚です。|Hai, nimai desu.|Here are your two tickets."],
  ["寒いですね。|Samui desu ne.|It’s cold, isn’t it?",
   "Offer the hare your coat.",["コートをどうぞ。","kooto o douzo","Here, take my coat.",["こーとをどうぞ","コートどうぞ","kooto douzo","このコートをどうぞ","kono kooto o douzo","コートを使ってください","kooto o tsukatte kudasai"]],
   [0,9],"どうぞ goes with something you offer to someone.","暖かいです！|Atatakai desu!|It’s warm!"],
  ["何を飲みますか？|Nani o nomimasu ka?|What will you drink?",
   "Ask for warm tea.",["温かいお茶をください。","atatakai ocha o kudasai","Warm tea, please.",["あたたかいおちゃをください","温かいお茶をお願いします","あたたかいおちゃをおねがいします","atatakai ocha o onegaishimasu","熱いお茶をください","あついおちゃをください","atsui ocha o kudasai"]],
   [8,5],"Put 温かい before the drink to ask for it warm.","一緒に飲みましょう。|Issho ni nomimashou.|Let’s have some together."],
  ["羽が痛いです。|Hane ga itai desu.|My wing hurts.",
   "Ask if the crane is okay.",["大丈夫ですか？","daijoubu desu ka","Are you okay?",["だいじょうぶですか","大丈夫","だいじょうぶ","daijoubu","お体は大丈夫ですか","okarada wa daijoubu desu ka"]],
   [12,6],"Add か to 大丈夫です to turn reassurance into a question.","少し怖いです。|Sukoshi kowai desu.|I’m a little scared."],
  ["そばにいてくれますか？|Soba ni ite kuremasu ka?|Will you stay with me?",
   "Promise that you’ll stay here.",["ここにいます。","koko ni imasu","I’ll stay here.",["ここに居ます","はいここにいます","hai koko ni imasu","そばにいます","soba ni imasu","ここにいますよ","koko ni imasu yo"]],
   [3,14],"Use います for the presence of a person or an animal.","もう怖くありません。|Mou kowaku arimasen.|I’m not scared anymore."],
  ["話すのが速すぎますか？|Hanasu no ga hayasugimasu ka?|Am I speaking too fast?",
   "Ask the dragon to speak slowly.",["ゆっくり話してください。","yukkuri hanashite kudasai","Please speak slowly.",["ゆっくりはなしてください","もう少しゆっくり話してください","もうすこしゆっくりはなしてください","mou sukoshi yukkuri hanashite kudasai","ゆっくりお願いします","ゆっくりおねがいします","yukkuri onegaishimasu"]],
   [13,10],"ゆっくり means slowly. 話してください asks someone to speak.","はい。ゆっくり話します。|Hai. Yukkuri hanashimasu.|Okay. I’ll speak slowly."],
  ["聞こえましたか？|Kikoemashita ka?|Could you hear me?",
   "Ask to hear it one more time.",["もう一度お願いします。","mou ichido onegaishimasu","One more time, please.",["もういちどおねがいします","もう一度おねがいします","もう一回お願いします","もういっかいおねがいします","mou ikkai onegaishimasu","もう一度言ってください","もういちどいってください","mou ichido itte kudasai"]],
   [12,15],"もう一度 asks for a repeat. ゆっくり asks for a slower pace.","おはようございます。|Ohayou gozaimasu.|Good morning."],
  ["ただいま。|Tadaima.|I’m home.",
   "Welcome the phoenix home.",["おかえりなさい。","okaerinasai","Welcome home.",["お帰りなさい","おかえり","okaeri","お帰り"]],
   [15,11],"The customary reply to ただいま is おかえりなさい.","ずっと聞きたかった言葉です。|Zutto kikitakatta kotoba desu.|I’ve waited so long to hear that."],
  ["待たせてごめんね。|Matasete gomen ne.|Sorry I kept you waiting.",
   "Tell the phoenix you’re glad to see it again.",["また会えてうれしいです。","mata aete ureshii desu","I’m glad to see you again.",["またあえてうれしいです","また会えて嬉しいです","会えて嬉しいです","会えてうれしいです","あえてうれしいです","aete ureshii desu"]],
   [10,13],"会えて means being able to meet. うれしい says you’re glad.","私もです。|Watashi mo desu.|Me too."]
].map(([ask,goal,answer,other,tip,reply])=>({ask:storyLine(ask),goal,answer,other,tip,reply:storyLine(reply)}));

DAWN.forEach((c,i)=>c.roads.forEach((r,j)=>{ FRIEND_REPLIES["door"+i+j]=r.reply; }));
DAWN_LINES.forEach((p,k)=>{ FRIEND_REPLIES["dawn"+k]=p.answer; });
