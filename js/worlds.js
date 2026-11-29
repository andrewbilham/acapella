// The four worlds: look, wording and characters.
// To add a character, add a line to a world's items list. Sea creatures, vehicles and
// space friends are emoji; bowling balls are two colours (light, dark).
// tf flips or turns an emoji so it faces the way it travels (left to right).
const it = (e, n, tf) => ({ e, n, tf });
const ball = (n, c1, c2) => ({ n, ball: [c1, c2] });
window.WORLDS = {
  ocean: { label: 'Ocean', icon: '🐠', brand: ['Bubble', 'Reef'], tf: 'scaleX(-1)',
    intro: 'Blow bubbles, free the sea creatures', introStep: 'Each set frees a sea friend',
    go: n => `Help ${n} swim home`, tag: 'Blow to swim', huffIntro: 'Home! Now open the shell. ',
    reward: n => `You freed ${n}!`, done: 'The whole reef is free!', collection: 'Your reef',
    items: [it('🐠','Finn'), it('🐙','Olive'), it('🦀','Pinch'), it('🐢','Shelly'), it('🐡','Puff'), it('🦑','Squish'), it('🐬','Dash'),
      it('🦞','Rocky'), it('🐳','Big Blue'), it('🦭','Sunny'), it('🐟','Flick'), it('🦐','Tiny'), it('🐋','Captain'), it('🦈','Chomp'),
      it('🦦','Otto'), it('🐊','Snap'), it('🐧','Pip'), it('🧜‍♀️','Marina', 'scale(1)'), it('🦪','Ollie'), it('🐚','Pearl', 'scale(1)')] },
  race: { label: 'Race track', icon: '🏎️', brand: ['Breath', 'Racers'], tf: 'scaleX(-1)',
    intro: 'Blow to race your cars to the finish', introStep: 'Each set wins a race',
    go: n => `Drive ${n} to the finish`, tag: 'Blow to drive', huffIntro: 'Finish line! Now the pit stop. ',
    reward: n => `${n} won the race!`, done: 'Every racer crossed the line!', collection: 'Your garage',
    items: [it('🏎️','Red Rocket'), it('🚗','Zoom'), it('🚙','Jeepers'), it('🚓','Police Pete'), it('🚕','Taxi Tia'), it('🚑','Nee-Naw'),
      it('🚒','Blaze'), it('🛻','Pickup Pat'), it('🚌','Big Bus Bo'), it('🚐','Van Vin'), it('🚚','Truck Tom'), it('🚜','Tractor Ted'),
      it('🏍️','Motorbike Max'), it('🛵','Scooter Sue'), it('🚲','Bike Ben'), it('🛺','Tuk-tuk Tess'), it('🚛','Lorry Lou'), it('🛴','Kick Kit')] },
  bowling: { label: 'Bowling', icon: '🎳', brand: ['Puff', 'Bowling'], tf: 'scale(1)',
    intro: 'Blow to roll your bowling ball', introStep: 'Each set scores a strike',
    go: n => `Roll ${n} down the lane`, tag: 'Blow to roll', goal: '🎳', huffIntro: 'At the pins! Now knock them down. ',
    reward: n => `Strike! ${n} knocked them all down!`, done: 'A perfect game!', collection: 'Your bowling bag',
    items: [ball('Blue Thunder','#5b8cff','#1636a8'), ball('Red Rocket','#ff6b6b','#9b1222'), ball('Green Machine','#5fe39a','#137a44'),
      ball('Purple Power','#b98bff','#4b1fa8'), ball('Golden Glory','#ffe07a','#b7860b'), ball('Pink Fizz','#ff9fd0','#c2367d'),
      ball('Orange Zinger','#ffb35c','#c4570a'), ball('Galaxy','#5a5aa8','#0d0d3a'), ball('Lava','#ffcf4a','#d42a00'),
      ball('Ice','#ffffff','#7cc9f2'), ball('Minty','#c8fff0','#3fbf98'), ball('Midnight','#4a4a5a','#0a0a12'),
      ball('Bubblegum','#ffd1f0','#ff6fcf'), ball('Lightning','#fff27a','#2a2a2a'), ball('Ocean Swirl','#7ff0ff','#0c6f8c'), ball('Cherry','#ff8fa0','#7a0016')] },
  space: { label: 'Space', icon: '🚀', brand: ['Rocket', 'Puff'], tf: 'scale(1)',
    intro: 'Blow to fly through space', introStep: 'Each set lands a space friend',
    go: n => `Fly ${n} to the planet`, tag: 'Blow to fly', huffIntro: 'Nearly landed! Now the landing burn. ',
    reward: n => `${n} landed safely!`, done: 'The whole crew made it!', collection: 'Your space crew',
    items: [it('🚀','Rocky Rocket','rotate(45deg)'), it('🛸','Zip'), it('👽','Zork'), it('👾','Blip'), it('🤖','Robo'), it('🧑‍🚀','Astro Ace'),
      it('🛰️','Sat'), it('☄️','Comet Kit','scaleX(-1)'), it('🌠','Swoosh','scaleX(-1)'), it('🌙','Luna'), it('⭐','Twinkle'), it('🌞','Sunny'),
      it('🐒','Cosmo'), it('🐕','Rex'), it('🌍','Earthy'), it('🌟','Sparkle')] }
};
