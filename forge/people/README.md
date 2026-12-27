# People of the custom areas

Everybody humanlike in the custom areas (bosses too) wears the game's own body parts and clothes, recoloured, and moves with the game's own animations.
Masks, crowns, antlers and staffs that the game doesn't have are small models of our own.

    cd client && npx tsx scripts/people-wardrobe.ts ../forge/people/out/wardrobe.json   # once: what the cache can dress people with (out/ is not in git)
    node forge/people/look.cjs OUT.png reeve /m_/       # pictures of characters; --heads for their chatheads
    node forge/people/install.cjs                       # dresses everybody, then restart the server
    node forge/people/install.cjs --old                 # the library's own bodies again; without --old: back to these

- `people.cjs`: what each character wears. `dress.cjs`: turns that into models and recolours. `moves.cjs`: their animations. `pieces.cjs`: the masks, crowns and the like.
- `bakes.json` is generated and is in git: it keeps the numbers of repainted clothes the same.
- `forge/library/install.cjs` ends by running this, so a new library install keeps everybody dressed.
- Model numbers: pieces 1010000+, couples 1010500+, repainted clothes 1011000+. The areas have 1001000-1009999. The installer refuses a number that is taken.
- Spoken dialogue: who has a voice is in `SPEAKERS` (`server/plugins/areas/people/Talk.People.js`), what each sounds like in `voices.json`, and
  `talk.cjs` lists every page they and the player can say. `python3 forge/harrowfield/voice.py --area people --talk` records what is missing,
  and forgets what nobody says any more. A changed page is silent until it is recorded; a test names it.
  Message boxes are read by the narrator of the area's tour (`nar`, `narf`); `boxes.cjs` takes their texts from the sources, and what is put
  together from parts is listed in `talk.cjs`. Text that changes (a clock, a needle) has one general recording: `VARIES` in `Talk.People.js`.
  `node forge/people/talk.cjs --unheard` shows conversation in the sources that is on no list, after adding a scene.

Running: every way of standing in `moves.cjs` has a `run` next to its `walk`, and the client plays it whenever somebody covers two tiles in a tick. Without one they glide. Who has none in the game gets their own walk, quicker: `client/scripts/people-faster.ts` (the gnome).
