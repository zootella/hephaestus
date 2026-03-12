# Three Layers

Beneath each key is a stack of three copper blocks. The top block is lightest. The bottom block is heaviest. Below them all is a massive floor, always at 0 K.

A keystroke delivers *hit_energy* joules to the top block. Heat flows between adjacent blocks and down into the floor. The LED on the key reads the top block's temperature.

The system is three coupled linear ODEs. Because it's linear, we can diagonalize the 3×3 coupling matrix, find its eigenvalues and eigenvectors, and jump straight to the exact solution at any time t — no simulation loop.

## Prebake

Run this once on your laptop. Change the masses or coupling, rerun, paste the output into the firmware.

```javascript
// --- inputs: change these ---

const mass1    = 1        // kg — top block, lightest
const mass2    = 10       // kg — middle block
const mass3    = 100      // kg — bottom block, heaviest
const specific = 385      // J/(kg·K) — copper
const coupling = 50       // W/K — between adjacent layers

// --- build the 3x3 coupling matrix ---

const a1 = coupling / (mass1 * specific)
const a2 = coupling / (mass2 * specific)
const a3 = coupling / (mass3 * specific)

const A = [
	[-a1,      a1,     0     ],
	[ a2,     -2*a2,   a2    ],
	[ 0,       a3,    -2*a3  ]
]

// --- solve the cubic for eigenvalues ---
// characteristic polynomial: λ³ + bλ² + cλ + d = 0

const b = a1 + 2*a2 + 2*a3
const c = a1*a2 + 2*a1*a3 + 3*a2*a3
const d = a1*a2*a3

// depress: substitute λ = x - b/3
const b3 = b / 3
const p = c - b*b / 3
const q = 2*b*b*b / 27 - b*c / 3 + d

// trigonometric solution (3 real roots guaranteed for dissipative system)
const m = 2 * Math.sqrt(-p / 3)
const theta = Math.acos(3 * q / (p * m)) / 3

const eigval = [
	m * Math.cos(theta)             - b3,
	m * Math.cos(theta - 2*Math.PI/3) - b3,
	m * Math.cos(theta - 4*Math.PI/3) - b3,
].sort((a, b) => a - b)  // most negative first

// --- eigenvectors: for each eigenvalue, solve (A - λI)v = 0 ---

function eigenvector(A, lam) {
	// build M = A - λI
	const M = A.map((row, i) => row.map((val, j) => val - (i === j ? lam : 0)))

	// null space via cross product of first two rows
	const v = [
		M[0][1]*M[1][2] - M[0][2]*M[1][1],
		M[0][2]*M[1][0] - M[0][0]*M[1][2],
		M[0][0]*M[1][1] - M[0][1]*M[1][0],
	]

	// normalize
	const len = Math.sqrt(v[0]*v[0] + v[1]*v[1] + v[2]*v[2])
	return v.map(x => x / len)
}

const vecs = eigval.map(lam => eigenvector(A, lam))

// V: eigenvectors as columns (stored row-major: V[row][col])
const V = [
	[vecs[0][0], vecs[1][0], vecs[2][0]],
	[vecs[0][1], vecs[1][1], vecs[2][1]],
	[vecs[0][2], vecs[1][2], vecs[2][2]],
]

// --- invert V ---

function invert3(M) {
	const det = M[0][0]*(M[1][1]*M[2][2] - M[1][2]*M[2][1])
						- M[0][1]*(M[1][0]*M[2][2] - M[1][2]*M[2][0])
						+ M[0][2]*(M[1][0]*M[2][1] - M[1][1]*M[2][0])
	const d = 1 / det
	return [
		[ (M[1][1]*M[2][2]-M[1][2]*M[2][1])*d, -(M[0][1]*M[2][2]-M[0][2]*M[2][1])*d,  (M[0][1]*M[1][2]-M[0][2]*M[1][1])*d],
		[-(M[1][0]*M[2][2]-M[1][2]*M[2][0])*d,  (M[0][0]*M[2][2]-M[0][2]*M[2][0])*d, -(M[0][0]*M[1][2]-M[0][2]*M[1][0])*d],
		[ (M[1][0]*M[2][1]-M[1][1]*M[2][0])*d, -(M[0][0]*M[2][1]-M[0][1]*M[2][0])*d,  (M[0][0]*M[1][1]-M[0][1]*M[1][0])*d],
	]
}

const Vi = invert3(V)

// --- print C constants ---

const fmt = x => (x >= 0 ? ' ' : '') + x.toFixed(10) + 'f'

console.log('static const float eigval[3] = {')
console.log('    ' + eigval.map(fmt).join(', '))
console.log('};')
console.log()
console.log('static const float V[3][3] = {')
for (const row of V) console.log('    { ' + row.map(fmt).join(', ') + ' },')
console.log('};')
console.log()
console.log('static const float Vi[3][3] = {')
for (const row of Vi) console.log('    { ' + row.map(fmt).join(', ') + ' },')
console.log('};')
```

With mass = {1, 10, 100}, k = 50, c = 385, this prints:

## Firmware

Paste the baked output above into this. At runtime: three `expf()` calls and two matrix-vector multiplies per frame.

```c
#include <math.h>
#include <stdint.h>

// --- presets ---

#define HIT_ENERGY 300000.0f  // joules per keystroke
#define MASS1      1.0f       // kg — top block
#define SPECIFIC   385.0f     // J/(kg·K) — copper

// --- baked by the script above ---

static const float eigval[3] = {
		-0.1441559611f, -0.0131281780f, -0.0011574194f
};

static const float V[3][3] = {
		{  0.9940037586f,  0.7411812886f,  0.5996285122f },
		{ -0.1093413082f,  0.6662575177f,  0.5942845452f },
		{  0.0010031304f, -0.0821657925f,  0.5359771700f },
};

static const float Vi[3][3] = {
		{  0.8973588268f, -0.9871027872f,  0.0905598139f },
		{  0.1308707035f,  1.1764138060f, -1.4508049828f },
		{  0.0183831097f,  0.1821927705f,  1.6431718828f },
};

// --- state per key ---

static float temp[3] = { 0, 0, 0 };
static uint32_t last_time;

// --- called once at boot ---

void thermal_init(void) {
		last_time = timer_read32();
}

// --- called on keypress ---

void thermal_hit(void) {
		temp[0] += HIT_ENERGY / (MASS1 * SPECIFIC);
}

// --- called every render frame, returns top block temperature ---

float thermal_render(void) {
		uint32_t now = timer_read32();
		float dt = (now - last_time) / 1000.0f;
		last_time = now;

		// project into eigenbasis: c = Vi * temp
		float c[3];
		for (int i = 0; i < 3; i++)
				c[i] = Vi[i][0]*temp[0] + Vi[i][1]*temp[1] + Vi[i][2]*temp[2];

		// decay each mode independently
		c[0] *= expf(eigval[0] * dt);
		c[1] *= expf(eigval[1] * dt);
		c[2] *= expf(eigval[2] * dt);

		// project back: temp = V * c
		for (int i = 0; i < 3; i++)
				temp[i] = V[i][0]*c[0] + V[i][1]*c[1] + V[i][2]*c[2];

		return temp[0];
}
```

The three eigenvalues correspond to three timescales that emerge from the masses and coupling. With these presets, the half-lives are roughly 5 seconds, 53 seconds, and 10 minutes. You don't choose those — they fall out of the physics.
