'use strict';
// Insides of buildings. A room is a rectangle of walls and furniture; World.enter(room) makes everyone obey it.
// Furniture: [kind, x, y, w, h]. Low pieces block walking, and block sight only for someone crouching.
const Rooms = (() => {
  const KIND = { table: { low: true }, bar: { low: true }, desk: { low: true }, bed: { low: true }, sacks: { low: true }, hay: { low: true }, chest: { low: true }, bench: { low: true }, altar: { low: true } };
  const box = (w, h) => [['wall', 0, 0, w, 16], ['wall', 0, h - 16, w, 16], ['wall', 0, 16, 16, h - 32], ['wall', w - 16, 16, 16, h - 32]];
  const R = {
    court: { name: 'Inside the Court House', w: 780, h: 560, dark: 0.2, floor: ['#8d6f4a', '#846744'], start: [390, 505], exits: [[390, 520]], lights: [[390, 100, 230], [110, 300, 170], [670, 300, 170]],
      put: [['desk', 300, 84, 180, 44], ['hearth', 40, 16, 90, 26], ['shelf', 640, 16, 110, 24], ['bench', 130, 200, 170, 24], ['bench', 480, 200, 170, 24], ['bench', 130, 270, 170, 24], ['bench', 480, 270, 170, 24], ['bench', 130, 340, 170, 24], ['bench', 480, 340, 170, 24], ['crate', 60, 440, 44, 44], ['table', 660, 430, 74, 54]] },
    plough: { name: 'The Golden Plough', w: 900, h: 560, dark: 0.3, floor: ['#87673f', '#7d5e39'], start: [280, 500], exits: [[280, 522]], lights: [[90, 90, 240], [420, 380, 170], [600, 280, 130], [760, 130, 130], [760, 420, 120]],
      put: [['hearth', 30, 16, 130, 28], ['bar', 250, 90, 220, 34], ['shelf', 250, 16, 220, 22], ['table', 80, 220, 90, 54], ['table', 340, 260, 90, 54], ['table', 80, 380, 90, 54], ['table', 380, 410, 90, 54], ['wall', 548, 16, 14, 220], ['wall', 548, 316, 14, 228],
        ['wall', 640, 16, 14, 100], ['wall', 640, 184, 14, 106], ['wall', 640, 276, 244, 14], ['wall', 640, 290, 14, 90], ['wall', 640, 450, 14, 94], ['door', 641, 116, 12, 68, 'fell'],
        ['bed', 800, 40, 64, 100], ['desk', 690, 30, 74, 34], ['chest', 800, 200, 60, 34], ['bed', 680, 470, 100, 54], ['bed', 800, 320, 64, 100], ['bed', 680, 310, 90, 48]] },
    print: { name: 'The Print Shop', w: 700, h: 470, dark: 0.22, floor: ['#7f684c', '#776146'], start: [350, 410], exits: [[350, 432]], lights: [[110, 120, 190], [560, 130, 190], [350, 330, 170]],
      put: [['press', 90, 180, 90, 70], ['shelf', 40, 16, 180, 24], ['shelf', 470, 16, 190, 24], ['desk', 500, 130, 110, 44], ['desk', 300, 110, 90, 40], ['desk', 500, 290, 110, 44], ['crate', 40, 340, 60, 60], ['crate', 110, 370, 44, 44]] },
    inn: { name: 'The Inn on the Square', w: 720, h: 470, dark: 0.3, floor: ['#7c5a3c', '#735236'], start: [120, 400], exits: [[120, 432]], lights: [[610, 90, 220], [240, 210, 160], [480, 330, 160]],
      put: [['hearth', 550, 16, 120, 28], ['bar', 60, 100, 200, 34], ['shelf', 60, 16, 200, 22], ['table', 420, 180, 110, 66], ['table', 240, 280, 90, 54], ['table', 500, 340, 90, 54], ['wall', 340, 16, 14, 130]] },
    mill: { name: 'Inside the Creek Mill', w: 1180, h: 760, dark: 0.55, floor: ['#6d5b45', '#65543f'], start: [1110, 380], exits: [[1144, 380]], lights: [[600, 370, 200], [880, 130, 150], [120, 650, 150], [900, 640, 130], [360, 130, 120]],
      put: [['wall', 262, 16, 16, 330], ['wall', 262, 430, 16, 314], ['stone', 540, 310, 130, 130], ['stone', 555, 200, 100, 34],
        ['crate', 400, 90, 60, 60], ['crate', 400, 160, 60, 44], ['crate', 720, 60, 54, 120], ['sacks', 800, 210, 130, 40], ['sacks', 360, 330, 90, 44], ['crate', 780, 330, 54, 110], ['sacks', 900, 340, 90, 40], ['crate', 980, 150, 60, 60],
        ['crate', 420, 520, 110, 54], ['sacks', 590, 560, 120, 40], ['crate', 780, 540, 54, 110], ['sacks', 940, 520, 100, 40], ['crate', 560, 660, 54, 60], ['sacks', 350, 640, 90, 36],
        ['shelf', 40, 16, 160, 24], ['desk', 60, 280, 110, 44], ['crate', 40, 470, 56, 56], ['chest', 50, 660, 70, 40]] },
  };
  const add = (id, r) => { R[id] = r; r.id = id; r.furn = [...box(r.w, r.h), ...r.put].map(([k, x, y, w, h, tag]) => ({ k, x, y, w, h, tag, low: !!(KIND[k] || {}).low })); };
  for (const id in R) add(id, R[id]);
  // flags: names of doors that stand open
  function open(id, unlocked = {}) { const r = R[id]; r.solids = r.furn.filter(f => !(f.tag && unlocked[f.tag])); World.enter(r); return r; }

  return { open, add, all: R };
})();
