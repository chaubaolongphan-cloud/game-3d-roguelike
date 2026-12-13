(() => {
    const story = new StoryProgress();
    const [chapterTitle, chapterIntro, chapterObjective] = story.currentChapter;
    const themes = [
        [0x03040a, 0x24232a, 0x08090e, 0xa63b32], [0x071018, 0x26333a, 0x0a1114, 0x568c91],
        [0x081014, 0x293638, 0x0b1517, 0x6a9992], [0x100b12, 0x382b35, 0x100c12, 0x98717d],
        [0x100907, 0x3b2d25, 0x100c09, 0xc16c36], [0x080b13, 0x292e3a, 0x0b0d14, 0x7281a4],
        [0x10070b, 0x3a2729, 0x10090c, 0xb54b43], [0x070c12, 0x24323b, 0x090e13, 0x4f94a5],
        [0x0d0808, 0x39302b, 0x110c09, 0xc09a54], [0x090810, 0x292438, 0x0b0912, 0x8074b0],
        [0x10080a, 0x382528, 0x10090b, 0xb34050], [0x050608, 0x292929, 0x08090a, 0xe1c17a]
    ];
    const theme = themes[story.chapter - 1];
    document.getElementById('chapter-label').textContent = `CHƯƠNG ${story.chapter} / 12`;
    document.getElementById('story-title').textContent = chapterTitle;
    document.getElementById('story-intro').textContent = chapterIntro;
    document.getElementById('story-objective').textContent = chapterObjective;
    const blocker = document.getElementById('blocker');
    const instructions = document.getElementById('instructions');
    const errorText = document.getElementById('startup-error');

    function showStartupError(message) {
        errorText.textContent = message;
        errorText.hidden = false;
    }

    if (!window.THREE) {
        showStartupError('Không tải được thư viện đồ họa Three.js. Hãy kiểm tra kết nối mạng rồi tải lại trang.');
        return;
    }

    try {
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(theme[0]);
        scene.fog = new THREE.FogExp2(theme[0], 0.042);

        const camera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.1, 90);
        const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.shadowMap.enabled = false;
        document.body.appendChild(renderer.domElement);

        const mazeSize = 17 + 2 * Math.floor((story.chapter - 1) / 2);
        const wallSize = 3;
        const generator = new MazeGenerator(mazeSize, story.chapter * 7919);
        const mazeGrid = generator.generate();
        const secretCell = { x: mazeSize - 2, z: 0 };
        const secretX = secretCell.x * wallSize + wallSize / 2;
        const secretRoomZ = -3;

        // Rows beyond the north edge form a small walkable room after the false wall opens.
        mazeGrid[-1] = Array(mazeSize).fill(1);
        mazeGrid[-2] = Array(mazeSize).fill(1);
        for (const x of [mazeSize - 3, mazeSize - 2, mazeSize - 1]) {
            mazeGrid[-1][x] = 0;
            mazeGrid[-2][x] = 0;
        }

        const wallGeometry = new THREE.BoxGeometry(wallSize, 3.4, wallSize);
        const wallMaterial = new THREE.MeshPhongMaterial({ color: theme[1], shininess: 4 });
        const wallMeshes = [];
        let falseWall = null;
        const falseWallDetails = [];

        for (let z = 0; z < mazeSize; z++) {
            for (let x = 0; x < mazeSize; x++) {
                if (mazeGrid[z][x] !== 1) continue;
                const wall = new THREE.Mesh(wallGeometry, wallMaterial);
                wall.position.set(x * wallSize + wallSize / 2, 1.7, z * wallSize + wallSize / 2);
                scene.add(wall);
                wallMeshes.push(wall);
                if (x === secretCell.x && z === secretCell.z) {
                    falseWall = wall;
                    const seamMaterial = new THREE.MeshBasicMaterial({ color: 0x38262a });
                    for (const offset of [-0.92, 0.92]) {
                        const seam = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.35, 0.045), seamMaterial);
                        seam.position.set(secretX + offset, 1.7, wall.position.z + wallSize / 2 + 0.025);
                        scene.add(seam);
                        falseWallDetails.push(seam);
                    }
                    const scratch = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.045), seamMaterial);
                    scratch.position.set(secretX, 2.65, wall.position.z + wallSize / 2 + 0.025);
                    scene.add(scratch);
                    falseWallDetails.push(scratch);
                }
            }
        }

        const floorMaterial = new THREE.MeshPhongMaterial({ color: theme[2], shininess: 2 });
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(mazeSize * wallSize, mazeSize * wallSize), floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(mazeSize * wallSize / 2, 0, mazeSize * wallSize / 2);
        scene.add(floor);
        const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(mazeSize * wallSize, mazeSize * wallSize), new THREE.MeshBasicMaterial({ color: 0x05060a }));
        ceiling.rotation.x = Math.PI / 2;
        ceiling.position.set(mazeSize * wallSize / 2, 3.38, mazeSize * wallSize / 2);
        scene.add(ceiling);

        // A forgotten room sits just outside the maze boundary.
        const secretFloor = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshPhongMaterial({ color: 0x171211, shininess: 1 }));
        secretFloor.rotation.x = -Math.PI / 2;
        secretFloor.position.set(secretX, 0.015, secretRoomZ);
        scene.add(secretFloor);
        const secretWallMaterial = new THREE.MeshPhongMaterial({ color: 0x302624, shininess: 2 });
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(9, 3.4, 0.25), secretWallMaterial);
        backWall.position.set(secretX, 1.7, -6.1);
        scene.add(backWall);
        wallMeshes.push(backWall);
        for (const side of [-1, 1]) {
            const roomSide = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.4, 6), secretWallMaterial);
            roomSide.position.set(secretX + side * 4.5, 1.7, secretRoomZ);
            scene.add(roomSide);
            wallMeshes.push(roomSide);
        }
        const secretCeiling = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshBasicMaterial({ color: 0x090707 }));
        secretCeiling.rotation.x = Math.PI / 2;
        secretCeiling.position.set(secretX, 3.38, secretRoomZ);
        scene.add(secretCeiling);

        // A faded cloth flag, drawn locally so the room needs no extra image download.
        const flagCanvas = document.createElement('canvas');
        flagCanvas.width = 512;
        flagCanvas.height = 320;
        const flagContext = flagCanvas.getContext('2d');
        flagContext.fillStyle = '#9d5146';
        flagContext.fillRect(0, 0, 512, 320);
        let noiseSeed = 781;
        const random = () => {
            noiseSeed = (noiseSeed * 16807) % 2147483647;
            return (noiseSeed - 1) / 2147483646;
        };
        for (let i = 0; i < 190; i++) {
            flagContext.fillStyle = random() > 0.5 ? 'rgba(42,25,22,0.07)' : 'rgba(229,190,143,0.06)';
            flagContext.fillRect(random() * 512, random() * 320, 6 + random() * 46, 1 + random() * 3);
        }
        for (let i = 0; i < 24; i++) {
            flagContext.fillStyle = 'rgba(43,29,24,0.07)';
            flagContext.beginPath();
            flagContext.ellipse(random() * 512, random() * 320, 8 + random() * 22, 4 + random() * 12, random(), 0, Math.PI * 2);
            flagContext.fill();
        }
        flagContext.beginPath();
        for (let i = 0; i < 10; i++) {
            const angle = -Math.PI / 2 + i * Math.PI / 5;
            const radius = i % 2 === 0 ? 66 : 28;
            const x = 256 + Math.cos(angle) * radius;
            const y = 160 + Math.sin(angle) * radius;
            if (i === 0) flagContext.moveTo(x, y); else flagContext.lineTo(x, y);
        }
        flagContext.closePath();
        flagContext.fillStyle = '#c8ae62';
        flagContext.fill();
        const flagTexture = new THREE.CanvasTexture(flagCanvas);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 1.65), new THREE.MeshBasicMaterial({ map: flagTexture, side: THREE.DoubleSide }));
        flag.position.set(secretX, 2.25, -5.95);
        scene.add(flag);
        const flagRod = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.07, 0.07), new THREE.MeshPhongMaterial({ color: 0x44352a }));
        flagRod.position.set(secretX, 3.12, -5.9);
        scene.add(flagRod);
        const shrineLight = new THREE.PointLight(0x9b6345, 0.65, 7);
        shrineLight.position.set(secretX, 2.4, -4.8);
        scene.add(shrineLight);

        scene.add(new THREE.HemisphereLight(0x303344, 0x08070a, 0.24));
        const mazeSizeWorld = mazeSize * wallSize;
        const exitCell = { x: mazeSize - 2, z: mazeSize - 2 };
        const exitMesh = new THREE.Group();
        const portal = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 8, 24), new THREE.MeshBasicMaterial({ color: theme[3] }));
        portal.position.y = 1.4;
        exitMesh.add(portal);
        const beacon = new THREE.PointLight(theme[3], 1.1, 6);
        beacon.position.y = 1.5;
        exitMesh.add(beacon);
        exitMesh.position.set(exitCell.x * wallSize + wallSize / 2, 0, exitCell.z * wallSize + wallSize / 2);
        scene.add(exitMesh);

        const controller = new PlayerController(camera, renderer.domElement);
        scene.add(controller.getObject());
        const spawnPosition = new THREE.Vector3(wallSize * 1.5, 0.8, wallSize * 1.5);
        const torch = new THREE.SpotLight(0xc8d4e8, 4.6, 22, Math.PI / 5, 0.7, 1.4);
        torch.position.set(0, 0, 0);
        torch.target.position.set(0, 0, -1);
        camera.add(torch);
        camera.add(torch.target);
        const playerLight = new THREE.PointLight(0x78849c, 0.45, 6);
        scene.add(playerLight);
        const weaponRig = new THREE.Group();
        weaponRig.position.set(0.38, -0.34, -0.62);
        camera.add(weaponRig);
        let sixBarrelMode = false;
        const weaponToggle = document.getElementById('weapon-toggle');
        const weaponLabel = document.getElementById('weapon-label');
        const weaponIcon = weaponToggle.querySelector('.weapon-icon');
        const weaponMetal = new THREE.MeshPhongMaterial({ color: 0x514a43, shininess: 35 });
        const weaponGrip = new THREE.MeshPhongMaterial({ color: 0x292326, shininess: 4 });
        function buildWeapon() {
            while (weaponRig.children.length) weaponRig.remove(weaponRig.children[0]);
            const body = new THREE.Mesh(new THREE.BoxGeometry(sixBarrelMode ? 0.34 : 0.2, 0.15, 0.32), weaponMetal);
            weaponRig.add(body);
            const grip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.27, 0.14), weaponGrip);
            grip.position.set(0, -0.17, 0.07);
            grip.rotation.x = -0.2;
            weaponRig.add(grip);
            const count = sixBarrelMode ? 6 : 1;
            for (let i = 0; i < count; i++) {
                const x = sixBarrelMode ? ((i % 3) - 1) * 0.105 : 0;
                const y = sixBarrelMode ? (Math.floor(i / 3) - 0.5) * 0.09 : 0.015;
                const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 10), weaponMetal);
                barrel.rotation.x = Math.PI / 2;
                barrel.position.set(x, y, -0.31);
                weaponRig.add(barrel);
            }
            const muzzle = new THREE.Mesh(new THREE.BoxGeometry(sixBarrelMode ? 0.36 : 0.1, 0.07, 0.07), weaponGrip);
            muzzle.position.set(0, 0, -0.53);
            weaponRig.add(muzzle);
        }
        buildWeapon();
        function toggleWeapon() {
            sixBarrelMode = !sixBarrelMode;
            ammo = sixBarrelMode ? 30 : 10;
            weaponToggle.setAttribute('aria-pressed', String(sixBarrelMode));
            weaponLabel.textContent = sixBarrelMode ? 'SÚNG 6 NÒNG · BẬT' : 'SÚNG LỤC · TẮT';
            weaponIcon.className = sixBarrelMode ? 'weapon-icon six-icon' : 'weapon-icon pistol-icon';
            weaponIcon.innerHTML = sixBarrelMode ? '<i></i><i></i><i></i><i></i><i></i><i></i>' : '<i></i>';
            buildWeapon();
            updateHud();
        }
        weaponToggle.addEventListener('click', toggleWeapon);

        function makeMonster() {
            const root = new THREE.Group();
            const robe = new THREE.MeshPhongMaterial({ color: 0x211a22, shininess: 3 });
            const skin = new THREE.MeshPhongMaterial({ color: 0xb5a49a, shininess: 12 });
            const bone = new THREE.MeshPhongMaterial({ color: 0x66564f, shininess: 5 });
            const eye = new THREE.MeshBasicMaterial({ color: 0xa63b32 });
            const addPart = (geometry, material, x, y, z, scale) => {
                const part = new THREE.Mesh(geometry, material);
                part.position.set(x, y, z);
                if (scale) part.scale.set(scale[0], scale[1], scale[2]);
                part.userData.enemyRoot = root;
                root.add(part);
                return part;
            };

            addPart(new THREE.ConeGeometry(0.62, 1.55, 12), robe, 0, 0.98, 0);
            addPart(new THREE.SphereGeometry(0.34, 16, 12), skin, 0, 1.88, -0.04, [0.82, 1.18, 0.76]);
            addPart(new THREE.ConeGeometry(0.52, 0.24, 16), robe, 0, 2.23, -0.02);
            addPart(new THREE.CylinderGeometry(0.59, 0.59, 0.035, 20), bone, 0, 2.12, -0.02);
            addPart(new THREE.BoxGeometry(0.29, 0.22, 0.12), bone, 0, 1.57, -0.23);
            addPart(new THREE.BoxGeometry(0.18, 0.045, 0.035), new THREE.MeshBasicMaterial({ color: 0x090608 }), 0, 1.64, -0.33);
            addPart(new THREE.SphereGeometry(0.045, 10, 8), eye, -0.14, 1.98, -0.28);
            addPart(new THREE.SphereGeometry(0.045, 10, 8), eye, 0.14, 1.98, -0.28);

            for (const side of [-1, 1]) {
                const arm = addPart(new THREE.CylinderGeometry(0.12, 0.18, 1.32, 6), robe, side * 0.48, 0.92, -0.02);
                arm.rotation.z = side * -0.13;
                addPart(new THREE.SphereGeometry(0.17, 7, 6), skin, side * 0.55, 0.22, -0.08, [0.78, 1.2, 0.72]);
                const leg = addPart(new THREE.CylinderGeometry(0.11, 0.14, 0.68, 6), robe, side * 0.2, 0.27, 0.04);
                leg.rotation.z = side * 0.08;
                for (let claw = -1; claw <= 1; claw++) {
                    const talon = addPart(new THREE.ConeGeometry(0.045, 0.27, 4), bone, side * 0.55 + claw * 0.09, 0.02, -0.16);
                    talon.rotation.x = Math.PI;
                }
            }
            return root;
        }

        const enemies = [];
        const occupied = new Set([`1,1`, `${exitCell.x},${exitCell.z}`, `${secretCell.x},1`]);
        const openCells = [];
        for (let z = 1; z < mazeSize - 1; z++) {
            for (let x = 1; x < mazeSize - 1; x++) {
                if (mazeGrid[z][x] === 0 && !occupied.has(`${x},${z}`) && Math.abs(x - 1) + Math.abs(z - 1) > 4) openCells.push({ x, z });
            }
        }
        for (let i = openCells.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [openCells[i], openCells[j]] = [openCells[j], openCells[i]];
        }

        const lockers = [];
        const lockerObstacles = [];
        const directions = [[0, -1], [0, 1], [-1, 0], [1, 0]];
        const lockerCells = openCells.filter((cell) => directions.some(([dx, dz]) => mazeGrid[cell.z + dz]?.[cell.x + dx] === 0));
        for (const cell of lockerCells.slice(0, 3)) {
            const x = cell.x * wallSize + wallSize / 2;
            const z = cell.z * wallSize + wallSize / 2;
            const exits = directions.filter(([dx, dz]) => mazeGrid[cell.z + dz]?.[cell.x + dx] === 0);
            const [frontX, frontZ] = exits[Math.floor(Math.random() * exits.length)];
            const cabinet = new THREE.Group();
            const metal = new THREE.MeshPhongMaterial({ color: 0x292326, shininess: 7 });
            const doorMaterial = new THREE.MeshPhongMaterial({ color: 0x403136, shininess: 4 });
            const body = new THREE.Mesh(new THREE.BoxGeometry(1.28, 2.55, 0.9), metal);
            body.position.y = 1.28;
            cabinet.add(body);
            const door = new THREE.Mesh(new THREE.BoxGeometry(1.13, 2.38, 0.09), doorMaterial);
            door.position.set(0, 1.28, -0.48);
            cabinet.add(door);
            for (let vent = 0; vent < 4; vent++) {
                const slot = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.035, 0.025), new THREE.MeshBasicMaterial({ color: 0x100d10 }));
                slot.position.set(0, 1.8 + vent * 0.11, -0.535);
                cabinet.add(slot);
            }
            const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.32, 0.07), new THREE.MeshPhongMaterial({ color: 0x857263 }));
            handle.position.set(0.43, 1.25, -0.55);
            cabinet.add(handle);
            cabinet.position.set(x, 0, z);
            cabinet.rotation.y = Math.atan2(-frontX, -frontZ);
            scene.add(cabinet);
            const halfX = frontZ === 0 ? 0.5 : 0.69;
            const halfZ = frontX === 0 ? 0.5 : 0.69;
            lockerObstacles.push({ x, z, halfX, halfZ });
            lockers.push({ x, z, frontX, frontZ, halfX, halfZ });
        }

        const lamps = [];
        const lampCells = openCells.filter((cell) => directions.some(([dx, dz]) => mazeGrid[cell.z + dz]?.[cell.x + dx] === 1));
        for (const cell of lampCells.slice(1, 8)) {
            const [wallX, wallZ] = directions.find(([dx, dz]) => mazeGrid[cell.z + dz]?.[cell.x + dx] === 1);
            const x = cell.x * wallSize + wallSize / 2 + wallX * 1.24;
            const z = cell.z * wallSize + wallSize / 2 + wallZ * 1.24;
            const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.16), new THREE.MeshPhongMaterial({ color: 0x332c2b }));
            fixture.position.set(x, 2.75, z);
            scene.add(fixture);
            const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0x521d1d }));
            bulb.position.set(x - wallX * 0.12, 2.68, z - wallZ * 0.12);
            scene.add(bulb);
            const light = new THREE.PointLight(0x9e2424, 0, 6);
            light.position.set(x - wallX * 0.2, 2.55, z - wallZ * 0.2);
            scene.add(light);
            lamps.push({ x, z, phase: Math.random() * 8, light, bulb });
        }

        const enemyCells = openCells.filter((cell) => !lockers.some((locker) =>
            Math.floor(locker.x / wallSize) === cell.x && Math.floor(locker.z / wallSize) === cell.z
        ));
        const enemyCount = Math.min(7, 4 + Math.floor((story.chapter - 1) / 3));
        for (const cell of enemyCells.slice(0, enemyCount)) {
            const mesh = makeMonster();
            mesh.position.set(cell.x * wallSize + wallSize / 2, 0, cell.z * wallSize + wallSize / 2);
            scene.add(mesh);
            enemies.push({ mesh, waypoint: null, repath: Math.random() * 0.5, phase: Math.random() * Math.PI * 2 });
        }

        let ammo = 10;
        let health = 3;
        let invulnerable = 0;
        let shotCooldown = 0;
        let secretOpen = false;
        let secretVisited = false;
        let wallBreaking = false;
        let shrineTrapTriggered = false;
        let hiddenInLocker = false;
        let activeLocker = null;
        let ended = false;
        let audioContext = null;
        const status = document.getElementById('status-message');
        const lockerOverlay = document.getElementById('locker-overlay');
        const damageOverlay = document.getElementById('damage-overlay');
        const jumpscare = document.getElementById('jumpscare');
        const ammoText = document.getElementById('ammo-txt');
        const healthText = document.getElementById('health-txt');
        const mazeText = document.getElementById('maze-txt');
        document.getElementById('chapter-txt').textContent = `CHƯƠNG ${story.chapter} / 12`;
        const updateHud = () => {
            ammoText.textContent = `ĐẠN: ${ammo} / ${sixBarrelMode ? 30 : 10}`;
            healthText.textContent = `MẠNG: ${'♥'.repeat(health)}${'♡'.repeat(3 - health)}`;
            mazeText.textContent = `QUÁI CÒN: ${enemies.length}`;
        };
        updateHud();

        function openSecretRoom() {
            if (secretOpen || wallBreaking || controller.getObject().position.distanceTo(falseWall.position) > 3.2) return;
            wallBreaking = true;
            triggerJumpscare();
            status.textContent = 'Bức tường nứt toác! Có thứ gì đó vừa lao vụt qua…';
            falseWall.userData.breakStart = performance.now();
            return;
        }

        function finishWallBreak() {
            if (!wallBreaking || performance.now() - falseWall.userData.breakStart < 520) return;
            wallBreaking = false;
            secretOpen = true;
            story.record('hiddenDoor');
            mazeGrid[secretCell.z][secretCell.x] = 0;
            scene.remove(falseWall);
            for (const detail of falseWallDetails) scene.remove(detail);
            const wallIndex = wallMeshes.indexOf(falseWall);
            if (wallIndex >= 0) wallMeshes.splice(wallIndex, 1);
            status.textContent = 'Bụi bê tông tan dần. Căn phòng phía sau đang chờ bạn.';
        }

        function toggleLocker() {
            const player = controller.getObject().position;
            if (hiddenInLocker && activeLocker) {
                hiddenInLocker = false;
                controller.setFrozen(false);
                lockerOverlay.hidden = true;
                player.set(
                    activeLocker.x + activeLocker.frontX * 1.12,
                    0.8,
                    activeLocker.z + activeLocker.frontZ * 1.12
                );
                activeLocker = null;
                status.textContent = 'Bạn rời khỏi tủ. Hành lang vẫn im lặng…';
                return true;
            }

            let nearest = null;
            let nearestDistance = 2.35;
            for (const locker of lockers) {
                const distance = Math.hypot(player.x - locker.x, player.z - locker.z);
                if (distance < nearestDistance) {
                    nearest = locker;
                    nearestDistance = distance;
                }
            }
            if (!nearest) return false;
            story.record('usedLocker');
            activeLocker = nearest;
            hiddenInLocker = true;
            player.set(nearest.x, 0.8, nearest.z);
            controller.setFrozen(true);
            lockerOverlay.hidden = false;
            status.textContent = 'Nín thở… có tiếng bước chân đang đến gần.';
            return true;
        }

        function flashDamage() {
            damageOverlay.classList.remove('active');
            void damageOverlay.offsetWidth;
            damageOverlay.classList.add('active');
        }

        function triggerJumpscare() {
            jumpscare.classList.remove('active');
            void jumpscare.offsetWidth;
            jumpscare.classList.add('active');
            if (audioContext && audioContext.state === 'running') {
                const oscillator = audioContext.createOscillator();
                const gain = audioContext.createGain();
                const filter = audioContext.createBiquadFilter();
                const now = audioContext.currentTime;
                oscillator.type = 'sawtooth';
                oscillator.frequency.setValueAtTime(138, now);
                oscillator.frequency.exponentialRampToValueAtTime(39, now + 0.28);
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(620, now);
                gain.gain.setValueAtTime(0.0001, now);
                gain.gain.linearRampToValueAtTime(0.075, now + 0.025);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
                oscillator.connect(filter);
                filter.connect(gain);
                gain.connect(audioContext.destination);
                oscillator.start(now);
                oscillator.stop(now + 0.35);
            }
            window.setTimeout(() => jumpscare.classList.remove('active'), 650);
        }

        instructions.addEventListener('click', () => {
            if (ended) return;
            controller.cursorReleasedForUI = false;
            if (!audioContext && window.AudioContext) {
                try { audioContext = new AudioContext(); } catch { audioContext = null; }
            }
            if (audioContext?.state === 'suspended') audioContext.resume();
            if (!document.pointerLockElement) renderer.domElement.requestPointerLock();
        });
        document.addEventListener('pointerlockchange', () => {
            if (ended) return;
            const locked = document.pointerLockElement === renderer.domElement;
            if (locked) controller.cursorReleasedForUI = false;
            blocker.style.display = locked || controller.cursorReleasedForUI ? 'none' : 'flex';
            if (controller.cursorReleasedForUI) status.textContent = 'Game vẫn đang chạy. Bấm vào cảnh game để khóa chuột và xoay nhìn.';
        });
        renderer.domElement.addEventListener('click', () => {
            if (ended || !controller.cursorReleasedForUI) return;
            controller.cursorReleasedForUI = false;
            renderer.domElement.requestPointerLock();
        });
        document.addEventListener('pointerlockerror', () => {
            showStartupError('Trình duyệt không bật được chế độ chuột khóa. Hãy mở game bằng localhost hoặc HTTPS, rồi thử lại.');
            blocker.style.display = 'flex';
        });

        const raycaster = new THREE.Raycaster();
        document.addEventListener('mousedown', (event) => {
            if (event.button !== 0 || ended || document.pointerLockElement !== renderer.domElement || shotCooldown > 0) return;
            const shotCost = sixBarrelMode ? 6 : 1;
            if (ammo < shotCost) {
                status.textContent = 'Hết đạn — nhấn R để nạp đạn';
                return;
            }
            ammo -= shotCost;
            shotCooldown = 0.22;
            raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
            const enemyHit = raycaster.intersectObjects(enemies.map((enemy) => enemy.mesh), true)[0];
            const wallHit = raycaster.intersectObjects(wallMeshes, false)[0];
            let enemyRoot = enemyHit && enemyHit.object;
            while (enemyRoot && !enemyRoot.userData.enemyRoot) enemyRoot = enemyRoot.parent;
            const enemyMesh = enemyRoot && enemyRoot.userData.enemyRoot;
            if (enemyHit && enemyMesh && (!wallHit || enemyHit.distance < wallHit.distance)) {
                scene.remove(enemyMesh);
                const index = enemies.findIndex((enemy) => enemy.mesh === enemyMesh);
                if (index >= 0) enemies.splice(index, 1);
                story.record('hasKills');
                status.textContent = 'Nó đổ xuống trong im lặng. Tiếng bước chân khác vẫn còn…';
            }
            updateHud();
            if (enemies.length === 0) finish(true, true);
        });
        document.addEventListener('keydown', (event) => {
            if (ended || document.pointerLockElement !== renderer.domElement) return;
            if (event.key.toLowerCase() === 'r') {
                ammo = sixBarrelMode ? 30 : 10;
                status.textContent = 'Đã nạp đầy đạn';
                updateHud();
            }
            if (event.key.toLowerCase() === 'v' && !event.repeat) toggleWeapon();
            if (event.key.toLowerCase() === 'e' && !event.repeat) {
                if (!toggleLocker()) openSecretRoom();
            }
        });

        function findWaypoint(enemy, player) {
            const start = { x: Math.floor(enemy.mesh.position.x / wallSize), z: Math.floor(enemy.mesh.position.z / wallSize) };
            const goal = { x: Math.floor(player.x / wallSize), z: Math.floor(player.z / wallSize) };
            if (goal.x < 0 || goal.z < 0 || goal.x >= mazeSize || goal.z >= mazeSize || mazeGrid[goal.z]?.[goal.x] !== 0) return null;
            const queue = [start];
            const parents = new Map([[`${start.x},${start.z}`, null]]);
            const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            for (let i = 0; i < queue.length; i++) {
                const current = queue[i];
                if (current.x === goal.x && current.z === goal.z) break;
                for (const [dx, dz] of directions) {
                    const next = { x: current.x + dx, z: current.z + dz };
                    const key = `${next.x},${next.z}`;
                    if (next.x < 0 || next.z < 0 || next.x >= mazeSize || next.z >= mazeSize || mazeGrid[next.z][next.x] !== 0 || parents.has(key)) continue;
                    parents.set(key, `${current.x},${current.z}`);
                    queue.push(next);
                }
            }
            let key = `${goal.x},${goal.z}`;
            if (!parents.has(key)) return null;
            let previous = parents.get(key);
            if (previous === null) return null;
            while (previous !== null && previous !== `${start.x},${start.z}`) {
                key = previous;
                previous = parents.get(key);
            }
            const [x, z] = key.split(',').map(Number);
            return { x: x * wallSize + wallSize / 2, z: z * wallSize + wallSize / 2 };
        }

        const clock = new THREE.Clock();
        const sightRaycaster = new THREE.Raycaster();
        const sightOrigin = new THREE.Vector3();
        const sightForward = new THREE.Vector3();
        let lastLightWarning = -20;
        function finish(won, clearedAll = false) {
            if (ended) return;
            ended = true;
            if (document.pointerLockElement) document.exitPointerLock();
            const screen = document.getElementById('end-screen');
            const title = document.getElementById('end-title');
            const copy = document.getElementById('end-copy');
            const button = document.getElementById('end-button');
            if (won && story.chapter < 12) {
                const next = story.completeChapter();
                title.textContent = `CHƯƠNG ${story.chapter} HOÀN THÀNH`;
                copy.textContent = clearedAll
                    ? `Bạn đã dọn sạch quái. Chương ${next.chapter} đang chờ bạn.`
                    : `Đây mới là phần mở đầu. Chương ${next.chapter} đang chờ bạn.`;
                button.textContent = `VÀO CHƯƠNG ${next.chapter}`;
            } else if (won) {
                if (!story.flags.hasKills) story.record('noKills');
                if (!story.flags.hasDamage) story.record('noDamage');
                const result = story.completeChapter();
                title.textContent = '12 CHƯƠNG ĐÃ KHÉP LẠI';
                copy.textContent = `${result.endings.filter((ending) => ending.unlocked).length} / 12 ending đã mở. Hãy chơi lại để tìm những kết bí mật còn thiếu.`;
                button.textContent = 'CHƠI LẠI TỪ CHƯƠNG 1';
                button.onclick = () => { story.reset(); location.reload(); };
            } else {
                title.textContent = 'BẠN ĐÃ BỊ HẠ!';
                copy.textContent = 'Tiếng bước chân đã dừng lại. Hãy thử lại chương này.';
                button.textContent = 'THỬ LẠI CHƯƠNG';
            }
            screen.style.display = 'flex';
        }

        function animate() {
            requestAnimationFrame(animate);
            const delta = Math.min(clock.getDelta(), 0.05);
            if (wallBreaking) {
                const progress = Math.min(1, (performance.now() - falseWall.userData.breakStart) / 520);
                falseWall.rotation.z = Math.sin(progress * 18) * 0.025;
                falseWall.scale.set(1, Math.max(0.05, 1 - progress * 0.95), 1);
                if (progress >= 1) finishWallBreak();
            }
            if (!hiddenInLocker) controller.update(delta, mazeGrid, wallSize, lockerObstacles);
            shotCooldown = Math.max(0, shotCooldown - delta);
            invulnerable = Math.max(0, invulnerable - delta);
            const player = controller.getObject().position;
            playerLight.position.copy(player).setY(1.5);
            playerLight.visible = !hiddenInLocker;
            torch.visible = !hiddenInLocker;
            torch.intensity = 4.45 + Math.sin(clock.elapsedTime * 2.4) * 0.12 + (Math.sin(clock.elapsedTime * 13) > 0.985 ? -1.2 : 0);
            exitMesh.rotation.y += delta * 0.3;

            for (const lamp of lamps) {
                let nearestEnemy = Infinity;
                for (const enemy of enemies) nearestEnemy = Math.min(nearestEnemy, Math.hypot(enemy.mesh.position.x - lamp.x, enemy.mesh.position.z - lamp.z));
                const playerDistance = Math.hypot(player.x - lamp.x, player.z - lamp.z);
                const warning = nearestEnemy < 10 && playerDistance < 8;
                const on = warning
                    ? Math.sin(clock.elapsedTime * 15 + lamp.phase) > 0.12
                    : Math.sin(clock.elapsedTime * 1.7 + lamp.phase) > 0.995;
                lamp.light.intensity = on ? (warning ? 1.7 : 0.7) : 0.015;
                lamp.bulb.material.color.setHex(on ? (warning ? 0xed5140 : 0x9d4a39) : 0x431b19);
                if (warning && clock.elapsedTime - lastLightWarning > 14) {
                    lastLightWarning = clock.elapsedTime;
                    if (!hiddenInLocker) status.textContent = 'Bóng đèn trong hành lang chớp liên hồi… có thứ gì đó đang tới.';
                }
            }

            if (!secretOpen && player.distanceTo(falseWall.position) < 3.5) {
                status.textContent = 'Bức tường này có vết nứt lạ. Đứng sát và nhấn E để thử.';
            } else if (!hiddenInLocker && lockers.some((locker) => Math.hypot(player.x - locker.x, player.z - locker.z) < 2.35)) {
                status.textContent = 'Tủ sắt này còn mở được. Nhấn E để trốn vào trong.';
            } else if (secretOpen && !secretVisited && player.z < -0.3) {
                secretVisited = true;
                story.record('flagRoom');
                status.textContent = 'Không khí lạnh buốt. Lá cờ Việt Nam cũ vẫn còn treo ở đây.';
            }

            if (secretOpen && !shrineTrapTriggered && player.z < -2.2 && Math.abs(player.x - secretX) < 2.2) {
                shrineTrapTriggered = true;
                health = Math.max(1, health - 1);
                flashDamage();
                triggerJumpscare();
                updateHud();
                status.textContent = 'Một sợi dây bật dưới chân! Cánh cửa sau lưng đóng sầm lại.';
            }

            for (const enemy of enemies) {
                enemy.repath -= delta;
                if (enemy.repath <= 0) {
                    enemy.waypoint = findWaypoint(enemy, player);
                    enemy.repath = 0.55;
                }
                if (enemy.waypoint) {
                    const dx = enemy.waypoint.x - enemy.mesh.position.x;
                    const dz = enemy.waypoint.z - enemy.mesh.position.z;
                    const distance = Math.hypot(dx, dz);
                    const step = Math.min(distance, delta * 1.22);
                    const distanceToLocker = activeLocker ? Math.hypot(enemy.mesh.position.x - activeLocker.x, enemy.mesh.position.z - activeLocker.z) : Infinity;
                    if (distance > 0.02 && !(hiddenInLocker && distanceToLocker < 2.0)) {
                        enemy.mesh.position.x += dx / distance * step;
                        enemy.mesh.position.z += dz / distance * step;
                        enemy.mesh.rotation.y = Math.atan2(-dx, -dz);
                    }
                }
                enemy.mesh.rotation.z = Math.sin(clock.elapsedTime * 3 + enemy.phase) * 0.035;
                const dx = player.x - enemy.mesh.position.x;
                const dz = player.z - enemy.mesh.position.z;
                const distanceToPlayer = Math.hypot(dx, dz);
                if (!hiddenInLocker && !enemy.scareShown && distanceToPlayer < 4.2) {
                    camera.getWorldPosition(sightOrigin);
                    const target = enemy.mesh.position.clone().setY(1.35);
                    const toEnemy = target.sub(sightOrigin);
                    const sightDistance = toEnemy.length();
                    toEnemy.normalize();
                    camera.getWorldDirection(sightForward);
                    if (sightForward.dot(toEnemy) > -0.12) {
                        sightRaycaster.set(sightOrigin, toEnemy);
                        sightRaycaster.far = sightDistance;
                        if (sightRaycaster.intersectObjects(wallMeshes, false).length === 0) {
                            enemy.scareShown = true;
                            triggerJumpscare();
                        }
                    }
                }
                if (hiddenInLocker && distanceToPlayer < 2.7) status.textContent = 'Nó đang đứng sát tủ. Đừng cử động.';
                if (!hiddenInLocker && invulnerable === 0 && dx * dx + dz * dz < 1.05 * 1.05) {
                    health--;
                    story.record('hasDamage');
                    invulnerable = 1.5;
                    flashDamage();
                    player.set(spawnPosition.x, spawnPosition.y, spawnPosition.z);
                    updateHud();
                    status.textContent = 'Nó túm được bạn — bạn tỉnh lại ở lối vào.';
                    if (health <= 0) finish(false);
                    break;
                }
            }
            if (!ended && player.distanceTo(exitMesh.position.clone().setY(player.y)) < 1.35) finish(true, false);
            renderer.render(scene, camera);
        }
        animate();

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
    } catch (error) {
        console.error('Không thể khởi động game:', error);
        showStartupError('Game gặp lỗi khi khởi động. Hãy tải lại trang; nếu lỗi vẫn còn, thử trình duyệt khác có hỗ trợ WebGL.');
    }
})();
