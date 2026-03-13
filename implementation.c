
#include <math.h>
#include <stdint.h>

//lightweight "conversation" level — ~+100 for a chat message, ~+250 for a big explanation, fades quickly
#define half_1 30.0f//30 seconds
#define heat_1 10.0f//each keystroke delivers +10 Kelvin degrees to this lightweight level

//middleweight "session" level — ~+300 for a deep focus morning, up to +400 with a similar afternoon, fades in hours
#define half_2 10800.0f//3 hours
#define heat_2 0.25f

//heavyweight "sprint" level — ~+300 over a crunch week, stays warm through the weekend
#define half_3 345600.0f//4 days
#define heat_3 0.02f

#define ln2 0.693147f//e ≈ 2.718 is a dimensionless ratio, like pi. when something shrinks proportional to how much is left, e is the shape of that curve regardless of units. ln(2) = "e to what power gives 2?" ≈ 0.693. dividing it by a half-life gives the decay rate

//color bands — temperature in Kelvin, except our LEDs glow these colors, not blackbody. more Rainbow Road than Wilhelm Wien
typedef struct { float k; uint8_t r, g, b; } color_t;//custom type: temperature threshold and associated RGB color
static const color_t rainbow[] = {
	{   0.0f, 0x00, 0x00, 0x00 },//black (off) at 0 Kelvin
	{ 100.0f, 0xff, 0x00, 0x00 },//red; we're saying at 100 K the LED is red, and then:
	{ 200.0f, 0xff, 0xa0, 0x00 },//orange
	{ 300.0f, 0xff, 0xff, 0x00 },//yellow
	{ 400.0f, 0x00, 0xff, 0x00 },//green
	{ 500.0f, 0x00, 0x00, 0xff },//blue
	{ 600.0f, 0x80, 0x00, 0xff },//purple — fuchsia here would give purple for free at 550, but purple-to-white is a nicer final ramp
	{ 700.0f, 0xff, 0xff, 0xff },//white (on); note that stretching these thresholds, like some colors are 200 wide not 100, slows the color progression without changing how heat builds or fades — recalibrate the thermometer, not the physics
};
#define stripes (sizeof(rainbow) / sizeof(rainbow[0]))//number of color stripes in our rainbow

static const float heat_level[3] = {heat_1, heat_2, heat_3};//kelvin per keystroke for the three blocks
static const float cool_level[3] = {ln2 / half_1, ln2 / half_2, ln2 / half_3};//precomputed decay rates

#define key_count 104//number of keys on the keyboard
static float temperature[key_count][3];//beneath each key are three blocks, each with its own excitable and decaying temperature
static uint32_t earlier;//timestamp of last frame, for computing since. static globals are zeroed by the C runtime to begin

//called on keystroke — adds energy to all three blocks for that key
void newton_heat(uint8_t key) {//key is the numeric index QMK assigns to each physical key
	for (int i = 0; i < 3; i++)
		temperature[key][i] += heat_level[i];
}

//called once per frame — computes elapsed time and decays all keys, returns nothing
static void newton_cool(void) {
	uint32_t now = timer_read32();//QMK's millisecond timer
	float since = (now - earlier) / 1000.0f;//seconds since last frame
	earlier = now;
	float decay[3];//precompute the three decay factors — same for every key, so 3 expf() calls instead of 312
	for (int i = 0; i < 3; i++) decay[i] = expf(-cool_level[i] * since);//Newton's law of cooling: T = T0 * e^(-rate * time)
	for (int k = 0; k < key_count; k++)
		for (int i = 0; i < 3; i++)
			temperature[k][i] *= decay[i];//cheap multiply, the expensive math already happened above
	/*
	note about performance: the decay factors are precomputed once per frame (3 expf calls), then applied to all 104 keys as cheap multiplies. newton_color is just comparisons and arithmetic.

	and precision: expf() is exact regardless of frame rate — one big step or many small steps give the same answer, unlike the naive linear approximation T -= T * rate * dt which drifts with frame rate. at very low temperatures, float rounding may cause a frame where T * decay rounds back to T, but that's way under our Draper point.
	*/
}

//given a temperature say what color the LED should be
color_t newton_color(float temperature) {
	for (int i = 0; i < (int)stripes - 1; i++) {//walk the rainbow to find which two colors temperature is between
		if (temperature <= rainbow[i + 1].k) {
			float t = (temperature - rainbow[i].k) / (rainbow[i + 1].k - rainbow[i].k);//how far between the two: 0.0 all cooler to 1.0 all hot
			return (color_t){//construct a color_t struct
				temperature,//k field — caller won't read it, but the struct requires it
				(uint8_t)(rainbow[i].r + t * (rainbow[i + 1].r - rainbow[i].r)),//mix each channel: lower color + t * (upper color - lower color)
				(uint8_t)(rainbow[i].g + t * (rainbow[i + 1].g - rainbow[i].g)),
				(uint8_t)(rainbow[i].b + t * (rainbow[i + 1].b - rainbow[i].b)),
			};
		}
	}
	return rainbow[stripes - 1];//off the chart, return full white
}

//QMK hook — called every frame to set LED colors. we cool all keys, then color each one.
bool rgb_matrix_indicators_advanced_user(uint8_t led_min, uint8_t led_max) {
	newton_cool();//cool all keys by the time elapsed since last frame
	for (uint8_t i = led_min; i < led_max; i++) {
		float sum = temperature[i][0] + temperature[i][1] + temperature[i][2];//sum the three blocks
		color_t c = newton_color(sum);//map to a color
		rgb_matrix_set_color(i, c.r, c.g, c.b);//set the LED
	}
	return false;
}

//QMK hook — called on every keypress and release. we heat the key that was pressed.
bool process_record_user(uint16_t keycode, keyrecord_t *record) {
	if (record->event.pressed)//only on press, not release
		newton_heat(record->event.key.row * MATRIX_COLS + record->event.key.col);//heat the key that was pressed
	return true;//let QMK continue processing the key normally
}
