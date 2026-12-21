const SAVE_KEY = 'hollowbloom_save2';
const OLD_KEY = 'hollowbloom_save'; // pre-map-expansion saves (migrated on load)

function hasSave() {
    return localStorage.getItem(SAVE_KEY) !== null || localStorage.getItem(OLD_KEY) !== null;
}

function saveGame() {
    const data = {
        coins: S.dev && S.devCoins !== null ? S.devCoins : S.coins,
        dev: !!S.dev,
        devCoins: S.dev && S.devCoins !== null ? S.devCoins : null,
        b: S.b,
        h: S.h,
        seeds: S.seeds,
        crops: [...S.crops],     // Set -> Array
        jobs: [...S.jobs],       // Set -> Array
        roleUp: S.roleUp || emptyRoleUp(),
        groups: [...S.groups],   // Set -> Array
        fences: S.fences,        // { 'x,y': 1 }
        paths: S.paths,          // { 'x,y': 'dirt' | 'cobble' }
        sand: S.sand || {},
        water: S.water || {},
        unlockedTrees: [...(S.unlockedTrees || [])],
        benches: (S.benches || []).map(b => ({ x: b.x, y: b.y, dir: b.dir || 'S' })),
        trees: (S.trees || []).map(tr => ({ x: tr.x, y: tr.y, type: tr.type, p: tr.p ?? 0 })),
        chests: S.chests.map(c => ({ x: c.x, y: c.y, crop: c.crop || null, autosell: !!c.autosell, autobuy: !!c.autobuy, paid: c.paid ?? 0 })),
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
        tutDone: !!S.tutDone,
        tutStep: S.tutStep || 0,
        cartsItems: (typeof CARTS!=='undefined'&&Array.isArray(CARTS))?CARTS.map(c=>c.items.map(it=>({crop:it.crop,n:it.n}))):[],
        // Save only plain helper data (no circular targets)
        helpers: S.helpers.map(h => ({
            name: h.name, on: h.on, job: h.job, paid: h.paid ?? 0, spd: h.spd ?? 0, cap: h.cap ?? 0,
            x: h.x, y: h.y, dir: h.dir,
            cc: h.cc || null, cs: h.cs || null
        })),
        // Save tilled soil plots and active shoreline crop plots
        plots: plots.filter(p => p.till || p.shore).map(p => ({
            x: p.x, y: p.y, till: !!p.till, shore: !!p.shore, crop: p.crop, p: p.p, wet: p.wet
        }))
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}

function loadGame() {
    let raw = localStorage.getItem(SAVE_KEY), migrated = false;
    if (!raw) { raw = localStorage.getItem(OLD_KEY); migrated = !!raw; }
    if (!raw) return false;
    const data = JSON.parse(raw);

    S.dev = !!data.dev;
    S.devCoins = S.dev ? (data.devCoins ?? data.coins ?? 10) : null;
    S.coins = S.dev ? 99999999 : (data.coins ?? 10);
    const validCrop = k => Object.prototype.hasOwnProperty.call(CROPS, k);
    S.b = emptyCrops(); for (const [k, v] of Object.entries(data.b || {})) if (validCrop(k)) S.b[k] = v;
    S.h = emptyCrops(); for (const [k, v] of Object.entries(data.h || {})) if (validCrop(k)) S.h[k] = v;
    S.seeds = emptyCrops(); for (const [k, v] of Object.entries(data.seeds || {})) if (validCrop(k)) S.seeds[k] = v;
    const savedCrops = (data.crops || []).filter(validCrop);
    S.crops = new Set(savedCrops.length ? savedCrops : ['wheat']);
    if (!savedCrops.length && !Object.values(S.seeds).some(v => v > 0)) S.seeds.wheat = 4;
    S.jobs = new Set(['planter', 'waterer', 'harvester', 'orchard', 'shore', 'hauler', ...(data.jobs || []).filter(j => j !== 'plower')]);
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
    if (!savedCrops.length) S.goal = 0;
    S.sel = validCrop(data.sel) ? data.sel : 'wheat';
    S.hired = data.hired ?? 0;
    S.land = Math.min(data.land ?? 0, AREA_SIZES.length - 1);
    S.carts = Math.max(1, Math.min(MAX_CARTS, typeof data.carts === 'number' ? data.carts : (data.track2 ? 2 : 1)));
    S.cartCapLv = Math.max(0, Number(data.cartCapLv) || 0);
    S.track2 = S.carts >= 2;
    S.autobuy = data.autobuy ?? false;
    S.autosell = data.autosell ?? false;
    S.tutDone = typeof data.tutDone === 'boolean' ? data.tutDone : (S.land > 0 || (data.helpers || []).length > 1);
    S.tutStep = Math.max(0, Math.min(5, data.tutStep || 0));

    const layoutV2 = data.layout === 2;
    S.fences = layoutV2 && data.fences && typeof data.fences === 'object' ? { ...data.fences } : {};
    S.paths = layoutV2 && data.paths && typeof data.paths === 'object' ? { ...data.paths } : {};
    S.sand = layoutV2 && data.sand && typeof data.sand === 'object' ? { ...data.sand } : {};
    S.water = layoutV2 && data.water && typeof data.water === 'object' ? { ...data.water } : {};
    S.trees = layoutV2 && Array.isArray(data.trees)
        ? data.trees.filter(tr => tr && typeof tr.x === 'number' && typeof tr.y === 'number' && CROPS[tr.type] && CROPS[tr.type].isTree).map(tr => ({ x: tr.x, y: tr.y, type: tr.type, p: Math.max(0, Math.min(1, tr.p ?? 0)), claim: null, _b: 0 }))
        : [];
    S.unlockedTrees = new Set([...(Array.isArray(data.unlockedTrees) ? data.unlockedTrees.filter(k => CROPS[k] && CROPS[k].isTree) : []), ...S.trees.map(tr => tr.type)]);
    S.benches = layoutV2 && Array.isArray(data.benches)
        ? data.benches.filter(b => b && typeof b.x === 'number' && typeof b.y === 'number').map(b => ({ x: b.x, y: b.y, dir: ['N','S','E','W'].includes(b.dir) ? b.dir : 'S' }))
        : [];
    S.chests = Array.isArray(data.chests) && data.chests.length
        ? data.chests.map(c => ({ x: c.x, y: c.y, crop: c.crop && validCrop(c.crop) ? c.crop : null, autosell: !!c.autosell, autobuy: !!c.autobuy, paid: c.paid ?? 0, _b: 0 }))
        : [{ x: 16, y: 6, crop: 'wheat', autosell: false, autobuy: false, paid: 0, _b: 0 }];

    // Restore helpers (if migrating from pre-v2 layout, place them around the new starting field)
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

    // Restore dynamic tilled plots
    if (layoutV2 && !migrated) {
        plots.length = 0;
        PM.clear();
        (data.plots || []).forEach(saved => {
            const isSh = !!saved.shore;
            if (!saved.till && !isSh) return;
            if (saved.x === STORE.tx && saved.y === STORE.ty) return;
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
        // One-time migration from old left-chest layout: keep crops neatly in the new starter 3×3 below the top chest
        resetStarterPlots();
        const oldCrops = (data.plots || []).filter(sp => sp.crop && validCrop(sp.crop));
        oldCrops.slice(0, plots.length).forEach((sp, i) => {
            plots[i].crop = sp.crop;
            plots[i].p = sp.p ?? 0;
            plots[i].wet = !!sp.wet;
        });
    }

    if (typeof CARTS !== 'undefined' && Array.isArray(CARTS)) {
        const srcList = Array.isArray(data.cartsItems) ? data.cartsItems : (Array.isArray(data.cartItems) ? [data.cartItems, []] : []);
        CARTS.forEach((c, i) => {
            const arr = Array.isArray(srcList[i]) ? srcList[i] : [];
            c.items = arr.filter(it => it && validCrop(it.crop) && it.n > 0).map(it => ({ crop: it.crop, n: it.n }));
            c.state = 'idle';
            c.waitT = 0;
            c.x = cartParkX(c);
        });
    }
    if (S.land > 0) clearLand();
    return true;
}

function deleteSave() {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(OLD_KEY);
}

function resetGameState() {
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
}
