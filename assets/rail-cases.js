"use strict";

// Every pair of witnesses appears on one line. Their answers are independent,
// so neither clue alone can identify the owner.
const RAIL_CASES=[
  {station:"Plum Hill", title:"The ticking pocket", item:"a pocket watch", mark:"watch", pair:[0,1],
    lead:"A bench starts ticking. Inside the cushion is a tiny watch that runs backwards.",
    end:"The passenger turns it over. It counts down to the minute their daughter’s train arrives.",
    thanks:"間に合います！|Maniaimasu!|I’ll make it in time!"},
  {station:"Firefly Bay", title:"One frame left", item:"a camera", mark:"camera", pair:[1,2],
    lead:"A camera hangs from the window latch. Someone has saved the very last shot.",
    end:"The passenger points the lens at you. A hundred fireflies light up behind your head.",
    thanks:"笑ってください！|Waratte kudasai!|Smile, please!"},
  {station:"Pine Bridge", title:"A very small lunch", item:"a lunch box", mark:"box", pair:[2,3],
    lead:"Under a seat is a lunch box the size of a matchbox. Something inside smells like carrots.",
    end:"A white nose pokes out of the basket beside the passenger. The carrots disappear in two bites.",
    thanks:"うちのうさぎのです。|Uchi no usagi no desu.|It’s my rabbit’s."},
  {station:"Rain Market", title:"A letter to the rain", item:"a sealed letter", mark:"letter", pair:[3,0],
    lead:"A letter slides under the carriage door. The address says only “To the rain.”",
    end:"The passenger unfolds a song and hums the first bar. The raindrops tap out the rest.",
    thanks:"一緒に歌いましょう。|Issho ni utaimashou.|Let’s sing together."},
  {station:"Star Tunnel", title:"The brass key", item:"a brass key", mark:"key", pair:[0,2],
    lead:"A brass key falls out of the ticket punch. There’s a star cut into its handle.",
    end:"The key opens a hatch in the roof. Even in the tunnel, you can see the stars.",
    thanks:"上を見てください！|Ue o mite kudasai!|Look up!"},
  {station:"Bell Harbor", title:"The silent bell", item:"a little bell", mark:"bell", pair:[1,3],
    lead:"A silver bell rolls down the aisle without a sound. A tiny paw print is stamped on its side.",
    end:"The passenger clips it onto a cat’s collar. One soft chime, and the cat takes the driver’s seat.",
    thanks:"駅長さんです。|Ekichou-san desu.|That’s the stationmaster."}
];

// A mistaken question gets a real response, then the passenger can try again.
// Models include plain kana and common alternatives for typed or spoken recall.
const RAIL_CLUES=[
  {name:"Mina", role:"Porter", topic:"Bag color", ask:"Ask what color the passenger’s bag was.",
    intro:"かばんを覚えています。|Kaban o oboete imasu.|I remember the bag.",
    questions:[
      ["かばんは何色でしたか？","kaban wa nani iro deshita ka","What color was the bag?",["何色のかばんでしたか","なにいろのかばんでしたか","何色の鞄でしたか","nani iro no kaban deshita ka","かばんはなにいろでしたか","鞄は何色でしたか","カバンは何色ですか","かばんはなにいろですか","kaban wa nani iro desu ka","何色ですか","なにいろですか","何色でしたか","なにいろでしたか","nani iro desu ka","nani iro deshita ka"]],
      ["かばんはいくらですか？","kaban wa ikura desu ka","How much is the bag?",["かばんはいくらですか","いくらですか","ikura desu ka"],
        "売り物じゃないですよ。|Urimono ja nai desu yo.|It’s not for sale.", "いくら asks about price. Try 何色 for color."],
      ["かばんはどこですか？","kaban wa doko desu ka","Where’s the bag?",["どこですか","doko desu ka"],
        "お客さんが持っています。|Okyakusan ga motte imasu.|The passenger has it.", "どこ means where. You need the color."]],
    answers:[
      ["赤いかばんでした。|Akai kaban deshita.|It was a red bag.","Red bag"],
      ["青いかばんでした。|Aoi kaban deshita.|It was a blue bag.","Blue bag"],
      ["白いかばんでした。|Shiroi kaban deshita.|It was a white bag.","White bag"],
      ["黒いかばんでした。|Kuroi kaban deshita.|It was a black bag.","Black bag"]]},
  {name:"Jun", role:"Barista", topic:"Drink", ask:"Ask what the passenger drank.",
    intro:"あの方なら、さっき来ましたよ。|Ano kata nara, sakki kimashita yo.|That passenger was just here.",
    questions:[
      ["何を飲みましたか？","nani o nomimashita ka","What did they drink?",["飲み物は何でしたか","のみものはなんでしたか","nomimono wa nan deshita ka","何を飲んだんですか","なにをのんだんですか","nani o nondan desu ka","なにをのみましたか","何をのみましたか","なにを飲みましたか","nani wo nomimashita ka","飲み物は何ですか","のみものはなんですか","nomimono wa nan desu ka"]],
      ["何を食べましたか？","nani o tabemashita ka","What did they eat?",["なにをたべましたか","nani wo tabemashita ka"],
        "ここは飲み物だけです。|Koko wa nomimono dake desu.|We only serve drinks here.", "食べる means to eat. Try the verb for drinking."],
      ["いつ来ましたか？","itsu kimashita ka","When did they come?",["いつきましたか"],
        "五分前です。|Gofun mae desu.|Five minutes ago.", "いつ asks when. Try 何を to ask what."]],
    answers:[
      ["お茶を飲みました。|Ocha o nomimashita.|They drank tea.","Tea"],
      ["水を飲みました。|Mizu o nomimashita.|They drank water.","Water"],
      ["コーヒーを飲みました。|Koohii o nomimashita.|They drank coffee.","Coffee"],
      ["牛乳を飲みました。|Gyuunyuu o nomimashita.|They drank milk.","Milk"]]},
  {name:"Nao", role:"Conductor", topic:"Car number", ask:"Ask which train car the passenger was in.",
    intro:"切符を確認しました。|Kippu o kakunin shimashita.|I checked their ticket.",
    questions:[
      ["何号車でしたか？","nan gousha deshita ka","Which train car was it?",["なんごうしゃでしたか","何号車ですか","なんごうしゃですか","nan gousha desu ka","何号車","なんごうしゃ","nan gousha"]],
      ["何番線ですか？","nan bansen desu ka","Which platform is it?",["なんばんせんですか"],
        "もう出発しましたよ。|Mou shuppatsu shimashita yo.|We’ve already left.", "番線 is for a track or platform. Use 号車 for a train car."],
      ["何時ですか？","nanji desu ka","What time is it?",["なんじですか"],
        "八時です。|Hachiji desu.|It’s eight o’clock.", "何時 asks the time. Try 何号車 for the car number."]],
    answers:[
      ["一号車です。|Ichi gousha desu.|Car one.","Car 1"],
      ["二号車です。|Ni gousha desu.|Car two.","Car 2"],
      ["三号車です。|San gousha desu.|Car three.","Car 3"],
      ["四号車です。|Yon gousha desu.|Car four.","Car 4"]]},
  {name:"Taro", role:"Shopkeeper", topic:"Snack", ask:"Ask what the passenger bought.",
    intro:"おやつを買いに来ましたよ。|Oyatsu o kai ni kimashita yo.|They came to buy a snack.",
    questions:[
      ["何を買いましたか？","nani o kaimashita ka","What did they buy?",["何を買ったんですか","なにをかったんですか","nani o kattan desu ka","なにをかいましたか","何をかいましたか","なにを買いましたか","nani wo kaimashita ka"]],
      ["いくつ買いましたか？","ikutsu kaimashita ka","How many did they buy?",["いくつかいましたか"],
        "一つだけです。|Hitotsu dake desu.|Just one.", "いくつ asks how many. You need the name of the snack."],
      ["どこで買いましたか？","doko de kaimashita ka","Where did they buy it?",["どこでかいましたか"],
        "ここですよ！|Koko desu yo!|Right here!", "どこで asks where something happened. Try 何を."]],
    answers:[
      ["りんごを買いました。|Ringo o kaimashita.|They bought an apple.","Apple"],
      ["パンを買いました。|Pan o kaimashita.|They bought bread.","Bread"],
      ["おにぎりを買いました。|Onigiri o kaimashita.|They bought a rice ball.","Rice ball"],
      ["プリンを買いました。|Purin o kaimashita.|They bought pudding.","Pudding"]]}
];

// Use the existing recall panel so a transcript is always editable before Send.
RAIL_CLUES.forEach((c,i)=>c.questions.forEach((q,j)=>{ FRIEND_REPLIES["rail"+i+j]=q.slice(0,4); }));

// Six seat orders and independent decoys. Each non-owner matches just one clue.
const RAIL_ORDERS=[[0,1,2],[1,0,2],[2,0,1],[0,2,1],[1,2,0],[2,1,0]];
const RAIL_ROLLS=4*4*3*3*6*6*6;
function railPuzzle(roll) {
  let n=roll;
  const take=k=>{const v=n%k; n=Math.floor(n/k); return v;};
  const a=take(4), b=take(4);
  const rows=[[a,b],[a,(b+1+take(3))%4],[(a+1+take(3))%4,b]];
  const order=RAIL_ORDERS[take(6)];
  return {facts:[a,b], seats:order.map(k=>rows[k]), owner:order.indexOf(0),
    prompts:[RAIL_ORDERS[take(6)],RAIL_ORDERS[take(6)]]};
}
