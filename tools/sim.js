// Balance check: the computer White Rose against the computer detectives, no roses. Run: node tools/sim.js [games]
// As tuned: she escapes about 66% against three detectives, 50% against four, 35% against five. Against the sharp detectives she meets when a person plays her: about 41% against four and 25% against five.
const R = require('../rules.js');
let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
function bot(g, skill) { const ms = R.moves(g), left = g.drops.filter(d => !g.done.includes(d));
  const sc = m => { const near = Math.min(...g.tecs.map(t => R.D[t][m.to])), exits = new Set([...R.adj.foot[m.to], ...R.adj.trolley[m.to], ...R.adj.bus[m.to]].filter(n => g.tecs.every(t => R.D[t][n] > 1))).size, drop = Math.min(...left.map(d => R.D[m.to][d])); if (near <= 1 && !(left.includes(m.to) && left.length === 1)) return -50 + near * 10 - drop; return Math.min(near, 4) * (skill || 1.5) + Math.min(exits, 4) * 0.8 - drop * (skill ? 0 : 1.2) - (m.dark ? (near <= 2 || m.way === 'creek' ? 0.5 : 3) : 0) + rnd(); };
  return ms.sort((a, b) => sc(b) - sc(a))[0]; }
const GAMES = +process.argv[2] || 400;
for (const cfg of [{ tecs: 3 }, { tecs: 4 }, { tecs: 5 }, { tecs: 4, sharp: R.SHARP }, { tecs: 5, sharp: R.SHARP }]) { const res = {}; let T = 0; for (let i = 0; i < GAMES; i++) { const g = R.fresh(rnd, { ...cfg, drops: 0 }); while (!g.over) { const a = R.roseAI(g); if (!a) { R.finish(g); break; } R.rose(g, a.m, a.twice); if (g.over || g.log[g.log.length - 1].twice) continue; g.tecs.forEach((x, k) => R.tecGo(g, k, R.tecAI(g, k))); R.finish(g); } res[g.over] = (res[g.over] || 0) + 1; T += g.turn; } console.log('roseAI', JSON.stringify(cfg), JSON.stringify(res), 'avg turns', (T / GAMES).toFixed(1)); }
