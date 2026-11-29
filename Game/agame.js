const SUPABASE_URL = 'https://cqmhtapyciqwojjxtiwq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_FuSM5XFc5ulSRuggf9LM1g_TwJ3C2pB';

const SPRITE_BASE_PATH = 'Game/photo/';

const bgImage = new Image();
let bgLoaded = false;

bgImage.onload = () => {
    bgLoaded = true;
};
bgImage.src = 'Game/photo/home_bg.PNG';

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

const PARTY_PLANNER_PASSWORD = 'Jupee123';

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

const countdownBadge = document.getElementById('countdownBadge');
const takePhotoBtn = document.getElementById('takePhotoBtn');

const zoneMenu = document.getElementById('zoneMenu');
const schoolOptionBtn = document.getElementById('schoolOptionBtn');
const airportOptionBtn = document.getElementById('airportOptionBtn');

if (selectABtn) selectABtn.textContent = ROLE_TITLES.A;
if (selectBBtn) selectBBtn.textContent = ROLE_TITLES.B;

if (schoolOptionBtn) {
    schoolOptionBtn.addEventListener('click', () => {
        selectedDestination = 'School';
        zoneMenu.classList.add('hidden');
        if (myRole) {
            localStorage.setItem('playerRole', myRole);
            sessionStorage.setItem('playerRole', myRole);
        }
        sessionStorage.setItem('entrySide', 'from-index');
        window.location.href = 'Game/school.html';
    });
}

if (airportOptionBtn) {
    airportOptionBtn.addEventListener('click', () => {
        selectedDestination = 'Airport';
        zoneMenu.classList.add('hidden');
        if (myRole) {
            localStorage.setItem('playerRole', myRole);
            sessionStorage.setItem('playerRole', myRole);
        }
        sessionStorage.setItem('entrySide', 'from-index');
        window.location.href = 'Game/airport.html';
    });
}

const selfMenu = document.getElementById('selfMenu');
const selfActionBtns = document.querySelectorAll('.self-action-btn');

const actionMenu = document.getElementById('actionMenu');
const hugOptionBtn = document.getElementById('hugOptionBtn');
const holdOptionBtn = document.getElementById('holdOptionBtn');
const kissOptionBtn = document.getElementById('kissOptionBtn');

if (hugOptionBtn) {
    hugOptionBtn.classList.add('hidden');
    hugOptionBtn.style.display = 'none';
}

const requestModal = document.getElementById('requestModal');
const requestMessage = document.getElementById('requestMessage');
const acceptRequestBtn = document.getElementById('acceptRequestBtn');
const declineRequestBtn = document.getElementById('declineRequestBtn');

const photoModal = document.getElementById('photoModal');
const stackedPhotoPreview = document.getElementById('stackedPhotoPreview');
const downloadPhotoBtn = document.getElementById('downloadPhotoBtn');
const closePhotoModalBtn = document.getElementById('closePhotoModalBtn');

const WORLD_WIDTH = 3960;
const WALL_LEFT = 0;
const WALL_RIGHT = WORLD_WIDTH;
const REACH_DISTANCE = 110;
const DOOR_REACH_DISTANCE = 140;

const ZONE_START_MIN = 0;
const ZONE_START_MAX = 1980;
const ZONE_PHOTO_MIN = 2970;
const ZONE_PHOTO_MAX = 3960;

const PHOTO_BOX_WIDTH = 560;
const PHOTO_BOX_HEIGHT = 310;
const PHOTO_BOX_CENTER_X = (ZONE_PHOTO_MIN + ZONE_PHOTO_MAX) / 2;

const DOOR_WIDTH = 130;
const DOOR_HEIGHT = 350;

const doorRect = {
    width: DOOR_WIDTH,
    height: DOOR_HEIGHT,
    x: (ZONE_START_MIN + ZONE_START_MAX) / 2 - DOOR_WIDTH / 2,
    y: 0
};

let worldHeight = 400;
canvas.width = WORLD_WIDTH;
canvas.height = worldHeight;

let floorY = Math.round(worldHeight * 0.85);
let cameraX = 0;
let myRole = null;
let channel = null;
let pendingRequest = null;
let activeAction = null;
let coupleKissState = null;
let holdSyncState = null;
let selectedDestination = null;
let isCapturingPhotos = false;
let isExportingPhotoFrame = false;

const charSize = 130;
const charHeight = 340;
const jcharSize = 120;
const jcharHeight = 320;
const coupleKissSize = 240;
const coupleKissHeight = 340;

function getSpritePath(role, outfit, poseOrState) {
    const prefix = ROLE_SPRITE_PREFIX[role] || role;
    const outfitKey = OUTFIT_SLUGS[outfit] || outfit || 'home';
    const suffix = poseOrState || 'stand';
    const ext = suffix === 'stand' ? 'PNG' : 'png';
    return `${SPRITE_BASE_PATH}${prefix}_${outfitKey}_${suffix}.${ext}`;
}

function getCoupleKissSpritePath(outfit) {
    const outfitKey = OUTFIT_SLUGS[outfit] || outfit || 'home';
    return `${SPRITE_BASE_PATH}JA_${outfitKey}_kiss.PNG`;
}

function getHoldSpritePath(role, outfit) {
    const prefix = ROLE_SPRITE_PREFIX[role] || role;
    const outfitKey = OUTFIT_SLUGS[outfit] || outfit || 'home';
    return `${SPRITE_BASE_PATH}${prefix}_${outfitKey}_hold.PNG`;
}

const coupleKissSprite = {
    x: 0,
    y: floorY - coupleKissHeight,
    width: coupleKissSize,
    height: coupleKissHeight,
    image: new Image(),
    src: ''
};

function setCoupleKissImage(outfit) {
    const primarySrc = getCoupleKissSpritePath(outfit);
    const fallbackSrc = primarySrc.replace(/\.PNG$/, '.png');
    coupleKissSprite.src = primarySrc;
    coupleKissSprite.image.onerror = () => {
        if (coupleKissSprite.image.src !== new URL(fallbackSrc, window.location.href).href) {
            coupleKissSprite.image.src = fallbackSrc;
        }
    };
    coupleKissSprite.image.src = primarySrc;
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
        outfit: 'Home',
        selfEmote: null,
        hidden: false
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
        outfit: 'Home',
        selfEmote: null,
        hidden: false
    }
};

function applyCharacterSprite(role, { outfit = null, pose = 'stand', customData = null } = {}) {
    const charObj = characters[role];
    if (!charObj) return;

    if (outfit && OUTFIT_SLUGS[outfit]) {
        charObj.outfit = outfit;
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

applyCharacterSprite('A', { outfit: 'Home', pose: 'stand' });
applyCharacterSprite('B', { outfit: 'Home', pose: 'stand' });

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

const stopHoldBtn = (() => {
    const existing =
        document.getElementById('stopHoldBtn') ||
        document.querySelector('[data-stop-hold]');
    if (existing) {
        existing.textContent = 'Stop holding hands';
        existing.classList.add('hidden');
        return existing;
    }

    const btn = document.createElement('button');
    btn.id = 'stopHoldBtn';
    btn.type = 'button';
    btn.textContent = 'Stop holding hands';
    btn.className = 'hidden';

    if (actionMenu && actionMenu.parentElement) {
        actionMenu.parentElement.insertBefore(btn, actionMenu.nextSibling);
    } else if (gameScreen) {
        gameScreen.appendChild(btn);
    } else {
        document.body.appendChild(btn);
    }
    return btn;
})();

function syncStopHoldButton() {
    if (!stopHoldBtn) return;
    if (activeAction === 'hold' && myRole) {
        stopHoldBtn.classList.remove('hidden');
    } else {
        stopHoldBtn.classList.add('hidden');
    }
}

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
    doorRect.height = Math.min(DOOR_HEIGHT, Math.max(56, floorY - 24));
    characters.A.y = floorY - characters.A.height;
    characters.B.y = floorY - characters.B.height;
    coupleKissSprite.y = floorY - coupleKissSprite.height;
    doorRect.y = floorY - doorRect.height;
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
    syncStopHoldButton();

    if (coupleKissState) {
        interactionBanner.textContent = '[Kissing — Move Left/Right to stand back up]';
        return;
    }

    if (!activeAction) {
        interactionBanner.textContent = '';
        return;
    }

    if (activeAction === 'hold') {
        const holdingLeft = holdSyncState && holdSyncState.leftA && holdSyncState.leftB;
        const holdingRight = holdSyncState && holdSyncState.rightA && holdSyncState.rightB;
        const syncNote = holdingLeft
            ? 'Moving Left together'
            : holdingRight
            ? 'Moving Right together'
            : 'Hold Left or Right together to move';
        interactionBanner.textContent = `[Holding hands — ${syncNote} • Click "Stop holding hands" to exit]`;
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

function isNearDoor() {
    if (!myRole) return false;
    const cx = getPlayerCenterX();
    const doorCenter = doorRect.x + doorRect.width / 2;
    return Math.abs(cx - doorCenter) <= DOOR_REACH_DISTANCE;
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
    selfMenu.classList.add('hidden');
    actionMenu.classList.add('hidden');
    zoneMenu.classList.add('hidden');
}

function syncContextualUI() {
    if (!myRole) return;

    const inPhoto = isInPhotoZone();
    if (inPhoto && !isCapturingPhotos) {
        takePhotoBtn.classList.remove('hidden');
    } else {
        takePhotoBtn.classList.add('hidden');
    }

    if (!isNearDoor()) {
        zoneMenu.classList.add('hidden');
    }

    if (!isTargetInReach()) {
        actionMenu.classList.add('hidden');
    }

    syncStopHoldButton();

    if (isInStartZone()) {
        zoneDisplay.textContent = selectedDestination
            ? `Zone: 0–1980 (${selectedDestination})`
            : 'Zone: 0–1980';
    } else if (inPhoto) {
        zoneDisplay.textContent = 'Zone: 2970–3960 (Photoshoot)';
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
        selfEmote: activeChar.selfEmote,
        hidden: activeChar.hidden
    });
}

function restoreStandingSprites() {
    characters.A.hidden = false;
    characters.B.hidden = false;
    applyCharacterSprite('A', { outfit: characters.A.outfit, pose: 'stand' });
    applyCharacterSprite('B', { outfit: characters.B.outfit, pose: 'stand' });
}

function endCoupleKissAndUnhide(movedByRole = null) {
    if (!coupleKissState) return;
    const kissOutfit = coupleKissState.outfit;
    coupleKissState = null;

    characters.A.hidden = false;
    characters.B.hidden = false;

    if (characters.A.selfEmote === 'Kiss') characters.A.selfEmote = null;
    if (characters.B.selfEmote === 'Kiss') characters.B.selfEmote = null;

    applyCharacterSprite('A', { outfit: characters.A.outfit || kissOutfit, pose: 'stand' });
    applyCharacterSprite('B', { outfit: characters.B.outfit || kissOutfit, pose: 'stand' });

    if (activeAction === 'kiss') {
        activeAction = null;
    }
    updateBanner();

    if (movedByRole && movedByRole === myRole) {
        sendEvent('couple_kiss_end', {
            from: myRole,
            xA: characters.A.x,
            xB: characters.B.x,
            outfitA: characters.A.outfit,
            outfitB: characters.B.outfit
        });
    }
}

function startCoupleKiss(initiatorRole, outfitOverride = null) {
    const otherRole = getOtherRole(initiatorRole);
    const chosenOutfit =
        outfitOverride ||
        characters[initiatorRole].outfit ||
        characters[otherRole].outfit ||
        'Home';

    characters[initiatorRole].outfit = chosenOutfit;
    characters[otherRole].outfit = chosenOutfit;

    const midX = (characters.A.x + characters.A.width / 2 + (characters.B.x + characters.B.width / 2)) / 2;
    coupleKissSprite.x = midX - coupleKissSprite.width / 2;
    coupleKissSprite.y = floorY - coupleKissSprite.height;
    setCoupleKissImage(chosenOutfit);

    characters.A.hidden = true;
    characters.B.hidden = true;
    activeAction = 'kiss';
    coupleKissState = {
        outfit: chosenOutfit,
        initiator: initiatorRole
    };
    updateBanner();
}

function positionCharactersSideBySideTouching() {
    const midCenter =
        (characters.A.x + characters.A.width / 2 + (characters.B.x + characters.B.width / 2)) / 2;
    const totalWidth = characters.A.width + characters.B.width;
    let startX = midCenter - totalWidth / 2;

    if (startX < WALL_LEFT) {
        startX = WALL_LEFT;
    }
    if (startX + totalWidth > WALL_RIGHT) {
        startX = WALL_RIGHT - totalWidth;
    }

    characters.A.x = startX;
    characters.B.x = startX + characters.A.width;
    clampToWalls(characters.A);
    clampToWalls(characters.B);
}

function startSynchronizedHold() {
    if (coupleKissState) {
        endCoupleKissAndUnhide();
    }

    positionCharactersSideBySideTouching();
    activeAction = 'hold';
    holdSyncState = {
        leftA: false,
        leftB: false,
        rightA: false,
        rightB: false
    };

    characters.A.hidden = false;
    characters.B.hidden = false;

    const srcA = getHoldSpritePath('A', characters.A.outfit);
    const srcB = getHoldSpritePath('B', characters.B.outfit);
    const altA = srcA.replace(/\.PNG$/, '.png');
    const altB = srcB.replace(/\.PNG$/, '.png');

    characters.A.spriteData = null;
    characters.B.spriteData = null;

    characters.A.image.onerror = () => {
        if (characters.A.image.src !== new URL(altA, window.location.href).href) {
            characters.A.image.src = altA;
        } else {
            applyCharacterSprite('A', { outfit: characters.A.outfit, pose: 'stand' });
        }
    };
    characters.B.image.onerror = () => {
        if (characters.B.image.src !== new URL(altB, window.location.href).href) {
            characters.B.image.src = altB;
        } else {
            applyCharacterSprite('B', { outfit: characters.B.outfit, pose: 'stand' });
        }
    };

    characters.A.image.src = srcA;
    characters.B.image.src = srcB;

    updateBanner();
    syncContextualUI();
}

function stopSynchronizedHold(broadcastToOther = true) {
    if (activeAction !== 'hold') return;
    activeAction = null;
    holdSyncState = null;
    keys.left = false;
    keys.right = false;

    restoreStandingSprites();
    updateBanner();
    syncContextualUI();

    if (broadcastToOther && myRole) {
        sendEvent('hold_stop', {
            from: myRole,
            xA: characters.A.x,
            xB: characters.B.x,
            outfitA: characters.A.outfit,
            outfitB: characters.B.outfit
        });
        sendEvent('action_release', { from: myRole });
    }
}

function onSelfActionSelected(rawAction) {
    if (!myRole) return;
    const action = normalizeSelfActionLabel(rawAction);
    if (!action) return;

    const activeChar = characters[myRole];

    if (action === 'Formal' || action === 'Casual' || action === 'Home') {
        activeChar.outfit = action;
        activeChar.selfEmote = null;
        applyCharacterSprite(myRole, { outfit: action, pose: 'stand' });
    } else if (action === 'Kiss') {
        activeChar.selfEmote = null;
        applyCharacterSprite(myRole, { outfit: activeChar.outfit, pose: 'kiss' });
    } else if (action === 'Tongue out') {
        activeChar.selfEmote = null;
        applyCharacterSprite(myRole, { outfit: activeChar.outfit, pose: 'tongue' });
    } else {
        activeChar.selfEmote = null;
        applyCharacterSprite(myRole, { outfit: activeChar.outfit, pose: 'stand' });
    }

    sendEvent('self_action', {
        role: myRole,
        action,
        outfit: activeChar.outfit,
        spriteUrl: activeChar.image.src
    });
    broadcastMove();
}

function releaseActiveAction() {
    if (!activeAction || !myRole) return;

    if (activeAction === 'hold') {
        return;
    }

    if (coupleKissState) {
        endCoupleKissAndUnhide(myRole);
        return;
    }

    activeAction = null;
    restoreStandingSprites();
    updateBanner();
    sendEvent('action_release', { from: myRole });
}

function handleClickAction() {
    if (!myRole) return;
    if (isTargetInReach()) {
        hideAllMenus();
        actionMenu.classList.remove('hidden');
        return;
    }
    if (isNearDoor()) {
        hideAllMenus();
        zoneMenu.classList.remove('hidden');
        return;
    }
    hideAllMenus();
    selfMenu.classList.remove('hidden');
}

function waitMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function getPhotoFrameRect() {
    const width = Math.min(PHOTO_BOX_WIDTH, ZONE_PHOTO_MAX - ZONE_PHOTO_MIN - 40);
    const height = Math.min(PHOTO_BOX_HEIGHT, Math.max(120, floorY - 40));
    const x = Math.max(
        ZONE_PHOTO_MIN + 20,
        Math.min(ZONE_PHOTO_MAX - width - 20, PHOTO_BOX_CENTER_X - width / 2)
    );
    const y = Math.max(20, floorY - height - 45);
    return { x, y, width, height };
}

function capturePhotoZoneFrame(shotNumber) {
    const frameRect = getPhotoFrameRect();
    const viewWidth = Math.min(WORLD_WIDTH, 1440);
    const scaleX = canvas.width / viewWidth;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = Math.round(frameRect.width);
    tempCanvas.height = Math.round(frameRect.height);
    const tctx = tempCanvas.getContext('2d');

    const prevCameraX = cameraX;
    cameraX = ZONE_PHOTO_MIN;
    isExportingPhotoFrame = true;
    draw();
    isExportingPhotoFrame = false;

    const sourceX = Math.round((frameRect.x - cameraX) * scaleX);
    const sourceY = Math.round(frameRect.y);
    const sourceW = Math.round(frameRect.width * scaleX);
    const sourceH = Math.round(frameRect.height);

    tctx.drawImage(
        canvas,
        sourceX,
        sourceY,
        sourceW,
        sourceH,
        0,
        0,
        tempCanvas.width,
        tempCanvas.height
    );

    cameraX = prevCameraX;
    draw();

    tctx.fillStyle = '#000000';
    tctx.font = 'bold 14px sans-serif';
    tctx.textAlign = 'left';
    tctx.fillText(`Shot ${shotNumber}/3`, 12, 22);

    return tempCanvas;
}

function stackPhotosVertically(frames) {
    const width = frames[0].width;
    const gap = 16;
    const totalHeight = frames.reduce((sum, f) => sum + f.height, 0) + gap * (frames.length - 1);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = width;
    outCanvas.height = totalHeight;
    const octx = outCanvas.getContext('2d');

    octx.fillStyle = '#f4f4f4';
    octx.fillRect(0, 0, width, totalHeight);

    let offsetY = 0;
    frames.forEach((frame, index) => {
        octx.drawImage(frame, 0, offsetY);
        offsetY += frame.height;
        if (index < frames.length - 1) {
            octx.fillStyle = '#000000';
            octx.fillRect(0, offsetY + Math.floor(gap / 2) - 1, width, 2);
            offsetY += gap;
        }
    });

    return outCanvas.toDataURL('image/png');
}

function stylePhotoModalTallPreview() {
    if (!photoModal || !stackedPhotoPreview) return;

    const modalCard =
        photoModal.querySelector('.modal-content, .modal-box, .photo-modal-card, [role="dialog"]') ||
        stackedPhotoPreview.parentElement;

    if (modalCard && modalCard !== photoModal) {
        modalCard.style.width = '300px';
        modalCard.style.maxWidth = '88vw';
        modalCard.style.maxHeight = '88vh';
        modalCard.style.display = 'flex';
        modalCard.style.flexDirection = 'column';
        modalCard.style.alignItems = 'center';
        modalCard.style.boxSizing = 'border-box';
    }

    const previewContainer = stackedPhotoPreview.parentElement;
    if (previewContainer && previewContainer !== photoModal) {
        previewContainer.style.width = '100%';
        previewContainer.style.maxHeight = '66vh';
        previewContainer.style.overflowY = 'auto';
        previewContainer.style.overflowX = 'hidden';
        previewContainer.style.display = 'flex';
        previewContainer.style.justifyContent = 'center';
        previewContainer.style.alignItems = 'flex-start';
    }

    stackedPhotoPreview.style.display = 'block';
    stackedPhotoPreview.style.width = '230px';
    stackedPhotoPreview.style.maxWidth = '100%';
    stackedPhotoPreview.style.height = 'auto';
    stackedPhotoPreview.style.maxHeight = 'none';
    stackedPhotoPreview.style.objectFit = 'contain';
}

async function runThreePhotoSequence() {
    if (isCapturingPhotos || !isInPhotoZone()) return;
    isCapturingPhotos = true;
    takePhotoBtn.classList.add('hidden');
    countdownBadge.classList.remove('hidden');

    const capturedFrames = [];

    for (let shot = 1; shot <= 3; shot++) {
        for (let count = 3; count >= 1; count--) {
            countdownBadge.textContent = `Shot ${shot}/3 — ${count}`;
            await waitMs(700);
        }
        countdownBadge.textContent = `Shot ${shot}/3 — SNAP!`;
        capturedFrames.push(capturePhotoZoneFrame(shot));
        await waitMs(350);
    }

    countdownBadge.classList.add('hidden');
    countdownBadge.textContent = '';
    isCapturingPhotos = false;

    const stackedDataUrl = stackPhotosVertically(capturedFrames);
    stylePhotoModalTallPreview();
    stackedPhotoPreview.src = stackedDataUrl;
    downloadPhotoBtn.href = stackedDataUrl;
    photoModal.classList.remove('hidden');

    syncContextualUI();
}

try {
    if (window.supabase) {
        const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
        channel = supabaseClient.channel('sidescroll-room-ab');

        channel
            .on('broadcast', { event: 'move_character' }, ({ payload }) => {
                const target = characters[payload.role];
                if (!target) return;

                if (coupleKissState && Math.abs(target.x - payload.x) > 0.5) {
                    characters[payload.role].x = payload.x;
                    clampToWalls(characters[payload.role]);
                    endCoupleKissAndUnhide();
                } else {
                    target.x = payload.x;
                    clampToWalls(target);
                }

                if (payload.outfit && OUTFIT_SLUGS[payload.outfit]) {
                    target.outfit = payload.outfit;
                }

                if (payload.hidden !== undefined) {
                    target.hidden = payload.hidden;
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

                if (payload.outfit && OUTFIT_SLUGS[payload.outfit]) {
                    target.outfit = payload.outfit;
                }
                target.selfEmote = action;

                if (action === 'Formal' || action === 'Casual' || action === 'Home') {
                    target.outfit = action;
                    applyCharacterSprite(payload.role, { outfit: action, pose: 'stand' });
                } else if (action === 'Kiss') {
                    applyCharacterSprite(payload.role, { outfit: target.outfit, pose: 'kiss' });
                } else if (action === 'Tongue out') {
                    applyCharacterSprite(payload.role, { outfit: target.outfit, pose: 'tongue' });
                } else {
                    applyCharacterSprite(payload.role, { outfit: target.outfit, pose: 'stand' });
                }
            })
            .on('broadcast', { event: 'action_request' }, ({ payload }) => {
                if (!myRole || payload.to !== myRole) return;
                if (payload.action === 'hug') return;
                pendingRequest = payload;
                const actionLabel = ROLE_TITLES[payload.from] || payload.from;
                requestMessage.textContent = `${actionLabel} wants to ${payload.action} you. Accept?`;
                requestModal.classList.remove('hidden');
            })
            .on('broadcast', { event: 'action_response' }, ({ payload }) => {
                if (!myRole || payload.to !== myRole) return;
                const senderLabel = ROLE_TITLES[payload.from] || payload.from;
                if (payload.accepted) {
                    if (payload.action === 'kiss') {
                        startCoupleKiss(myRole, characters[myRole].outfit);
                    } else if (payload.action === 'hold') {
                        startSynchronizedHold();
                    } else {
                        activeAction = payload.action;
                        updateBanner();
                    }
                } else {
                    interactionBanner.textContent = `[${senderLabel} declined ${payload.action}]`;
                    setTimeout(() => {
                        if (!activeAction && !coupleKissState) interactionBanner.textContent = '';
                    }, 2000);
                }
            })
            .on('broadcast', { event: 'couple_kiss_end' }, ({ payload }) => {
                if (!myRole || payload.from === myRole) return;
                if (typeof payload.xA === 'number') {
                    characters.A.x = payload.xA;
                    clampToWalls(characters.A);
                }
                if (typeof payload.xB === 'number') {
                    characters.B.x = payload.xB;
                    clampToWalls(characters.B);
                }
                if (payload.outfitA) characters.A.outfit = payload.outfitA;
                if (payload.outfitB) characters.B.outfit = payload.outfitB;
                endCoupleKissAndUnhide();
            })
            .on('broadcast', { event: 'hold_input' }, ({ payload }) => {
                if (!myRole || activeAction !== 'hold') return;
                if (!holdSyncState) {
                    holdSyncState = { leftA: false, leftB: false, rightA: false, rightB: false };
                }
                if (payload.role === 'A') {
                    holdSyncState.leftA = Boolean(payload.left);
                    holdSyncState.rightA = Boolean(payload.right);
                } else if (payload.role === 'B') {
                    holdSyncState.leftB = Boolean(payload.left);
                    holdSyncState.rightB = Boolean(payload.right);
                }
                updateBanner();
            })
            .on('broadcast', { event: 'hold_step' }, ({ payload }) => {
                if (!myRole || payload.from === myRole || activeAction !== 'hold') return;
                if (typeof payload.xA === 'number') {
                    characters.A.x = payload.xA;
                    clampToWalls(characters.A);
                }
                if (typeof payload.xB === 'number') {
                    characters.B.x = payload.xB;
                    clampToWalls(characters.B);
                }
                syncContextualUI();
            })
            .on('broadcast', { event: 'hold_stop' }, ({ payload }) => {
                if (!myRole || payload.from === myRole) return;
                if (typeof payload.xA === 'number') {
                    characters.A.x = payload.xA;
                    clampToWalls(characters.A);
                }
                if (typeof payload.xB === 'number') {
                    characters.B.x = payload.xB;
                    clampToWalls(characters.B);
                }
                if (payload.outfitA) characters.A.outfit = payload.outfitA;
                if (payload.outfitB) characters.B.outfit = payload.outfitB;
                stopSynchronizedHold(false);
            })
            .on('broadcast', { event: 'action_release' }, ({ payload }) => {
                if (!myRole || payload.from === myRole) return;
                if (activeAction === 'hold') return;
                if (coupleKissState) {
                    endCoupleKissAndUnhide();
                    return;
                }
                activeAction = null;
                restoreStandingSprites();
                updateBanner();
            })
            .subscribe((status) => {
                statusText.textContent = '(' + status + ')';
            });
    } else {
        statusText.textContent = '(Supabase script failed to load)';
    }
} catch (err) {
    statusText.textContent = '(Offline mode)';
}

function startGame(role) {
    myRole = role;
    localStorage.setItem('playerRole', role);
    sessionStorage.setItem('playerRole', role);
    roleDisplay.textContent = 'Playing as: ' + (ROLE_TITLES[role] || role);
    if (passwordModal) passwordModal.classList.add('hidden');
    startScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    syncStopHoldButton();
    requestAnimationFrame(() => {
        resizeCanvasToDeviceHeight();
        syncContextualUI();
        broadcastMove();
    });
}

function logoutGame() {
    if (activeAction === 'hold') {
        stopSynchronizedHold(true);
    } else if (coupleKissState) {
        endCoupleKissAndUnhide(myRole);
    } else {
        releaseActiveAction();
    }
    hideAllMenus();
    keys.left = false;
    keys.right = false;
    myRole = null;
    syncStopHoldButton();
    localStorage.removeItem('playerRole');
    sessionStorage.removeItem('playerRole');
    sessionStorage.removeItem('entrySide');
    roleDisplay.textContent = 'Playing as: ';
    zoneDisplay.textContent = '';
    interactionBanner.textContent = '';
    gameScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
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

selectABtn.addEventListener('click', () => startGame('A'));
selectBBtn.addEventListener('click', () => openPartyPasswordPrompt());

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

if (stopHoldBtn) {
    stopHoldBtn.addEventListener('click', () => {
        stopSynchronizedHold(true);
    });
}

clickBtn.addEventListener('click', () => {
    handleClickAction();
});

if (selfMenu) {
    selfMenu.addEventListener('click', (e) => {
        const btn = e.target.closest('.self-action-btn');
        if (!btn) return;
        const chosenAction = btn.dataset.action || btn.textContent;
        selfMenu.classList.add('hidden');
        onSelfActionSelected(chosenAction);
    });
}

takePhotoBtn.addEventListener('click', () => {
    runThreePhotoSequence();
});

closePhotoModalBtn.addEventListener('click', () => {
    photoModal.classList.add('hidden');
});

function sendTargetRequest(actionType) {
    if (actionType === 'hug') return;
    if (!myRole || !isTargetInReach()) return;
    actionMenu.classList.add('hidden');
    sendEvent('action_request', {
        from: myRole,
        to: getOtherRole(myRole),
        action: actionType
    });
}

if (hugOptionBtn) {
    hugOptionBtn.addEventListener('click', (e) => {
        e.preventDefault();
        hugOptionBtn.classList.add('hidden');
        hugOptionBtn.style.display = 'none';
    });
}
holdOptionBtn.addEventListener('click', () => sendTargetRequest('hold'));
kissOptionBtn.addEventListener('click', () => sendTargetRequest('kiss'));

acceptRequestBtn.addEventListener('click', () => {
    if (!pendingRequest) return;
    const req = pendingRequest;
    pendingRequest = null;
    requestModal.classList.add('hidden');

    if (req.action === 'kiss') {
        startCoupleKiss(req.from, characters[myRole].outfit);
    } else if (req.action === 'hold') {
        startSynchronizedHold();
    } else {
        activeAction = req.action;
        updateBanner();
    }

    sendEvent('action_response', {
        from: myRole,
        to: req.from,
        action: req.action,
        accepted: true
    });
});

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

canvas.addEventListener('click', (e) => {
    if (!myRole) return;
    const rect = canvas.getBoundingClientRect();
    const viewWidth = Math.min(WORLD_WIDTH, 1440);
    const scaleX = viewWidth / rect.width;
    const scaleY = worldHeight / rect.height;
    const worldClickX = (e.clientX - rect.left) * scaleX + cameraX;
    const worldClickY = (e.clientY - rect.top) * scaleY;

    if (coupleKissState) {
        if (
            worldClickX >= coupleKissSprite.x &&
            worldClickX <= coupleKissSprite.x + coupleKissSprite.width &&
            worldClickY >= coupleKissSprite.y &&
            worldClickY <= coupleKissSprite.y + coupleKissSprite.height
        ) {
            hideAllMenus();
            selfMenu.classList.remove('hidden');
        }
        return;
    }

    if (isTargetInReach()) {
        const target = characters[getOtherRole(myRole)];
        if (
            !target.hidden &&
            worldClickX >= target.x &&
            worldClickX <= target.x + target.width &&
            worldClickY >= target.y &&
            worldClickY <= target.y + target.height
        ) {
            hideAllMenus();
            actionMenu.classList.remove('hidden');
            return;
        }
    }

    const me = characters[myRole];
    if (
        !me.hidden &&
        worldClickX >= me.x &&
        worldClickX <= me.x + me.width &&
        worldClickY >= me.y &&
        worldClickY <= me.y + me.height
    ) {
        hideAllMenus();
        selfMenu.classList.remove('hidden');
        return;
    }

    if (
        isNearDoor() &&
        worldClickX >= doorRect.x &&
        worldClickX <= doorRect.x + doorRect.width &&
        worldClickY >= doorRect.y &&
        worldClickY <= doorRect.y + doorRect.height
    ) {
        hideAllMenus();
        zoneMenu.classList.remove('hidden');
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
let lastSentHoldKeySignature = '';

function broadcastHoldInputIfChanged() {
    if (!myRole || activeAction !== 'hold') return;
    if (!holdSyncState) {
        holdSyncState = { leftA: false, leftB: false, rightA: false, rightB: false };
    }
    if (myRole === 'A') {
        holdSyncState.leftA = keys.left;
        holdSyncState.rightA = keys.right;
    } else if (myRole === 'B') {
        holdSyncState.leftB = keys.left;
        holdSyncState.rightB = keys.right;
    }

    const sig = `${keys.left}:${keys.right}`;
    if (sig !== lastSentHoldKeySignature) {
        lastSentHoldKeySignature = sig;
        sendEvent('hold_input', {
            role: myRole,
            left: keys.left,
            right: keys.right
        });
        updateBanner();
    }
}

window.addEventListener('keydown', (e) => {
    if (!myRole) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keys.left = true;
        broadcastHoldInputIfChanged();
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keys.right = true;
        broadcastHoldInputIfChanged();
    }
});

window.addEventListener('keyup', (e) => {
    if (!myRole) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keys.left = false;
        broadcastHoldInputIfChanged();
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keys.right = false;
        broadcastHoldInputIfChanged();
    }
});

const bindButton = (btn, dir) => {
    btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        keys[dir] = true;
        broadcastHoldInputIfChanged();
    });
    btn.addEventListener('pointerup', (e) => {
        e.preventDefault();
        keys[dir] = false;
        broadcastHoldInputIfChanged();
    });
    btn.addEventListener('pointerleave', () => {
        keys[dir] = false;
        broadcastHoldInputIfChanged();
    });
    btn.addEventListener('pointercancel', () => {
        keys[dir] = false;
        broadcastHoldInputIfChanged();
    });
};

bindButton(leftBtn, 'left');
bindButton(rightBtn, 'right');

function update() {
    if (!myRole) return;

    const activeChar = characters[myRole];
    let moved = false;

    if (activeAction === 'hold') {
        if (!holdSyncState) {
            holdSyncState = { leftA: false, leftB: false, rightA: false, rightB: false };
        }
        if (myRole === 'A') {
            holdSyncState.leftA = keys.left;
            holdSyncState.rightA = keys.right;
        } else if (myRole === 'B') {
            holdSyncState.leftB = keys.left;
            holdSyncState.rightB = keys.right;
        }

        const bothLeft = holdSyncState.leftA && holdSyncState.leftB;
        const bothRight = holdSyncState.rightA && holdSyncState.rightB;
        const stepSpeed = Math.min(characters.A.speed, characters.B.speed);
        const totalPairWidth = characters.A.width + characters.B.width;

        if (bothLeft && !bothRight) {
            const minStartX = WALL_LEFT;
            const currentStartX = Math.min(characters.A.x, characters.B.x);
            const nextStartX = Math.max(minStartX, currentStartX - stepSpeed);
            if (nextStartX !== currentStartX) {
                characters.A.x = nextStartX;
                characters.B.x = nextStartX + characters.A.width;
                clampToWalls(characters.A);
                clampToWalls(characters.B);
                moved = true;
            }
        } else if (bothRight && !bothLeft) {
            const maxStartX = WALL_RIGHT - totalPairWidth;
            const currentStartX = Math.min(characters.A.x, characters.B.x);
            const nextStartX = Math.min(maxStartX, currentStartX + stepSpeed);
            if (nextStartX !== currentStartX) {
                characters.A.x = nextStartX;
                characters.B.x = nextStartX + characters.A.width;
                clampToWalls(characters.A);
                clampToWalls(characters.B);
                moved = true;
            }
        }

        if (moved) {
            syncContextualUI();
            sendEvent('hold_step', {
                from: myRole,
                xA: characters.A.x,
                xB: characters.B.x
            });
        }

        const viewWidth = Math.min(WORLD_WIDTH, 1440);
        cameraX = activeChar.x - viewWidth / 2 + activeChar.width / 2;
        cameraX = Math.max(0, Math.min(WORLD_WIDTH - viewWidth, cameraX));
        return;
    }

    if (keys.left || keys.right) {
        if (coupleKissState) {
            if (keys.left) {
                activeChar.x -= activeChar.speed;
                moved = true;
            }
            if (keys.right) {
                activeChar.x += activeChar.speed;
                moved = true;
            }
            clampToWalls(activeChar);
            endCoupleKissAndUnhide(myRole);
        } else {
            if (activeAction) {
                releaseActiveAction();
            }
            hideAllMenus();

            if (keys.left) {
                activeChar.x -= activeChar.speed;
                moved = true;
            }
            if (keys.right) {
                activeChar.x += activeChar.speed;
                moved = true;
            }
            clampToWalls(activeChar);
        }
    }

    if (moved) {
        syncContextualUI();
        broadcastMove();
    }

    const viewWidth = Math.min(WORLD_WIDTH, 1440);
    cameraX = activeChar.x - viewWidth / 2 + activeChar.width / 2;
    cameraX = Math.max(0, Math.min(WORLD_WIDTH - viewWidth, cameraX));
}

function drawCharacter(charObj, isClickableTarget) {
    if (charObj.hidden) return;
    const screenX = charObj.x - cameraX;

    if (charObj.image && charObj.image.complete && charObj.image.naturalWidth > 0) {
        ctx.drawImage(charObj.image, screenX, charObj.y, charObj.width, charObj.height);
    } else {
        ctx.fillStyle = charObj.color;
        ctx.fillRect(screenX, charObj.y, charObj.width, charObj.height);
    }

    if (isClickableTarget && !isExportingPhotoFrame) {
        ctx.strokeStyle = '#ff0000';
        ctx.lineWidth = 5;
        ctx.strokeRect(screenX - 3, charObj.y - 3, charObj.width + 6, charObj.height + 6);
    }

    const statusParts = [];
    if (charObj.selfEmote) statusParts.push(charObj.selfEmote);
    if (activeAction) statusParts.push(activeAction.toUpperCase());

    if (statusParts.length > 0) {
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(statusParts.join(' • '), screenX + charObj.width / 2, charObj.y - 10);
    }
}

function drawCoupleKissSprite() {
    if (!coupleKissState) return;
    coupleKissSprite.y = floorY - coupleKissSprite.height;
    const screenX = coupleKissSprite.x - cameraX;

    if (
        coupleKissSprite.image &&
        coupleKissSprite.image.complete &&
        coupleKissSprite.image.naturalWidth > 0
    ) {
        ctx.drawImage(
            coupleKissSprite.image,
            screenX,
            coupleKissSprite.y,
            coupleKissSprite.width,
            coupleKissSprite.height
        );
    } else {
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('KISS', screenX + coupleKissSprite.width / 2, coupleKissSprite.y + coupleKissSprite.height / 2);
    }

    ctx.fillStyle = '#000000';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
        `KISS (${coupleKissState.outfit})`,
        screenX + coupleKissSprite.width / 2,
        coupleKissSprite.y - 10
    );
}

function drawPhotoFrameRectangle(viewWidth) {
    if (isExportingPhotoFrame) return;
    const frameRect = getPhotoFrameRect();
    const sx = frameRect.x - cameraX;
    if (sx + frameRect.width < 0 || sx > viewWidth) return;

    ctx.save();
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 3;
    ctx.strokeRect(sx, frameRect.y, frameRect.width, frameRect.height);
    ctx.restore();
}

function drawDoorRectangle(viewWidth) {
    doorRect.y = floorY - doorRect.height;
    const rectScreenX = doorRect.x - cameraX;
    if (rectScreenX + doorRect.width < 0 || rectScreenX > viewWidth) return;

    const nearDoor = isNearDoor();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rectScreenX, doorRect.y, doorRect.width, doorRect.height);

    ctx.strokeStyle = nearDoor ? '#ff0000' : '#000000';
    ctx.lineWidth = nearDoor ? 4 : 2;
    ctx.strokeRect(rectScreenX, doorRect.y, doorRect.width, doorRect.height);

    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(rectScreenX + doorRect.width - 12, doorRect.y + doorRect.height / 2, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    const label = selectedDestination ? selectedDestination : '0-1980';
    ctx.fillText(label, rectScreenX + doorRect.width / 2, doorRect.y - 8);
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
    const scaleX = canvas.width / viewWidth;

    ctx.save();
    ctx.scale(scaleX, 1);
if (bgLoaded) {
    ctx.drawImage(bgImage, -cameraX, 0, WORLD_WIDTH, worldHeight);
}

if (awardLoaded && awardImg.naturalWidth > 0) {
    const awardW = 2200;
    const awardH = (awardImg.naturalHeight / awardImg.naturalWidth) * awardW;
    const awardX = 1100;
    const awardY = 20;
    ctx.drawImage(awardImg, awardX - cameraX, awardY, awardW, awardH);
}

if (pbLoaded && pbImg.naturalWidth > 0) {
    const pbW = 500;
    const pbH = (pbImg.naturalHeight / pbImg.naturalWidth) * pbW;
    const pbX = 3215;
    const pbY = 15;
    ctx.drawImage(pbImg, pbX - cameraX, pbY, pbW, pbH);
}

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 8;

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
    drawDoorRectangle(viewWidth);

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

    drawCharacter(characters.A, otherRole === 'A' && nearOther);
    drawCharacter(characters.B, otherRole === 'B' && nearOther);
    drawCoupleKissSprite();

    drawPhotoFrameRectangle(viewWidth);

    ctx.restore();
}

const savedRole = sessionStorage.getItem('playerRole') || localStorage.getItem('playerRole');
const savedEntry = sessionStorage.getItem('entrySide');
if (savedEntry) sessionStorage.removeItem('entrySide');

if (savedRole === 'A' || savedRole === 'B') {
    if (savedEntry === 'from-school') {
        characters[savedRole].x = doorRect.x + doorRect.width + 24;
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