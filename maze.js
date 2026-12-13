class MazeGenerator {
    constructor(size, seed = Date.now()) {
        if (size < 5 || size % 2 === 0) throw new RangeError('Kích thước mê cung phải là số lẻ từ 5 trở lên.');
        this.size = size;
        this.seed = seed >>> 0 || 1;
        this.grid = Array.from({ length: size }, () => Array(size).fill(1));
    }

    random() {
        this.seed = (1664525 * this.seed + 1013904223) >>> 0;
        return this.seed / 4294967296;
    }

    generate() {
        const stack = [{ x: 1, z: 1 }];
        this.grid[1][1] = 0;
        const directions = [
            { x: 2, z: 0 }, { x: -2, z: 0 },
            { x: 0, z: 2 }, { x: 0, z: -2 }
        ];

        while (stack.length) {
            const current = stack[stack.length - 1];
            const candidates = directions
                .map((dir) => ({ x: current.x + dir.x, z: current.z + dir.z, dx: dir.x, dz: dir.z }))
                .filter((next) => next.x > 0 && next.x < this.size - 1 && next.z > 0 && next.z < this.size - 1 && this.grid[next.z][next.x] === 1);

            if (!candidates.length) {
                stack.pop();
                continue;
            }
            const next = candidates[Math.floor(this.random() * candidates.length)];
            this.grid[current.z + next.dz / 2][current.x + next.dx / 2] = 0;
            this.grid[next.z][next.x] = 0;
            stack.push({ x: next.x, z: next.z });
        }

        // The exit is always on a carved cell connected to the maze.
        this.grid[this.size - 2][this.size - 2] = 0;
        return this.grid;
    }
}
