const ln2 = 0.693147

let temperature_to_color = [
	{ temp:   0, r: 0x00, g: 0x00, b: 0x00, name: 'black' },
	{ temp: 100, r: 0xff, g: 0x00, b: 0x00, name: 'red' },
	{ temp: 200, r: 0xff, g: 0xa0, b: 0x00, name: 'orange' },
	{ temp: 300, r: 0xff, g: 0xff, b: 0x00, name: 'yellow' },
	{ temp: 400, r: 0x00, g: 0xff, b: 0x00, name: 'green' },
	{ temp: 500, r: 0x00, g: 0x00, b: 0xff, name: 'blue' },
	{ temp: 600, r: 0x80, g: 0x00, b: 0xff, name: 'purple' },
	{ temp: 700, r: 0xff, g: 0xff, b: 0xff, name: 'white' },
]

function color_name(temp) {
	for (let i = temperature_to_color.length - 1; i >= 0; i--)
		if (temp >= temperature_to_color[i].temp)
			return temperature_to_color[i].name
	return 'black'
}

function create_key(blocks) {
	let decay = blocks.map(b => ln2 / b.half_life)
	let temp = blocks.map(() => 0)

	return {
		hit() {
			blocks.forEach((b, i) => temp[i] += b.energy_in)
		},
		tick(dt) {
			let sum = 0
			blocks.forEach((b, i) => {
				temp[i] *= Math.exp(-decay[i] * dt)
				sum += b.energy_out * temp[i]
			})
			return sum
		},
		get temp() {
			let sum = 0
			blocks.forEach((b, i) => sum += b.energy_out * temp[i])
			return sum
		},
		get blocks() { return temp.slice() },
		get color() { return color_name(this.temp) },
	}
}

export { create_key, color_name, temperature_to_color }
