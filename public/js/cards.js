// CARDS: the one list used by both the server and the browser
(() => {
  // id | name | class | rarity | emeralds | hp | atk | move | attack | description
  const ROWS = `pig|PIG|neutral|C|1|1|1|cross|cross|
cow|COW|neutral|C|1|2|2|cross|cross|Has 50% chance to miss attack
chicken|CHICKEN|neutral|C|1|1|2|cross|cross|Hops to a random side tile when it attacks
villager|VILLAGER|neutral|C|0|2|0|square|none|
salmon|SALMON|neutral|C|1|1|1|bishop|bishop|
rabbit|RABBIT|neutral|R|2|1|1|cross2|cross|25% chance to dodge an attack
llama|LLAMA|neutral|R|2|3|1|cross|rook|
goat|GOAT|neutral|R|2|1|3|cross|cross|25% chance to knock a hit card back into its deck
panda|PANDA|neutral|R|2|4|0|cross|none|
nautilus|NAUTILUS|neutral|R|3|2|1|circle|circle|
camel|CAMEL|neutral|R|4|4|1|cross2|cross2|
allay|ALLAY|neutral|E|3|2|0|rook|none|Heals side allies 1 HP at the end of your turn
zombie|ZOMBIE|monster|C|2|1|1|cross|cross|
creeper|CREEPER|monster|C|3|1|1|cross|cross|Explodes on death: 1 damage all around
spider|SPIDER|monster|C|2|2|1|square|square|
warden|WARDEN|monster|R|6|5|8|cross|cross|
vampire|VAMPIRE|monster|R|4|2|4|cross|circle|Conjures a random deck card on death
camel_husk|CAMEL HUSK|monster|R|4|1|4|cross2|cross2|Conjures a camel on death
zombie_nautilus|ZOMBIE NAUTILUS|monster|R|3|1|2|circle|circle|Conjures a nautilus on death
piglin|PIGLIN|netherborn|C|1|1|2|cross|cross|
brute|PIGLIN BRUTE|netherborn|R|2|1|4|cross|square|
zpiglin|ZOMBIFIED PIGLIN|netherborn|C|1|1|1|cross|cross|+1 attack once another zombified piglin is hurt
witch|WITCH|magic|C|6|2|1|cross|rook|Attacks bypass items
large_slime|LARGE SLIME|magic|C|6|1|1|square2|cross|Conjures 4 small slimes on death
tropical_slime|TROPICAL SLIME|magic|C|4|1|1|square|cross|Conjures a salmon on death
pillager|PILLAGER|illwilled|C|2|1|3|cross|diag2|
evoker|EVOKER|illwilled|R|4|2|4|square|square|Conjures 2 vexes when its attack lands
creaking_heart|CREAKING HEART|illwilled|E|4|1|0|none|none|Conjures a creaking each of your turns
enderman|ENDERMAN|ender|C|6|1|3|all|cross|
small_slime|SMALL SLIME|magic|T|0|1|1|square|cross|
vex|VEX|illwilled|T|0|1|1|cross2|cross2|50% chance to dodge an attack
creaking|CREAKING|illwilled|T|0|1|2|cross|cross|Cannot be hurt while its heart is on the board
blub|BLUB|sifter|S|1|1|1|cross|cross|
harmonizer|HARMONIZER|sifter|S|6|7|7|circle|cross|
singer|SINGER|sifter|S|5|4|0|square|none|Heals allies around it 1 HP at the end of your turn
crimson_draconian|CRIMSON DRACONIAN|dragon|T|1|1|1|cross|cross|
crimson_skeleton|CRIMSON SKELETON|dragon|T|1|1|1|cross|cross|Rises once after falling
crimson_archer|CRIMSON ARCHER|dragon|T|2|1|1|cross|rook|
crimson_knight|CRIMSON KNIGHT|dragon|T|3|2|2|bishop|square|
crimson_shieldbearer|CRIMSON SHIELDBEARER|dragon|T|3|4|1|cross|cross|Allies beside it take 1 less damage
crimson_priest|CRIMSON PRIEST|dragon|T|3|2|0|cross|none|Heals every dragon troop 1 HP each dragon turn
crimson_crystal|CRIMSON CRYSTAL|dragon|T|4|3|2|none|none|Blasts a large square each dragon turn
crimson_prince|CRIMSON PRINCE|dragon|T|5|4|2|cross2|square|Calls a draconian each dragon turn`;
  const RARITY = { C: 'COMMON', R: 'RARE', E: 'EPIC', L: 'LEGENDARY', T: 'CONJURED', S: 'SOUL' };
  const LIMIT = { COMMON: 32, RARE: 16, EPIC: 8, LEGENDARY: 2 };
  const SLOTS = { COMMON: 1, RARE: 2, EPIC: 4, LEGENDARY: 16 };
  const DODGE = { rabbit: 0.25, vex: 0.5 };
  const CARDS = {};
  ROWS.split('\n').forEach(row => {
    const [id, name, cls, r, cost, hp, atk, mp, ap, description] = row.split('|');
    const rarity = RARITY[r];
    CARDS[id] = { id, name, cls, rarity, description, mp, ap, health: +hp, attack: +atk,
      cost: r === 'S' ? 0 : +cost, souls: r === 'S' ? +cost : 0, maxCopies: LIMIT[rarity] || 0,
      deckable: !!LIMIT[rarity], slots: SLOTS[rarity] || 1, missChance: id === 'cow' ? 0.5 : 0, dodge: DODGE[id] || 0 };
  });

  // can a piece at (ux,uy) reach (x,y) with this pattern? rook and bishop lines are blocked by cards
  function reach(pattern, ux, uy, x, y, occupied) {
    const dx = Math.abs(x - ux), dy = Math.abs(y - uy), far = Math.max(dx, dy), near = Math.min(dx, dy);
    if (!far) return false;
    const clear = () => {
      for (let i = 1; i < far; i++) if (occupied(ux + Math.sign(x - ux) * i, uy + Math.sign(y - uy) * i)) return false;
      return true;
    };
    return {
      cross: () => dx + dy === 1, cross2: () => !near && far <= 2, rook: () => !near && clear(),
      circle: () => far <= 2 && !(dx === 2 && dy === 2), square: () => far === 1, square2: () => far <= 2,
      diag2: () => dx === dy && far <= 2, bishop: () => dx === dy && clear(), all: () => true, none: () => false
    }[pattern]();
  }
  const api = { CARDS, reach };
  if (typeof module !== 'undefined') module.exports = api;
  else window.Cards = api;
})();
