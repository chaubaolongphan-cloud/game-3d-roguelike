class PlayerController {
    constructor(camera, domElement) {
        this.camera = camera;
        this.domElement = domElement;
        this.move = { forward: false, backward: false, left: false, right: false };
        this.speed = 5.2;
        this.radius = 0.28;
        this.frozen = false;
        this.cursorReleasedForUI = false;
        this.pitchObject = new THREE.Object3D();
        this.pitchObject.add(camera);
        this.yawObject = new THREE.Object3D();
        this.yawObject.position.set(4.5, 0.8, 4.5);
        this.yawObject.add(this.pitchObject);
        this.initEvents();
    }

    initEvents() {
        document.addEventListener('mousemove', (event) => {
            if (this.frozen || document.pointerLockElement !== this.domElement) return;
            this.yawObject.rotation.y -= event.movementX * 0.0022;
            this.pitchObject.rotation.x = THREE.MathUtils.clamp(
                this.pitchObject.rotation.x - event.movementY * 0.0022,
                -Math.PI / 2.5,
                Math.PI / 2.5
            );
        });

        const keys = { w: 'forward', arrowup: 'forward', s: 'backward', arrowdown: 'backward', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right' };
        const clearMovement = () => {
            Object.keys(this.move).forEach((key) => { this.move[key] = false; });
        };
        document.addEventListener('keydown', (event) => {
            if (event.code === 'AltLeft' && document.pointerLockElement === this.domElement) {
                event.preventDefault();
                this.cursorReleasedForUI = true;
                document.exitPointerLock();
                return;
            }
            if (document.pointerLockElement !== this.domElement) return;
            const action = keys[event.key.toLowerCase()];
            if (!action) return;
            this.move[action] = true;
            if (event.key.startsWith('Arrow')) event.preventDefault();
        });
        document.addEventListener('keyup', (event) => {
            const action = keys[event.key.toLowerCase()];
            if (action) this.move[action] = false;
        });
        document.addEventListener('pointerlockchange', () => {
            clearMovement();
        });
        window.addEventListener('blur', clearMovement);
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) clearMovement();
        });
    }

    update(delta, mazeGrid, wallSize, obstacles = []) {
        if (document.pointerLockElement !== this.domElement) return;
        const forward = Number(this.move.forward) - Number(this.move.backward);
        const side = Number(this.move.right) - Number(this.move.left);
        if (!forward && !side) return;
        const length = Math.hypot(forward, side) || 1;
        const yaw = this.yawObject.rotation.y;
        const moveX = ((-Math.sin(yaw) * forward) + (Math.cos(yaw) * side)) / length * this.speed * delta;
        const moveZ = ((-Math.cos(yaw) * forward) - (Math.sin(yaw) * side)) / length * this.speed * delta;
        const position = this.yawObject.position;

        const isOpen = (x, z) => {
            const cellX = Math.floor(x / wallSize);
            const cellZ = Math.floor(z / wallSize);
            return mazeGrid[cellZ]?.[cellX] === 0;
        };
        const canOccupy = (x, z) => {
            const r = this.radius;
            if (!(isOpen(x - r, z - r) && isOpen(x + r, z - r) && isOpen(x - r, z + r) && isOpen(x + r, z + r))) return false;
            return !obstacles.some((obstacle) =>
                x + r > obstacle.x - obstacle.halfX && x - r < obstacle.x + obstacle.halfX &&
                z + r > obstacle.z - obstacle.halfZ && z - r < obstacle.z + obstacle.halfZ
            );
        };

        const nextX = position.x + moveX;
        if (canOccupy(nextX, position.z)) position.x = nextX;
        const nextZ = position.z + moveZ;
        if (canOccupy(position.x, nextZ)) position.z = nextZ;
        position.y = 0.8;
    }

    getObject() {
        return this.yawObject;
    }

    setFrozen(frozen) {
        this.frozen = frozen;
    }
}
