const SAVE_KEY = 'hollowbloom_save2';
const OLD_KEY = 'hollowbloom_save'; // pre-map-expansion saves (migrated on load)

let MAP_STORE = { crop: null, orchard: null, flower: null };
let ACTIVE_MAP = 'crop';
let ORCHARD_UNLOCKED = false;
let FLOWER_UNLOCKED = false;

function hasSave() {
    return localStorage.getItem(SAVE_KEY) !== null || localStorage.getItem(OLD_KEY) !== null;
}

function allSoilCropsOwned(cropSet) {
    const soilKeys = Object.keys(CROPS).filter(k => !CROPS[k].isTree && !CROPS[k].shore && !CROPS[k].flower);
    if (!cropSet) return false;
    return soilKeys.every(k => cropSet instanceof Set ? cropSet.has(k) : cropSet.includes(k));
}

function allTreesOwnedOnOrchard() {
    if (ACTIVE_MAP === 'orchard') {
        return TREE_TYPES.every(c => (S.unlockedTrees && S.unlockedTrees.has(c)) || S.trees.some(tr => tr.type === c));
    }
    const o = MAP_STORE.orchard;
    if (!o) return false;
    const set = new Set([...(o.unlockedTrees || []), ...((o.trees || []).map(tr => tr.type))]);
    return TREE_TYPES.every(c => set.has(c));
}

function isFlowerUnlocked() {
    return !!FLOWER_UNLOCKED;
}

function isOrchardUnlocked() {
    if (ORCHARD_UNLOCKED) return true;
    if (ACTIVE_MAP === 'crop' && allSoilCropsOwned(S.crops)) {
        ORCHARD_UNLOCKED = true;
        return true;
    }
    if (MAP_STORE.crop && allSoilCropsOwned(MAP_STORE.crop.crops || [])) {
        ORCHARD_UNLOCKED = true;
        return true;
    }
    return false;
}

function captureMapState() {
    return {
        coins: S.dev && S.devCoins !== null ? S.devCoins : S.coins,
        dev: !!S.dev,
        devCoins: S.dev && S.devCoins !== null ? S.devCoins : null,
        b: { ...S.b },
        h: { ...S.h },
        seeds: { ...S.seeds },
        crops: [...S.crops],     // Set -> Array
        jobs: [...S.jobs],       // Set -> Array
        roleUp: JSON.parse(JSON.stringify(S.roleUp || emptyRoleUp())),
        groups: [...S.groups],   // Set -> Array
        fences: { ...(S.fences || {}) },
        zones: { ...(S.zones || {}) },
        clearedTrees: { ...(S.clearedTrees || {}) },
        clearedProps: { ...(S.clearedProps || {}) },
        paths: { ...(S.paths || {}) },
        sand: { ...(S.sand || {}) },
        water: { ...(S.water || {}) },
        unlockedTrees: [...(S.unlockedTrees || [])],
        benches: (S.benches || []).map(b => ({ x: b.x, y: b.y, dir: b.dir || 'S' })),
        trees: (S.trees || []).map(tr => ({ x: tr.x, y: tr.y, type: tr.type, p: tr.p ?? 0, empty: !!tr.empty })),
        chests: (S.chests || []).map(c => ({ x: c.x, y: c.y, crop: c.crop || null, autosell: !!c.autosell, autobuy: !!c.autobuy, paid: c.paid ?? 0 })),
        goal: S.goal,
        sel: S.sel,
        hired: S.hired,
        land: S.land,
        carts: Math.max(1, Math.min(MAX_CARTS, S.carts || 1)),
        cartCapLv: Math.max(0, S.cartCapLv || 0),
        track2: (S.carts || 1) >= 2,
        layout: 2,
        autobuy: S.autobuy,
        autosell: S.autosell,
        speed: S.speed === 2 ? 2 : 1,
        tutDone: !!S.tutDone,
        tutStep: S.tutStep || 0,
        cartsItems: (typeof CARTS !== 'undefined' && Array.isArray(CARTS)) ? CARTS.map(c => c.items.map(it => ({ crop: it.crop, n: it.n }))) : [],
        helpers: (S.helpers || []).map(h => ({
            name: h.name, on: h.on, job: h.job, paid: h.paid ?? 0, spd: h.spd ?? 0, cap: h.cap ?? 0,
            x: h.x, y: h.y, dir: h.dir,
            cc: h.cc || null, cs: h.cs || null
        })),
        plots: plots.filter(p => p.till || p.shore).map(p => ({
            x: p.x, y: p.y, till: !!p.till, shore: !!p.shore, crop: p.crop, p: p.p, wet: p.wet
        }))
    };
}

function makeStarterOrchard() {
    return {
        coins: 120,
        dev: false,
        devCoins: null,
        b: emptyCrops(),
        h: emptyCrops(),
        seeds: emptyCrops(),
        crops: [],
        jobs: ['planter', 'harvester', 'hauler'],
        roleUp: emptyRoleUp(),
        groups: ['base'],
        fences: {},
        paths: {},
        sand: {},
        water: {},
        unlockedTrees: ['apple'],
        benches: [],
        trees: [{ x: 16, y: 10, type: 'apple', p: 0.45 }],
        chests: [{ x: 16, y: 6, crop: 'apple', autosell: false, autobuy: false, paid: 0 }],
        goal: 0,
        sel: 'apple',
        hired: 1,
        land: 0,
        carts: 1,
        cartCapLv: 0,
        track2: false,
        layout: 2,
        autobuy: false,
        autosell: false,
        tutDone: true,
        tutStep: 0,
        cartsItems: [],
        helpers: [{ name: 'Daisy', on: true, job: 'harvester', paid: 0, spd: 0, cap: 0, x: 14 * T + T / 2, y: 8 * T + T / 2, dir: 'S', cc: null, cs: null }, { name: 'Pip', on: true, job: 'planter', paid: 0, spd: 0, cap: 0, x: 15 * T + T / 2, y: 8 * T + T / 2, dir: 'S', cc: null, cs: null }],
        plots: []
    };
}

function makeStarterFlower() {
    const startPlots = [];
    for (let y = 7; y <= 9; y++) {
        for (let x = 15; x <= 17; x++) {
            startPlots.push({ x, y, till: true, shore: false, crop: null, p: 0, wet: false });
        }
    }
    return {
        coins: 20,
        dev: false,
        devCoins: null,
        b: emptyCrops(),
        h: emptyCrops(),
        seeds: { ...emptyCrops(), rose: 6 },
        crops: ['rose'],
        jobs: ['planter', 'waterer', 'harvester', 'hauler'],
        roleUp: emptyRoleUp(),
        groups: ['base'],
        fences: {},
        paths: {},
        sand: {},
        water: {},
        unlockedTrees: [],
        benches: [],
        trees: [],
        chests: [{ x: 16, y: 6, crop: 'rose', autosell: false, autobuy: false, paid: 0 }],
        goal: 0,
        sel: 'rose',
        hired: 1,
        land: 0,
        carts: 1,
        cartCapLv: 0,
        track2: false,
        layout: 2,
        autobuy: false,
        autosell: false,
        tutDone: true,
        tutStep: 0,
        cartsItems: [],
        helpers: [
            { name: 'Daisy', on: true, job: 'planter', paid: 0, spd: 0, cap: 0, x: 14 * T + T / 2, y: 7 * T + T / 2, dir: 'S', cc: null, cs: null }
        ],
        plots: startPlots
    };
}

function applyMapState(data, mapId, migrated = false) {
    ACTIVE_MAP = (mapId === 'orchard' || mapId === 'flower') ? mapId : 'crop';
    S.map = ACTIVE_MAP;
    const isOrchard = ACTIVE_MAP === 'orchard';
    const isFlower = ACTIVE_MAP === 'flower';
    const validCrop = k => Object.prototype.hasOwnProperty.call(CROPS, k);

    S.dev = !!data.dev;
    const startC = isOrchard ? 120 : (isFlower ? 20 : 10);
    S.devCoins = S.dev ? (data.devCoins ?? data.coins ?? startC) : null;
    S.coins = S.dev ? 99999999 : (data.coins ?? startC);
    S.b = emptyCrops(); for (const [k, v] of Object.entries(data.b || {})) if (validCrop(k)) S.b[k] = v;
    S.h = emptyCrops(); for (const [k, v] of Object.entries(data.h || {})) if (validCrop(k)) S.h[k] = v;
    S.seeds = emptyCrops(); for (const [k, v] of Object.entries(data.seeds || {})) if (validCrop(k)) S.seeds[k] = v;

    if (isOrchard) {
        S.crops = new Set((data.crops || []).filter(validCrop));
        S.jobs = new Set(['planter', 'harvester', 'hauler']);
    } else if (isFlower) {
        const savedFlowers = (data.crops || []).filter(k => validCrop(k) && CROPS[k].flower);
        S.crops = new Set(savedFlowers.length ? savedFlowers : ['rose']);
        if (!savedFlowers.length && !FLOWER_TYPES.some(k => (S.seeds[k] || 0) > 0)) S.seeds.rose = 6;
        S.jobs = new Set(['planter', 'waterer', 'harvester', 'hauler']);
    } else {
        const savedCrops = (data.crops || []).filter(validCrop);
        S.crops = new Set(savedCrops.length ? savedCrops : ['wheat']);
        if (!savedCrops.length && !Object.values(S.seeds).some(v => v > 0)) S.seeds.wheat = 4;
        S.jobs = new Set(['planter', 'waterer', 'harvester', 'orchard', 'shore', 'hauler', ...(data.jobs || []).filter(j => j !== 'plower')]);
    }

    S.roleUp = emptyRoleUp();
    if (data.roleUp && typeof data.roleUp === 'object') {
        for (const k of Object.keys(S.roleUp)) {
            if (data.roleUp[k]) {
                S.roleUp[k].spd = Math.max(0, Number(data.roleUp[k].spd) || 0);
                S.roleUp[k].cap = Math.max(0, Number(data.roleUp[k].cap) || 0);
            }
        }
    }
    S.groups = new Set(data.groups || ['base']);
    S.goal = Math.min(data.goal ?? 0, GOALS.length);
    if (!isOrchard && !S.crops.size) S.goal = 0;
    S.sel = validCrop(data.sel) ? data.sel : (isOrchard ? 'apple' : (isFlower ? 'rose' : 'wheat'));
    S.hired = data.hired ?? 0;
    S.land = Math.min(data.land ?? 0, AREA_SIZES.length - 1);
    S.carts = Math.max(1, Math.min(MAX_CARTS, typeof data.carts === 'number' ? data.carts : (data.track2 ? 2 : 1)));
    S.cartCapLv = Math.max(0, Number(data.cartCapLv) || 0);
    S.track2 = S.carts >= 2;
    S.autobuy = data.autobuy ?? false;
    S.autosell = data.autosell ?? false;
    S.speed = data.speed === 2 ? 2 : 1;
    S.tutDone = typeof data.tutDone === 'boolean' ? data.tutDone : (isOrchard || isFlower || S.land > 0 || (data.helpers || []).length > 1);
    S.tutStep = Math.max(0, Math.min(5, data.tutStep || 0));

    const layoutV2 = data.layout === 2;
    S.fences = layoutV2 && data.fences && typeof data.fences === 'object' ? { ...data.fences } : {};
    S.zones = {}; if (data.zones && typeof data.zones === 'object') { for (const [k, v] of Object.entries(data.zones)) if (validCrop(v)) S.zones[k] = v; }
    S.clearedTrees = data.clearedTrees && typeof data.clearedTrees === 'object' ? { ...data.clearedTrees } : {};
    S.clearedProps = data.clearedProps && typeof data.clearedProps === 'object' ? { ...data.clearedProps } : {};
    S.paths = layoutV2 && data.paths && typeof data.paths === 'object' ? { ...data.paths } : {};
    S.sand = layoutV2 && data.sand && typeof data.sand === 'object' ? { ...data.sand } : {};
    S.water = layoutV2 && data.water && typeof data.water === 'object' ? { ...data.water } : {};
    S.trees = layoutV2 && Array.isArray(data.trees)
        ? data.trees.filter(tr => tr && typeof tr.x === 'number' && typeof tr.y === 'number' && CROPS[tr.type] && CROPS[tr.type].isTree).filter(tr => !tr.empty)
            .map(tr => ({ x: tr.x, y: tr.y, type: tr.type, p: Math.max(0, Math.min(1, tr.p ?? 0)), claim: null, _b: 0 }))
        : [];
    const baseUT = isOrchard ? ['apple'] : [];
    S.unlockedTrees = new Set([...baseUT, ...(Array.isArray(data.unlockedTrees) ? data.unlockedTrees.filter(k => CROPS[k] && CROPS[k].isTree) : []), ...S.trees.map(tr => tr.type)]);
    S.benches = layoutV2 && Array.isArray(data.benches)
        ? data.benches.filter(b => b && typeof b.x === 'number' && typeof b.y === 'number').map(b => ({ x: b.x, y: b.y, dir: ['N','S','E','W'].includes(b.dir) ? b.dir : 'S' }))
        : [];
    const defaultChestCrop = isOrchard ? 'apple' : (isFlower ? 'rose' : 'wheat');
    S.chests = Array.isArray(data.chests) && data.chests.length
        ? data.chests.map(c => ({ x: c.x, y: c.y, crop: c.crop && validCrop(c.crop) ? c.crop : null, autosell: !!c.autosell, autobuy: !!c.autobuy, paid: c.paid ?? 0, _b: 0 }))
        : [{ x: 16, y: 6, crop: defaultChestCrop, autosell: false, autobuy: false, paid: 0, _b: 0 }];

    S.helpers = (data.helpers || []).filter(h => h.job !== 'plower').map((h, i) => {
        const hx = [[14, 7], [18, 7], [14, 9], [18, 9]][i % 4];
        const usePos = layoutV2 && !migrated && typeof h.x === 'number' && typeof h.y === 'number';
        return {
            ...h,
            x: usePos ? h.x : hx[0] * T + T / 2,
            y: usePos ? h.y : hx[1] * T + T / 2,
            cc: (() => { const arr = Array.isArray(h.cc) ? h.cc.filter(e => e && validCrop(e.crop) && e.n > 0) : (h.cc && validCrop(h.cc.crop) && h.cc.n > 0 ? [h.cc] : []); return arr.length ? arr : null; })(),
            cs: h.cs && validCrop(h.cs.crop) ? h.cs : null,
            job: h.job === 'farmer' ? 'planter' : h.job,
            spd: h.spd ?? 0, cap: h.cap ?? 0,
            state: 'idle', anim: 0, tgt: null, task: null, wp: 0, t: 0
        };
    });

    plots.length = 0;
    PM.clear();
    if (!isOrchard) {
        if (layoutV2 && !migrated) {
            (data.plots || []).forEach(saved => {
                const isSh = !!saved.shore;
                if (!saved.till && !isSh) return;
                if (saved.x < 0 || saved.x >= W || saved.y < 0 || saved.y >= H) return;
                const pl = {
                    x: saved.x, y: saved.y, g: isSh ? 'shore' : 'free', till: !!saved.till, shore: isSh,
                    crop: validCrop(saved.crop) ? saved.crop : null,
                    p: validCrop(saved.crop) ? (saved.p ?? 0) : 0,
                    wet: isSh ? true : (validCrop(saved.crop) ? !!saved.wet : false),
                    claim: null, v: null, _off: null, _st: null
                };
                plots.push(pl);
                PM.set(pl.x + ',' + pl.y, pl);
            });
            if (!plots.length) resetStarterPlots();
        } else {
            resetStarterPlots();
            const oldCrops = (data.plots || []).filter(sp => sp.crop && validCrop(sp.crop));
            oldCrops.slice(0, plots.length).forEach((sp, i) => {
                plots[i].crop = sp.crop;
                plots[i].p = sp.p ?? 0;
                plots[i].wet = !!sp.wet;
            });
        }
    }

    if (typeof CARTS !== 'undefined' && Array.isArray(CARTS)) {
        const srcList = Array.isArray(data.cartsItems) ? data.cartsItems : (Array.isArray(data.cartItems) ? [data.cartItems, []] : []);
        CARTS.forEach((c, i) => {
            const arr = Array.isArray(srcList[i]) ? srcList[i] : [];
            c.items = arr.filter(it => it && validCrop(it.crop) && it.n > 0).map(it => ({ crop: it.crop, n: it.n }));
            c.state = 'idle';
            c.waitT = 0;
            c.full = false;
            c._b = 0;
            c.x = cartParkX(c);
        });
    }
    if (isOrchard && !S.trees.length && S.land === 0 && (S.b.apple || 0) === 0) {
        S.trees.push({ x: 16, y: 10, type: 'apple', p: 0.45, claim: null, _b: 0 });
        S.unlockedTrees.add('apple');
    }
    if (isOrchard) {
        let mIdx = 0;
        S.helpers.forEach(h => {
            if (h.job === 'orchard' || h.job === 'waterer') {
                h.job = (mIdx++ % 2 === 0) ? 'harvester' : 'planter';
                h.task = null; h.state = 'idle'; h.cs = null;
            }
        });
        if (!S.helpers.length && (S.hired || 0) === 0 && S.trees.length <= 1 && S.land === 0) {
            S.hired = 2;
            S.helpers.push({ name: 'Daisy', on: true, job: 'harvester', paid: 0, spd: 0, cap: 0, x: 14 * T + T / 2, y: 8 * T + T / 2, dir: 'S', cc: null, cs: null, state: 'idle', anim: 0, tgt: null, task: null, wp: 0, t: 0 });
            S.helpers.push({ name: 'Pip', on: true, job: 'planter', paid: 0, spd: 0, cap: 0, x: 15 * T + T / 2, y: 8 * T + T / 2, dir: 'S', cc: null, cs: null, state: 'idle', anim: 0, tgt: null, task: null, wp: 0, t: 0 });
        }
        // Ensure unlocked trees have at least 1 sapling so fresh Orchard replanting never stalls
        if (!TREE_TYPES.some(c => (S.seeds[c] || 0) > 0)) {
            S.unlockedTrees.forEach(c => { if (CROPS[c]?.isTree) S.seeds[c] = 1; });
        }
    }
    if (isFlower && !S.helpers.length && (S.hired || 0) === 0 && S.land === 0) {
        S.hired = 1;
        S.helpers.push({ name: 'Daisy', on: true, job: 'planter', paid: 0, spd: 0, cap: 0, x: 14 * T + T / 2, y: 7 * T + T / 2, dir: 'S', cc: null, cs: null, state: 'idle', anim: 0, tgt: null, task: null, wp: 0, t: 0 });
    }
    S.missingChest = null;
    if (typeof ITEM_DROPS !== 'undefined') ITEM_DROPS.length = 0;
    if (typeof fx !== 'undefined') fx.length = 0;
    if (typeof pops !== 'undefined') pops.length = 0;
    if (typeof syncCartCaps === 'function') syncCartCaps();
    if (typeof clearLand === 'function') clearLand();
}

function saveGame() {
    MAP_STORE[ACTIVE_MAP] = captureMapState();
    const cur = MAP_STORE[ACTIVE_MAP];
    const unlocked = isOrchardUnlocked();
    const payload = {
        ...cur, // keeps legacy top-level fields synced for Crop Farm safety
        saveVersion: 3,
        lastSavedAt: Date.now(),
        activeMap: ACTIVE_MAP,
        orchardUnlocked: unlocked,
        flowerUnlocked: !!FLOWER_UNLOCKED,
        maps: {
            crop: MAP_STORE.crop || null,
            orchard: MAP_STORE.orchard || null,
            flower: MAP_STORE.flower || null
        }
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    window._lastSaveTime = Date.now();
}

function loadGame() {
    let raw = localStorage.getItem(SAVE_KEY), migrated = false;
    if (!raw) { raw = localStorage.getItem(OLD_KEY); migrated = !!raw; }
    if (!raw) return false;
    const data = JSON.parse(raw);

    if (data.maps && typeof data.maps === 'object') {
        MAP_STORE.crop = data.maps.crop || null;
        MAP_STORE.orchard = data.maps.orchard || null;
        MAP_STORE.flower = data.maps.flower || null;
        ORCHARD_UNLOCKED = !!data.orchardUnlocked || allSoilCropsOwned((MAP_STORE.crop && MAP_STORE.crop.crops) || []);
        FLOWER_UNLOCKED = !!data.flowerUnlocked;
        const target = (data.activeMap === 'flower' && FLOWER_UNLOCKED) ? 'flower' : ((data.activeMap === 'orchard' && ORCHARD_UNLOCKED) ? 'orchard' : 'crop');
        const src = target === 'flower' ? (MAP_STORE.flower || makeStarterFlower()) : (target === 'orchard' ? (MAP_STORE.orchard || makeStarterOrchard()) : (MAP_STORE.crop || data));
        applyMapState(src, target, false);
        MAP_STORE[ACTIVE_MAP] = captureMapState();
    } else {
        // Seamless one-time migration from single-map save -> Crop Farm
        MAP_STORE.crop = data;
        MAP_STORE.orchard = null;
        ORCHARD_UNLOCKED = allSoilCropsOwned(data.crops || []);
        applyMapState(data, 'crop', migrated);
        MAP_STORE.crop = captureMapState();
    }
    try {
        const last = Number(data.lastSavedAt) || 0;
        const rawSec = last > 0 ? Math.floor((Date.now() - last) / 1000) : 0;
        const sec = Math.min(28800, Math.max(0, rawSec));
        if (sec >= 60) {
            let grew = 0, ripe = 0;
            plots.forEach(p => {
                if (!p.crop || !p.wet || p.p >= 1) return;
                const prev = p.p;
                p.p = Math.min(1, p.p + sec / CROPS[p.crop].t);
                if (p.p > prev) grew++;
                if (prev < 1 && p.p >= 1) ripe++;
            });
            S.trees.forEach(tr => {
                if (tr.empty || tr.p >= 1) return;
                const prev = tr.p;
                tr.p = Math.min(1, tr.p + sec / CROPS[tr.type].t);
                if (tr.p > prev) grew++;
                if (prev < 1 && tr.p >= 1) ripe++;
            });
            if (grew > 0 || sec >= 300) window._awayRecap = { sec, grew, ripe };
        }
    } catch (_) {}
    return true;
}

function switchMap(target) {
    const next = (target === 'orchard' || target === 'flower') ? target : 'crop';
    if (next === ACTIVE_MAP) return;
    if (next === 'orchard' && !isOrchardUnlocked()) {
        pop(CAM.x + cv.width / CAM.z / 2, CAM.y + 76 / CAM.z, 'Unlock all soil crops on Crop Farm first!', '#f3c969');
        return;
    }
    if (next === 'flower' && !FLOWER_UNLOCKED) {
        if (!allTreesOwnedOnOrchard()) {
            pop(CAM.x + cv.width / CAM.z / 2, CAM.y + 76 / CAM.z, 'Unlock all 11 fruit trees in the Orchard first!', '#f3c969');
            return;
        }
        const fee = typeof FLOWER_UNLOCK_COST === 'number' ? FLOWER_UNLOCK_COST : 250000;
        if (S.coins < fee) {
            pop(CAM.x + cv.width / CAM.z / 2, CAM.y + 76 / CAM.z, 'Need ' + fmtNum(fee) + 'c to unlock Flower Meadow!', '#f3c969');
            return;
        }
        S.coins -= fee;
        FLOWER_UNLOCKED = true;
        if (typeof SND !== 'undefined') SND.unlock();
    }
    if (typeof closeModals === 'function') closeModals();
    if (typeof buildToggle === 'function') buildToggle(false);
    if (typeof seedToggle === 'function') seedToggle(false);
    if (typeof setTool === 'function' && typeof toolMode !== 'undefined' && toolMode !== 'play') setTool('play');

    MAP_STORE[ACTIVE_MAP] = captureMapState();
    const nextData = MAP_STORE[next] || (next === 'flower' ? makeStarterFlower() : (next === 'orchard' ? makeStarterOrchard() : MAP_STORE.crop));
    if ((next === 'orchard' || next === 'flower') && typeof ensurePack === 'function') ensurePack(next);
    applyMapState(nextData, next, false);
    MAP_STORE[next] = captureMapState();
    if (typeof shopTab !== 'undefined') shopTab = next === 'orchard' ? 'trees' : 'seeds';
    if (typeof frameFarm === 'function') frameFarm(true);
    if (typeof ui === 'function') ui(true);
    const greet = next === 'flower' ? 'Welcome to Flower Meadow!' : (next === 'orchard' ? 'Welcome to the Orchard!' : 'Back to Crop Farm!');
    pop(CAM.x + cv.width / CAM.z / 2, CAM.y + 76 / CAM.z, greet, '#7dd38a');
    saveGame();
}

function deleteSave() {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(OLD_KEY);
}

function resetGameState() {
    MAP_STORE = { crop: null, orchard: null, flower: null };
    FLOWER_UNLOCKED = false;
    ACTIVE_MAP = 'crop';
    ORCHARD_UNLOCKED = false;
    S.map = 'crop';
    S.coins = 20;
    S.b = emptyCrops();
    S.h = emptyCrops();
    S.crops = new Set(['wheat']);
    S.jobs = new Set(['planter', 'waterer', 'harvester', 'orchard', 'shore', 'hauler']);
    S.roleUp = emptyRoleUp();
    S.plots = 9;
    S.goal = 0;
    S.sel = 'wheat';
    S.helpers = [];
    S.hired = 0;
    S.seeds = { ...emptyCrops(), wheat: 6 };
    S.autobuy = false;
    S.autosell = false;
    S.land = 0;
    S.carts = 1;
    S.cartCapLv = 0;
    S.track2 = false;
    S.groups = new Set(['base']);
    S.fences = {};
    S.zones = {};
    S.paths = {};
    S.sand = {};
    S.water = {};
    S.unlockedTrees = new Set();
    S.benches = [];
    S.trees = [];
    S.chests = [{ x: 16, y: 6, crop: 'wheat', autosell: false, autobuy: false, paid: 0, _b: 0 }];
    S.speed = 1;
    S.hideBirdT = 0;
    S.bird = null;
    S.missingChest = null;
    S.dev = false;
    S.devCoins = null;
    S.tutDone = false;
    S.tutStep = 0;

    resetStarterPlots();
    if (typeof PL !== 'undefined' && PL.clear) PL.clear();
    if (typeof ITEM_DROPS !== 'undefined') ITEM_DROPS.length = 0;
    if (typeof fx !== 'undefined') fx.length = 0;
    if (typeof pops !== 'undefined') pops.length = 0;
    if (typeof CARTS !== 'undefined' && Array.isArray(CARTS)) {
        CARTS.forEach(c => {
            c.items = [];
            c.state = 'idle';
            c.waitT = 0;
            c.full = false;
            c._b = 0;
            c.x = cartParkX(c);
        });
    }
    if (typeof clearLand === 'function') clearLand();
    if (typeof spawnHelper === 'function') spawnHelper('planter');
    MAP_STORE.crop = captureMapState();
}
