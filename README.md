
# Hephaestus

A QMK keyboard RGB animation where each key glows based on typing activity.
Three independent decay blocks per key respond to different timescales — conversation, session, and sprint — and their temperatures sum to drive the LED color.

The physics is Newton's law of cooling: each keystroke adds energy, and temperature decays exponentially with a tunable half-life.
No simulation loop — just `expf()` over the time that actually passed.

## Target

QMK RGB Matrix on ARM boards with a hardware FPU, such as the Cortex-M4 in STM32F4 and AT32F4 chips. The RP2040 has no FPU, so there the float math would run in software; that is untested.
Per-key state is 3 floats (one per block) × 4 bytes for each LED, so 1248 bytes on a 104-key board.
Decay rates and energy values are compile-time constants.
The hot path is at most one `expf()` per block per frame, then one multiply per key.

## Install

Hephaestus is a QMK [custom RGB Matrix effect](https://docs.qmk.fm/features/rgb_matrix#custom-rgb-matrix-effects), so it sits alongside your keyboard's other effects and you can cycle to it and away from it. You need a QMK build environment and the firmware source for your board, which for some boards is the manufacturer's fork of QMK.

1. Copy `implementation.c` into your keymap folder, renamed `rgb_matrix_user.inc`. If you already have that file, append the contents to it.
2. Add this line to your keymap's `rules.mk`:
   ```make
   RGB_MATRIX_CUSTOM_USER = yes
   ```
3. In your `keymap.c`, heat the key on each press. If you already have a `process_record_user`, add the one line to it:
   ```c
   void hephaestus_heat(uint8_t row, uint8_t col);

   bool process_record_user(uint16_t keycode, keyrecord_t *record) {
   	if (record->event.pressed) hephaestus_heat(record->event.key.row, record->event.key.col);
   	return true;
   }
   ```
4. Build and flash as usual, then cycle effects until the keyboard goes dark and type. Hephaestus is the last effect in the cycle. Right after power-on it is dark, so it is easy to mistake for the backlight being off and step past; keys heat while other effects are showing too, so if you have been typing it appears already glowing. Cycling to it saves it as the keyboard's effect, so it comes back at the next power-on.
5. Optionally, to start in Hephaestus at every power-on whatever effect is saved, also add:
   ```c
   void keyboard_post_init_user(void) {
   	rgb_matrix_mode_noeeprom(RGB_MATRIX_CUSTOM_hephaestus);
   }
   ```
   This does not hold on every board. Keychron's wireless firmware, for one, reloads the saved effect shortly after startup, which undoes it; on those boards rely on step 4.

The keyboard's brightness setting applies. Hue, saturation and speed settings do not.

## Status

Builds and runs on two boards, both using Keychron's QMK fork:

- Keychron C2 Pro 8K (AT32F405, 104 LEDs, wired)
- Keychron V1 Max (STM32F401, 81 LEDs, wireless), tested on its cable

Other boards, and upstream QMK, are untested. The conversation level is easy to see in a few minutes of typing; the session and sprint levels have been checked in simulation, not yet on a keyboard over hours and days.

Temperatures live in RAM, so they reset when the keyboard loses power. A keyboard has no clock that runs while unpowered, so it could not know how long it was off even if the temperatures were saved.

Firmware that draws its own indicators, such as a caps lock light or a wireless board's pairing and battery lights, draws them over the effect. A wireless board running on battery may also stop its timer while it sleeps; how the temperatures come through that is untested.

## Files

- **physics.md** — Newton's law of cooling, Fourier's rod, and the discrete rod. The math and history behind the model.
- **exploration.md** — A thought experiment: copper blocks on a massive copper floor, and how each block's mass, top area and bottom area set its heat per flash and its half-life. The path that led to the simpler independent-blocks approach.
- **simulation.js** — JavaScript demo that tunes presets by simulating realistic typing scenarios: a Discord chat, a morning of deep work, a crunch week. Run with `pnpm simulation`.
- **implementation.c** — The C firmware, a QMK custom effect. Three blocks per key, precomputed decay rates, color interpolation from a temperature-to-color table.
