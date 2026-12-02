# Bubble Reef

A game for Acapella airway-clearance physio. It listens through the microphone and counts a breath only when it hears the Acapella's valve rattling (an even pulse of about 8–25 times a second), so talking or other noise doesn't count.

**Play it:** https://andrewbilham.github.io/acapella/

- 10 sets of 7 breaths, each set followed by a huff and a cough (both adjustable in settings)
- Five worlds: **Ocean** (20 sea creatures), **Race track** (18 vehicles), **Bowling** (16 balls), **Christmas** (20 festive friends riding a sleigh to the tree) and **Space** (16 space friends). The character for each set is shuffled, and every one turns up before any repeat.
- The character moves along the track only while the Acapella rattles. Wheels and bowling balls turn with the distance moved, so they roll rather than slide.
- A breath that's too short gets a silly fail: the car reverses (beep… beep…), the fish is swept back by a current, the ball rolls back, the rocket tumbles. Good breaths get a cheer and a hop.
- **Teach mode** learns how your Acapella, huff and cough sound on your device and saves this on the device
- Huffs and coughs only count if they are sudden, airy and much louder than the room (after teach mode, they must also resemble the taught ones)
- Tap buttons are always there as a backup

## Files

| File | What's in it |
| --- | --- |
| `index.html` | Page layout |
| `css/style.css` | Colours and styles for all four worlds |
| `js/detector.js` | Listening: the rattle, huff and cough detection |
| `js/worlds.js` | The worlds and their characters (add new ones here) |
| `js/vehicles.js` | The drawn race-track vehicles (wheels that turn) and the Christmas sleigh |
| `js/game.js` | Game flow, teach mode and settings |
| `tests/detector.test.js` | Checks the listening code with generated sounds: `node tests/detector.test.js` |

Phones and tablets only allow the microphone on an https address, so use the link above rather than opening the file.

Not a medical device. Follow your physio team's instructions.
