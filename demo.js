
/*
Newton's law of cooling in JavaScript for a keyboard "forge" which glows through your:
- Discord chat,
- meeting-free morning of deep focus work, and
- end of sprint crunch-time

Standalone demo to figure out presets
*/
const ln2 = 0.693147
const log = console.log

const Time = {}
Time.millisecond = 1
Time.second = 1000
Time.minute = 60*Time.second
Time.hour = 60*Time.minute
Time.day = 24*Time.hour
Time.week = 7*Time.day

let temperatureToColor = [
	{temp:   0, name: 'black'},
	{temp: 100, name: 'red'},
	{temp: 200, name: 'orange'},
	{temp: 300, name: 'yellow'},
	{temp: 400, name: 'green'},
	{temp: 500, name: 'blue'},
	{temp: 600, name: 'purple'},
	{temp: 700, name: 'white'},
]

const popularity = 0.15//we follow the hottest key, probably 'e'. roughly 15% of all keystrokes land on it. so 100 total keystrokes means about 15 hits on our key

function prettyTime(ms) {
	if (ms < Time.second) return `${ms}ms`
	if (ms < Time.minute) return `${(ms/Time.second).toFixed(0)}s`
	if (ms < Time.hour) return `${(ms/Time.minute).toFixed(0)}min`
	if (ms < Time.day) return `${(ms/Time.hour).toFixed(1)}hr`
	return `${(ms/Time.day).toFixed(1)}d`
}

function wallClock(ms) {
	let d = Math.floor(ms / Time.day)
	let h = Math.floor((ms % Time.day) / Time.hour)
	let m = Math.floor((ms % Time.hour) / Time.minute)
	return `${d}d:${h}h:${m}m`
}

function block(opts) {
	log(`\n${opts.name} block ~ ${prettyTime(opts.half)} half-life; ${opts.hit} energy hit`)
	let decay = ln2 / (opts.half / Time.second)
	let energyIn = opts.hit
	let temp = 0
	let clock = 0
	let high = 0

	return {
		burst(kpm, duration, quiet, print) {//kpm keystrokes per minute, duration ms of typing, quiet ms before user returns
			let keys = Math.round(kpm * duration / Time.minute)
			let hits = Math.round(keys * popularity)
			let interval = (duration / 1000) / hits//seconds between hits on our key
			let peak = 0
			for (let i = 0; i < hits; i++) {
				temp *= Math.exp(-decay * interval)
				temp += energyIn
				if (temp > peak) peak = temp
				clock += interval * 1000
			}
			let done = temp
			if (peak > high) high = peak
			temp *= Math.exp(-decay * quiet / 1000)
			clock += quiet
			let r = {peak, done, back: temp, high}
			if (print) log(`${wallClock(clock)} - ${r.peak.toFixed(0)} peak, ${r.done.toFixed(0)} done, ${r.back.toFixed(0)} back, ${r.high.toFixed(0)} high <- ${keys} keys at ${kpm}kpm over ${prettyTime(duration)} then ${prettyTime(quiet)} quiet`)
			return r
		},
		wait(ms, print) {
			temp *= Math.exp(-decay * ms / 1000)
			clock += ms
			if (print) log(`${wallClock(clock)} - ${temp.toFixed(0)} temp <- waited ${prettyTime(ms)}`)
			return {temp}
		},
		get temp() { return temp },
		get clock() { return clock },
	}
}

function main() {

	//conversation block: lightweight for a discord chat in the moment
	let b = block({name: 'conversation', half: 30*Time.second, hit: 10})
	b.burst(300, 15*Time.second, 45*Time.second, true)//type a discord message, read their reply
	b.burst(300, 15*Time.second, 45*Time.second, true)//type another, read again
	b.burst(300, 15*Time.second, 10*Time.second, true)//quick reply, barely a pause
	b.burst(400, 6*Time.second, 30*Time.second, true)//short fast message
	b.burst(300, 1*Time.minute, 1*Time.minute, true)//big explanation message
	b.burst(300, 10*Time.second, 2*Time.minute, true)//one last reply, walk away
	/*
	0d:0h:1m - 94 peak, 94 done, 33 back, 94 high <- 75 keys at 300kpm over 15s then 45s quiet
	0d:0h:2m - 118 peak, 118 done, 42 back, 118 high <- 75 keys at 300kpm over 15s then 45s quiet
	0d:0h:2m - 124 peak, 124 done, 98 back, 124 high <- 75 keys at 300kpm over 15s then 10s quiet
	0d:0h:3m - 142 peak, 142 done, 71 back, 142 high <- 40 keys at 400kpm over 6s then 30s quiet
	0d:0h:5m - 265 peak, 265 done, 66 back, 265 high <- 300 keys at 300kpm over 1min then 1min quiet
	0d:0h:7m - 125 peak, 125 done, 8 back, 265 high <- 50 keys at 300kpm over 10s then 2min quiet
	0d:0h:12m - 0 temp <- waited 5min
	0d:3h:13m - 126 peak, 126 done, 45 back, 265 high <- 75 keys at 300kpm over 15s then 45s quiet

	typical bursts peak around 94-142 (black to red)
	the big 300-key explanation hits 265 (orange) — that's the highest moment in the conversation
	after 2min away, temperature drops to 8 — basically dark
	the 30s half-life means the glow tracks what you're doing right now, not what you were doing even five minutes ago
	*/

	//conversation stress test: user keeps chatting for hours, helping a friend through a stressful evening
	b.wait(5*Time.minute, true)
	for (let i = 0; i < 180; i++) {//180 rounds of back-and-forth over 3 hours
		b.burst(300, 15*Time.second, 45*Time.second, false)
	}
	b.burst(300, 15*Time.second, 45*Time.second, true)//log the last one to see where it lands
	/*
	0d:0h:12m - 0 temp <- waited 5min
	0d:3h:13m - 126 peak, 126 done, 45 back, 265 high <- 75 keys at 300kpm over 15s then 45s quiet

	after 3 hours of nonstop chatting, each burst still peaks at 126 and falls to 45 between messages
	the 30s half-life resets between messages — the conversation block can't build momentum across bursts
	the all-time high stays at 265 from the big explanation, never exceeded by the marathon
	this is correct: the conversation block responds to intensity within a burst, not to sustained use over hours
	that's what the session block will do
	*/

	//session block: a morning of deep focus work, 9am-1pm, then meetings until 6pm
	b = block({name: 'session', half: 3*Time.hour, hit: 0.25})
	b.burst(58, 50*Time.minute, 10*Time.minute, true)//9-10am
	b.burst(58, 50*Time.minute, 10*Time.minute, true)//10-11am
	b.burst(58, 50*Time.minute, 10*Time.minute, true)//11am-noon
	b.burst(58, 50*Time.minute, 10*Time.minute, true)//noon-1pm
	b.wait(1*Time.hour, true)//2pm back from lunch, rest of the day is meetings
	b.wait(1*Time.hour, true)
	b.wait(1*Time.hour, true)
	b.wait(1*Time.hour, true)
	b.wait(1*Time.hour, true)
	/*
	session block ~ 3.0hr half-life; 0.25 energy hit
	0d:0h:59m - 99 peak, 99 done, 95 back, 99 high <- 2900 keys at 58kpm over 50min then 10min quiet
	0d:1h:59m - 177 peak, 177 done, 171 back, 177 high <- 2900 keys at 58kpm over 50min then 10min quiet
	0d:2h:59m - 240 peak, 240 done, 231 back, 240 high <- 2900 keys at 58kpm over 50min then 10min quiet
	0d:3h:59m - 289 peak, 289 done, 278 back, 289 high <- 2900 keys at 58kpm over 50min then 10min quiet
	0d:4h:59m - 221 temp <- waited 1.0hr
	0d:5h:59m - 175 temp <- waited 1.0hr
	0d:6h:59m - 139 temp <- waited 1.0hr
	0d:7h:59m - 110 temp <- waited 1.0hr
	0d:8h:59m - 88 temp <- waited 1.0hr

	builds through the morning: red after hour 1, orange after hour 2, peaks at 289 (orange, just shy of yellow) after 4 hours
	fades through meetings: back to red by 4pm, nearly dark by end of day
	the 3hr half-life is short enough that a half-day of meetings brings it most of the way down
	*/

	//session block stress test: the following day is heads down morning and afternoon
	b.wait(15*Time.hour, true)//6pm to 9am next morning
	b.burst(58, 50*Time.minute, 10*Time.minute, true)//9-10am
	b.burst(58, 50*Time.minute, 10*Time.minute, true)//10-11am
	b.burst(58, 50*Time.minute, 10*Time.minute, true)//11am-noon
	b.burst(58, 50*Time.minute, 10*Time.minute, true)//noon-1pm
	b.wait(1*Time.hour, true)//1-2pm lunch meeting
	b.burst(58, 50*Time.minute, 10*Time.minute, true)//2-3pm
	b.burst(58, 50*Time.minute, 10*Time.minute, true)//3-4pm
	b.burst(58, 50*Time.minute, 10*Time.minute, true)//4-5pm
	b.burst(58, 50*Time.minute, 10*Time.minute, true)//5-6pm
	/*
	0d:23h:59m - 3 temp <- waited 15.0hr
	1d:0h:59m - 101 peak, 101 done, 97 back <- 2900 keys at 58kpm over 50min then 10min quiet
	1d:1h:59m - 179 peak, 179 done, 172 back <- 2900 keys at 58kpm over 50min then 10min quiet
	1d:2h:59m - 241 peak, 241 done, 232 back <- 2900 keys at 58kpm over 50min then 10min quiet
	1d:3h:59m - 290 peak, 290 done, 279 back <- 2900 keys at 58kpm over 50min then 10min quiet
	1d:4h:59m - 222 temp <- waited 1.0hr
	1d:5h:59m - 282 peak, 282 done, 271 back <- 2900 keys at 58kpm over 50min then 10min quiet
	1d:6h:59m - 323 peak, 323 done, 310 back <- 2900 keys at 58kpm over 50min then 10min quiet
	1d:7h:59m - 355 peak, 355 done, 342 back <- 2900 keys at 58kpm over 50min then 10min quiet
	1d:8h:59m - 381 peak, 381 done, 366 back, 381 high <- 2900 keys at 58kpm over 50min then 10min quiet

	overnight sleep (15hr ≈ 5 half-lives) resets to 3 — clean slate next morning
	morning session builds identically to day 1, peaking at 290 (orange)
	lunch meeting drops to 222, but afternoon builds on that base
	full 8-hour day peaks at 381 (green) — session block stays in black-through-green, leaves room for the sprint block on top
	*/

	//sprint block: a week of crunch mode glows into the weekend
	b = block({name: 'sprint', half: 4*Time.day, hit: 0.02})
	for (let day = 0; day < 5; day++) {//monday through friday
		b.burst(58, 8*Time.hour, 16*Time.hour, true)
	}
	b.wait(1*Time.day, true)//saturday
	b.wait(1*Time.day, true)//sunday
	/*
	sprint block ~ 4.0d half-life; 0.02 energy hit
	1d:0h:0m - 81 peak, 81 done, 72 back, 81 high <- 27840 keys at 58kpm over 8.0hr then 16.0hr quiet
	1d:23h:59m - 149 peak, 149 done, 133 back, 149 high <- 27840 keys at 58kpm over 8.0hr then 16.0hr quiet
	2d:23h:59m - 207 peak, 207 done, 184 back, 207 high <- 27840 keys at 58kpm over 8.0hr then 16.0hr quiet
	3d:23h:59m - 255 peak, 255 done, 227 back, 255 high <- 27840 keys at 58kpm over 8.0hr then 16.0hr quiet
	4d:23h:59m - 296 peak, 296 done, 263 back, 296 high <- 27840 keys at 58kpm over 8.0hr then 16.0hr quiet
	5d:23h:59m - 221 temp <- waited 1.0d
	6d:23h:59m - 186 temp <- waited 1.0d

	builds steadily through the week: red monday, orange wednesday, peaks at 296 (orange) friday
	a 4-hour morning session peaks at 289, a full crunch week peaks at 296 — similar contribution, different timescales
	saturday night: 221 (orange). sunday night: 186 (red). the sunday scaries are real — your keyboard still remembers last week
	the 4-day half-life means a weekend isn't enough to cool it off, but a week away would bring it near zero

	combined friday afternoon during crunch, actively chatting with your team: sprint ~296 + session ~290 + conversation ~125 ≈ 711 — white hot
	*/

}
main()

