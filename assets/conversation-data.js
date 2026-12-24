"use strict";

// Each turn is rebuilt from a small scenario number and the player's previous
// choices. Never save a transcript, the microphone output, or a random prompt.
const CONVERSATIONS=(()=>{
  const line=(ja,ro,en)=>({ja,ro,en});
  const option=(id,en,tip,...pairs)=>({id,en,tip,forms:pairs.map(([ja,ro,...alt])=>({
    ja,ro,alt,parts:phraseParts(ja)
  }))});
  const turn=(prompt,task,words,options,miss="")=>({...prompt,task,words,options,miss});
  const pick=(id,j,r,en,extra=[])=>option(id,en,
    "Use です to answer a choice, がいいです to say what you prefer, or お願いします to ask politely.",
    [j+" です。",r+" desu"],[j+" がいいです。",r+" ga ii desu"],[j+" にします。",r+" ni shimasu"],
    [j+" をください。",r+" o kudasai"],[j+" ください。",r+" kudasai"],
    [j+" をおねがいします。",r+" o onegaishimasu"],[j+" おねがいします。",r+" onegaishimasu"],
    [j+" でおねがいします。",r+" de onegaishimasu"],[j,r],...extra);
  const color=[
    pick("red","あか","aka","red"),pick("blue","あお","ao","blue")
  ];
  const colors={red:["あか","aka","red","あかい","akai"],blue:["あお","ao","blue","あおい","aoi"]};
  const animals={cat:["ねこ","neko","cat"],rabbit:["うさぎ","usagi","rabbit"]};
  const drinks={tea:["おちゃ","ocha","tea"],water:["みず","mizu","water"]};
  const meals={udon:["うどん","udon","udon"],rice:["おにぎり","onigiri","rice ball"]};
  const places={station:["えき","eki","station"],shop:["みせ","mise","shop"]};
  const cities={tokyo:["とうきょう","toukyou","Tokyo"],kyoto:["きょうと","kyouto","Kyoto"]};
  const seats={window:["まどがわ","madogawa","window"],aisle:["つうろがわ","tsuurogawa","aisle"]};
  const items={wallet:["さいふ","saifu","wallet"],phone:["けいたいでんわ","keitai denwa","phone"]};
  const counts={one:["ひとつ","hitotsu","one"],two:["ふたつ","futatsu","two"]};
  const choices=dict=>Object.keys(dict).map(id=>pick(id,...dict[id]));
  const yes=option("yes","Yes, that’s right.","そうです confirms what the speaker just said.",
    ["はい、 そうです。","hai sou desu"],["はい。","hai"],["そうです。","sou desu"],
    ["はい、 おねがいします。","hai onegaishimasu"],["はい、 あっています。","hai atte imasu","はい合っています"]);
  const thanks=option("thanks","Thank you.","ありがとうございます is a polite thank-you.",
    ["ありがとう ございます。","arigatou gozaimasu"],["ありがとう。","arigatou"],
    ["どうも ありがとうございます。","doumo arigatou gozaimasu"],["ありがとうございました。","arigatou gozaimashita"],
    ["はい、 ありがとうございます。","hai arigatou gozaimasu"],["どうも。","doumo"]);
  const thank=prompt=>turn(prompt,"Thank them in Japanese.",[1],[thanks]);
  function confirm(dict,id,wrong,subject,words,context) {
    const [j,r,en]=dict[id], guess=wrong?Object.keys(dict).find(k=>k!==id):id;
    const [q,s,english]=dict[guess];
    const correction=option("correct","No, "+en+".","いいえ politely disagrees. Follow it with the right detail and です.",
      ["いいえ、 "+j+" です。","iie "+r+" desu"],[j+" です。",r+" desu"],
      ["ちがいます、 "+j+" です。","chigaimasu "+r+" desu"],
      ["いいえ、 "+j+" でおねがいします。","iie "+r+" de onegaishimasu"],
      [j+" でおねがいします。",r+" de onegaishimasu"],[j,r],["いいえ、 "+j,"iie "+r]);
    const agreed={...yes,forms:yes.forms.concat(option("detail","","",
      ["はい、 "+j+" です。","hai "+r+" desu"],[j+" です。",r+" desu"],
      [j+" でおねがいします。",r+" de onegaishimasu"]).forms)};
    if (dict===cities) {
      const choice=wrong?correction:agreed;
      choice.forms.push(...option("destination","","",
        [j+" まで です。",r+" made desu"],[j+" まで おねがいします。",r+" made onegaishimasu"],
        [(wrong?"いいえ、 ":"はい、 ")+j+" まで です。",(wrong?"iie ":"hai ")+r+" made desu"]).forms);
    }
    return turn(line(q+" ですね？",s+" desu ne?","You said "+english+", right?"),
      context+" Check the "+subject+". Confirm it or correct it in Japanese.",
      [...words,wrong?3:2],[wrong?correction:agreed],
      wrong?"They said "+english+". You wanted "+en+". Try giving the right "+subject+" after いいえ (iie).":
        "They have the right "+subject+". A short はい (hai) will confirm it.");
  }
  function offer(prompt,task,word,j,r) {
    return turn(prompt,task,[word,2,3],[
      option("accept","Yes, please.","Add お願いします to はい when accepting an offer.",
        ["はい、 おねがいします。","hai onegaishimasu"],["はい。","hai"],["おねがいします。","onegaishimasu"],
        ["はい、 ください。","hai kudasai"],["ください。","kudasai"],["はい、 いります。","hai irimasu"],["いります。","irimasu"],
        [j+"を ください。",r+" o kudasai"],[j+" ください。",r+" kudasai"],
        [j+"を おねがいします。",r+" o onegaishimasu"],[j+" おねがいします。",r+" onegaishimasu"],
        [j+"は いります。",r+" wa irimasu"],["はい、 "+j+"を ください。","hai "+r+" o kudasai"]),
      option("decline","No, thanks.","いりません clearly declines an offer. The ending ません makes it negative.",
        ["いいえ、 いりません。","iie irimasen"],["いいえ。","iie"],["いりません。","irimasen"],
        ["けっこうです。","kekkou desu"],["いいえ、 けっこうです。","iie kekkou desu"],
        ["だいじょうぶです。","daijoubu desu"],["いいえ、 だいじょうぶです。","iie daijoubu desu"],
        [j+"は いりません。",r+" wa irimasen"],[j+" いりません。",r+" irimasen"],
        [j+"は けっこうです。",r+" wa kekkou desu"],[j+"は だいじょうぶです。",r+" wa daijoubu desu"],
        [j+" なしで おねがいします。",r+" nashi de onegaishimasu"],[j+" なしで。",r+" nashi de"],
        ["いいえ、 "+j+"は いりません。","iie "+r+" wa irimasen"])
    ]);
  }
  function payment(short) {
    const method=(id,j,r,en)=>option(id,en,"で marks how you pay. Keep it with the payment method.",
      [j+" で おねがいします。",r+" de onegaishimasu"],[j+" で。",r+" de"],
      [j+" で はらいます。",r+" de haraimasu"],[j+" です。",r+" desu"],[j,r]);
    return turn(short?line("おしはらいは？","oshiharai wa?","How will you pay?"):
      line("げんきんですか、カードですか？","genkin desu ka, kaado desu ka?","Cash or card?"),
      "Choose cash or card.",[71,72,"payment"],[method("cash","げんきん","genkin","Cash"),method("card","カード","kaado","Card")]);
  }
  function paid(id) {
    return id==="cash"?line("げんきんですね。ありがとうございます。","genkin desu ne. arigatou gozaimasu.","Cash, then. Thank you!"):
      line("カードを どうぞ。ありがとうございます。","kaado o douzo. arigatou gozaimasu.","Here’s your card. Thank you!");
  }
  function workshop(seed,[animal,hue,answer,done]) {
    if (!animal) return turn(seed&1?line("うさぎと ねこ、どちらが いいですか？","usagi to neko, dochira ga ii desu ka?","Would you like a rabbit or a cat?"):
      line("ねこに しますか？ うさぎに しますか？","neko ni shimasu ka? usagi ni shimasu ka?","Will you choose a cat or a rabbit?"),
      "Hana is folding paper animals. Choose a cat or a rabbit.",["cat","rabbit"],choices(animals));
    const [j,r,en]=animals[animal];
    if (!hue) return turn(line(j+"ですね。"+(seed&2?"なにいろが いいですか？":"あかですか、あおですか？"),
      r+" desu ne. "+(seed&2?"nani iro ga ii desu ka?":"aka desu ka, ao desu ka?"),
      "A "+en+", then. "+(seed&2?"Which color do you want?":"Red or blue?")),
      "Choose red or blue for your "+en+".",["red","blue",...(seed&2?["color"]:[])],color);
    const [,,c,adj,read]=colors[hue];
    if (!answer) return seed&2 ? confirm(animals,animal,seed&4,"animal",[],"You chose a "+c+" "+en+"."):
      confirm(colors,hue,seed&4,"color",[],"You chose a "+c+" "+en+".");
    if (!done) return thank(line(adj+" "+j+"です。どうぞ。",read+" "+r+" desu. douzo.","Here’s your "+c+" "+en+"."));
    return line("どういたしまして！","dou itashimashite!","You’re welcome!");
  }
  function tea(seed,[drink,detail,qty,answer]) {
    if (!drink) return turn(seed&1?line("おみずと おちゃ、どちらに しますか？","omizu to ocha, dochira ni shimasu ka?","Water or tea, which will you have?"):
      line("おちゃですか、みずですか？","ocha desu ka, mizu desu ka?","Tea or water?"),
      "Order tea or water from Yuki.",[10,11],[pick("tea",...drinks.tea),pick("water",...drinks.water,
        [["おみずを ください。","omizu o kudasai"],["おみず ください。","omizu kudasai"],["おみず おねがいします。","omizu onegaishimasu"],
        ["おみずを おねがいします。","omizu o onegaishimasu"],["おみず です。","omizu desu"],["おみず","omizu"]])]);
    if (!detail && drink==="water") return offer(line("おみずですね。こおりは いりますか？","omizu desu ne. koori wa irimasu ka?","Water, then. Do you want ice?"),
      "Accept the ice or politely decline.","ice","こおり","koori");
    if (!detail) return turn(line("おちゃは あたたかいのと つめたいの、どちらが いいですか？","ocha wa atatakai no to tsumetai no, dochira ga ii desu ka?","Would you like warm or cold tea?"),
      "Choose warm or cold tea.",["warm","cold"],[["warm","あたたかい","atatakai","warm"],["cold","つめたい","tsumetai","cold"]].map(([id,j,r,en])=>
        option(id,en+" tea","の stands for the drink. You can also repeat おちゃ.",
          [j+" のを ください。",r+" no o kudasai"],[j+" のがいいです。",r+" no ga ii desu"],
          [j+" の おねがいします。",r+" no onegaishimasu"],[j+" のを おねがいします。",r+" no o onegaishimasu"],
          [j+" おちゃを ください。",r+" ocha o kudasai"],[j+" おちゃを おねがいします。",r+" ocha o onegaishimasu"],
          [j+" の ください。",r+" no kudasai"],[j+" のに します。",r+" no ni shimasu"],[j+" ので おねがいします。",r+" no de onegaishimasu"],
          [j+" おちゃが いいです。",r+" ocha ga ii desu"],[j+" おちゃ ください。",r+" ocha kudasai"],[j+" おちゃ おねがいします。",r+" ocha onegaishimasu"],
          [j+" おちゃ です。",r+" ocha desu"],[j+" おちゃ",r+" ocha"],[j+" の です。",r+" no desu"],[j+" の",r+" no"])));
    const [j,r,en]={warm:["あたたかい おちゃ","atatakai ocha","warm tea"],cold:["つめたい おちゃ","tsumetai ocha","cold tea"],
      accept:["こおりいりの みず","koori iri no mizu","water with ice"],decline:["こおりなしの みず","koori nashi no mizu","water without ice"]}[detail];
    if (!qty) return turn(line(j+"ですね。"+(seed&2?"いくつですか？":"ひとつですか、ふたつですか？"),
      r+" desu ne. "+(seed&2?"ikutsu desu ka?":"hitotsu desu ka, futatsu desu ka?"),
      "You’d like "+en+". "+(seed&2?"How many?":"One or two?")),
      "Ask for one or two servings.",[67,68,...(seed&2?["howMany"]:[])],
      Object.entries(counts).map(([id,[word,sound,name]])=>pick(id,word,sound,name,[
        [drinks[drink][0]+"を "+word+" ください。",drinks[drink][1]+" o "+sound+" kudasai"],
        [drinks[drink][0]+"を "+word+" おねがいします。",drinks[drink][1]+" o "+sound+" onegaishimasu"]
      ])));
    if (!answer) return confirm(counts,qty,seed&4,"quantity",[],"Your order was "+counts[qty][2]+" serving"+(qty==="one"?"":"s")+" of "+en+".");
    return line(j+"を "+counts[qty][0]+"、どうぞ。",r+" o "+counts[qty][1]+", douzo.","Here you go. Your order of "+en+" for "+counts[qty][2]+".");
  }
  const direction=(id,j,r,en)=>option(id,en,"For a turn, use に with the direction. まっすぐ goes directly before 行ってください.",
    [j+" です。",r+" desu"],[j,r],...(id==="straight"?
      [["まっすぐ いってください。","massugu itte kudasai"]]:
      [[j+" に まがってください。",r+" ni magatte kudasai"],[j+" に いってください。",r+" ni itte kudasai"]]));
  const right=direction("right","みぎ","migi","Right"), left=direction("left","ひだり","hidari","Left"), straight=direction("straight","まっすぐ","massugu","Straight ahead");
  function courier(seed,[place,first,second,done]) {
    if (!place) return turn(seed&1?line("みせと えき、どちらが さきですか？","mise to eki, dochira ga saki desu ka?","The shop or the station, which comes first?"):
      line("さきに えきに いきますか？ みせに いきますか？","saki ni eki ni ikimasu ka? mise ni ikimasu ka?","Are we going to the station first, or the shop?"),
      "You’re helping Ren deliver a letter. Choose the station or shop as the first stop.",[28,23,"first"],
      Object.entries(places).map(([id,[j,r,en]])=>option(id,"The "+en,"Use に before 行きましょう to suggest a destination.",
        [j+" です。",r+" desu"],[j+" に いきましょう。",r+" ni ikimashou"],[j+" に いきます。",r+" ni ikimasu"],[j,r],["さきに "+j+" にいきましょう。","saki ni "+r+" ni ikimashou"])));
    const [j,r,en]=places[place], turnRight=!!(seed&2)===(place==="station");
    if (!first) return turn(line(j+"は みぎですか、ひだりですか？",r+" wa migi desu ka, hidari desu ka?","Is the "+en+" to the right or left?"),
      "The sign for the "+en+" points "+(turnRight?"right →":"left ←")+". Tell Ren which way to go.",[25,26],[turnRight?right:left],
      "Check the arrow. みぎ (migi) is right and ひだり (hidari) is left.");
    const next=seed&4?straight:turnRight?left:right;
    if (!second) return turn(line((turnRight?"みぎ":"ひだり")+"ですね。そのあとは？",(turnRight?"migi":"hidari")+" desu ne. sono ato wa?",
      (turnRight?"Right":"Left")+", got it. And after that?"),"The next sign points "+({left:"left ←",right:"right →",straight:"straight ahead ↑"})[next.id]+". Guide Ren again.",[27,"afterThat"],[next],
      "It’s a second sign. Use the new direction, "+next.en.toLowerCase()+".");
    if (!done) return turn(line(j+"が みえました！ ありがとうございます。",r+" ga miemashita! arigatou gozaimasu.","I see the "+en+"! Thank you."),
      "Say “You’re welcome.”",["youreWelcome"],[option("welcome","You’re welcome.","Use this after someone thanks you.",
        ["どう いたしまして。","dou itashimashite"],["いえいえ。","ie ie"],["いいえ。","iie"])]);
    return line("また あした！","mata ashita!","See you tomorrow!");
  }
  function tickets(seed,[city,seat,answer,method]) {
    if (!city) return turn(seed&1?line("どこまでですか？","doko made desu ka?","Where are you going?"):
      line("とうきょうまでですか、きょうとまでですか？","toukyou made desu ka, kyouto made desu ka?","Are you going to Tokyo or Kyoto?"),
      "Buy a train ticket. Choose Tokyo or Kyoto.",["tokyo","kyoto",20],
      Object.entries(cities).map(([id,[j,r,en]])=>option(id,"To "+en,"まで marks the end of your journey.",
        [j+" まで おねがいします。",r+" made onegaishimasu"],[j+" まで です。",r+" made desu"],[j+" まで。",r+" made"],
        [j+" までの きっぷを ください。",r+" made no kippu o kudasai"],[j+" です。",r+" desu"],[j,r],[j+" に いきます。",r+" ni ikimasu"])));
    const [j,r,en]=cities[city];
    if (!seat) return turn(line(j+"までですね。まどがわと つうろがわ、どちらが いいですか？",
      r+" made desu ne. madogawa to tsuurogawa, dochira ga ii desu ka?","To "+en+", then. Would you like a window or an aisle seat?"),
      "Pick a seat for your trip to "+en+".",["window","aisle"],Object.entries(seats).map(([id,[j,r,en]])=>
        pick(id,j,r,en,[[j+"の せきを おねがいします。",r+" no seki o onegaishimasu"],
          [j+"の せきが いいです。",r+" no seki ga ii desu"],[j+"の せきを ください。",r+" no seki o kudasai"]])));
    if (!answer) return seed&2?confirm(cities,city,seed&4,"destination",[],"You’re going to "+en+"."):
      confirm(seats,seat,seed&4,"seat",[],"You asked for a"+(seat==="aisle"?"n":"")+" "+seats[seat][2]+" seat.");
    if (!method) return payment(seed&1);
    return line(j+"までの きっぷです。"+seats[seat][0]+"です。",r+" made no kippu desu. "+seats[seat][1]+" desu.",
      "Here’s your ticket to "+en+". You have "+(seat==="aisle"?"an aisle":"a window")+" seat.");
  }
  function lunch(seed,[meal,where,extra,method]) {
    if (!meal) return turn(seed&1?line("ごちゅうもんは？","gochuumon wa?","What would you like to order?"):
      line("うどんに しますか？ おにぎりに しますか？","udon ni shimasu ka? onigiri ni shimasu ka?","Will you have udon or a rice ball?"),
      "Order udon or a rice ball.",[63,77,...(seed&1?[60]:[])],choices(meals));
    const [j,r,en]=meals[meal];
    if (!where) return turn(line(j+"ですね。てんないですか、おもちかえりですか？",r+" desu ne. tennai desu ka, omochikaeri desu ka?",
      (meal==="rice"?"A rice ball":"Udon")+", then. For here or to go?"),"Choose where to eat your "+en+".",["dineIn","takeout"],[
      option("here","For here.","店内 means inside the store. で marks where you’ll eat.",
        ["てんない で おねがいします。","tennai de onegaishimasu"],["てんない で。","tennai de"],["てんない です。","tennai desu"],
        ["ここで たべます。","koko de tabemasu"],["ここで。","koko de"],["てんない","tennai"]),
      option("away","To go.","持ち帰り is the noun for takeout. You can also say 持ち帰ります.",
        ["もちかえり で おねがいします。","mochikaeri de onegaishimasu"],["もちかえり で。","mochikaeri de"],
        ["もちかえり です。","mochikaeri desu"],["おもちかえり で。","omochikaeri de"],["もちかえります。","mochikaerimasu"],
        ["もちかえり","mochikaeri"],["テイクアウト で。","teikuauto de"],["テイクアウト で おねがいします。","teikuauto de onegaishimasu"])
    ]);
    if (!extra) {
      const extras=where==="away"?[["ふくろ","fukuro","a bag",75],["おはし","ohashi","chopsticks",76]]:
        [["おちゃ","ocha","tea",11],["おみず","omizu","water",10]];
      const [item,sound,label,id]=extras[seed>>2];
      return offer(line(item+"は いりますか？",sound+" wa irimasu ka?","Would you like "+label+"?"),
        "Accept or decline "+label+".",id,item,sound);
    }
    if (!method) return payment(seed&2);
    return paid(method);
  }
  function lost(seed,[item,place,hue,answer]) {
    if (!item) return turn(seed&1?line("どうしましたか？","dou shimashita ka?","What happened?"):
      line("なにを なくしましたか？","nani o nakushimashita ka?","What did you lose?"),
      "At lost property, report a lost wallet or phone.",[95,96,98],
      Object.entries(items).map(([id,[j,r,en]])=>option(id,"I lost my "+en+".","を marks the lost item. なくしました puts the loss in the past.",
        [j+" を なくしました。",r+" o nakushimashita"],[j+" なくしました。",r+" nakushimashita"],[j+" を なくして しまいました。",r+" o nakushite shimaimashita"],
        [j+" を なくしちゃいました。",r+" o nakushichaimashita"],["すみません、 "+j+" を なくしました。","sumimasen "+r+" o nakushimashita"],
        ...(id==="phone"?[["けいたいを なくしました。","keitai o nakushimashita"],["スマホを なくしました。","sumaho o nakushimashita"]]:[]))));
    const [j,r,en]=items[item];
    if (!place) return turn(line(j+"ですね。"+(seed&2?"どこで なくしましたか？":"えきですか、でんしゃの なかですか？"),
      r+" desu ne. "+(seed&2?"doko de nakushimashita ka?":"eki desu ka, densha no naka desu ka?"),
      "Your "+en+". "+(seed&2?"Where did you lose it?":"At the station or on the train?")),
      "Say you lost it at the station or on the train.",[28,50,20],
      [["station","えき","eki","At the station."],["train","でんしゃ","densha","On the train."]].map(([id,n,s,e])=>option(id,e,
        "で marks the place an event happened. You can leave out the verb when it’s clear.",
        [n+" で なくしました。",s+" de nakushimashita"],[n+" です。",s+" desu"],[n+" で。",s+" de"],[n,s],
        ...(id==="train"?[["でんしゃの なかです。","densha no naka desu"],["でんしゃの なかで なくしました。","densha no naka de nakushimashita"]]:[]))));
    if (!hue) return turn(line((place==="train"?"でんしゃ":"えき")+"ですね。"+j+"は なにいろですか？",
      (place==="train"?"densha":"eki")+" desu ne. "+r+" wa nani iro desu ka?",
      (place==="train"?"On the train":"At the station")+", then. What color is your "+en+"?"),
      "Describe your "+en+" as red or blue.",["red","blue","color"],Object.entries(colors).map(([id,[c,ro,name,adj,sound]])=>
        option(id,name,"Use the color name before です. Add い before a noun, as in 赤い財布.",
          [c+" です。",ro+" desu"],[c,ro],[adj+" "+j+" です。",sound+" "+r+" desu"],[j+"は "+c+" です。",r+" wa "+ro+" desu"])));
    if (!answer) return confirm(colors,hue,seed&4,"color",[],"You lost a "+colors[hue][2]+" "+en+".");
    return line(colors[hue][3]+" "+j+"が ありました！ どうぞ。",colors[hue][4]+" "+r+" ga arimashita! douzo.",
      "We found a "+colors[hue][2]+" "+en+"! Here you go.");
  }
  return [
    {id:"paper",title:"Paper animals",person:0,level:1,topic:"Pick a shape and color",turn:workshop},
    {id:"tea",title:"At the tea stand",person:2,level:3,topic:"Order drinks for one or two",turn:tea},
    {id:"route",title:"Guide the courier",person:1,level:5,topic:"Give directions from signs",turn:courier},
    {id:"tickets",title:"At the ticket office",person:3,level:7,topic:"Buy a ticket and choose a seat",turn:tickets},
    {id:"lunch",title:"Lunch rush",person:2,level:8,topic:"Eat in or take your order to go",turn:lunch},
    {id:"lost",title:"Lost property",person:3,level:10,topic:"Report a missing item",turn:lost}
  ];
})();
