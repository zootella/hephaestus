import prettyMs from 'pretty-ms'
import { create_key } from './newton.js'

/*
We simulate the hottest key — 'e' or space, whichever sees the most hits.
In English text, the busiest key gets ~13-18% of total keystrokes. We use 15%
as a rough estimate. So "75 total keystrokes" = ~11 hits on our key.

All keystroke counts below are per-key, not total.
*/

let hot_key_share = 0.15//fraction of total keystrokes that land on the hottest key

/* presets — tune these */

let blocks = [
	{ half_life: 25,     energy_in: 10.0,  energy_out: 1.0 },//conversation
	{ half_life: 14400,  energy_in: 0.2,   energy_out: 0.0 },//session (off)
	{ half_life: 345600, energy_in: 0.003, energy_out: 0.0 },//sprint (off)
]

/* simulation */

let key = create_key(blocks)
let clock = 0

function type(keys, interval) {
	for (let i = 0; i < keys; i++) {
		key.tick(interval)
		key.hit()
		clock += interval
	}
}

function wait(seconds) {
	key.tick(seconds)
	clock += seconds
}

function status(label) {
	let b = key.blocks.map(v => v.toFixed(1))
	console.log(`  ${label}: ${key.temp.toFixed(0)} (${key.color})  [${b.join(', ')}]  ${prettyMs(clock * 1000)}`)
}

function reset() {
	key = create_key(blocks)
	clock = 0
}

/* building blocks — things a person does */

function typing_burst(total_keys = 75, speed = 5) {//burst at speed keys/sec total, hot key gets its share
	let hits = Math.round(total_keys * hot_key_share)
	let interval = total_keys / speed / hits//spread hits evenly across the burst duration
	type(hits, interval)
}

function discord_chat(minutes = 5, bursts = 3) {//back-and-forth with a friend
	let pause = (minutes * 60 - bursts * 15) / bursts
	for (let i = 0; i < bursts; i++) {
		typing_burst(75)
		if (i < bursts - 1) wait(pause)
	}
}

function coding_hour(bursts = 10, keys_per_burst = 50) {//an hour of focused coding
	let typing_time = bursts * keys_per_burst / 5
	let pause = (3600 - typing_time) / bursts
	for (let i = 0; i < bursts; i++) {
		typing_burst(keys_per_burst)
		wait(pause)
	}
}

function coding_session(hours) {//a block of deep work
	for (let h = 0; h < hours; h++) coding_hour()
}

function intense_hour(bursts = 12, keys_per_burst = 60) {//a heavy coding hour
	let typing_time = bursts * keys_per_burst / 5
	let pause = (3600 - typing_time) / bursts
	for (let i = 0; i < bursts; i++) {
		typing_burst(keys_per_burst)
		wait(pause)
	}
}

function intense_session(hours) {
	for (let h = 0; h < hours; h++) intense_hour()
}

function sleep(hours = 8) { wait(hours * 3600) }
function evening(hours = 6) { wait(hours * 3600) }

/* scenarios */

function scenario(name, fn) {
	reset()
	console.log(`\n${name}`)
	fn()
}

scenario('single typing burst — conversation target is red', () => {
	typing_burst(75)//15s at 5 keys/sec
	status('typing')
	wait(15)
	status('+15s')
	wait(30)
	status('+45s')
	wait(45)
	status('+90s (should be near black)')
})

scenario('discord chat — burst, read, burst, read', () => {
	typing_burst(75)
	status('first burst')
	wait(45)
	status('reading')
	typing_burst(75)
	status('second burst')
	wait(45)
	status('reading')
	typing_burst(75)
	status('third burst')
	wait(60)
	status('+1 min after last burst')
})

scenario('morning session — 4 hours', () => {
	for (let h = 1; h <= 4; h++) {
		coding_hour()
		status(`hour ${h}`)
	}
	wait(3600)
	status('+1 hr after')
	wait(3600 * 3)
	status('+4 hrs after')
})

scenario('intense full day — 8 hours', () => {
	for (let h = 1; h <= 8; h++) {
		intense_hour()
		status(`hour ${h}`)
	}
	sleep()
	status('next morning')
})

scenario('normal work week', () => {
	for (let day = 1; day <= 5; day++) {
		coding_session(6)
		status(`day ${day} end of work`)
		evening()
		sleep()
		if (day < 5) status(`day ${day + 1} morning`)
	}
	sleep(16)//saturday
	status('saturday evening')
	sleep(24)//sunday
	status('sunday evening')
})

scenario('crunch week — 10hr days', () => {
	for (let day = 1; day <= 5; day++) {
		intense_session(10)
		status(`day ${day} end of work`)
		evening(6)
		sleep(8)
		if (day < 5) status(`day ${day + 1} morning`)
	}
	sleep(16)
	status('saturday evening')
	sleep(24)
	status('sunday evening')
})

scenario('discord then coding — layering test', () => {
	discord_chat()
	status('after discord')
	coding_session(4)
	status('after 4hr session')
	discord_chat()
	status('another discord on top of session warmth')
	wait(60)
	status('+1 min (conversation fades, session stays)')
})
