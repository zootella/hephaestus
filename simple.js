const ln2 = 0.693147

const popularity = 0.15//fraction of keystrokes that land on the hottest key ('e' or space)

let temperatureToColor = [
	{ temp:   0, name: 'black' },
	{ temp: 100, name: 'red' },
	{ temp: 200, name: 'orange' },
	{ temp: 300, name: 'yellow' },
	{ temp: 400, name: 'green' },
	{ temp: 500, name: 'blue' },
	{ temp: 600, name: 'purple' },
	{ temp: 700, name: 'white' },
]

function colorName(temp) {
	for (let i = temperatureToColor.length - 1; i >= 0; i--)
		if (temp >= temperatureToColor[i].temp)
			return temperatureToColor[i].name
	return 'black'
}

function prettyTime(ms) {
	if (ms < 1000) return `${ms}ms`
	if (ms < 60_000) return `${(ms/1000).toFixed(1)}s`
	if (ms < 3600_000) return `${(ms/60_000).toFixed(1)}m`
	if (ms < 86400_000) return `${(ms/3600_000).toFixed(1)}h`
	return `${(ms/86400_000).toFixed(1)}d`
}

function block(opts) {
	let decay = ln2 / (opts.half / 1000)//half is in ms, decay needs seconds
	let energyIn = opts.hit
	let temp = 0
	let clock = 0
	let peak = 0

	let self = {
		type({keys, apart}) {//type keys total keystrokes, apart ms between each
			let hits = Math.round(keys * popularity)
			let interval = keys * (apart / 1000) / hits//spread our key's hits across the total duration
			for (let i = 0; i < hits; i++) {
				temp *= Math.exp(-decay * interval)
				temp += energyIn
				clock += interval * 1000
				if (temp > peak) peak = temp
			}
			console.log(`  typed ${keys} keys (${hits} on our key) over ${prettyTime(keys * apart)}: peak=${peak.toFixed(0)} (${colorName(peak)}) now=${temp.toFixed(0)} (${colorName(temp)}) at ${prettyTime(clock)}`)
			return self
		},
		wait(ms) {
			temp *= Math.exp(-decay * ms / 1000)
			clock += ms
			console.log(`  waited ${prettyTime(ms)}: temp=${temp.toFixed(0)} (${colorName(temp)}) at ${prettyTime(clock)}`)
			return self
		},
		get temp() { return temp },
		get color() { return colorName(temp) },
		get clock() { return clock },
	}
	return self
}

function test(fn) {
	fn()
}

export { block, test, colorName, temperatureToColor }
