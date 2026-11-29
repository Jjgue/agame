const SUPABASE_URL = 'https://cqmhtapyciqwojjxtiwq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_FuSM5XFc5ulSRuggf9LM1g_TwJ3C2pB';

const SPRITE_BASE_PATH = 'photo/';

const bgImage = new Image();
let bgLoaded = false;

bgImage.onload = () => {
    bgLoaded = true;
};
bgImage.src = 'photo/school_bg.PNG';

const ROLE_TITLES = {
    A: 'Graduating boy',
    B: 'Party planner'
};

const ROLE_SPRITE_PREFIX = {
    A: 'A',
    B: 'j'
};

const OUTFIT_SLUGS = {
    Formal: 'grad',
    Casual: 'casual',
    Home: 'home'
};

const OUTFIT_STORAGE_KEYS = {
    A: 'playerOutfit_A',
    B: 'playerOutfit_B'
};

const PARTY_PLANNER_PASSWORD = 'Jupee123';

const LEFT_EDGE_URL = 'school rooftop.html';
const RIGHT_EDGE_URL = '../index.html';
const LOGOUT_INDEX_URL = '../index.html';

const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const selectABtn = document.getElementById('selectABtn');
const selectBBtn = document.getElementById('selectBBtn');
const logoutBtn = document.getElementById('logoutBtn');
const roleDisplay = document.getElementById('roleDisplay');
const statusText = document.getElementById('statusText');
const zoneDisplay = document.getElementById('zoneDisplay');
const interactionBanner = document.getElementById('interactionBanner');

const passwordModal = document.getElementById('passwordModal');
const partyPasswordInput = document.getElementById('partyPasswordInput');
const passwordError = document.getElementById('passwordError');
const submitPasswordBtn = document.getElementById('submitPasswordBtn');
const cancelPasswordBtn = document.getElementById('cancelPasswordBtn');

const canvasWrap = document.getElementById('canvasWrap');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const spriteUpload = document.getElementById('spriteUpload');
const leftBtn = document.getElementById('leftBtn');
const clickBtn = document.getElementById('clickBtn');
const rightBtn = document.getElementById('rightBtn');

if (selectABtn) selectABtn.textContent = ROLE_TITLES.A;
if (selectBBtn) selectBBtn.textContent = ROLE_TITLES.B;

const selfMenu = document.getElementById('selfMenu');
const selfActionBtns = document.querySelectorAll('.self-action-btn');

const actionMenu = document.getElementById('actionMenu');
const hugOptionBtn = document.getElementById('hugOptionBtn');
const holdOptionBtn = document.getElementById('holdOptionBtn');
const kissOptionBtn = document.getElementById('kissOptionBtn');

const requestModal = document.getElementById('requestModal');
const requestMessage = document.getElementById('requestMessage');
const acceptRequestBtn = document.getElementById('acceptRequestBtn');
const declineRequestBtn = document.getElementById('declineRequestBtn');

const WORLD_WIDTH = 3960;
const WALL_LEFT = 0;
const WALL_RIGHT = WORLD_WIDTH;
const REACH_DISTANCE = 110;

const ZONE_START_MIN = 0;
const ZONE_START_MAX = 1980;
const ZONE_PHOTO_MIN = 2970;
const ZONE_PHOTO_MAX = 3960;

let worldHeight = 400;
canvas.width = WORLD_WIDTH;
canvas.height = worldHeight;

let floorY = Math.round(worldHeight * 0.85);
let cameraX = 0;
let myRole = null;
let channel = null;
let pendingRequest = null;
let activeAction = null;
let isTransitioningEdge = false;

const charSize = 130;
const charHeight = 340;
const jcharSize = 120;
const jcharHeight = 320;

function normalizeOutfitName(rawOutfit) {
    if (!rawOutfit) return null;
    const val = String(rawOutfit).trim().toLowerCase();
    if (val === 'formal' || val === 'grad') return 'Formal';
    if (val === 'casual') return 'Casual';
    if (val === 'home') return 'Home';
    return null;
}

function loadSavedOutfit(role) {
    const storageKey = OUTFIT_STORAGE_KEYS[role];
    if (!storageKey) return 'Home';
    const saved =
        sessionStorage.getItem(storageKey) ||
        localStorage.getItem(storageKey) ||
        sessionStorage.getItem('playerOutfit') ||
        localStorage.getItem('playerOutfit');
    return normalizeOutfitName(saved) || 'Home';
}

function saveOutfit(role, outfit) {
    const normalized = normalizeOutfitName(outfit) || 'Home';
    const storageKey = OUTFIT_STORAGE_KEYS[role];
    if (storageKey) {
        localStorage.setItem(storageKey, normalized);
        sessionStorage.setItem(storageKey, normalized);
    }
    if (role === myRole) {
        localStorage.setItem('playerOutfit', normalized);
        sessionStorage.setItem('playerOutfit', normalized);
    }
}

function getSpritePath(role, outfit, poseOrState = 'stand') {
    const prefix = ROLE_SPRITE_PREFIX[role] || role;
    const normalizedOutfit = normalizeOutfitName(outfit) || 'Home';
    const outfitSlug = OUTFIT_SLUGS[normalizedOutfit] || 'home';
    const suffix = poseOrState || 'stand';
    const ext = suffix === 'stand' ? 'PNG' : 'png';
    return `${SPRITE_BASE_PATH}${prefix}_${outfitSlug}_${suffix}.${ext}`;
}

const characters = {
    A: {
        x: 240,
        y: floorY - charHeight,
        width: charSize,
        height: charHeight,
        speed: 10,
        color: '#000000',
        image: new Image(),
        hasImage: false,
        spriteData: null,
        outfit: loadSavedOutfit('A'),
        selfEmote: null
    },
    B: {
        x: 420,
        y: floorY - jcharHeight,
        width: jcharSize,
        height: jcharHeight,
        speed: 10,
        color: '#666666',
        image: new Image(),
        hasImage: false,
        spriteData: null,
        outfit: loadSavedOutfit('B'),
        selfEmote: null
    }
};

function applyCharacterSprite(role, { outfit = null, pose = 'stand', customData = null } = {}) {
    const charObj = characters[role];
    if (!charObj) return;

    const normalized = normalizeOutfitName(outfit);
    if (normalized) {
        charObj.outfit = normalized;
        saveOutfit(role, normalized);
    }

    if (customData) {
        charObj.spriteData = customData;
        charObj.image.src = customData;
        return;
    }

    charObj.spriteData = null;
    const primarySrc = getSpritePath(role, charObj.outfit, pose);
    const altSrc = primarySrc.endsWith('.PNG')
        ? primarySrc.slice(0, -4) + '.png'
        : primarySrc.slice(0, -4) + '.PNG';

    charObj.image.onerror = () => {
        if (charObj.image.src !== new URL(altSrc, window.location.href).href) {
            charObj.image.src = altSrc;
        } else {
            console.error('Failed to load:', primarySrc);
        }
    };
    charObj.image.src = primarySrc;
}

characters.A.image.onload = () => { characters.A.hasImage = true; };
characters.B.image.onload = () => { characters.B.hasImage = true; };

applyCharacterSprite('A', { outfit: characters.A.outfit, pose: 'stand' });
applyCharacterSprite('B', { outfit: characters.B.outfit, pose: 'stand' });

function normalizeSelfActionLabel(rawAction) {
    if (!rawAction) return '';
    const cleaned = String(rawAction).trim().toLowerCase();
    if (cleaned === 'dance') return null;
    if (cleaned === 'formal' || cleaned === 'grad') return 'Formal';
    if (cleaned === 'casual') return 'Casual';
    if (cleaned === 'home') return 'Home';
    if (cleaned === 'kiss') return 'Kiss';
    if (cleaned === 'tongue' || cleaned === 'tongue out') return 'Tongue out';
    if (cleaned === 'smile') return 'Smile';
    return String(rawAction).trim();
}

function pruneAndNormalizeSelfMenu() {
    if (!selfMenu) return;

    const existingBtns = Array.from(selfMenu.querySelectorAll('.self-action-btn'));
    existingBtns.forEach((btn) => {
        const label = normalizeSelfActionLabel(btn.dataset.action || btn.textContent);
        if (!label) {
            btn.remove();
        }
    });

    const requiredItems = [
        { action: 'Formal', text: 'Formal' },
        { action: 'Casual', text: 'Casual' },
        { action: 'Home', text: 'Home' },
        { action: 'Kiss', text: 'Kiss' },
        { action: 'Tongue out', text: 'Tongue out' },
        { action: 'Smile', text: 'Smile' },
    ];

    const currentActions = new Set(
        Array.from(selfMenu.querySelectorAll('.self-action-btn')).map(
            (btn) => normalizeSelfActionLabel(btn.dataset.action || btn.textContent)
        )
    );

    requiredItems.forEach((item) => {
        if (!currentActions.has(item.action)) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'self-action-btn';
            btn.dataset.action = item.action;
            btn.textContent = item.text;
            selfMenu.appendChild(btn);
        }
    });
}

pruneAndNormalizeSelfMenu();

function getOtherRole(role) {
    return role === 'A' ? 'B' : 'A';
}

function clampToWalls(charObj) {
    if (charObj.x < WALL_LEFT) {
        charObj.x = WALL_LEFT;
    }
    if (charObj.x + charObj.width > WALL_RIGHT) {
        charObj.x = WALL_RIGHT - charObj.width;
    }
}

function syncFloorToWorld() {
    floorY = Math.max(120, Math.round(worldHeight * 0.85));
    characters.A.y = floorY - characters.A.height;
    characters.B.y = floorY - characters.B.height;
}

function resizeCanvasToDeviceHeight() {
    const rect = canvasWrap.getBoundingClientRect();
    const measuredH = Math.floor(rect.height);
    if (measuredH <= 0) return;
    worldHeight = measuredH;
    canvas.width = WORLD_WIDTH;
    canvas.height = worldHeight;
    syncFloorToWorld();
}

resizeCanvasToDeviceHeight();

const resizeObserver = new ResizeObserver(() => {
    resizeCanvasToDeviceHeight();
});
resizeObserver.observe(canvasWrap);

function updateBanner() {
    if (!activeAction) {
        interactionBanner.textContent = '';
        return;
    }
    const labels = {
        hug: 'Hugging',
        hold: 'Holding',
        kiss: 'Kissing'
    };
    const verb = labels[activeAction] || activeAction;
    interactionBanner.textContent = `[${verb} — Move Left/Right to release]`;
}

function getPlayerCenterX() {
    if (!myRole) return 0;
    const me = characters[myRole];
    return me.x + me.width / 2;
}

function isInStartZone() {
    if (!myRole) return false;
    const cx = getPlayerCenterX();
    return cx >= ZONE_START_MIN && cx <= ZONE_START_MAX;
}

function isInPhotoZone() {
    if (!myRole) return false;
    const cx = getPlayerCenterX();
    return cx >= ZONE_PHOTO_MIN && cx <= ZONE_PHOTO_MAX;
}

function isTargetInReach() {
    if (!myRole) return false;
    const me = characters[myRole];
    const target = characters[getOtherRole(myRole)];
    const meCenter = me.x + me.width / 2;
    const targetCenter = target.x + target.width / 2;
    return Math.abs(meCenter - targetCenter) <= REACH_DISTANCE;
}

function hideAllMenus() {
    if (selfMenu) selfMenu.classList.add('hidden');
    if (actionMenu) actionMenu.classList.add('hidden');
}

function syncContextualUI() {
    if (!myRole || !zoneDisplay) return;

    if (isInStartZone()) {
        zoneDisplay.textContent = 'Zone: 0–1980';
    } else if (isInPhotoZone()) {
        zoneDisplay.textContent = 'Zone: 2970–3960';
    } else {
        zoneDisplay.textContent = '';
    }
}

function sendEvent(eventName, payload) {
    if (!channel) return;
    channel.send({
        type: 'broadcast',
        event: eventName,
        payload
    });
}

function broadcastMove() {
    if (!myRole) return;
    const activeChar = characters[myRole];
    sendEvent('move_character', {
        role: myRole,
        x: activeChar.x,
        spriteData: activeChar.spriteData,
        outfit: activeChar.outfit,
        selfEmote: activeChar.selfEmote
    });
}

function onSelfActionSelected(rawAction) {
    if (!myRole) return;
    const action = normalizeSelfActionLabel(rawAction);
    if (!action) return;

    const activeChar = characters[myRole];

    if (action === 'Formal' || action === 'Casual' || action === 'Home') {
        activeChar.outfit = action;
        activeChar.selfEmote = null;
        saveOutfit(myRole, action);
        applyCharacterSprite(myRole, { outfit: action, pose: 'stand' });
    } else if (action === 'Kiss') {
        activeChar.selfEmote = 'Kiss';
        applyCharacterSprite(myRole, { outfit: activeChar.outfit, pose: 'kiss' });
    } else if (action === 'Tongue out') {
        activeChar.selfEmote = 'Tongue out';
        applyCharacterSprite(myRole, { outfit: activeChar.outfit, pose: 'tongue' });
    } else {
        activeChar.selfEmote = action;
        applyCharacterSprite(myRole, { outfit: activeChar.outfit, pose: 'stand' });
    }

    sendEvent('self_action', {
        role: myRole,
        action,
        outfit: activeChar.outfit
    });
    broadcastMove();
}

function releaseActiveAction() {
    if (!activeAction || !myRole) return;
    activeAction = null;
    applyCharacterSprite('A', { outfit: characters.A.outfit, pose: 'stand' });
    applyCharacterSprite('B', { outfit: characters.B.outfit, pose: 'stand' });
    updateBanner();
    sendEvent('action_release', { from: myRole });
}

function handleClickAction() {
    if (!myRole) return;
    if (isTargetInReach()) {
        hideAllMenus();
        if (actionMenu) actionMenu.classList.remove('hidden');
        return;
    }
    hideAllMenus();
    if (selfMenu) selfMenu.classList.remove('hidden');
}

function navigateToEdge(edgeSide) {
    if (isTransitioningEdge || !myRole) return;
    isTransitioningEdge = true;

    releaseActiveAction();
    hideAllMenus();
    keys.left = false;
    keys.right = false;

    localStorage.setItem('playerRole', myRole);
    sessionStorage.setItem('playerRole', myRole);
    saveOutfit('A', characters.A.outfit);
    saveOutfit('B', characters.B.outfit);

    if (edgeSide === 'left') {
        sessionStorage.setItem('entrySide', 'from-right');
        window.location.href = LEFT_EDGE_URL;
    } else if (edgeSide === 'right') {
        sessionStorage.setItem('entrySide', 'from-left');
        window.location.href = RIGHT_EDGE_URL;
    }
}

function checkEdgeTransition(charObj) {
    if (!myRole || isTransitioningEdge) return false;
    if (charObj.x <= WALL_LEFT) {
        charObj.x = WALL_LEFT;
        navigateToEdge('left');
        return true;
    }
    if (charObj.x + charObj.width >= WALL_RIGHT) {
        charObj.x = WALL_RIGHT - charObj.width;
        navigateToEdge('right');
        return true;
    }
    return false;
}

try {
    if (window.supabase) {
        const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
        channel = supabaseClient.channel('sidescroll-room-ab');

        channel
            .on('broadcast', { event: 'move_character' }, ({ payload }) => {
                const target = characters[payload.role];
                if (!target) return;

                target.x = payload.x;
                clampToWalls(target);

                const incomingOutfit = normalizeOutfitName(payload.outfit);
                if (incomingOutfit && target.outfit !== incomingOutfit) {
                    target.outfit = incomingOutfit;
                    saveOutfit(payload.role, incomingOutfit);
                    if (!target.spriteData) {
                        applyCharacterSprite(payload.role, { outfit: incomingOutfit, pose: 'stand' });
                    }
                }

                if (payload.spriteData && target.spriteData !== payload.spriteData) {
                    target.spriteData = payload.spriteData;
                    target.image.src = payload.spriteData;
                }

                if (payload.selfEmote !== undefined) {
                    target.selfEmote = payload.selfEmote;
                }

                syncContextualUI();
            })
            .on('broadcast', { event: 'self_action' }, ({ payload }) => {
                const target = characters[payload.role];
                if (!target) return;
                const action = normalizeSelfActionLabel(payload.action);
                if (!action) return;

                const incomingOutfit = normalizeOutfitName(payload.outfit);
                if (incomingOutfit) {
                    target.outfit = incomingOutfit;
                    saveOutfit(payload.role, incomingOutfit);
                }

                if (action === 'Formal' || action === 'Casual' || action === 'Home') {
                    target.outfit = action;
                    target.selfEmote = null;
                    saveOutfit(payload.role, action);
                    applyCharacterSprite(payload.role, { outfit: action, pose: 'stand' });
                } else if (action === 'Kiss') {
                    target.selfEmote = 'Kiss';
                    applyCharacterSprite(payload.role, { outfit: target.outfit, pose: 'kiss' });
                } else if (action === 'Tongue out') {
                    target.selfEmote = 'Tongue out';
                    applyCharacterSprite(payload.role, { outfit: target.outfit, pose: 'tongue' });
                } else {
                    target.selfEmote = action;
                    applyCharacterSprite(payload.role, { outfit: target.outfit, pose: 'stand' });
                }
            })
            .on('broadcast', { event: 'action_request' }, ({ payload }) => {
                if (!myRole || payload.to !== myRole) return;
                pendingRequest = payload;
                const actionLabel = ROLE_TITLES[payload.from] || payload.from;
                requestMessage.textContent = `${actionLabel} wants to ${payload.action} you. Accept?`;
                requestModal.classList.remove('hidden');
            })
            .on('broadcast', { event: 'action_response' }, ({ payload }) => {
                if (!myRole || payload.to !== myRole) return;
                const senderLabel = ROLE_TITLES[payload.from] || payload.from;
                if (payload.accepted) {
                    activeAction = payload.action;
                    updateBanner();
                } else {
                    interactionBanner.textContent = `[${senderLabel} declined ${payload.action}]`;
                    setTimeout(() => {
                        if (!activeAction) interactionBanner.textContent = '';
                    }, 2000);
                }
            })
            .on('broadcast', { event: 'action_release' }, ({ payload }) => {
                if (!myRole || payload.from === myRole) return;
                activeAction = null;
                applyCharacterSprite('A', { outfit: characters.A.outfit, pose: 'stand' });
                applyCharacterSprite('B', { outfit: characters.B.outfit, pose: 'stand' });
                updateBanner();
            })
            .subscribe((status) => {
                if (statusText) statusText.textContent = '(' + status + ')';
            });
    } else if (statusText) {
        statusText.textContent = '(Supabase script failed to load)';
    }
} catch (err) {
    if (statusText) statusText.textContent = '(Offline mode)';
}

function startGame(role) {
    myRole = role;
    isTransitioningEdge = false;
    localStorage.setItem('playerRole', role);
    sessionStorage.setItem('playerRole', role);
    sessionStorage.removeItem('entrySide');

    characters.A.outfit = loadSavedOutfit('A');
    characters.B.outfit = loadSavedOutfit('B');
    applyCharacterSprite('A', { outfit: characters.A.outfit, pose: 'stand' });
    applyCharacterSprite('B', { outfit: characters.B.outfit, pose: 'stand' });

    if (roleDisplay) roleDisplay.textContent = 'Playing as: ' + (ROLE_TITLES[role] || role);
    if (passwordModal) passwordModal.classList.add('hidden');
    if (startScreen) startScreen.classList.add('hidden');
    if (gameScreen) gameScreen.classList.remove('hidden');
    requestAnimationFrame(() => {
        resizeCanvasToDeviceHeight();
        syncContextualUI();
        broadcastMove();
    });
}

function logoutGame() {
    releaseActiveAction();
    hideAllMenus();
    keys.left = false;
    keys.right = false;
    myRole = null;
    isTransitioningEdge = true;
    localStorage.removeItem('playerRole');
    sessionStorage.removeItem('playerRole');
    sessionStorage.removeItem('entrySide');
    window.location.href = LOGOUT_INDEX_URL;
}

function openPartyPasswordPrompt() {
    if (!passwordModal) {
        const entered = window.prompt('Enter password for Party planner:');
        if (entered === PARTY_PLANNER_PASSWORD) {
            startGame('B');
        } else if (entered !== null) {
            alert('Incorrect password.');
        }
        return;
    }
    partyPasswordInput.value = '';
    if (passwordError) passwordError.classList.add('hidden');
    passwordModal.classList.remove('hidden');
    partyPasswordInput.focus();
}

function submitPartyPassword() {
    if (partyPasswordInput.value === PARTY_PLANNER_PASSWORD) {
        startGame('B');
    } else {
        if (passwordError) passwordError.classList.remove('hidden');
        partyPasswordInput.value = '';
        partyPasswordInput.focus();
    }
}

if (selectABtn) {
    selectABtn.addEventListener('click', () => startGame('A'));
}
if (selectBBtn) {
    selectBBtn.addEventListener('click', () => openPartyPasswordPrompt());
}

if (submitPasswordBtn) {
    submitPasswordBtn.addEventListener('click', submitPartyPassword);
}
if (cancelPasswordBtn) {
    cancelPasswordBtn.addEventListener('click', () => {
        passwordModal.classList.add('hidden');
    });
}
if (partyPasswordInput) {
    partyPasswordInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            submitPartyPassword();
        }
    });
}

if (logoutBtn) {
    logoutBtn.addEventListener('click', logoutGame);
}

if (clickBtn) {
    clickBtn.addEventListener('click', () => {
        handleClickAction();
    });
}

if (selfMenu) {
    selfMenu.addEventListener('click', (e) => {
        const btn = e.target.closest('.self-action-btn');
        if (!btn) return;
        const chosenAction = btn.dataset.action || btn.textContent;
        if (selfMenu) selfMenu.classList.add('hidden');
        onSelfActionSelected(chosenAction);
    });
}

function sendTargetRequest(actionType) {
    if (!myRole || !isTargetInReach()) return;
    if (actionMenu) actionMenu.classList.add('hidden');
    sendEvent('action_request', {
        from: myRole,
        to: getOtherRole(myRole),
        action: actionType
    });
}

if (hugOptionBtn) {
    hugOptionBtn.addEventListener('click', () => sendTargetRequest('hug'));
}
if (holdOptionBtn) {
    holdOptionBtn.addEventListener('click', () => sendTargetRequest('hold'));
}
if (kissOptionBtn) {
    kissOptionBtn.addEventListener('click', () => sendTargetRequest('kiss'));
}

if (acceptRequestBtn) {
    acceptRequestBtn.addEventListener('click', () => {
        if (!pendingRequest) return;
        const req = pendingRequest;
        pendingRequest = null;
        requestModal.classList.add('hidden');
        activeAction = req.action;
        updateBanner();
        sendEvent('action_response', {
            from: myRole,
            to: req.from,
            action: req.action,
            accepted: true
        });
    });
}

if (declineRequestBtn) {
    declineRequestBtn.addEventListener('click', () => {
        if (!pendingRequest) return;
        const req = pendingRequest;
        pendingRequest = null;
        requestModal.classList.add('hidden');
        sendEvent('action_response', {
            from: myRole,
            to: req.from,
            action: req.action,
            accepted: false
        });
    });
}

canvas.addEventListener('click', (e) => {
    if (!myRole) return;
    const rect = canvas.getBoundingClientRect();
    const viewWidth = Math.min(WORLD_WIDTH, 1440);
    const scaleX = viewWidth / rect.width;
    const scaleY = worldHeight / rect.height;
    const worldClickX = (e.clientX - rect.left) * scaleX + cameraX;
    const worldClickY = (e.clientY - rect.top) * scaleY;

    if (isTargetInReach()) {
        const target = characters[getOtherRole(myRole)];
        if (
            worldClickX >= target.x &&
            worldClickX <= target.x + target.width &&
            worldClickY >= target.y &&
            worldClickY <= target.y + target.height
        ) {
            hideAllMenus();
            if (actionMenu) actionMenu.classList.remove('hidden');
            return;
        }
    }

    const me = characters[myRole];
    if (
        worldClickX >= me.x &&
        worldClickX <= me.x + me.width &&
        worldClickY >= me.y &&
        worldClickY <= me.y + me.height
    ) {
        hideAllMenus();
        if (selfMenu) selfMenu.classList.remove('hidden');
    }
});

if (spriteUpload) {
    spriteUpload.addEventListener('change', (e) => {
        if (!myRole) return;
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const activeChar = characters[myRole];
                activeChar.spriteData = event.target.result;
                activeChar.image.src = activeChar.spriteData;
                broadcastMove();
            };
            reader.readAsDataURL(file);
        }
    });
}

const keys = { left: false, right: false };

window.addEventListener('keydown', (e) => {
    if (!myRole) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
});

window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
});

const bindButton = (btn, dir) => {
    if (!btn) return;
    btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        keys[dir] = true;
    });
    btn.addEventListener('pointerup', (e) => {
        e.preventDefault();
        keys[dir] = false;
    });
    btn.addEventListener('pointerleave', () => {
        keys[dir] = false;
    });
    btn.addEventListener('pointercancel', () => {
        keys[dir] = false;
    });
};

bindButton(leftBtn, 'left');
bindButton(rightBtn, 'right');

function update() {
    if (!myRole || isTransitioningEdge) return;

    const activeChar = characters[myRole];
    let moved = false;

    if (keys.left || keys.right) {
        if (activeAction) {
            releaseActiveAction();
        }
        hideAllMenus();
    }

    if (keys.left) {
        activeChar.x -= activeChar.speed;
        moved = true;
    }
    if (keys.right) {
        activeChar.x += activeChar.speed;
        moved = true;
    }

    if (checkEdgeTransition(activeChar)) {
        return;
    }

    clampToWalls(activeChar);

    if (moved) {
        syncContextualUI();
        broadcastMove();
    }

    const viewWidth = Math.min(WORLD_WIDTH, 1440);
    cameraX = activeChar.x - viewWidth / 2 + activeChar.width / 2;
    cameraX = Math.max(0, Math.min(WORLD_WIDTH - viewWidth, cameraX));
}

function drawCharacter(charObj, label, isClickableTarget, isSelf) {
    const screenX = charObj.x - cameraX;

    if (charObj.image && charObj.image.complete && charObj.image.naturalWidth > 0) {
        ctx.drawImage(charObj.image, screenX, charObj.y, charObj.width, charObj.height);
    } else {
        ctx.fillStyle = charObj.color;
        ctx.fillRect(screenX, charObj.y, charObj.width, charObj.height);
    }

    if (isClickableTarget) {
        ctx.strokeStyle = '#ff0000';
        ctx.lineWidth = 5;
        ctx.strokeRect(screenX - 3, charObj.y - 3, charObj.width + 6, charObj.height + 6);
    }

    ctx.fillStyle = '#000000';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    const parts = [label];
    if (charObj.selfEmote) parts.push(charObj.selfEmote);
    if (activeAction) parts.push(activeAction.toUpperCase());
    ctx.fillText(parts.join(' • '), screenX + charObj.width / 2, charObj.y - 10);
}

function drawEdgeLabels(viewWidth) {
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#444444';

    const leftScreenX = WALL_LEFT - cameraX;
    if (leftScreenX >= 0 && leftScreenX <= viewWidth) {
        ctx.fillText('← School Rooftop', Math.max(70, leftScreenX + 70), 20);
    }

    const rightScreenX = WALL_RIGHT - cameraX;
    if (rightScreenX >= 0 && rightScreenX <= viewWidth) {
        ctx.fillText('Index →', Math.min(viewWidth - 50, rightScreenX - 50), 20);
    }
}

function drawZoneMarkers(viewWidth) {
    const markers = [
        { x: ZONE_START_MAX, text: '1980' },
        { x: ZONE_PHOTO_MIN, text: '2970' },
        { x: ZONE_PHOTO_MAX, text: '3960' }
    ];

    markers.forEach((m) => {
        const sx = m.x - cameraX;
        if (sx >= 0 && sx <= viewWidth) {
            ctx.strokeStyle = '#999999';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.setLineDash([6, 6]);
            ctx.moveTo(sx, 20);
            ctx.lineTo(sx, floorY);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = '#444444';
            ctx.font = 'bold 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(m.text, sx, 16);
        }
    });
}

const awardImg = new Image();
let awardLoaded = false;
awardImg.onload = () => { awardLoaded = true; };
awardImg.src = 'Game/photo/home_award.PNG';

const pbImg = new Image();
let pbLoaded = false;
pbImg.onload = () => { pbLoaded = true; };
pbImg.src = 'Game/photo/home_pb.PNG';

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const viewWidth = Math.min(WORLD_WIDTH, 1440);
    ctx.save();
    const scaleX = canvas.width / viewWidth;
    ctx.scale(scaleX, 1);

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 8;
if (bgLoaded) {
    ctx.drawImage(bgImage, -cameraX, 0, WORLD_WIDTH, worldHeight);
}


    if (WALL_LEFT - cameraX >= 0 && WALL_LEFT - cameraX <= viewWidth) {
        const leftWallScreenX = WALL_LEFT - cameraX;
        ctx.beginPath();
        ctx.moveTo(leftWallScreenX, 0);
        ctx.lineTo(leftWallScreenX, floorY);
        ctx.stroke();
    }

    if (WALL_RIGHT - cameraX >= 0 && WALL_RIGHT - cameraX <= viewWidth) {
        const rightWallScreenX = WALL_RIGHT - cameraX;
        ctx.beginPath();
        ctx.moveTo(rightWallScreenX, 0);
        ctx.lineTo(rightWallScreenX, floorY);
        ctx.stroke();
    }

    drawZoneMarkers(viewWidth);
    drawEdgeLabels(viewWidth);

    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(viewWidth, floorY);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#888888';
    const gridSpacing = 240;
    const startGrid = Math.floor(cameraX / gridSpacing) * gridSpacing;
    for (let x = startGrid; x < cameraX + viewWidth; x += gridSpacing) {
        const markerX = x - cameraX;
        ctx.fillRect(markerX, floorY, 3, 14);
    }

    const otherRole = myRole ? getOtherRole(myRole) : null;
    const nearOther = isTargetInReach();

    drawCharacter(characters.A, ROLE_TITLES.A, otherRole === 'A' && nearOther, myRole === 'A');
    drawCharacter(characters.B, ROLE_TITLES.B, otherRole === 'B' && nearOther, myRole === 'B');

    ctx.restore();
}

const savedRole = sessionStorage.getItem('playerRole') || localStorage.getItem('playerRole');
const savedEntry = sessionStorage.getItem('entrySide');
if (savedEntry) sessionStorage.removeItem('entrySide');

if (savedRole === 'A' || savedRole === 'B') {
    if (savedEntry === 'from-right') {
        characters[savedRole].x = WALL_LEFT + 24;
        clampToWalls(characters[savedRole]);
    } else if (savedEntry === 'from-left') {
        characters[savedRole].x = WALL_RIGHT - characters[savedRole].width - 24;
        clampToWalls(characters[savedRole]);
    }
    startGame(savedRole);
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

gameLoop();