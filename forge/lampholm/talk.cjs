"use strict";
/** Everything said in a conversation on Lampholm, as JSON { name: [who, words] }, for voice.py --talk. */
const dir = "../../server/plugins/areas/lampholm";
process.stdout.write(JSON.stringify(require(`${dir}/Talk.Lampholm`).script(require(`${dir}/Keeper.Lampholm`).LINES)));
