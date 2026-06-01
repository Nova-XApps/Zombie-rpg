// ------- Game State & Persistence -------
let player = loadPlayer() || {
  name: "Survivor",
  level: 1,
  hp: 100,
  maxHp: 100,
  baseAtk: 5,
  weapon: { name: "Rusty Knife", tier: "Common", atk: 5 },
  coins: 50,
  xp: 0,
  xpToNext: 20,
  inventory: [] // all weapons collected
};

const LOOTBOX_TIERS = [
  { name: "Common", cost: 10 },
  { name: "Uncommon", cost: 30 },
  { name: "Rare", cost: 80 },
  { name: "Epic", cost: 200 },
  { name: "Legendary", cost: 500 },
  { name: "Mythic", cost: 1200 },
  { name: "Prestige", cost: 2500 }
];

const WEAPON_POOL = {
  Common: [
    { name: "Rusty Knife", atk: 5 },
    { name: "Wooden Bat", atk: 7 },
    { name: "Pipe Wrench", atk: 8 }
  ],
  Uncommon: [
    { name: "Machete", atk: 12 },
    { name: "Hunting Knife", atk: 14 },
    { name: "Crowbar", atk: 13 }
  ],
  Rare: [
    { name: "Fire Axe", atk: 20 },
    { name: "Sledgehammer", atk: 22 },
    { name: "Crossbow", atk: 25 }
  ],
  Epic: [
    { name: "Katana", atk: 35 },
    { name: "Flamethrower", atk: 40 },
    { name: "Grenade Launcher", atk: 45 }
  ],
  Legendary: [
    { name: "Lightning Blade", atk: 60 },
    { name: "Plasma Rifle", atk: 65 }
  ],
  Mythic: [
    { name: "Void Reaper", atk: 100 },
    { name: "Dragon's Breath", atk: 110 }
  ],
  Prestige: [
    { name: "Apocalyptic Excalibur", atk: 200 }
  ]
};

function savePlayer() {
  localStorage.setItem('zombieRpgSave', JSON.stringify(player));
}
function loadPlayer() {
  const data = localStorage.getItem('zombieRpgSave');
  return data ? JSON.parse(data) : null;
}

// ------- UI Update -------
function updateUI() {
  document.getElementById('player-name').textContent = player.name;
  document.getElementById('level').textContent = player.level;
  document.getElementById('hp').textContent = player.hp;
  document.getElementById('max-hp').textContent = player.maxHp;
  document.getElementById('atk').textContent = player.baseAtk + player.weapon.atk;
  document.getElementById('coins').textContent = player.coins;
  document.getElementById('weapon-name').textContent = player.weapon.name;
  document.getElementById('weapon-tier').textContent = player.weapon.tier;
  document.getElementById('xp').textContent = player.xp;
  document.getElementById('xp-next').textContent = player.xpToNext;
}
function logMessage(msg) {
  const logDiv = document.getElementById('log');
  logDiv.innerHTML += `<div>${msg}</div>`;
  logDiv.scrollTop = logDiv.scrollHeight;
}

// ------- Combat & Leveling -------
function getZombie(level) {
  const types = [
    { name: "Shambler", hp: 30 + level*5, atk: 5 + level*2, xp: 10 + level*2, coinMin: 3, coinMax: 8 },
    { name: "Runner", hp: 25 + level*4, atk: 8 + level*2, xp: 12 + level*3, coinMin: 4, coinMax: 10 },
    { name: "Bloater", hp: 50 + level*6, atk: 4 + level, xp: 15 + level*3, coinMin: 6, coinMax: 12 },
    { name: "Screamer", hp: 20 + level*3, atk: 12 + level*3, xp: 18 + level*4, coinMin: 5, coinMax: 15 }
  ];
  return types[Math.floor(Math.random() * types.length)];
}

function getLootDrop() {
  const roll = Math.random();
  if (roll < 0.3) { // 30% weapon drop
    const tierChance = Math.random();
    let tier;
    if (tierChance < 0.4) tier = "Common";
    else if (tierChance < 0.7) tier = "Uncommon";
    else if (tierChance < 0.85) tier = "Rare";
    else if (tierChance < 0.94) tier = "Epic";
    else if (tierChance < 0.98) tier = "Legendary";
    else if (tierChance < 0.998) tier = "Mythic";
    else tier = "Prestige";
    const pool = WEAPON_POOL[tier];
    const weapon = pool[Math.floor(Math.random() * pool.length)];
    return { type: "weapon", ...weapon, tier };
  } else if (roll < 0.7) { // 40% coin drop
    return { type: "coins", amount: Math.floor(Math.random() * 15) + 5 };
  }
  return null; // nothing
}

function equipBestWeapon() {
  if (player.inventory.length === 0) return;
  const tierOrder = LOOTBOX_TIERS.map(t => t.name);
  let best = player.weapon;
  for (let w of player.inventory) {
    if (tierOrder.indexOf(w.tier) > tierOrder.indexOf(best.tier)) best = w;
  }
  player.weapon = best;
}

function applyLoot(loot) {
  if (!loot) return;
  if (loot.type === "coins") {
    player.coins += loot.amount;
    logMessage(`💰 Found ${loot.amount} coins!`);
  } else if (loot.type === "weapon") {
    player.inventory.push({ name: loot.name, tier: loot.tier, atk: loot.atk });
    equipBestWeapon();
    logMessage(`⚔️ Looted: ${loot.name} (${loot.tier})!`);
  }
  savePlayer();
}

function levelUp() {
  player.level++;
  player.maxHp += 25;
  player.hp = player.maxHp; // full heal
  player.baseAtk += 2;
  player.xp -= player.xpToNext;
  player.xpToNext = Math.floor(player.xpToNext * 1.5);
  logMessage(`🎉 LEVEL UP! You are now level ${player.level}! HP and ATK increased.`);
}

function fightZombie() {
  if (player.hp <= 0) {
    logMessage("💀 You're dead. Restart the game (clear save) to try again.");
    return;
  }
  const zombie = getZombie(player.level);
  let zombieHp = zombie.hp;
  const playerAtk = player.baseAtk + player.weapon.atk;
  logMessage(`🧟 A ${zombie.name} appears! (HP: ${zombieHp}, ATK: ${zombie.atk})`);

  // Simplified auto-battle: hit each other until one dies
  while (player.hp > 0 && zombieHp > 0) {
    zombieHp -= playerAtk;
    if (zombieHp > 0) {
      player.hp -= zombie.atk;
    }
  }

  if (player.hp <= 0) {
    player.hp = 0;
    logMessage("💀 You have been slain by the zombie... Game Over.");
    savePlayer();
    updateUI();
    return;
  }

  logMessage(`💥 You defeated the ${zombie.name}!`);
  player.xp += zombie.xp;
  // Coin reward from kill
  player.coins += Math.floor(Math.random() * (zombie.coinMax - zombie.coinMin + 1)) + zombie.coinMin;
  // Loot drop
  const loot = getLootDrop();
  applyLoot(loot);

  // Level up check
  while (player.xp >= player.xpToNext) {
    levelUp();
  }
  savePlayer();
  updateUI();
}

function rest() {
  if (player.hp >= player.maxHp) {
    logMessage("You're already fully rested.");
    return;
  }
  const heal = Math.floor(player.maxHp * 0.2);
  player.hp = Math.min(player.maxHp, player.hp + heal);
  logMessage(`🛌 You rest and recover ${heal} HP.`);
  savePlayer();
  updateUI();
}

// ------- Loot Boxes -------
function buyLootBox(tierIndex) {
  const tier = LOOTBOX_TIERS[tierIndex];
  if (player.coins < tier.cost) {
    document.getElementById('lootbox-result').textContent = `Not enough coins! Need ${tier.cost}.`;
    return;
  }
  player.coins -= tier.cost;
  // Guaranteed weapon of that tier (or better, but for simplicity same tier)
  const pool = WEAPON_POOL[tier.name];
  if (!pool || pool.length === 0) {
    document.getElementById('lootbox-result').textContent = "No weapons in this tier.";
    return;
  }
  const weapon = pool[Math.floor(Math.random() * pool.length)];
  player.inventory.push({ name: weapon.name, tier: tier.name, atk: weapon.atk });
  equipBestWeapon();
  logMessage(`🎁 Loot Box (${tier.name}): You got ${weapon.name}!`);
  document.getElementById('lootbox-result').textContent = `You received: ${weapon.name} (${tier.name})`;
  savePlayer();
  updateUI();
}

// ------- Inventory Modal -------
function showInventory() {
  const list = document.getElementById('inv-list');
  list.innerHTML = '';
  if (player.inventory.length === 0) {
    list.innerHTML = '<li>No weapons collected yet.</li>';
  } else {
    player.inventory.forEach(w => {
      const li = document.createElement('li');
      li.textContent = `${w.name} [${w.tier}] - ATK: ${w.atk}`;
      list.appendChild(li);
    });
  }
  document.getElementById('inventory-modal').style.display = 'flex';
}

// ------- Player Count -------
const COUNTER_NAMESPACE = "zombie-slayer-rpg";
const COUNTER_KEY = "players";

async function updatePlayerCount() {
  try {
    const res = await fetch(`https://api.countapi.xyz/get/${COUNTER_NAMESPACE}/${COUNTER_KEY}`);
    const data = await res.json();
    document.getElementById('count').textContent = data.value || 0;
  } catch(e) {
    document.getElementById('count').textContent = "???";
  }
}

async function incrementPlayerCount() {
  try {
    await fetch(`https://api.countapi.xyz/hit/${COUNTER_NAMESPACE}/${COUNTER_KEY}`);
  } catch(e) { /* ignore */ }
}

// ------- Init -------
function init() {
  // Ask for name if not set
  if (!loadPlayer()) {
    player.name = prompt("Enter your survivor name:") || "Survivor";
  }

  // Build tier buttons
  const tierBtnContainer = document.getElementById('tier-buttons');
  LOOTBOX_TIERS.forEach((tier, idx) => {
    const btn = document.createElement('button');
    btn.textContent = `${tier.name} (${tier.cost}🪙)`;
    btn.addEventListener('click', () => buyLootBox(idx));
    tierBtnContainer.appendChild(btn);
  });

  document.getElementById('fight-btn').addEventListener('click', fightZombie);
  document.getElementById('rest-btn').addEventListener('click', rest);
  document.getElementById('inventory-btn').addEventListener('click', showInventory);
  document.getElementById('close-inv').addEventListener('click', () => {
    document.getElementById('inventory-modal').style.display = 'none';
  });

  equipBestWeapon();
  updateUI();
  logMessage("Welcome to the zombie apocalypse! Fight, loot, and level up.");

  // Player count handling
  incrementPlayerCount();   // register this play
  updatePlayerCount();      // show current
  setInterval(updatePlayerCount, 10000); // refresh every 10s
}

window.addEventListener('load', init);
