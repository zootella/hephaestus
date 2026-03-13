import { block, test } from './simple.js'

const Time = {}
Time.millisecond = 1
Time.second = 1000
Time.minute = 60*Time.second
Time.hour = 60*Time.minute
Time.day = 24*Time.hour
Time.week = 7*Time.day

test(() => {
	console.log('\nlight block — discord chat')
	let b = block({ half: 30*Time.second, hit: 10 })
	b.type({ keys: 75, apart: 200 })
	b.wait(45*Time.second)
	b.type({ keys: 75, apart: 200 })
	b.wait(45*Time.second)
	b.type({ keys: 75, apart: 200 })
	b.wait(2*Time.minute)
})

test(() => {
	console.log('\nmedium block — morning coding session')
	let b = block({ half: 4*Time.hour, hit: 0.5 })
	b.type({ keys: 500, apart: 250 })//hour 1: 500 keys, typing then pausing
	b.wait(1*Time.hour - 500*250)
	b.type({ keys: 500, apart: 250 })//hour 2
	b.wait(1*Time.hour - 500*250)
	b.type({ keys: 500, apart: 250 })//hour 3
	b.wait(1*Time.hour - 500*250)
	b.type({ keys: 500, apart: 250 })//hour 4
	b.wait(1*Time.hour - 500*250)
	b.wait(1*Time.hour)//lunch
	b.wait(4*Time.hour)//afternoon
})

test(() => {
	console.log('\nheavy block — crunch week')
	let b = block({ half: 4*Time.day, hit: 0.05 })
	for (let day = 1; day <= 5; day++) {
		b.type({ keys: 8000, apart: 167 })//a full intense day: ~8000 keystrokes
		b.wait(24*Time.hour - 8000*167)//rest of the day
	}
	b.wait(Time.day)//saturday
	b.wait(Time.day)//sunday
})
