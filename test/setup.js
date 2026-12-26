// Loads the test players and catches errors: await import('/test/setup.js?'+Date.now())
await new Promise(r => setTimeout(r, 700)); window.E = []; addEventListener('error', e => E.push(e.message + ' ' + e.filename + ':' + e.lineno));
for (const s of ['bot', 'mystery']) await new Promise(r => { const t = document.createElement('script'); t.src = `/test/${s}.js?${Date.now()}`; t.onload = r; document.body.append(t); });
window.fresh = (past = 0) => { UI.close(); Rpg.fresh(); Myst.talk([[/poach/, /sang/, /born on/, /set type/][past], /I know what/]); Myst.log.length = 0; };
