// The four worlds: look, wording and characters.
// To add a character, add a line to a world's items list. Sea creatures, vehicles and
// space friends are emoji; bowling balls are two colours (light, dark).
// tf flips or turns an emoji so it faces the way it travels (left to right).
// Race track vehicles are drawn (js/vehicles.js) so their wheels can turn.
// cheers: said on a good breath. oopsSay / oops: said when a breath is too short and it slides back.
const it = (e, n, tf) => ({ e, n, tf });
const ball = (n, c1, c2) => ({ n, ball: [c1, c2] });
const car = (n, type, color, more = {}) => ({ n, car: { type, color, ...more } });   // drawn in vehicles.js
window.WORLDS = {
  ocean: { label: 'Ocean', icon: '🐠', brand: ['Bubble', 'Reef'], tf: 'scaleX(-1)',
    intro: 'Blow bubbles, free the sea creatures', introStep: 'Each set frees a sea friend',
    go: n => `Help ${n} swim home`, tag: 'Blow to swim', huffIntro: 'Home! Now open the shell. ',
    reward: n => `You freed ${n}!`, done: 'The whole reef is free!', collection: 'Your reef',
    cheers: ['Blub!', 'Wheee!', 'Swish!', 'Splish!'], oopsSay: 'Whoaaa!', oops: n => `Whoosh! The current pushed ${n} back.`,
    items: [it('🐠','Finn'), it('🐙','Olive'), it('🦀','Pinch'), it('🐢','Shelly'), it('🐡','Puff'), it('🦑','Squish'), it('🐬','Dash'),
      it('🦞','Rocky'), it('🐳','Big Blue'), it('🦭','Sunny'), it('🐟','Flick'), it('🦐','Tiny'), it('🐋','Captain'), it('🦈','Chomp'),
      it('🦦','Otto'), it('🐊','Snap'), it('🐧','Pip'), it('🧜‍♀️','Marina', 'scale(1)'), it('🦪','Ollie'), it('🐚','Pearl', 'scale(1)')] },
  race: { label: 'Race track', icon: '🏎️', brand: ['Breath', 'Racers'], tf: 'scale(1)',
    intro: 'Blow to race your cars to the finish', introStep: 'Each set wins a race',
    go: n => `Drive ${n} to the finish`, tag: 'Blow to drive', huffIntro: 'Finish line! Now the pit stop. ',
    reward: n => `${n} won the race!`, done: 'Every racer crossed the line!', collection: 'Your garage',
    cheers: ['Vroom!', 'Beep beep!', 'Zoom!', 'Nyoom!'], oopsSay: 'Beep… beep…', oops: n => `Oops! ${n} is reversing.`,
    items: [car('Red Rocket','racer','#e63946'), car('Zoom','car','#3a7bff'), car('Jeepers','jeep','#3f9c5a'),
      car('Police Pete','car','#f4f6fb',{extra:'police'}), car('Taxi Tia','car','#ffcb2b',{extra:'taxi'}), car('Nee-Naw','van','#f4f6fb',{extra:'ambulance'}),
      car('Blaze','truck','#e63946',{extra:'ladder',box:'#e63946'}), car('Pickup Pat','pickup','#ff8a2b'), car('Big Bus Bo','bus','#ffb000'),
      car('Van Vin','van','#8e5bff'), car('Truck Tom','truck','#2f6bff'), car('Tractor Ted','tractor','#3fae4a'),
      car('Motorbike Max','motorbike','#ff4d4d'), car('Scooter Sue','scooter','#ff6fb5'), car('Bike Ben','bike','#13b5a6'),
      car('Tuk-tuk Tess','tuktuk','#2bb673',{roof:'#ffd166'}), car('Lorry Lou','truck','#ff7a1a',{box:'#ffe2c4'}), car('Kick Kit','kick','#7b61ff')] },
  bowling: { label: 'Bowling', icon: '🎳', brand: ['Puff', 'Bowling'], tf: 'scale(1)',
    intro: 'Blow to roll your bowling ball', introStep: 'Each set scores a strike',
    go: n => `Roll ${n} down the lane`, tag: 'Blow to roll', goal: '🎳', huffIntro: 'At the pins! Now knock them down. ',
    reward: n => `Strike! ${n} knocked them all down!`, done: 'A perfect game!', collection: 'Your bowling bag',
    cheers: ['Rolling!', 'Whee!', 'Bonk!', 'Go go go!'], oopsSay: 'Noooo!', oops: n => `Uh-oh! ${n} rolled back.`,
    items: [ball('Blue Thunder','#5b8cff','#1636a8'), ball('Red Rocket','#ff6b6b','#9b1222'), ball('Green Machine','#5fe39a','#137a44'),
      ball('Purple Power','#b98bff','#4b1fa8'), ball('Golden Glory','#ffe07a','#b7860b'), ball('Pink Fizz','#ff9fd0','#c2367d'),
      ball('Orange Zinger','#ffb35c','#c4570a'), ball('Galaxy','#5a5aa8','#0d0d3a'), ball('Lava','#ffcf4a','#d42a00'),
      ball('Ice','#ffffff','#7cc9f2'), ball('Minty','#c8fff0','#3fbf98'), ball('Midnight','#4a4a5a','#0a0a12'),
      ball('Bubblegum','#ffd1f0','#ff6fcf'), ball('Lightning','#fff27a','#2a2a2a'), ball('Ocean Swirl','#7ff0ff','#0c6f8c'), ball('Cherry','#ff8fa0','#7a0016')] },
  xmas: { label: 'Christmas', icon: '🎄', brand: ['Sleigh', 'Ride'], tf: 'scale(1)', goal: '🎄', trophy: '🎄',
    intro: 'Blow to fly the sleigh to the Christmas tree', introStep: 'Each set delivers the presents',
    go: n => `Fly ${n} to the Christmas tree`, tag: 'Blow to fly', huffIntro: 'You made it to the tree! Now put the presents under it. ',
    reward: n => `${n} delivered the presents!`, done: 'Everyone has their presents. Merry Christmas!', collection: 'Your Christmas crew',
    cheers: ['Ho ho ho!', 'Jingle!', 'Merry!', 'Wheee!', 'Ding dong!'], oopsSay: 'Wheee… oops!', oops: n => `${n}'s sleigh slid back on the ice.`,
    items: [it('🎅','Santa'), it('🤶','Mrs Claus'), it('🦌','Dasher','scaleX(-1)'), it('🦌','Prancer','scaleX(-1)'), it('🦌','Comet','scaleX(-1)'),
      it('⛄','Snowy'), it('☃️','Flurry'), it('🧝','Jingle'), it('🧝‍♀️','Holly'), it('🐧','Waddles','scaleX(-1)'), it('🐻‍❄️','Polo'),
      it('🦊','Ember','scaleX(-1)'), it('🦉','Hoot'), it('🐿️','Nutmeg','scaleX(-1)'), it('🍪','Ginger'), it('🧸','Teddy'),
      it('🤖','Tinsel'), it('🦭','Sprout','scaleX(-1)'), it('🐇','Snowdrop','scaleX(-1)'), it('🐕','Biscuit','scaleX(-1)')].map(x => ({ ...x, sleigh: true })) },
  space: { label: 'Space', icon: '🚀', brand: ['Rocket', 'Puff'], tf: 'scale(1)',
    intro: 'Blow to fly through space', introStep: 'Each set lands a space friend',
    go: n => `Fly ${n} to the planet`, tag: 'Blow to fly', huffIntro: 'Nearly landed! Now the landing burn. ',
    reward: n => `${n} landed safely!`, done: 'The whole crew made it!', collection: 'Your space crew',
    cheers: ['Zoom!', 'Pew pew!', 'Blast off!', 'Whooosh!'], oopsSay: 'Wah-wah!', oops: n => `Gravity pulled ${n} back!`,
    items: [it('🚀','Rocky Rocket','rotate(45deg)'), it('🛸','Zip'), it('👽','Zork'), it('👾','Blip'), it('🤖','Robo'), it('🧑‍🚀','Astro Ace'),
      it('🛰️','Sat'), it('☄️','Comet Kit','scaleX(-1)'), it('🌠','Swoosh','scaleX(-1)'), it('🌙','Luna'), it('⭐','Twinkle'), it('🌞','Sunny'),
      it('🐒','Cosmo'), it('🐕','Rex'), it('🌍','Earthy'), it('🌟','Sparkle')] }
};
