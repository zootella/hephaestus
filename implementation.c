/*
Hephaestus, a QMK RGB Matrix custom effect. to install, see the README. in short:
- copy this file into your keymap folder, named rgb_matrix_user.inc
- add RGB_MATRIX_CUSTOM_USER = yes to your keymap's rules.mk
- call hephaestus_heat() from process_record_user() in your keymap.c

QMK includes this file twice: once to collect effect names from the line below, and once, with RGB_MATRIX_CUSTOM_EFFECT_IMPLS defined, for the code
*/
RGB_MATRIX_EFFECT(hephaestus)

#ifdef RGB_MATRIX_CUSTOM_EFFECT_IMPLS

#include <math.h>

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
typedef struct { float k; uint8_t r, g, b; } stripe_t;//custom type: temperature threshold and associated RGB color
static const stripe_t rainbow[] = {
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
static const uint32_t patience[3] = {(uint32_t)(half_1 * 1000.0f / 4096.0f), (uint32_t)(half_2 * 1000.0f / 4096.0f), (uint32_t)(half_3 * 1000.0f / 4096.0f)};//milliseconds each block waits between coolings, see newton_cool

static float temperature[RGB_MATRIX_LED_COUNT][3];//beneath each LED are three blocks, each with its own excitable and decaying temperature
static uint32_t earlier[3];//timestamp each block last cooled, for computing since. static globals are zeroed by the C runtime to begin

//called on keystroke — adds energy to all three blocks for that key. not static, so keymap.c can call it
void hephaestus_heat(uint8_t row, uint8_t col) {//where the key sits in the switch matrix, from record->event.key
	if (row >= MATRIX_ROWS || col >= MATRIX_COLS) return;//not a matrix key, an encoder turn for instance
	uint8_t led = g_led_config.matrix_co[row][col];//QMK's lookup from matrix position to LED number; the two are numbered differently
	if (led == NO_LED) return;//a key with no LED beneath it
	for (int i = 0; i < 3; i++)
		temperature[led][i] += heat_level[i];
}

//called once per frame — cools each block that has waited long enough, returns nothing
static void newton_cool(void) {
	uint32_t now = timer_read32();//QMK's millisecond timer
	for (int i = 0; i < 3; i++) {
		uint32_t waited = now - earlier[i];//milliseconds since this block last cooled; unsigned subtraction survives the timer wrapping around
		if (waited < patience[i]) continue;//too soon for this block
		earlier[i] = now;
		float decay = expf(-cool_level[i] * (waited / 1000.0f));//Newton's law of cooling: T = T0 * e^(-rate * time)
		for (int k = 0; k < RGB_MATRIX_LED_COUNT; k++)
			temperature[k][i] *= decay;//cheap multiply, the expensive math already happened above
	}
	/*
	note about patience: a 32-bit float cannot hold a number closer to 1 than about 0.99999994. cooled every frame, the sprint block's decay factor for a few milliseconds is closer to 1 than that, so it rounds to exactly 1 (never cools) or to 0.99999994 (cools about twice too fast). so each block waits 1/4096 of its half-life between coolings: 7 milliseconds, 2.6 seconds, and 84 seconds for the three presets. each cooling then shrinks the block by 0.017%, far too small to see as a step, and large enough for a float to carry accurately.

	and precision: expf() over the time that actually passed gives the same answer in one big step or many small ones, unlike the naive linear approximation T -= T * rate * dt which drifts with frame rate. so selecting another effect for an hour and coming back cools everything correctly in one step.

	and performance: at most 3 expf() calls and 3 multiplies per LED per frame, usually just the conversation block's.
	*/
}

//given a temperature say what color the LED should be
static stripe_t newton_color(float temperature) {
	for (int i = 0; i < (int)stripes - 1; i++) {//walk the rainbow to find which two colors temperature is between
		if (temperature <= rainbow[i + 1].k) {
			float t = (temperature - rainbow[i].k) / (rainbow[i + 1].k - rainbow[i].k);//how far between the two: 0.0 all cooler to 1.0 all hot
			return (stripe_t){//construct a stripe_t struct
				temperature,//k field — caller won't read it, but the struct requires it
				(uint8_t)(rainbow[i].r + t * (rainbow[i + 1].r - rainbow[i].r)),//mix each channel: lower color + t * (upper color - lower color)
				(uint8_t)(rainbow[i].g + t * (rainbow[i + 1].g - rainbow[i].g)),
				(uint8_t)(rainbow[i].b + t * (rainbow[i + 1].b - rainbow[i].b)),
			};
		}
	}
	return rainbow[stripes - 1];//off the chart, return full white
}

//the effect — QMK calls this to draw each frame, in batches of LEDs. we cool all keys once, then color each one
static bool hephaestus(effect_params_t *params) {
	RGB_MATRIX_USE_LIMITS(led_min, led_max);//this batch's range of LEDs
	if (params->iter == 0) newton_cool();//first batch of the frame
	uint8_t v = rgb_matrix_config.hsv.v;//the keyboard's brightness setting, 0 to 255
	for (uint8_t i = led_min; i < led_max; i++) {
		float sum = temperature[i][0] + temperature[i][1] + temperature[i][2];//sum the three blocks
		stripe_t c = newton_color(sum);//map to a color
		rgb_matrix_set_color(i, scale8(c.r, v), scale8(c.g, v), scale8(c.b, v));//set the LED, dimmed to the brightness setting
	}
	return rgb_matrix_check_finished_leds(led_max);//tell QMK whether more batches remain
}

#endif
