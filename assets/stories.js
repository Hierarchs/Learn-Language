"use strict";

// Each reply has a stable key. A branch has its own follow-up and two
// outcomes. Saved paths index these choices in order, never by translated text.
const FRIENDS = [
  { id:"hana", name:"Hana", kana:"はな", role:"Lantern maker", home:"Paper workshop", keepsake:"Paper rabbit", hue:"#ffc192",
    bio:"Hana can fold any animal from paper. She has yet to make one that stays put." },
  { id:"ren", name:"Ren", kana:"れん", role:"Courier", home:"Cedar Hollow", keepsake:"Brass bell", hue:"#92e2c2",
    bio:"Ren knows every shortcut in the forest. He still takes the long way when his little sister comes along." },
  { id:"yuki", name:"Yuki", kana:"ゆき", role:"Tea seller", home:"Lantern Quay", keepsake:"Painted cup", hue:"#ffb7cf",
    bio:"Yuki takes tea very seriously. Her customers include three fishermen and one extremely picky cat." },
  { id:"sora", name:"Sora", kana:"そら", role:"Station keeper", home:"Snowbell Pass", keepsake:"Star ticket", hue:"#a5daff",
    bio:"Sora keeps the trains on time. There’s one train he’s been waiting years to see." }
];

const FRIEND_REPLIES = {
  thanks:["みんな、ありがとう！","minna, arigatou","Thank you, everyone!",["皆ありがとう","みんなありがとう","ありがとう","ありがとうございます","有難う","arigatou","arigatou gozaimasu","みんなありがとうございます"]],
  tomorrow:["また明日！","mata ashita","See you tomorrow!",["またあした","じゃあまた明日","じゃあまたあした","jaa mata ashita","はいまたあした","はいまた明日","hai mata ashita"]],
  yes:["はい。","hai","Yes.",["うん","un","はいそうです","はい、そうです","hai sou desu","そうです","sou desu"]],
  no:["いいえ。","iie","No.",["ううん","uun","いいえちがいます","いいえ違います","iie chigaimasu"]],
  please:["はい、お願いします。","hai, onegaishimasu","Yes, please.",["はい","hai","お願いします","おねがいします","はいおねがいします","onegaishimasu","はいお願い致します","うん","un"]],
  pass:["いいえ、大丈夫です。","iie, daijoubu desu","No, thanks.",["いいえ","iie","いいえだいじょうぶです","だいじょうぶです","大丈夫です","daijoubu desu","結構です","けっこうです","kekkou desu","いいえ結構です","iie kekkou desu"]],
  now:["今、行きましょう。","ima, ikimashou","Let’s go now.",["いまいきましょう","今","いま","ima","いまです","今です","ima desu","行きましょう","ikimashou"]],
  wait:["ちょっと待ってください。","chotto matte kudasai","Wait a moment.",["ちょっとまってください","待って","まって","ちょっと待って","ちょっとまって","待ってください","matte","matte kudasai","chotto matte"]],
  together:["一緒に行きましょう。","issho ni ikimashou","Let’s go together.",["いっしょにいきましょう","一緒に","いっしょに","issho ni","行きましょう","いきましょう","ikimashou","はい","hai"]],
  here:["ここで待ちます。","koko de machimasu","I’ll wait here.",["ここでまちます","待ちます","まちます","machimasu","ここで","koko de","いいえ","iie"]],
  friend:["友達です。","tomodachi desu","A friend.",["ともだちです","友だちです","友達","ともだち","tomodachi","私の友達です","わたしのともだちです","watashi no tomodachi desu"]],
  family:["家族です。","kazoku desu","Family.",["かぞくです","家族","かぞく","kazoku","私の家族です","わたしのかぞくです","watashi no kazoku desu"]],
  moon:["月がいいです。","tsuki ga ii desu","The moon, please.",["つきがいいです","月","つき","tsuki","月です","つきです","tsuki desu","月にします","つきにします","tsuki ni shimasu"]],
  star:["星がいいです。","hoshi ga ii desu","A star, please.",["ほしがいいです","星","ほし","hoshi","星です","ほしです","hoshi desu","星にします","ほしにします","hoshi ni shimasu"]],
  rabbit:["うさぎです。","usagi desu","A rabbit.",["兎です","ウサギ","兎","うさぎ","usagi"]],
  cat:["猫です。","neko desu","A cat.",["ねこです","猫","ねこ","neko"]],
  left:["左です。","hidari desu","Left.",["左","ひだり","ひだりです","hidari","左に","ひだりに","hidari ni"]],
  right:["右です。","migi desu","Right.",["右","みぎ","みぎです","migi","右に","みぎに","migi ni"]],
  you:["どうぞ。","douzo","Go ahead.",["どうぞどうぞ","douzo douzo","お先にどうぞ","おさきにどうぞ","osaki ni douzo"]],
  me:["私がやります。","watashi ga yarimasu","I’ll do it.",["わたしがやります","私が","わたしが","watashi ga","やります","yarimasu","私","わたし","watashi"]],
  red:["赤にします。","aka ni shimasu","I’ll take red.",["あかにします","赤","あか","aka","あかです","赤です","aka desu","赤がいいです","あかがいいです","aka ga ii desu"]],
  blue:["青にします。","ao ni shimasu","I’ll take blue.",["あおにします","青","あお","ao","あおです","青です","ao desu","青がいいです","あおがいいです","ao ga ii desu"]],
  tea:["お茶をください。","ocha o kudasai","Tea, please.",["おちゃをください","お茶","おちゃ","ocha","お茶ください","おちゃください","お茶をお願いします","おちゃをおねがいします","ocha onegaishimasu","ocha o onegaishimasu","ocha kudasai","ocha wo kudasai","お茶です","ocha desu"]],
  water:["水をください。","mizu o kudasai","Water, please.",["みずをください","お水をください","おみずをください","水","みず","お水","mizu","omizu","水ください","みずください","お水をお願いします","おみずをおねがいします","mizu onegaishimasu","mizu o onegaishimasu","mizu kudasai","mizu wo kudasai","omizu o kudasai","水です","mizu desu"]],
  price:["いくらですか。","ikura desu ka","How much is it?",["幾らですか","いくら","ikura","これはいくらですか","kore wa ikura desu ka","おいくらですか","oikura desu ka"]],
  pick:["おすすめは何ですか。","osusume wa nan desu ka","What do you recommend?",["おすすめはなんですか","お勧めは何ですか","おすすめは","osusume wa","おすすめ","osusume"]],
  one:["一つください。","hitotsu kudasai","One, please.",["ひとつください","一つ","ひとつ","1つ","hitotsu","ひとつお願いします","一つお願いします","hitotsu onegaishimasu"]],
  two:["二つください。","futatsu kudasai","Two, please.",["ふたつください","二つ","ふたつ","2つ","futatsu","ふたつおねがいします","二つお願いします","futatsu onegaishimasu"]],
  hot:["温かいのをお願いします。","atatakai no o onegaishimasu","A warm one, please.",["あたたかいのをおねがいします","温かい","あたたかい","atatakai","あったかい","attakai","温かいの","あたたかいの","atatakai no"]],
  cold:["冷たいのをお願いします。","tsumetai no o onegaishimasu","A cold one, please.",["つめたいのをおねがいします","冷たい","つめたい","tsumetai","冷たいの","つめたいの","tsumetai no"]],
  station:["駅はどこですか。","eki wa doko desu ka","Where’s the station?",["えきはどこですか","駅","えき","eki","駅はどこ","eki wa doko"]],
  shop:["お店はどこですか。","omise wa doko desu ka","Where’s the shop?",["おみせはどこですか","みせはどこですか","店はどこですか","mise wa doko desu ka","お店","店","みせ","おみせ","mise","omise"]],
  again:["もう一度お願いします。","mou ichido onegaishimasu","One more time, please.",["もういちどおねがいします","もう一度","もういちど","mou ichido","もう一回お願いします","もういっかいおねがいします","mou ikkai onegaishimasu"]],
  understand:["わかりました。","wakarimashita","Got it.",["分かりました","はいわかりました","はい分かりました","hai wakarimashita","はい","hai"]],
  morning:["朝がいいです。","asa ga ii desu","In the morning.",["あさがいいです","朝です","あさです","朝","あさ","asa","asa desu"]],
  night:["夜がいいです。","yoru ga ii desu","At night.",["よるがいいです","夜です","よるです","夜","よる","yoru","yoru desu"]]
};

// A chapter starts with a scene and a line. Each path introduces another
// question. The final response pairs the character's words with a visible result.
function storyLine(text) {
  const [ja,ro,en] = text.split("|");
  return {ja,ro,en};
}
const chapter = (title, setup, line, ...paths) => ({title,setup,line:storyLine(line),paths});
const pathFor = (reply, line, ...ends) => ({reply,line:storyLine(line),ends});
const outcome = (reply, line, memory) => ({reply,line:storyLine(line),memory});

// Each chapter uses earlier decisions when setting the scene. A replay can
// explore another answer while the first completion stays in the journal.
function friendStories(i, done) {
  const first = (chapter, turn=0) => (done[chapter] || "")[turn] === "0";
  if (i === 0) return [
    chapter("A rustle under the floor", "Hana holds up a half-folded lantern. Something under the floorboards sneezes.",
      "今の、聞こえましたか？|Ima no, kikoemashita ka?|Did you hear that?",
      pathFor("yes","耳が見えます。うさぎですか、猫ですか？|Mimi ga miemasu. Usagi desu ka, neko desu ka?|I can see ears. A rabbit or a cat?",
        outcome("rabbit","あっ、紙を食べてます！|A, kami o tabetemasu!|Oh! It’s eating the paper!",
          "A white rabbit hops out with half a lantern in its mouth. Hana names it Mochi."),
        outcome("cat","猫にしては、耳が長いですね。|Neko ni shite wa, mimi ga nagai desu ne.|Pretty long ears for a cat.",
          "Hana laughs. A rabbit called Mochi has been hiding inside her basket of scraps.")),
      pathFor("no","じゃあ、もう少し待ちますか？|Jaa, mou sukoshi machimasu ka?|Then shall we wait a little longer?",
        outcome("please","ほら、出てきましたよ。|Hora, dete kimashita yo.|Look, out it comes.",
          "You sit in silence until a white rabbit crawls into your lap. Hana names it Mochi."),
        outcome("pass","あれ？ かばんの中です！|Are? Kaban no naka desu!|Huh? It’s in your bag!",
          "You stand to leave. A rabbit’s nose pokes out of your bag. His new name is Mochi."))),
    chapter("The guest list", first(0) ? "Mochi noses at the scraps again. Hana adds one last name to the festival guest list." :
      "Mochi has followed you back. He plants a paw on Hana’s festival guest list.",
      "もちも呼びますか？|Mochi mo yobimasu ka?|Shall we invite Mochi too?",
      pathFor("yes","あなたにとって、もちは？|Anata ni totte, Mochi wa?|What is Mochi to you?",
        outcome("friend","じゃあ、席は隣ですね。|Jaa, seki wa tonari desu ne.|Then you’ll sit side by side.",
          "Hana draws a tiny chair next to yours on the seating chart."),
        outcome("family","家族ですか！ いいですね。|Kazoku desu ka! Ii desu ne.|Family! How lovely.",
          "Hana paints a pair of matching family crests, one with considerably longer ears.")),
      pathFor("no","大きな音が苦手なんですね。ここで待ちますか？|Ookina oto ga nigate nan desu ne. Koko de machimasu ka?|He doesn’t like loud noises, does he? Shall we wait here?",
        outcome("yes","ここなら静かですよ。|Koko nara shizuka desu yo.|It’s quiet here.",
          "You and Hana make a window seat so Mochi can watch from home."),
        outcome("no","じゃあ、庭にしましょう。|Jaa, niwa ni shimashou.|Then let’s use the garden.",
          "Hana hangs a little hammock in the garden, far from the drums."))),
    chapter("An extra pair of ears", ["Mochi is already in the little chair.", "Mochi is wearing his family crest.",
      "Mochi watches from his window seat.", "The hammock sways in the garden."][parseInt(done[1] || "00",2)] + " Hana unfolds a sheet of gold paper.",
      "月と星、どっちがいいですか？|Tsuki to hoshi, docchi ga ii desu ka?|A moon or a star? Which do you prefer?",
      pathFor("moon","月にうさぎを描きましょう。誰が描きますか？|Tsuki ni usagi o kakimashou. Dare ga kakimasu ka?|Let’s draw a rabbit on the moon. Who’ll draw it?",
        outcome("me","もちにそっくり！|Mochi ni sokkuri!|Just like Mochi!",
          "Your rabbit has one bent ear. Hana folds it into a lantern and hangs it in the village."),
        outcome("you","耳はこれくらい？|Mimi wa kore kurai?|Ears about this long?",
          "The ears spill over the moon. Hana gives you the very first fold.")),
      pathFor("star","星を二つ作りますか？|Hoshi o futatsu tsukurimasu ka?|Shall we make two stars?",
        outcome("yes","一つは、もちの分です。|Hitotsu wa, Mochi no bun desu.|One is for Mochi.",
          "Two stars rise over the rooftops. Hana tucks a paper rabbit into your palm."),
        outcome("no","じゃあ、大きな星を一つ！|Jaa, ookina hoshi o hitotsu!|Then one big star!",
          "Mochi’s shadow stretches across the star. Hana saves the last paper rabbit for you.")))
  ];
  if (i === 1) return courierStories(first);
  if (i === 2) return teaStories(first);
  return stationStories(first);
}


function courierStories(first) {
  const quiet = trailState(0).ending === "lantern";
  return [
    chapter("No return address", (quiet ? "Ren brings the lantern you carried home." : "Ren taps the bell that brought him home.") +
      " His sister has posted a letter to “the bravest person in the village.”",
      "一緒に探しに行きませんか？|Issho ni sagashi ni ikimasen ka?|Will you come help me look?",
      pathFor("together","近道は右です。どっちに行きますか？|Chikamichi wa migi desu. Docchi ni ikimasu ka?|The shortcut is on the right. Which way shall we go?",
        outcome("right","あっ、行き止まりだ。|A, ikidomari da.|Oh, a dead end.",
          "The shortcut ends at a wall covered in his sister’s chalk arrows. They point straight at Ren."),
        outcome("left","この道、妹が好きなんです。|Kono michi, imouto ga suki nan desu.|My sister loves this road.",
          "On the long road, a chalk drawing shows Ren facing the stag. The letter is for him.")),
      pathFor("here","戻るまで、手紙を持っていてくれますか？|Modoru made, tegami o motte ite kuremasu ka?|Could you hold the letter until I get back?",
        outcome("yes","あれ？ 裏に僕の名前が！|Are? Ura ni boku no namae ga!|Huh? My name’s on the back!",
          "You turn the envelope over. Ren goes as red as his scarf."),
        outcome("no","じゃあ、僕が持ちますね。|Jaa, boku ga mochimasu ne.|I’ll hold it, then.",
          "His sister runs up and pushes the envelope against his chest. Ren finally gets the hint."))),
    chapter("The bravest person", first(0) ? "Ren has traced his sister’s chalk marks onto a postcard. He still hasn’t opened the letter." :
      "Ren is still turning the envelope over in his hands. The seal is unbroken.",
      "今、開けてもいいですか？|Ima, akete mo ii desu ka?|Is it okay to open it now?",
      pathFor("yes","お祭りの招待状だ！ 返事は誰が書きますか？|Omatsuri no shoutaijou da! Henji wa dare ga kakimasu ka?|An invitation to the festival! Who’ll write back?",
        outcome("me","字がきれいですね。|Ji ga kirei desu ne.|Your handwriting is lovely.",
          "You write a reply. Ren draws a crooked picture of the two of them on the back."),
        outcome("you","手が震えちゃうな。|Te ga furuechau na.|My hands are shaking a bit.",
          "He writes “I’ll be there” four times before the letters stop wobbling.")),
      pathFor("wait","妹も呼びましょうか？|Imouto mo yobimashou ka?|Shall I call my sister over too?",
        outcome("please","本人の前で読むのは照れますね。|Honnin no mae de yomu no wa teremasu ne.|It’s embarrassing to read it in front of her.",
          "His sister reads the invitation aloud for him. He promises to take her to the festival."),
        outcome("pass","じゃあ、後で二人で読みます。|Jaa, ato de futari de yomimasu.|Then we’ll read it together later.",
          "At dusk you spot two silhouettes on the steps, sharing a pocket lamp and a festival invitation."))),
    chapter("Two little bells", first(1) ? "The reply is on its way. Ren needs help choosing a ribbon for the bell he’s giving his sister." :
      "After reading the letter with his sister, Ren starts a surprise for her. Two bells lie beside a spool of silk.",
      "赤と青、どっちにしますか？|Aka to ao, docchi ni shimasu ka?|Red or blue? Which shall we use?",
      pathFor("red","僕のマフラーと同じ色だ。結んでくれますか？|Boku no mafuraa to onaji iro da. Musunde kuremasu ka?|It matches my scarf. Can you tie it?",
        outcome("yes","上手ですね！|Jouzu desu ne!|You’re good at that!",
          "The knot holds. Ren knots a matching red ribbon on the second bell for you."),
        outcome("no","大丈夫。僕に任せて。|Daijoubu. Boku ni makasete.|No worries. Leave it to me.",
          "Ren ties two identical red bows. A bell for her and one for you.")),
      pathFor("blue","空の色ですね。鳴らしてみますか？|Sora no iro desu ne. Narashite mimasu ka?|The color of the sky. Want to try ringing it?",
        outcome("yes","聞こえたかな？|Kikoeta kana?|Think she heard it?",
          "A faraway bell answers before the note fades. Ren clips the blue ribbon to your satchel."),
        outcome("no","しーっ。まだ秘密ですよ。|Shii. Mada himitsu desu yo.|Shh. It’s still a secret.",
          "Ren wraps your bell in blue silk so it stays silent until the festival.")))
  ];
}

function teaStories(first) {
  return [
    chapter("The first customer", "Yuki is arguing with a little grey cat. It’s sitting on the only menu.",
      "いらっしゃいませ。お茶にしますか、お水にしますか？|Irasshaimase. Ocha ni shimasu ka, omizu ni shimasu ka?|Welcome. Would you like tea or water?",
      pathFor("tea","温かいのと冷たいの、どちらがいいですか？|Atatakai no to tsumetai no, dochira ga ii desu ka?|Would you like it warm or cold?",
        outcome("hot","ふうふうしてね。|Fuufuu shite ne.|Blow on it first.",
          "Warm steam curls into a question mark. The cat abandons the menu for your lap."),
        outcome("cold","氷も星の形ですよ。|Koori mo hoshi no katachi desu yo.|Even the ice is star-shaped.",
          "The cat bats a star of ice along the counter. You finally get to see the menu.")),
      pathFor("water","猫の分もいりますか？|Neko no bun mo irimasu ka?|Would you like some for the cat too?",
        outcome("please","はい、店長の分です。|Hai, tenchou no bun desu.|Here you go, one for the manager.",
          "The cat accepts a saucer of water, then stamps the menu with a wet paw."),
        outcome("pass","もう三杯も飲んでますからね。|Mou sanbai mo nondemasu kara ne.|He’s already had three bowls, after all.",
          "The cat rolls over. The first item on the menu is a consultation with the manager."))),
    chapter("The secret menu", first(0) ? "Yuki sets out your usual tea, " + (first(0,1) ? "steaming hot." : "with star-shaped ice.") :
      "Yuki sets out your water. " + (first(0,1) ? "The manager gets his own saucer again." : "The manager is still asleep."),
      "今日はお菓子もありますよ。|Kyou wa okashi mo arimasu yo.|We have sweets today, too.",
      pathFor("price","一つ百円です。いくつにしますか？|Hitotsu hyaku en desu. Ikutsu ni shimasu ka?|They’re 100 yen each. How many would you like?",
        outcome("one","一つですね。おまけです。|Hitotsu desu ne. Omake desu.|One, then. This extra is on the house.",
          "You get one cake and a second, suspiciously paw-shaped crumb."),
        outcome("two","二つですね。私の分も？|Futatsu desu ne. Watashi no bun mo?|Two, then. Is one for me?",
          "You share a cake with Yuki. The manager looks offended.")),
      pathFor("pick","おすすめは、月のおまんじゅうです。いかがですか？|Osusume wa, tsuki no omanjuu desu. Ikaga desu ka?|I recommend the moon cakes. Would you like one?",
        outcome("please","中は栗です。|Naka wa kuri desu.|There’s chestnut inside.",
          "You split a golden moon cake. Its filling looks like a tiny sun."),
        outcome("pass","じゃあ、見るだけでも。|Jaa, miru dake demo.|Then at least take a look.",
          "Yuki turns over the tray. Someone has stamped a paw print into every cake."))),
    chapter("A cup for the road", first(1) ? "Yuki has saved the paper wrapper from your order. The manager has sketched on it with a muddy paw." :
      "Yuki is painting the moon cakes on a new cup. The manager would like his portrait added.",
      "何を描きましょうか。猫ですか、うさぎですか？|Nani o kakimashou ka. Neko desu ka, usagi desu ka?|What shall we paint? A cat or a rabbit?",
      pathFor("cat","店長ですね！ 何色にしますか？|Tenchou desu ne! Nani iro ni shimasu ka?|The manager! What color?",
        outcome("red","赤い猫、初めて描きました。|Akai neko, hajimete kakimashita.|I’ve never painted a red cat before.",
          "The red cat on your cup looks delighted. The real one sits on the receipt."),
        outcome("blue","夜の猫みたい。|Yoru no neko mitai.|Like a cat at night.",
          "Yuki paints the manager in midnight blue. The cup is yours to keep.")),
      pathFor("rabbit","もちですね。月も描きますか？|Mochi desu ne. Tsuki mo kakimasu ka?|Mochi, right? Shall we add a moon?",
        outcome("yes","月の上で寝ています。|Tsuki no ue de nete imasu.|He’s sleeping on the moon.",
          "Your cup shows a rabbit asleep in a crescent. The manager finally purrs."),
        outcome("no","じゃあ、にんじんを一本。|Jaa, ninjin o ippon.|Then one carrot.",
          "Yuki paints a carrot on the bottom of your cup. You can see it only when you finish your tea.")))
  ];
}


function stationStories(first) {
  return [
    chapter("The missing sign", "Sora brushes snow off a signpost. One arrow is missing. The other points straight up.",
      "どこへ行きたいですか？|Doko e ikitai desu ka?|Where would you like to go?",
      pathFor("station","まっすぐ行って、右です。わかりましたか？|Massugu itte, migi desu. Wakarimashita ka?|Go straight, then right. Got it?",
        outcome("understand","では、駅で会いましょう。|Dewa, eki de aimashou.|Then I’ll see you at the station.",
          "You reach the platform first. There’s a silver envelope on the bench."),
        outcome("again","まっすぐ。それから、右です。|Massugu. Sore kara, migi desu.|Straight ahead. Then right.",
          "Sora walks the route with you. A silver envelope pokes out of the snow.")),
      pathFor("shop","店は左です。駅の前です。わかりましたか？|Mise wa hidari desu. Eki no mae desu. Wakarimashita ka?|The shop’s to the left, in front of the station. Got it?",
        outcome("understand","お土産は要りませんよ。|Omiyage wa irimasen yo.|No need to bring me a souvenir.",
          "The shopkeeper hands you a silver envelope. It’s addressed to the station keeper."),
        outcome("again","左です。あの店です。|Hidari desu. Ano mise desu.|Left. That shop over there.",
          "Sora points toward a shuttered window. A silver envelope is wedged in the frame."))),
    chapter("A train with no number", first(0) ? "Sora opens the envelope you found near the platform. A timetable falls out." :
      "Sora opens the shop’s silver envelope. Inside is a timetable dated ten years ago.",
      "朝と夜、いつ来ますか？|Asa to yoru, itsu kimasu ka?|When will you come by, morning or night?",
      pathFor("morning","一番列車です。乗ってみますか？|Ichiban ressha desu. Notte mimasu ka?|The first train. Want to get on?",
        outcome("yes","窓を見てください。|Mado o mite kudasai.|Look out the window.",
          "The glass shows a summer morning, even though the platform is buried in snow."),
        outcome("no","では、見送りましょう。|Dewa, miokurimashou.|Then let’s see it off.",
          "You wave from the platform. A boy who looks just like Sora waves back.")),
      pathFor("night","終電はもう出ました。もう少し待ちますか？|Shuuden wa mou demashita. Mou sukoshi machimasu ka?|The last train has left. Shall we wait a little longer?",
        outcome("yes","聞こえますか？ あの音です。|Kikoemasu ka? Ano oto desu.|Can you hear it? That’s the sound.",
          "A whistle sounds beyond the dark tunnel. A train with no number rolls quietly in."),
        outcome("no","では、帰りましょう。……あれ？|Dewa, kaerimashou. …Are?|Then let’s head home. …What’s that?",
          "On the walk home, a train glides above the rooftops. Its windows are full of stars."))),
    chapter("Last stop", first(1) ? "The first train has left a ticket in Sora’s pocket. There’s no destination printed on it." :
      "The mysterious night train has left a ticket in the snow. Sora finally takes off his cap.",
      "切符に何を描きましょうか？|Kippu ni nani o kakimashou ka?|What shall we draw on the ticket?",
      pathFor("moon","月まで行きますか？|Tsuki made ikimasu ka?|Shall we go all the way to the moon?",
        outcome("yes","帰りの切符もありますよ。|Kaeri no kippu mo arimasu yo.|I have a return ticket, too.",
          "Sora punches a tiny moon into your ticket. For the first time in ten years he closes the station early."),
        outcome("no","ここからでも、よく見えますね。|Koko kara demo, yoku miemasu ne.|We can see it just fine from here.",
          "You sit with Sora on the quiet platform. He slips the ticket into your coat pocket.")),
      pathFor("star","星空の下で、誰と会いたいですか？|Hoshizora no shita de, dare to aitai desu ka?|Who would you like to see under the stars?",
        outcome("friend","僕も友達ですよね？|Boku mo tomodachi desu yo ne?|I’m your friend too, right?",
          "Sora punches a tiny star in your ticket and takes the seat beside you."),
        outcome("family","家族に会えるといいですね。|Kazoku ni aeru to ii desu ne.|I hope you get to see your family.",
          "Sora gives you a star-punched ticket. The destination now reads “Home.”")))
  ];
}
