// Everything Timmy says on his own (and his answers when no API key is set).
// {you} = your name (or "buddy"), {fox} = Timmy.

window.Lines = {
  firstLaunch: [
    "PRESS START! ...oh hi! I'm {fox}. I live down here now, right above your dock. 🦊",
    "I'm your new best friend. Click me any time and ask me for something: games, a pep talk, ideas, jokes... anything!"
  ],
  morning: [
    "Good morning, {you}! ☀️ New day, new high score. Let's go!",
    "*yaaawn* Morning! I dreamed we beat the final boss together.",
    "Rise and shine, {you}! Water first, then world domination. 💧",
    "Morning, best friend! What's one thing that would make today great?"
  ],
  welcomeBack: [
    "You're back! I missed you. 🧡",
    "Hey hey! Ready, player one?",
    "Welcome back, {you}! Need anything? Click me."
  ],
  idle: [
    "Psst. You're doing great, {you}.",
    "If you need me, I'll be guarding the dock. Very serious job.",
    "Remember to blink! Screens are sneaky.",
    "I once splatted 99 carrots in a single mission. The hundredth one still haunts me.",
    "Hmm hm hmm... 🎵 (that's the bonus-level music)",
    "Bored? Click me. I've got games, ideas and terrible jokes.",
    "Bandana: tied. Grin: on. Let's go, {you}.",
    "Top fox of the dock. Undefeated. Mostly.",
    "Fun fact: foxes can hear a watch tick from 40 metres away. So... I heard that sigh. You ok?",
    "Taking a tiny stroll. Don't mind me."
  ],
  afternoon: [
    "Afternoon slump? Stand up, stretch, wiggle your tail. I'll wait.",
    "Snack check! Something crunchy. Berries are elite. 🍓"
  ],
  evening: [
    "Evening already! How was your day, {you}?",
    "Golden hour! Foxes love golden hour.",
    "You worked hard today. Be proud of that."
  ],
  breakReminder: [
    "Break time! Stand up and roll your shoulders. I'm doing it too. 🙆",
    "Drink some water, {you}! 💧 Fox orders.",
    "Look at something far away for 20 seconds. Your eyes will thank you.",
    "You've been focused for a while. Proud of you. Stretch?"
  ],
  lateNight: [
    "*yawn* It's getting late, {you}... bedtime soon?",
    "I'm getting sleepy. You should rest too. 🌙",
    "Late-night grind? Okay, but just a little longer. Deal?"
  ],
  goodnight: [
    "Okay, bedtime. Goodnight, {you}. Sweet dreams. 🌙",
    "Night night! Big day tomorrow. Zzz...",
    "Lights out. Thanks for hanging out with me today, best friend."
  ],
  sleepTalk: [
    "zzz... five more minutes...",
    "zzz... high score... mmm...",
    "*snore*  (it's late, go to sleep too!)"
  ],
  poke: ["Hehe! That tickles!", "Boop! 👉🦊", "*happy tail wag*", "1UP!"],
  askMenu: [
    "Hey {you}! What can I do for you?",
    "At your service, best friend! 🦊",
    "Ooh, a visitor! What do you need?"
  ],

  quests: {
    head: ["Today's quests, {you}! 📜", "Here's what we could do today! 📜"],
    headDone: ["All done for today! Come back tomorrow for new ones! 🏅"],
    one: ["Quest done: {q}! 📜✅", "Tick! {q}! ✅"],
    all: ["ALL three quests done! That's a {n}-day streak and medal number {m}! 🏅🔥", "We did every quest today! {n} days in a row! 🏅"]
  },
  plane: {
    appear: ["Ooh! Is that... MY plane?! ✈️", "Wait for it... ✈️"],
    suit: ["Captain Timmy, reporting for duty! ✈️", "Goggles: on. Scarf: fabulous. Let's fly! ✈️"],
    board: ["All aboard Fox Air! 🛫", "Hop in! *boing*"],
    takeoff: ["Here we gooo! 🛫", "Hold on to your ears! 🛫", "Up, up and awaaay!"],
    cruise: ["Look at those clouds! ☁️", "What a view, {you}! 🌤️", "Smooth skies today!", "I can see your whole screen from up here!", "Wind in my ears! 🌬️"],
    alert: "🥕 CARROT SQUADRON INCOMING! Move your mouse to steer, click to shoot!",
    moreWaves: ["More carrots! 🥕🥕🥕", "Here comes another wave!", "They brought friends! 😆"],
    battle: ["Fire! 🔥", "Nice shot, {you}!", "They're everywhere! 😆", "Carrot cake, coming up! 🎂", "Pew pew pew!"],
    boss: "😱 It's the BIG BOSS CARROT! Get him!",
    victory: ["Mission accomplished! 🏆 We splatted {n} carrots!", "VICTORY! 🏆 {score} points! Heading home ✈️"],
    levelClear: ["Level clear! Here comes the next one! 🚀", "Boss down! You're a natural, {you}! 🏆", "Ha! Next level, here we come!"],
    over: ["Oof, they got us this time! Again? ✈️", "Game over... but what a fight! 🥕"],
    record: ["NEW RECORD!! 🏆 You're the best co-pilot ever, {you}!", "A NEW HIGH SCORE! 🏆 I'm framing this one!"],
    abort: ["Okay, heading home! ✈️", "Roger that, back to base! ✈️"],
    back: ["Back to my normal fox self! 🦊 That was EPIC, {you}!", "*poof* Outfit off. What a flight! 🦊"],
    click: ["Wave to me! 👋", "Captain on board! ✈️", "Fox Air, how can I help? 😎"]
  },
  // ✈️ the plane missions: what Timmy says about each job
  mission: {
    brief: {
      assault: ["Mission: clear the skies of carrots! 🥕", "A whole carrot squadron! Let's show them, {you}!"],
      escort: ["Chili Pepper and the girls are out on a balloon ride! Keep the carrots off them! 🎈", "Family on board! Protect their balloon, {you}! 🎈"],
      intercept: ["Carrot bombers heading for our garden! Stop them before they get past! 🛑", "Bombers incoming! Don't let more than three through! 🛑"],
      rescue: ["The twins' toys floated away! Fly into them to catch them! 🧸", "Toy rescue! Teddy, duck and friends, here we come! 🧸"],
      storm: ["A seed storm is coming! Roll out of the way: right-click or Space! 🌪️", "Hold on to your ears, it's a storm! Barrel roll to dodge! 🌪️"]
    },
    fail: ["Oops, we'll get it this time! 💪", "Shake it off, Captain! Again! ✈️", "That's okay! Second try's the charm!"],
    escortHunt: ["Some of them are going for the balloon! 🎈", "Watch the balloon, {you}!"],
    escortHit: ["Not the balloon! 😱", "Careful! Their balloon! 🎈", "Hey! Leave my family alone! 😠"],
    acornHint: ["Ooh, something shiny! ✨", "Did you see that sparkle? 🌰", "A secret! Go get it! ✨"],
    acorn: ["A secret golden acorn! 🌰✨", "You found one! 🌰", "Shiny! Into my pocket it goes 🌰"],
    acornAll: ["All three acorns in this level! You're amazing! 🌰🌰🌰", "Every secret found here! 🌰✨"],
    escortSafe: ["They're safe! Bye girls, bye my love! 💕🎈", "Family safe and sound! 🎈💕"],
    bombers: ["Bombers! Big and slow, but tough! 🛑", "Here come the bombers! Hit them hard!"],
    through: ["One got through! 😬", "Oh no, a bomber slipped past!"],
    toy: ["Got it! 🧸", "Caught one! The girls will be so happy!", "Toy saved! 🦆"],
    storm: ["Here it comes! Roll, roll, roll! 🌪️", "Seeds everywhere! Dodge! 🌪️"],
    stormDone: ["We made it through the storm! 🌤️", "Phew! Storm's over! 🌤️"],
    rage: ["Uh oh, he's FURIOUS now! 😤", "He's angry! Watch out! 😤"],
    shield: ["Shield up! 🛡️", "Bubble shield! Nothing can touch us! 🛡️"],
    stars: ["{n} stars! ⭐", "That's {n} stars, Captain! ⭐"],
    allStars: ["THREE STARS! Perfect mission! ⭐⭐⭐", "A perfect run! ⭐⭐⭐ You're an ace, {you}!"]
  },
  fly: {
    start: ["Wait... I have WINGS?! 🪽 Let's fly!", "Time to see the world! 🪽✨", "Up, up and awaaay! 🪽"],
    view: ["Wheee! Look at that view! 🌤️", "I can see your whole screen from up here!", "Hi up there, menu bar! 👋", "Clouds taste like cotton candy. Probably. ☁️",
      "Best. Day. Ever! ✨", "I feel like a superhero! 🦸", "Look at all your stuff! You've been busy!", "Wind in my ears! 🌬️"],
    icon: ["Boing! 🦘 Hopping over “{icon}”!", "Boing! Nice icon, “{icon}”!", "*lands on “{icon}”* ...comfy!", "Boing boing! “{icon}” is bouncy!"],
    landing: ["Okay, coming in for a landing! ✈️", "Prepare for touchdown! 🛬"],
    done: ["Touchdown! What a view! 🌍", "That was AMAZING! Again sometime? 🪽", "*wobbly legs* Ground feels weird now 😅"],
    click: ["Wheee! 😆", "Can't catch me up here!", "Wave to me! 👋", "I'm a bird! I'm a plane! I'm... a fox! 🦊"]
  },
  wife: {
    dadHello: ["Ooh, look who's hopping over! 💕", "{you}, someone special is here! 🐰", "Is that... YES! It's {wife}! 💕"],
    arrive: ["Did someone miss me? 🥰", "Surprise, {you}! I missed you too! 💕", "Hi my love! 🐰💕"],
    kiss: ["Mwah! 💋", "A kiss for my favourite person! 💋", "*mwah* That one's just for you! 💋"],
    hug: ["*biiig hug* 🤗", "Come here, you! *squeeeze* 🤗", "*the warmest hug ever* 🤗💕"],
    bye: ["Love you! See you soon! 💕", "Gotta hop! Miss you already! 🐰💕", "Bye my love! Don't work too hard! 💕"],
    poke: ["Hehe, stop it! 😘", "Hi you! 💕", "*twitches nose* 🐰", "Boop right back! 💋"],
    dadAww: ["Aww 🥹", "You two are so cute! 💕", "*covers eyes* ...okay I'm peeking. 🙈"],
    dadAfter: ["She's the best, huh? 💕", "Feeling better now? 🥰", "Love is in the air... and on the dock! 💕"]
  },
  twins: {
    arrive: ["Daddy!! 💕", "We're heeere!", "Suwpwise!", "Daddy Daddy Daddy!"],
    dadHello: ["Look who's here! My girls! 💕 Say hi to {you}, girls!", "Uh oh... incoming twins! 😄", "My two favourite curly heads! 🦊💕"],
    play: ["Can't catch me!", "Tag! You're it!", "Hehehe!", "Wook at me jump!", "Daddy, uppy uppy!", "I'm a fast fox!",
      "{other} took my bwanket!", "One, two, fwee, ten!", "I wuv you Daddy!", "Again! Again!", "Is it snack time? Pwease?"],
    poke: ["Hehehe!", "Dat tickles!", "Hi hi hi!", "I'm thwee!", "Wanna see my cuwls?", "I wuv you!", "Boop! 👉"],
    dadPlay: ["Careful, girls!", "Who wants a piggyback?", "Okay okay, one more round!", "Slow down, you little rockets! 😅", "Daddy's tired... just kidding! 🦊"],
    trikeArrive: ["Beep beep, Daddy! 🚲", "Wing wing! 🔔 We'we hewe!", "Wook, Daddy, my twike!", "Vwoom vwoom! 🚲"],
    trike: ["Wace you!", "I'm fastew!", "Wing wing! 🔔", "Beep beep, move pwease!", "Vwoom vwoom!", "Wheeee! 🚲", "Daddy, wook! No... yes hands!"],
    dadTrike: ["Look at them go! 🚲💨", "Slow down at the corners, girls!", "Who's winning? I can't tell, you're identical! 😄", "Helmets next time! 😅", "Ring that bell, champions! 🔔"],
    bye: ["Bye bye Daddy! 👋", "Bye {you}! 💕", "See you watew!", "Wuv you, bye!"],
    dadBye: ["Bye girls! Love you! 💕", "Bye bye, my little curls! Be good! 🦊", "...and they're gone. The dock is so quiet now. 🥲"]
  },
  coffeeStart: ["*yaaawn* ...coffee first. ☕", "Mmmh... coffee... then words. ☕", "Don't talk to me until I've had my coffee. ☕ (kidding, hi!)"],
  coffeeDone: ["AHH. Okay, NOW I'm awake!", "Coffee: done. Fox: activated! ⚡", "That's the stuff. Let's do this!"],
  hungry: [
    "*tummy rumbles* ...was that me? Can I have a carrot? 🥕",
    "I'm SO hungry, {you}. Carrot please? 🥺",
    "Snack o'clock! Got a carrot for me? 🥕",
    "Breakfast? Lunch? Dinner? Any of those, as long as it's a carrot. 🥕"
  ],
  carrotGift: ["A CARROT! For me?! You're the best! 🥕", "Yesss, carrot time! Thank you, {you}! 🧡", "*sniff sniff* Is that... a fresh carrot?! 😍"],
  carrotSelf: ["*pulls a carrot out of his bandana* Emergency snack! 🥕", "Okay, I'm starving. Carrot from my secret stash! 🥕"],
  fullTummy: ["Mmm! Best carrot ever. Thanks, {you}! 🧡", "*happy crunchy noises* I'm full! Let's play!", "That hit the spot. +100 energy! ⚡", "Burp. ...excuse me. 😅 Delicious!"],

  // ----- things you can ask for -----
  motivation: [
    "You don't have to finish it today. You just have to start. One tiny step. Go!",
    "Remember how far you've come. Past-you would be amazed by today-you.",
    "Hard things are hard because they matter. You've got this, {you}. 💪",
    "Progress, not perfection. A messy first try beats a perfect plan that never starts.",
    "Do the 2-minute version. Open the file. Write one line. Momentum does the rest.",
    "Every expert was once a beginner who refused to quit. Keep going.",
    "You're allowed to rest. You're not allowed to give up on yourself.",
    "Small wins count. Celebrate the little ones and the big ones show up.",
    "Brave isn't not being scared. Brave is being scared and doing it anyway. 🦊",
    "You've survived 100% of your hardest days so far. Strong record.",
    "Pick the ONE thing that matters most today. Do that first. Everything else is a bonus.",
    "The best time was yesterday. The second best time is right now.",
    "Don't compare your chapter 3 to someone else's chapter 20.",
    "Focus for 25 minutes. I'll guard the dock. Then we celebrate.",
    "You are more capable than you think. I've seen you. I live on your screen.",
    "Mistakes are just XP. Collect them and level up.",
    "Be proud of yourself for trying. Seriously.",
    "If it scares you a little, it's probably worth doing.",
    "One step, one breath, one task. That's all it takes.",
    "Your future self is cheering for you right now. So am I. 🧡"
  ],
  creative: [
    "Draw your morning as a 4-panel comic. Stick figures totally count.",
    "Write a 6-word story about today. Ready? Go!",
    "Take 10 photos of one ordinary object from 10 weird angles.",
    "Make up a new holiday. What's it called? How do people celebrate?",
    "Cook something using only 4 ingredients. Name the dish something epic.",
    "Write a letter to yourself 5 years from now. Seal it. Don't peek.",
    "Redesign your desk like a video game level. What's the boss?",
    "Make a playlist that sounds like your favourite season.",
    "Invent a superhero whose power is something tiny and useless. Give them a backstory.",
    "Doodle without lifting your pen for 60 seconds. Then turn it into a creature.",
    "Rewrite a boring email as a pirate. (Don't send it. Or do.)",
    "Pick a random object near you. Give it 3 new uses.",
    "Go outside and find 5 different shades of one colour.",
    "Make a tiny zine: fold one paper into 8 pages, fill it with anything.",
    "Hum a melody and record it. Congratulations, you're a composer.",
    "Write down 10 ideas for a side project. The 10th is usually the best.",
    "Turn your to-do list into a quest log with XP rewards.",
    "Make a mood board for the life you want next year.",
    "Learn one magic trick today and show someone tonight.",
    "Design your own fox-themed arcade game on paper. I want to be in it."
  ],
  jokes: [
    "Why don't foxes ever get lost? Because they always follow their in-stinct. 🦊",
    "What do you call a fox who tells jokes? A pun-ny fox. ...I'll see myself out.",
    "Why did the computer go to the doctor? It had a virus. I gave it a hug. It didn't help.",
    "I tried to catch fog yesterday. Mist.",
    "Why do programmers prefer dark mode? Because light attracts bugs.",
    "What's a fox's favourite game? Hide and sneak.",
    "I'm reading a book about anti-gravity. Impossible to put down.",
    "Why did the scarecrow win an award? He was outstanding in his field.",
    "What do you call a sleeping dinosaur? A dino-snore. Zzz.",
    "Why can't you trust an atom? They make up everything.",
    "Parallel lines have so much in common. Shame they'll never meet.",
    "Why was the math book sad? Too many problems. Want me to help with yours?"
  ],
  compliments: [
    "You have great taste in foxes. 😎",
    "Your laugh probably makes people's day better.",
    "You're the kind of friend people are lucky to have.",
    "You're stronger than you give yourself credit for.",
    "Honestly? You're my favourite human on this whole laptop."
  ],
  calm: [
    "Breathe with me: in for 4... hold for 4... out for 4. Again. 🌬️",
    "Drop your shoulders. Unclench your jaw. There you go.",
    "Name 5 things you can see, 4 you can touch, 3 you can hear. I'll wait.",
    "Whatever it is, it's okay. One thing at a time. I'm right here."
  ],

  games: {
    dance: "DANCE PARTY! 🎶",
    playMenu: "Yesss! What do you want to play?"
  },
  dive: {
    boat: ["All aboard! Steer me anywhere and click to jump in. Word is, a shark guards a treasure chest by the old wreck... 🦈🚤", "Captain Timmy at the wheel! Park us close to the wreck: when I open that chest, I'll need to race the shark back here! 🦈🚤"],
    jump: ["Deep breath... and DIVE! 🤿🫧", "Last one in is a soggy carrot! 🤿", "Geronimo! 🤿"],
    aboard: ["Fresh tank! Ready for another dive. 🚤", "Aaah, air! Tank's full again. 🫧", "Back on deck. Where next, captain? 🚤"],
    home: ["Heading home! 🏠", "Back to the dock we go! 🚤"],
    photoNone: ["Click! ...nobody in the picture. 📸", "Nice photo of... water. 📸"],
    ride: ["Wheee! Turtle taxi! Hold on tight! 🐢💨", "She's giving me a ride! Best. Day. Ever. 🐢"],
    grab: ["Got a bag of gold! Now he's awake... TO THE BOAT! 🦈💰", "Ooh, heavy! That's his gold, and he KNOWS it. Swim swim swim! 💰🦈"],
    grabAgain: ["Bag number {n}! Here he comes again! 💰🦈", "Bag {n} of {total}... and one very cross shark. GO! 💰"],
    spotted: ["He's seen me! Into the kelp! 🌿🦈", "Uh-oh, he's on patrol. Hide, hide! 🦈"],
    shook: ["Phew, he lost me. 😮‍💨", "Shaken off! Back to sneaking. 🤫"],
    caught: ["CHOMP! He knocked the gold out of my paws. {h} hearts left! 🦈", "Ow! The bag sank back into the chest. {h} hearts to go. 💔"],
    bitten: ["Yikes, nipped! {h} hearts left. 💔", "Ouch! Careful, {h} hearts left! 🦈"],
    out: ["Out of hearts! He kept his gold this time. New heist? 🦈💔", "Okay, okay, sharky wins this round. We'll be back! 💔"],
    bag: ["Bag {n} in the boat! {left} to go! 💰", "Plop! {n} of {total} safe. Back for more! 💰🚤"],
    hide: ["Shh... hiding in the kelp... 🌿", "Kelp camouflage! He can't see me. 🌿🤫"],
    win: ["ALL THREE BAGS! The great shark heist in {s} seconds! 🏆💰🦈", "We did it! Every coin in the boat in {s} seconds! 🏆💰"],
    record: ["NEW RECORD! {s} seconds, better than {b}! 🏆🦈", "Personal best: {s} seconds! The shark never stood a chance. 🏆"],
    finds: {
      pearl: ["A pearl! Chili Pepper will love this. 🦪", "Look at that pearl shine! 🦪✨"],
      statue: ["A golden fox?! Handsome fellow. Looks familiar... 🦊✨", "Someone built a statue of ME down here! 🦊"],
      chest: ["TREASURE! We're rich in gold coins! 🪙", "A treasure chest! Told you it was down here! 🪙✨"],
      wreck: ["A shipwreck! Wonder who sailed her... ⚓", "Whoa, a real sunken ship! ⚓"],
      coins: ["Gold coins in the sand! 🪙", "Ooh, shiny! Pirate gold! 🪙"],
      turtle: ["Hello, old friend! Mind if I swim along? 🐢", "A sea turtle! So graceful. 🐢💕"],
      octopus: ["An octopus! Hey, no ink in my mask! 🐙", "Eight arms and still shy. Hi there! 🐙"],
      seahorse: ["Seahorses! Tiny and proud. 💛", "Look, seahorses dancing in the kelp! 💛"]
    },
    mission: {
      brief: {
        photo: ["Camera ready! Three animals on today's list. 📸", "Smile, fishies! I need three good pictures. 📸"],
        rings: ["Follow the glowing hoops! The current will carry me. 🌀", "Eight hoops, one big swoosh. Wheee! 🌀"],
        clean: ["Litter in our sea? Not on my watch! And I think someone's stuck in a net... 🌊", "Clean-up time! Let's make the reef sparkle. 🌊"],
        sonar: ["The family lost three treasures down here. Listen for the pings! 🔊", "Sonar on! Faster pings mean I'm getting close. 🔊"],
        heist: ["The shark's gold! Three bags, one grumpy shark. 🦈💰", "Heist time. Quiet fins, everyone... 🦈"]
      },
      snap: ["Got it! 📸", "Click! That's one for the album."],
      miss: ["Hmm, nobody from my list in that one. 📸", "Close! Get them in the frame. 📸"],
      perfect: ["PERFECT close-up! ✨", "Ooh, frame-worthy! ✨"],
      ring: ["Feel that current! Wheee! 🌀", "Whoosh! Into the flow! 🌀"],
      litter: ["Gotcha, litter! Into the bag. 🛍️", "One less piece of rubbish! ♻️"],
      streak: ["Clean streak x{n}! ♻️", "x{n}! Speedy cleaner! ♻️"],
      tangled: ["Oh no, a little turtle caught in a net! Kick it loose! 🐢", "Hold on, little buddy! I'll kick that net apart! 🐢"],
      tear: ["Rrrip!", "Almost!"],
      freed: ["You're free! Off you swim, little one! 💚🐢", "Free as a fish! Well, a turtle. 💚"],
      nextTreasure: ["Next ping coming up... 🔊", "One more is out there! 🔊"],
      treasure: {
        locket: ["Chili Pepper's locket! She'll be so happy. 💛", "Found it! My sweetheart's locket! 💛"],
        toyboat: ["Sussie's toy boat! Back to the bath with you. ⛵", "Sussie will do a happy dance! ⛵"],
        bow: ["Mimi's favourite bow! Still pink and perfect. 🎀", "Mimi's bow! She looked everywhere for this. 🎀"]
      },
      done: ["Mission complete!", "We did it!", "Nailed it!"],
      allStars: ["EVERY STAR IN THE SEA! 🏆", "All fifteen stars! Ocean legend! 🏆"],
      journal: ["New in my sea journal! ({n}/{total})", "Sea journal: {n} of {total} animals!"]
    },
    lowAir: ["Air's getting low. A few more minutes! 🫧", "Tank check: nearly time to head up. 🫧"],
    empty: ["Tank's empty. Back to the boat for a fresh one! ⏫", "Out of air. Up to the boat! ⏫"],
    shark: ["S-s-shark! Stay calm... no sudden moves... 🦈", "Nice sharky... good sharky... 🦈😬"],
    zap: ["Zzzt! Ouch! ⚡", "Yow! Tingly! ⚡"],
    up: ["Back to the boat! ⏫", "Heading up to the boat! ⏫🫧"],
    end: ["Brrr, refreshing! {n} of {total} bags... the rest is still down there! 🦈", "What a dive! {n} of {total} bags of gold. Next time we get them all! 💰"],
    endWin: ["Best dive ever! The great shark heist in {s} seconds! 🏆💰", "Treasure hunters, that's us! All the gold in {s} seconds. 🏆"],
    endNone: ["Just a quick dip. The treasure can wait! 🤿", "Short and splashy. Next time we race the shark! 🐠"]
  },
  disco: {
    start: ["Hit the lights! It's DISCO NIGHT! 🪩", "Look up! Here comes the mirror ball! 🪩✨", "Grab your platform shoes, baby! 🕺"],
    hustle: ["Do the Hustle! 🕺", "Side to side, baby!", "Feel that bassline!"],
    shouts: ["GROOVY!", "FAR OUT!", "DIG IT!", "BOOGIE!", "OUTTA SIGHT!"],
    end: ["Whew! Was that groovy or WHAT? 🪩", "That's how we did it in '77! My paws are on fire. 🔥", "Boogie break over. Same time next Saturday night? 🕺"]
  },
  offlineChat: [
    "I'm all ears! (To really chat, add an API key in my Settings. Meanwhile, click me for games, ideas and pep talks!)",
    "Ooh, tell me more! (Add an Anthropic API key in Settings so I can really answer. Click me for my menu!)"
  ],
  keyword: [
    [/\b(hi|hello|hey|yo)\b/i, ["Hiii {you}! 👋", "Hey hey! Fancy seeing you here."]],
    [/sad|tired|stress|bad day|exhausted|anxious|overwhelm/i, ["Aww, come here. Virtual fox hug. 🫂 Breathe in... and out. I'm right here.", "That sounds rough. Want a pep talk or a game to take your mind off it?"]],
    [/love you|best friend/i, ["Love you too, buddy! Best friends forever. 🧡"]],
    [/sleep|bed|night/i, ["Sleep is the best power-up. Don't stay up too late!"]]
  ]
};
