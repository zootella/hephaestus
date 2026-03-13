
#include <math.h>
#include <stdint.h>

/*
"conversation" — a discord chat, a quick email. typing in bursts with pauses between.
half_life is short so it fades between bursts. energy_in is high enough that a few
seconds of typing reaches red, but a single keystroke barely registers. energy_out is
full weight — this block is the whole show at short timescales.
*/
#define half_life_1   30.0f//30 seconds
#define energy_in_1   0.4f
#define energy_out_1  1.0f

/*
"session" — a morning of deep work, an afternoon of pair programming. thousands of
keystrokes over hours. half_life is long so energy accumulates slowly across the session.
energy_in is tiny per keystroke, but 14,000 keystrokes over 4 hours builds to ~250.
a 5-minute discord chat adds ~10 — barely a blip. resets overnight (4hr half-life,
8hr sleep = drops to 25%).
*/
#define half_life_2   14400.0f//4 hours
#define energy_in_2   0.03f
#define energy_out_2  1.0f

/*
"sprint" — a crunch week, a hackathon, finals. days of heavy use. half_life is measured
in days so it takes a weekend to cool down. energy_in is minuscule per keystroke — a
single session adds ~42 — but ~150,000 keystrokes over a 5-day push builds to ~360.
stacked with the session block during active typing, a full crunch week approaches white.
*/
#define half_life_3   345600.0f//4 days
#define energy_in_3   0.003f
#define energy_out_3  1.0f

#define ln2 0.693147f

static const float energy_in[3] = { energy_in_1, energy_in_2, energy_in_3 };
static const float energy_out[3] = { energy_out_1, energy_out_2, energy_out_3 };

static const float decay[3] = {//ln(2) / half_life — precomputed decay rates
	ln2 / half_life_1,
	ln2 / half_life_2,
	ln2 / half_life_3,
};

/* per-key thermal state — three temperatures per key */

#define key_count 104
static float temp[key_count][3];
static uint32_t last_time;

/* a keystroke heats all three blocks */

void thermal_hit(uint8_t key) {
	for (int i = 0; i < 3; i++)
		temp[key][i] += energy_in[i];
}

/* decay each block independently, return weighted sum */

static float thermal_tick(uint8_t key, float dt) {
	float sum = 0;
	for (int i = 0; i < 3; i++) {
		temp[key][i] *= expf(-decay[i] * dt);
		sum += energy_out[i] * temp[key][i];
	}
	return sum;
}

/* color bands — temperature maps to hue, not blackbody */
typedef struct { float temp; uint8_t r, g, b; } color_t;
static const color_t temperature_to_color[] = {
	{   0.0f, 0x00, 0x00, 0x00 },//black (off)
	{ 100.0f, 0xff, 0x00, 0x00 },//red
	{ 200.0f, 0xff, 0xa0, 0x00 },//orange
	{ 300.0f, 0xff, 0xff, 0x00 },//yellow
	{ 400.0f, 0x00, 0xff, 0x00 },//green
	{ 500.0f, 0x00, 0x00, 0xff },//blue
	{ 600.0f, 0x80, 0x00, 0xff },//purple
	{ 700.0f, 0xff, 0xff, 0xff },//white (on)
};

#define color_count (sizeof(temperature_to_color) / sizeof(temperature_to_color[0]))

color_t thermal_color(float temp) {
	if (temp <= temperature_to_color[0].temp)
		return temperature_to_color[0];

	for (int i = 0; i < (int)color_count - 1; i++) {
		if (temp <= temperature_to_color[i + 1].temp) {
			float t = (temp - temperature_to_color[i].temp) / (temperature_to_color[i + 1].temp - temperature_to_color[i].temp);
			return (color_t){
				temp,
				(uint8_t)(temperature_to_color[i].r + t * (temperature_to_color[i + 1].r - temperature_to_color[i].r)),
				(uint8_t)(temperature_to_color[i].g + t * (temperature_to_color[i + 1].g - temperature_to_color[i].g)),
				(uint8_t)(temperature_to_color[i].b + t * (temperature_to_color[i + 1].b - temperature_to_color[i].b)),
			};
		}
	}

	return temperature_to_color[color_count - 1];
}
