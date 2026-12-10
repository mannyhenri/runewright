// The six illustrated spell scenes. Each is drawn in panel-local design pixels, where the
// visible scene runs from about (20, 18) to (890, 550) in the top row and (890, 602) in the
// bottom row; six-spells.ts clips and scales them onto the stage.
import { UI } from '@runewright/render';
import {
  GRASS, WATER, poly, shape, line, patch, cliff, boulder, trees, lupines, daisy, stream,
  arrowHead, dashed, gem, spark, mage, castCircle, fire, flames, crescent,
} from './six-spells-parts';

const W = 910;

function ground(h: number, base: string = GRASS.mid): string {
  return `<rect width="${W}" height="${h}" fill="${base}"/>`;
}

function galeOfEmbers(): string {
  const gust = (a: number[], c1: number[], c2: number[], b: number[], ox: number, oy: number) =>
    crescent(a, c1, c2, b, ox, oy, '#6fd6d4', 0.7) +
    crescent(a, [c1[0] + ox * 0.25, c1[1] + oy * 0.25], [c2[0] + ox * 0.25, c2[1] + oy * 0.25], b, ox * 0.45, oy * 0.45, '#effffb');
  return (
    ground(560) +
    poly('0,0 600,0 560,60 470,120 330,180 180,170 0,200', GRASS.dark) +
    patch(250, 60, 120, 40, GRASS.mid, -12) +
    patch(430, 330, 240, 70, GRASS.light, -8) + patch(560, 400, 170, 40, GRASS.pale, -10) +
    patch(150, 420, 200, 60, GRASS.dark, 6) + patch(640, 300, 140, 34, GRASS.dark) +
    poly('20,200 300,170 330,215 60,240', GRASS.light) +
    stream('M240,28 C340,36 410,52 372,84 C330,112 270,104 292,136 C312,164 400,166 462,188', 36) +
    boulder(330, 132, 80, 42) + boulder(388, 166, 112, 66) +
    cliff(20, 178, 275, 70, 52) +
    trees([[215, 142, 120], [258, 176, 88], [182, 112, 70], [435, 100, 82], [478, 116, 104], [516, 104, 84]]) +
    trees([[322, 246, 118], [598, 258, 86], [632, 244, 70]]) +
    // The fire front on the right, behind its smoke-red backdrop.
    shape('M744,18 L890,18 L890,310 L712,304 C700,250 742,210 740,150 C738,90 762,60 744,18 Z', '#6e2a30') +
    flames([[842, 302, 96, 280, 6], [800, 302, -84, 250, -6], [876, 302, 80, 250, 12], [760, 302, 80, 210, -12], [724, 302, -60, 150, -20],
      [820, 250, 70, 170, -4], [862, 240, -64, 170, 8], [780, 260, -60, 140, -10], [744, 280, 56, 120, -18]]) +
    trees([[712, 318, 62], [770, 312, 76], [822, 296, 96], [866, 292, 92]], 'burnt') +
    shape('M660,300 L890,285 L890,330 L650,326 Z', '#4b3a2c', 0.8) +
    cliff(670, 318, 220, 56, 60) + cliff(752, 420, 140, 50, 90) +
    trees([[540, 482, 104], [576, 474, 128], [630, 552, 164], [730, 552, 98]]) +
    boulder(495, 552, 88, 34) +
    lupines(58, 348, 4, 3) + lupines(432, 536, 5, 8, 18) + lupines(776, 548, 5, 11, 20) +
    daisy(40, 374) + daisy(68, 380) +
    castCircle(214, 462, 150, 86) +
    mage(226, 500, 1.14) +
    '<g filter="url(#glow)">' +
    gust([505, 100], [520, 40], [620, 34], [676, 70], 6, 24) +
    gust([532, 114], [590, 72], [660, 72], [702, 98], 4, 16) +
    gust([610, 84], [730, 66], [800, 150], [768, 236], -30, 8) +
    gust([640, 150], [700, 122], [744, 150], [730, 204], -16, 4) +
    gust([478, 312], [620, 268], [770, 300], [792, 190], -14, -34) +
    gust([628, 294], [700, 292], [756, 274], [776, 236], -6, -14) +
    '</g>' +
    dashed('M330,366 C430,352 430,186 690,184') + arrowHead(712, 185, 2, 34, '#ffd75a') +
    dashed('M330,368 C450,366 470,232 672,232') + arrowHead(692, 232, 0, 32, '#ffd75a') +
    dashed('M330,370 C400,366 450,336 522,310') +
    spark(672, 48, 9) + spark(636, 134, 9) + spark(756, 30, 7)
  );
}

function rainBringer(): string {
  const puff = (list: Array<[number, number, number]>, fill: string) =>
    list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
  const streaks = Array.from({ length: 12 }, (_, i) => {
    const x = 262 + i * 38;
    return poly(`${x},196 ${x + 18},196 ${x - 22},420 ${x - 34},420`, i % 3 === 0 ? '#c8f4fa' : '#8fdcf0', i % 3 === 0 ? 0.5 : 0.32);
  }).join('');
  return (
    '<defs><linearGradient id="six-spells-rain-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#36477c"/><stop offset="1" stop-color="#4f7397"/></linearGradient></defs>' +
    `<rect width="${W}" height="400" fill="url(#six-spells-rain-sky)"/>` +
    puff([[40, 250, 40], [95, 240, 30], [150, 262, 32], [790, 60, 30], [840, 50, 36], [880, 80, 30], [820, 200, 34], [870, 215, 40]], '#8a8cb6') +
    '<rect x="0" y="262" width="230" height="30" fill="#8a8cb6"/><rect x="760" y="218" width="150" height="26" fill="#8a8cb6"/>' +
    // Far hills and the lit valley under the rain.
    shape('M0,330 C120,290 240,330 340,318 C460,300 620,330 720,300 C790,286 850,300 910,290 L910,420 L0,420 Z', '#3f7f84') +
    shape('M0,352 C140,320 260,350 380,336 C520,322 640,348 760,326 C820,316 870,326 910,318 L910,420 L0,420 Z', '#4f9a9a') +
    trees([[250, 336, 24], [272, 340, 20], [690, 330, 26], [668, 336, 20], [716, 334, 18]], 'far') +
    `<ellipse cx="450" cy="372" rx="300" ry="44" fill="#62d2c2"/>` +
    `<ellipse cx="450" cy="376" rx="190" ry="22" fill="#a8eed6" opacity="0.8"/>` +
    poly('230,190 725,190 640,424 196,424', '#49bfe4', 0.55) + streaks +
    // The cloud ring: shaded underside, pale tops, and the dark hole it rains from.
    puff([[225, 150, 62], [300, 110, 58], [380, 92, 60], [600, 96, 62], [690, 120, 56], [745, 160, 52], [300, 190, 44], [680, 196, 46], [500, 200, 40], [400, 206, 30], [590, 200, 36]], '#9d99cf') +
    puff([[445, 62, 52], [400, 80, 34], [490, 78, 30]], '#fbeccb') +
    puff([[215, 136, 50], [285, 96, 46], [362, 80, 40], [620, 82, 44], [700, 112, 40], [748, 148, 38], [250, 172, 30]], '#eadcf2') +
    `<ellipse cx="478" cy="138" rx="204" ry="56" fill="#5b6aa6"/>` +
    `<ellipse cx="478" cy="156" rx="165" ry="30" fill="#5f86bc"/>` +
    puff([[310, 112, 30], [362, 100, 32], [420, 96, 30], [476, 92, 28], [534, 96, 32], [590, 100, 30], [644, 112, 30]], '#8f8fc8') +
    puff([[300, 202, 40], [352, 196, 36], [404, 212, 30], [456, 216, 28], [520, 198, 40], [572, 186, 42], [632, 190, 40], [684, 202, 34]], '#9d99cf') +
    puff([[296, 186, 40], [348, 178, 36], [400, 196, 30], [452, 202, 26], [516, 182, 40], [570, 168, 42], [630, 172, 40], [682, 186, 34]], '#eadcf2') +
    puff([[350, 222, 22], [392, 226, 18], [560, 214, 22], [610, 210, 24]], '#b9b3e0') +
    // The valley floor.
    shape('M0,400 C200,380 300,410 460,396 C620,384 760,410 910,380 L910,560 L0,560 Z', GRASS.mid) +
    patch(380, 420, 110, 20, GRASS.light) + patch(600, 440, 130, 26, GRASS.light, -6) + patch(430, 490, 80, 22, GRASS.dark) +
    stream('M150,432 C230,404 300,402 340,396 C430,384 520,400 590,408', 26) +
    stream('M570,410 C470,414 386,420 402,446 C418,472 520,464 512,496 C504,524 430,522 480,560', 42) +
    cliff(0, 262, 160, 44, 100) + cliff(0, 340, 230, 50, 90) +
    cliff(740, 268, 170, 44, 110) + cliff(620, 356, 290, 52, 70) +
    boulder(212, 392, 90, 30) +
    trees([[40, 272, 96], [88, 282, 72], [120, 288, 52], [745, 300, 46], [772, 296, 40], [712, 320, 36]], 'far') +
    trees([[700, 446, 82], [745, 422, 92], [778, 416, 92], [826, 398, 128], [862, 402, 84]]) +
    cliff(650, 440, 260, 60, 130, GRASS.mid) +
    shape('M0,470 C120,440 250,470 340,530 L360,560 L0,560 Z', GRASS.light) +
    trees([[56, 472, 104], [110, 474, 134], [172, 502, 98], [264, 468, 52], [290, 478, 46], [216, 548, 98], [342, 506, 40], [620, 548, 66], [440, 474, 26]]) +
    lupines(40, 540, 4, 5, 18) + lupines(570, 502, 3, 9, 16) + lupines(734, 542, 2, 13, 26) +
    daisy(118, 526, 9) + daisy(370, 518, 8) + daisy(790, 530, 9) + daisy(350, 520, 6, '#ffe9a0')
  );
}

function frostWard(): string {
  const ice = '#bff6ff';
  const hex: Array<[number, number]> = [[468, 126], [688, 212], [690, 372], [470, 466], [248, 372], [250, 212]];
  const ring = hex.map((p) => p.join(',')).join(' ');
  const inner = hex.map(([x, y]) => `${(468 + (x - 468) * 0.93).toFixed(0)},${(296 + (y - 296) * 0.93).toFixed(0)}`).join(' ');
  let flake = '';
  for (let i = 0; i < 6; i++) {
    flake += `<path d="M0,-18 V-112 M0,-54 L-24,-78 M0,-54 L24,-78 M0,-82 L-18,-100 M0,-82 L18,-100" transform="translate(468 292) scale(${i % 3 === 0 ? 1 : 0.95} 1) rotate(${i * 60})"/>`;
  }
  const cracks =
    'M60,300 L160,330 L230,410 M160,330 L260,300 M230,410 L330,440 L360,520 M330,440 L420,420 M560,470 L640,440 L700,470 L760,440 M640,440 L620,400 ' +
    'M700,300 L780,330 L860,310 M780,330 L800,400 L880,420 M300,240 L380,220 M560,520 L600,560 M120,250 L200,270 ' +
    'M20,330 L110,350 L160,330 M110,350 L130,420 L230,410 M130,420 L90,470 M360,520 L460,540 L520,500 L560,520 M460,540 L450,560 ' +
    'M420,420 L500,440 L560,470 M700,470 L720,530 L800,540 M720,530 L680,560 M760,440 L840,400 M330,440 L300,380 L230,360 M620,400 L700,380 L700,300';
  return (
    ground(560, '#73c6de') +
    patch(470, 300, 330, 190, '#8bd6ea') + patch(300, 470, 200, 60, '#9adff0', 8) + patch(760, 370, 130, 60, '#9adff0') +
    line(cracks, '#d9f6fc', 3, 'opacity="0.8"') +
    // Banks: summer grass up the left, the river mouth, snow to the right.
    poly('0,0 540,0 520,60 400,108 270,150 180,200 0,250', '#6f8a2c') +
    patch(330, 60, 150, 30, GRASS.light, -14) + patch(120, 170, 110, 26, GRASS.dark, -18) +
    poly('540,0 700,0 640,60 560,110 480,120 520,60', '#3a9bb6') +
    line('M560,30 C600,50 570,80 530,100', WATER.light, 5, 'opacity="0.8"') +
    poly('690,0 910,0 910,250 800,236 720,180 650,108 640,60', '#5f7f30') +
    shape('M700,60 C760,70 800,110 910,120 L910,250 L800,236 L720,180 Z', '#eef2fa') +
    shape('M760,150 C810,160 850,200 910,205 L910,250 L800,236 Z', '#c3c9ea') +
    shape('M180,204 C230,176 300,156 384,112 C392,116 396,120 398,124 C330,156 262,184 200,222 Z', '#eef2fa') +
    shape('M0,392 C70,400 110,440 180,470 C250,500 300,530 330,560 L0,560 Z', '#eef2fa') +
    shape('M0,430 C80,450 180,500 260,560 L0,560 Z', '#c3c9ea') +
    shape('M910,392 C830,410 800,430 750,480 C700,520 660,540 630,560 L910,560 Z', '#eef2fa') +
    shape('M910,470 C850,480 800,520 760,560 L910,560 Z', '#c3c9ea') +
    boulder(96, 248, 98, 50) + boulder(160, 150, 70, 38, true) + boulder(356, 106, 56, 26, true) +
    boulder(16, 390, 86, 76, true) + boulder(748, 462, 104, 46, true) + boulder(640, 556, 140, 60, true) + boulder(168, 524, 130, 56, true) +
    lupines(400, 62, 2, 4, 14) +
    trees([[216, 122, 98], [258, 96, 78], [296, 62, 44], [332, 102, 88], [368, 72, 52], [150, 192, 74], [56, 302, 126], [616, 102, 78], [662, 116, 92], [722, 82, 62], [792, 122, 104], [856, 150, 112]]) +
    trees([[806, 222, 138], [872, 204, 92], [126, 544, 170], [64, 552, 124], [216, 552, 104], [826, 548, 170], [878, 548, 150]], 'snowy') +
    // The ward: a glowing hexagon with a snowflake at its heart.
    poly(ring, '#5fd8f0', 0.45) +
    `<rect x="236" y="212" width="26" height="200" fill="${ice}" opacity="0.3"/><rect x="676" y="212" width="26" height="200" fill="${ice}" opacity="0.3"/><rect x="458" y="466" width="24" height="70" fill="${ice}" opacity="0.3"/>` +
    '<g filter="url(#glow)">' +
    `<polygon points="${ring}" fill="none" stroke="#5fe0f6" stroke-width="16" stroke-linejoin="round" opacity="0.85"/>` +
    `<polygon points="${ring}" fill="none" stroke="#f0feff" stroke-width="6" stroke-linejoin="round"/>` +
    `<polygon points="${inner}" fill="none" stroke="${ice}" stroke-width="2.5" stroke-linejoin="round"/>` +
    line('M468,126 C268,226 268,366 470,466 M468,126 C668,226 668,366 470,466 M250,212 L352,262 M688,212 L586,262 M248,372 L352,326 M690,372 L586,326 ' +
      'M250,212 C306,262 306,322 248,372 M688,212 C632,262 632,322 690,372 M468,126 V466', ice, 2.5) +
    [[330, 251], [608, 251], [330, 335], [608, 335], [468, 180], [468, 410]].map(([x, y]) => gem(x, y, 9, 5, ice, '#8fe9f6')).join('') +
    `<ellipse cx="468" cy="292" rx="156" ry="94" fill="none" stroke="${ice}" stroke-width="2" opacity="0.5"/>` +
    `<g fill="none" stroke="#ffffff" stroke-width="6.5" stroke-linecap="round">${flake}</g>` +
    gem(468, 290, 24, 24, '#ffffff', '#8fe9f6') +
    hex.map(([x, y]) => gem(x, y, 15, 11, '#f0feff', '#8fe9f6')).join('') +
    gem(468, 86, 14, 22, '#f0feff', '#8fe9f6') + gem(250, 176, 12, 20, '#f0feff', '#8fe9f6') + gem(688, 176, 12, 20, '#f0feff', '#8fe9f6') +
    '</g>'
  );
}

function earthenMirror(): string {
  const gold = UI.glowGold;
  const frame = '603,74 764,200 757,440 598,330';
  return (
    ground(612) +
    poly('0,0 560,0 500,90 380,150 200,150 0,230', GRASS.dark) +
    patch(430, 205, 150, 34, GRASS.light, 6) + patch(260, 265, 120, 28, GRASS.pale, 4) + patch(380, 420, 260, 70, GRASS.dark, -4) +
    patch(620, 470, 120, 30, GRASS.light, -10) + patch(250, 520, 140, 26, GRASS.light) + patch(690, 150, 110, 30, GRASS.light) +
    stream('M760,20 C850,70 905,110 895,190', 70) +
    stream('M905,396 C820,430 900,500 800,544 C740,566 720,590 690,615', 76) +
    cliff(190, 40, 250, 70, 80) + cliff(86, 150, 190, 50, 46) + cliff(0, 246, 140, 40, 44) +
    boulder(104, 262, 88, 46) + boulder(708, 96, 126, 64) + boulder(800, 122, 46, 22) + boulder(800, 350, 96, 62) +
    boulder(808, 430, 72, 40) + boulder(858, 150, 30, 18) +
    trees([[446, 92, 72], [472, 122, 98], [526, 102, 88], [46, 376, 128], [842, 296, 142]]) +
    cliff(0, 462, 150, 50, 120) + cliff(120, 520, 150, 40, 90) +
    boulder(738, 542, 96, 58) + boulder(582, 602, 140, 90) +
    trees([[286, 592, 144], [432, 586, 116], [496, 586, 102], [50, 604, 122], [112, 606, 62]]) +
    lupines(398, 150, 3, 6, 16) + lupines(80, 338, 2, 4, 24) + lupines(330, 556, 2, 15, 26) +
    daisy(388, 566, 9, '#ffd84a') + daisy(680, 490, 10) + daisy(712, 496, 10) +
    // The mirror pane.
    '<g filter="url(#glow)">' +
    poly(frame, '#f8d66a', 0.42) +
    poly('640,130 730,210 726,400 636,330', '#fbe9a8', 0.35) +
    poly('603,74 700,230 598,330', '#fff3c4', 0.3) +
    `<polygon points="${frame}" fill="none" stroke="${gold}" stroke-width="8" stroke-linejoin="round"/>` +
    `<polygon points="620,112 744,208 740,408 616,322" fill="none" stroke="#ffe9a0" stroke-width="3" stroke-linejoin="round"/>` +
    line('M620,112 L700,236 L616,322 M700,236 L744,208 M700,236 L740,408', '#ffe9a0', 2.5) +
    gem(603, 72, 12, 18, gold) + gem(764, 200, 12, 18, gold) + gem(757, 440, 12, 18, gold) + gem(598, 330, 12, 18, gold) +
    '</g>' +
    // The bolt of fire striking it, and its reflection returning.
    dashed('M250,352 C320,310 380,292 446,284') + arrowHead(462, 282, -8, 26, '#fff3c4') +
    '<g filter="url(#glow)">' +
    flames([[684, 250, -70, 200, -72], [660, 254, 50, 140, -60], [684, 274, 64, 170, -102], [692, 262, 84, 284, -90]]) +
    shape('M664,216 L716,262 L672,318 L692,266 Z', '#fff3c4', 0.85) +
    '</g>' +
    dashed('M622,362 C540,436 400,444 296,408') +
    '<g filter="url(#glow)">' +
    flames([[262, 398, 52, 120, 82], [264, 402, -38, 86, 102]]) +
    shape('M236,398 L300,376 L286,398 L302,422 Z', '#fff3c4') +
    '</g>' +
    mage(168, 472, 1.02)
  );
}

function manaWellspring(): string {
  const mote = (x: number, y: number, r: number) =>
    `<circle cx="${x}" cy="${y}" r="${r * 1.5}" fill="#e7b8ff" opacity="0.45"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fbeaff"/>`;
  const ripple = (rx: number, ry: number, w: number, o: number) =>
    `<ellipse cx="452" cy="420" rx="${rx}" ry="${ry}" fill="none" stroke="#e6fbff" stroke-width="${w}" opacity="${o}"/>`;
  return (
    ground(612, GRASS.dark) +
    poly('0,0 910,0 910,150 640,230 250,230 0,180', '#3c4a34') +
    patch(120, 215, 150, 40, GRASS.light, 8) + patch(800, 130, 140, 40, GRASS.light, -10) +
    patch(120, 520, 180, 70, GRASS.light, 10) + patch(260, 300, 120, 40, GRASS.mid) + patch(760, 360, 150, 50, GRASS.mid) +
    cliff(0, 170, 230, 70, 84) + cliff(690, 160, 220, 60, 150) +
    trees([[206, 268, 184], [246, 278, 152], [302, 278, 78], [802, 166, 138], [852, 162, 132]]) +
    // The spring pool and its outflow.
    stream('M560,500 C640,566 760,560 900,590', 90) +
    stream('M430,520 C470,580 600,596 720,606', 60) +
    `<ellipse cx="455" cy="424" rx="285" ry="112" fill="${WATER.deep}"/>` +
    `<ellipse cx="455" cy="420" rx="215" ry="80" fill="#3fbccc"/>` +
    `<ellipse cx="452" cy="420" rx="130" ry="46" fill="#62d6dc"/>` +
    ripple(176, 62, 4, 0.8) + ripple(120, 42, 4, 0.9) + ripple(72, 24, 5, 1) +
    line('M330,360 C300,350 280,352 262,362 M580,340 C620,336 650,344 670,360 M470,560 C520,540 560,548 600,570', WATER.light, 5) +
    boulder(590, 352, 78, 46) + boulder(522, 332, 58, 28) + boulder(618, 388, 88, 52) + boulder(288, 336, 68, 44) + boulder(198, 386, 78, 54) +
    boulder(98, 422, 72, 56) + boulder(162, 462, 118, 74) + boulder(254, 482, 52, 30) + boulder(644, 482, 142, 100) +
    boulder(732, 524, 134, 80) + boulder(292, 568, 168, 92) + boulder(514, 548, 158, 84) + boulder(764, 590, 110, 100) +
    // The mana column: violet veils twisting up out of the pool.
    shape('M200,0 C232,200 402,250 400,424 L500,424 C500,282 742,200 762,0 Z', '#9a6ae8', 0.62) +
    shape('M372,0 C384,150 440,270 438,424 L476,424 C482,270 608,150 626,0 Z', '#5a3fa0', 0.6) +
    shape('M290,0 C300,150 530,232 428,424 L470,424 C566,250 384,150 362,0 Z', '#c08ff5', 0.6) +
    shape('M618,0 C600,150 376,240 440,424 L482,424 C470,282 690,160 704,0 Z', '#d9b0fa', 0.5) +
    shape('M226,0 C262,190 420,250 414,424 L432,424 C446,250 300,190 268,0 Z', '#c79af2', 0.45) +
    shape('M530,0 C548,130 380,270 452,424 L468,424 C420,280 580,150 566,0 Z', '#ecc8fb', 0.45) +
    line('M250,0 C290,180 420,260 420,410 M720,0 C700,170 500,270 486,410', '#f1d6ff', 3, 'opacity="0.7"') +
    `<ellipse cx="452" cy="424" rx="60" ry="18" fill="#ffffff" filter="url(#glow-wide)"/>` +
    shape('M412,424 C424,380 452,350 440,300 C470,340 482,380 494,424 Z', '#f6e6ff', 0.6) +
    shape('M436,424 C442,390 470,360 468,320 C482,360 476,390 472,424 Z', '#ffffff', 0.7) +
    mote(412, 68, 18) + mote(517, 84, 13) + mote(282, 200, 13) + mote(594, 212, 15) + mote(427, 297, 15) + mote(526, 360, 12) + mote(383, 385, 8) +
    trees([[76, 442, 164], [36, 402, 122], [812, 392, 112], [856, 402, 152], [236, 602, 118]]) +
    lupines(42, 522, 4, 7, 22) + lupines(716, 346, 3, 5, 26) + lupines(232, 302, 2, 3, 26) +
    daisy(146, 526, 10) + daisy(176, 546, 8, '#ffd9e6') + daisy(140, 498, 5, '#ffd84a')
  );
}

function quench(): string {
  const jet = (d: string) => line(d, '#6fdcd8', 10, 'opacity="0.7"') + line(d, '#effffb', 4);
  const wisp = (x: number, y: number) =>
    line(`M${x},${y} c-18,-18 14,-30 0,-48 c-10,-14 0,-24 -2,-34`, '#c9a57c', 6, 'opacity="0.85"');
  return (
    ground(612) +
    poly('0,0 620,0 560,70 420,110 300,150 0,170', GRASS.dark) +
    patch(250, 250, 150, 30, GRASS.light, 8) + patch(420, 330, 200, 50, GRASS.dark, 4) + patch(640, 340, 180, 40, GRASS.light, -6) +
    patch(470, 470, 140, 30, GRASS.light, -8) + patch(820, 200, 90, 40, GRASS.pale) + patch(140, 560, 160, 40, GRASS.dark) +
    stream('M270,22 C380,30 430,62 540,98', 30) +
    stream('M905,492 C800,488 760,542 610,584', 64) +
    cliff(176, 40, 130, 50, 40) + cliff(0, 172, 140, 50, 50) +
    boulder(316, 122, 46, 22) + boulder(118, 276, 58, 32) + boulder(34, 372, 62, 36) +
    // The scorched patch, its fire, and smoke.
    shape('M590,18 L910,18 L910,96 C840,120 760,128 690,124 C640,120 606,80 590,18 Z', '#4d4a48', 0.9) +
    poly('790,18 910,18 910,70 850,62', '#654b56') +
    `<ellipse cx="690" cy="228" rx="170" ry="62" fill="#5a3330"/>` +
    `<ellipse cx="700" cy="236" rx="130" ry="40" fill="#7a2f2c"/>` +
    wisp(632, 130) + wisp(698, 118) + wisp(764, 140) +
    fire(592, 196, 70, 76, 4) + fire(680, 246, 190, 124, 9) + fire(772, 252, 80, 70, 15) +
    trees([[742, 280, 76], [792, 268, 66], [522, 190, 54], [826, 240, 60]], 'burnt') +
    trees([[372, 96, 78], [398, 90, 60], [556, 50, 30], [802, 132, 84], [832, 142, 78], [862, 152, 84], [456, 192, 134], [412, 212, 98], [176, 236, 92], [222, 222, 58], [46, 342, 154]]) +
    boulder(690, 506, 152, 84) + boulder(570, 544, 118, 68) + boulder(782, 604, 112, 72) +
    trees([[862, 402, 144], [822, 432, 134], [756, 428, 84], [546, 602, 134], [596, 604, 98], [492, 606, 94], [50, 604, 74], [96, 606, 44]]) +
    lupines(246, 178, 4, 6, 16) + lupines(654, 438, 4, 9, 20) + lupines(414, 594, 3, 12, 18) +
    daisy(52, 356, 10, '#ffe6ee') +
    castCircle(262, 444, 192, 120, true) +
    dashed('M520,300 C600,300 660,292 720,276', '#f3d9a0', 4) + dashed('M520,210 C560,206 600,208 640,214', '#f3d9a0', 4) +
    '<g filter="url(#glow)">' +
    jet('M334,352 C366,250 450,206 560,206') + jet('M338,356 C400,268 486,238 592,232') + jet('M342,360 C420,300 520,274 640,262') +
    '</g>' +
    mage(258, 500, 1.08)
  );
}

export interface SpellScene {
  name: string;
  // Where this panel's local origin sits in the design image, in design pixels.
  origin: [number, number];
  draw: () => string;
  icon: string;
}

// Badge icons, each in the kit's -12 to 12 icon box.
const ICON = {
  rain: 'M-7,0.5 A4,4 0 0 1 -6,-7 A5.5,5.5 0 0 1 4,-8 A4.4,4.4 0 0 1 7,0.5 Z M-5,4 v2 M0,4 v2 M5,4 v2 M-2.5,8.5 v2 M2.5,8.5 v2',
  frost: [0, 60, 120, 180, 240, 300].map((a) => {
    const p = (r: number, da: number) => {
      const t = ((a + da) * Math.PI) / 180;
      return `${(Math.sin(t) * r).toFixed(2)},${(-Math.cos(t) * r).toFixed(2)}`;
    };
    return `M0,0 L${p(11, 0)} M${p(6.5, 0)} L${p(9.5, 18)} M${p(6.5, 0)} L${p(9.5, -18)}`;
  }).join(' '),
  mirror: 'M-6,0 H6 M-3,-2.6 L-6,0 L-3,2.6 M3,-2.6 L6,0 L3,2.6 M-10.5,0 L-6.5,-7.5 M-10.5,0 L-6.5,7.5 M10.5,0 L6.5,-7.5 M10.5,0 L6.5,7.5',
  well: 'M8.5,-6 A8.5,2.8 0 1 1 -8.5,-6 A8.5,2.8 0 1 1 8.5,-6 M6.5,-1.5 A6.5,2.4 0 1 1 -6.5,-1.5 M4,3 A4,1.8 0 1 1 -4,3 M0,5 V8.5',
} as const;

export const SPELL_ICON_DOTS: Record<string, Array<[number, number]>> = {
  fire: [[-8, 3], [0, 11], [8, 3], [0, -11]],
  frost: [[0, -11], [9.5, -5.5], [9.5, 5.5], [0, 11], [-9.5, 5.5], [-9.5, -5.5]],
  mirror: [[-10.5, 0], [-6.5, -7.5], [-6.5, 7.5], [10.5, 0], [6.5, -7.5], [6.5, 7.5]],
  well: [[0, 9.5]],
  drop: [[0, -11], [-7.5, 3.5], [7.5, 3.5], [0, 11]],
  rain: [],
};

export const SPELL_ICON_PATHS: Record<string, string> = ICON;

export const SPELL_SCENES: SpellScene[] = [
  { name: 'Gale of Embers', origin: [0, 140], draw: galeOfEmbers, icon: 'fire' },
  { name: 'Rain Bringer', origin: [900, 140], draw: rainBringer, icon: 'rain' },
  { name: 'Frost Ward', origin: [1780, 140], draw: frostWard, icon: 'frost' },
  { name: 'Earthen Mirror', origin: [0, 780], draw: earthenMirror, icon: 'mirror' },
  { name: 'Mana Wellspring', origin: [900, 780], draw: manaWellspring, icon: 'well' },
  { name: 'Quench', origin: [1780, 780], draw: quench, icon: 'drop' },
];
