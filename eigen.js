import { readFileSync, writeFileSync } from 'node:fs'
import prettyMs from 'pretty-ms'

/*
Inputs — change these to reshape the thermal response.

We imagine three copper blocks stacked beneath each key. A standard key is about 14mm × 14mm. Copper is 8,960 kg/m³, so a 14×14mm slab that's 2mm thick weighs about 3.5g, and a 15mm thick one about 26g.

In reality, key-sized copper blocks would all be similar mass, which collapses the eigenmodes together and makes for a boring animation. The 1:10:100 mass ratio is what gives three well-separated timescales (a fast flash, a lingering warmth, and a slow deep heat). So we keep the ratio but at a physically plausible scale: 5g, 50g, 500g. The top block is realistic for a thin copper wafer under a keycap. The bottom block is more like a shared heat sink — heavy, but not absurd.
*/
const mass1 = 1//kg — a copper cube about 4.8 cm on a side
const mass2 = 200//kg — a copper boulder
const mass3 = 3500//kg — a copper monolith
const specific_heat = 385//J/(kg·K) — copper, not a tuning knob unless you change materials
const thermal_conductance = 4//W/K — copper-on-copper at ~2 cm² contact area (10k–25k W/m²·K × 0.0002 m²)
const hit_joules = 100//joules per keystroke (fictional — real keystrokes are ~0.01 J)

let a1 = thermal_conductance / (mass1 * specific_heat)//rate for block 1 (top, lightest — fastest response)
let a2 = thermal_conductance / (mass2 * specific_heat)//rate for block 2 (middle)
let a3 = thermal_conductance / (mass3 * specific_heat)//rate for block 3 (bottom, heaviest — slowest)

let A = [//dT/dt = A · T — each row is one block's heat exchange with its neighbors
	[-a1,      a1,     0     ],//block 1: loses to block 2 only (no ceiling drain)
	[ a2,     -2*a2,   a2    ],//block 2: exchanges with both neighbors
	[ 0,       a3,    -2*a3  ]//block 3: exchanges with block 2 + drains to floor at 0 K
]

let b = a1 + 2*a2 + 2*a3//characteristic polynomial of A: λ³ + bλ² + cλ + d = 0
let c = a1*a2 + 2*a1*a3 + 3*a2*a3
let d = a1*a2*a3

let b3 = b / 3
let p = c - b*b / 3//depressed cubic x³ + px + q = 0 (substituted λ = x - b/3)
let q = 2*b*b*b / 27 - b*c / 3 + d

let m = 2 * Math.sqrt(-p / 3)//Viète's trig solution — works because all 3 roots are real (dissipative system)
let theta = Math.acos(3 * q / (p * m)) / 3

let eigval = [//the three decay rates — how fast each mode fades
	m * Math.cos(theta)             - b3,
	m * Math.cos(theta - 2*Math.PI/3) - b3,
	m * Math.cos(theta - 4*Math.PI/3) - b3,
].sort((a, b) => a - b)//most negative first = fastest decay first

function eigenvector(A, lam) {//null space of (A - λI) via cross product of first two rows
	let M = A.map((row, i) => row.map((val, j) => val - (i == j ? lam : 0)))
	let v = [
		M[0][1]*M[1][2] - M[0][2]*M[1][1],
		M[0][2]*M[1][0] - M[0][0]*M[1][2],
		M[0][0]*M[1][1] - M[0][1]*M[1][0],
	]
	let len = Math.sqrt(v[0]*v[0] + v[1]*v[1] + v[2]*v[2])
	return v.map(x => x / len)
}

let vecs = eigval.map(lam => eigenvector(A, lam))

let V = [//eigenvectors as columns — change of basis: T = V · c (eigen → physical)
	[vecs[0][0], vecs[1][0], vecs[2][0]],
	[vecs[0][1], vecs[1][1], vecs[2][1]],
	[vecs[0][2], vecs[1][2], vecs[2][2]],
]

function invert3(M) {//cofactor/adjugate inverse — gives V⁻¹ for the reverse: c = V⁻¹ · T (physical → eigen)
	let det = (
			M[0][0]*(M[1][1]*M[2][2] - M[1][2]*M[2][1])
		- M[0][1]*(M[1][0]*M[2][2] - M[1][2]*M[2][0])
		+ M[0][2]*(M[1][0]*M[2][1] - M[1][1]*M[2][0])
	)
	let d = 1 / det
	return [
		[ (M[1][1]*M[2][2]-M[1][2]*M[2][1])*d, -(M[0][1]*M[2][2]-M[0][2]*M[2][1])*d,  (M[0][1]*M[1][2]-M[0][2]*M[1][1])*d],
		[-(M[1][0]*M[2][2]-M[1][2]*M[2][0])*d,  (M[0][0]*M[2][2]-M[0][2]*M[2][0])*d, -(M[0][0]*M[1][2]-M[0][2]*M[1][0])*d],
		[ (M[1][0]*M[2][1]-M[1][1]*M[2][0])*d, -(M[0][0]*M[2][1]-M[0][1]*M[2][0])*d,  (M[0][0]*M[1][1]-M[0][1]*M[1][0])*d],
	]
}

let Vi = invert3(V)

const auto_generated_marker = 'AUTO-GENERATED'//write baked constants into thermal.c — everything above the marker gets replaced

let fmt = x => (x >= 0 ? ' ' : '') + x.toFixed(10) + 'f'
let row = r => '{ ' + r.map(fmt).join(', ') + ' },'

let generated = `
#include <math.h>
#include <stdint.h>

#define specific_heat ${specific_heat}f//J/(kg·K) — copper
#define hit_joules    ${hit_joules}f//joules delivered to the top block per keystroke
#define mass1         ${mass1}f//kg — top block only; mass2 and mass3 are baked into the eigenvalues and basis matrices

static const float eigval[3] = {//decay rates (1/s) — one per eigenmode, all negative, larger magnitude = faster fade
${eigval.map(fmt).join(', ')}
};
static const float V[3][3] = {//eigenvector matrix — transforms eigen basis → physical temps (the columns are the modes)
${V.map(row).join('\n')}
};
static const float Vi[3][3] = {//inverse of V — transforms physical temps → eigen basis (decompose before decaying)
${Vi.map(row).join('\n')}
};
`

let thermal = readFileSync('thermal.c', 'utf-8')
let lines = thermal.split('\n')
let markerLine = lines.findIndex(l => l.includes(auto_generated_marker))
if (markerLine === -1) {
	console.error('Marker not found in thermal.c')
	process.exit(1)
}
let tail = lines.slice(markerLine).join('\n')
writeFileSync('thermal.c', generated + tail + '\n')

let halflife = v => prettyMs(Math.log(2) / Math.abs(v) * 1000)

let summary = `half-lives:
${eigval.map((v, i) => `  mode ${i+1}: ${halflife(v)}`).join('\n')}

computed from:
  mass1 = ${mass1} kg
  mass2 = ${mass2} kg
  mass3 = ${mass3} kg
  thermal_conductance = ${thermal_conductance} W/K
  specific_heat = ${specific_heat} J/(kg·K) — copper

eigenvalues (decay rates, 1/s):
${eigval.map((v, i) => `  λ${i+1} = ${v.toFixed(6)}`).join('\n')}

eigenvectors (columns of V):
${vecs.map((v, i) => `  v${i+1} = [${v.map(x => x.toFixed(6)).join(', ')}]`).join('\n')}

wrote thermal.c`

console.log(summary)
