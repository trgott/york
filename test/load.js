// Reloads the game's scripts past the browser cache, then adds the test players: await import('/test/load.js')
for (const f of ['input', 'audio', 'world', 'render', 'ui', 'story', 'pixel', 'rooms', 'case', 'men', 'parley', 'town', 'sneak', 'debate', 'delve', 'rpg', 'lesson', 'build', 'game']) await fetch(`/js/${f}.js`, { cache: 'reload' });
