import fs from 'node:fs';

const file = new URL('../web/player-pool-2026-27.json', import.meta.url);
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
if (!Array.isArray(data.players)) throw new Error('players must be an array');
if (data.budget_units !== 1000) throw new Error('budget_units must be 1000');

const ids = new Set();
const positions = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
for (const [index, player] of data.players.entries()) {
  if (!Number.isInteger(player.id) || player.id <= 0) throw new Error(`player[${index}] has invalid id`);
  if (ids.has(player.id)) throw new Error(`duplicate player id: ${player.id}`);
  ids.add(player.id);
  if (!player.name || !player.club) throw new Error(`player[${index}] is missing name or club`);
  if (/[|;\r\n]/.test(player.name) || /[|;\r\n]/.test(player.club)) throw new Error(`player[${index}] contains a reserved delimiter`);
  if (!(player.position in positions)) throw new Error(`player[${index}] has invalid position`);
  positions[player.position]++;
  if (!Number.isInteger(player.price_units) || player.price_units <= 0 || player.price_units > 200) {
    throw new Error(`player[${index}] has invalid price_units`);
  }
}
if (ids.size < 11) throw new Error('player pool must contain at least 11 players');
if (positions.GK < 1 || positions.DEF < 3 || positions.MID < 2 || positions.FWD < 1) throw new Error('player pool cannot form a legal XI');
console.log(`Static checks passed: ${ids.size} unique players; ${JSON.stringify(positions)}`);


for (const page of ['index.html', 'operator.html']) {
  const htmlPath = new URL('../web/' + page, import.meta.url);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  if (new Set(ids).size !== ids.length) throw new Error(\`${page} contains duplicate element IDs\`);
  const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(match => match[1]);
  for (const asset of assets) {
    if (/^https?:\/\//.test(asset)) continue;
    const assetPath = new URL('../web/' + asset, import.meta.url);
    if (!fs.existsSync(assetPath)) throw new Error(\`${page} references missing asset: ${asset}\`);
  }
}
console.log('HTML integrity checks passed: unique IDs and local assets exist');
