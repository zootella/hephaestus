# Simulate

Run `pnpm simulate` to test presets against realistic typing scenarios.

newton.js is the simulation engine — three independent blocks per key, each decaying by Newton's law of cooling. simulate.js feeds it presets and scenarios, and prints the resulting temperatures and colors.

## Blocks

Each block has three knobs: half_life (seconds), energy_in (per keystroke), energy_out (weight in the sum). The observed temperature is the weighted sum of all three blocks. That maps to a color: 0 black, 100 red, 200 orange, 300 yellow, 400 green, 500 blue, 600 purple, 700 white.

The blocks represent three timescales of typing activity. They don't interact — each one accumulates and decays independently. The color you see is their sum.

### Block 1: "conversation"

half_life: 25s, energy_in: 1.5

This is "am I typing right now?" A 15-second burst at 5 keys/sec reaches ~90 (glowing red). It fades to near black in about 90 seconds. Bursts don't stack much — second burst hits ~110 vs first at ~90. The nonstop typing ceiling is ~270 (orange) but nobody actually types nonstop for minutes.

The short half-life means this block responds to the rhythm of a conversation: type a message, glow red, read the reply, fade. Session and sprint handle the longer accumulation.

### Block 2: "session"

TODO — tuning in progress.

### Block 3: "sprint"

TODO — tuning in progress.

## Scenarios

- **single typing burst**: 75 keys at 5/sec. Tests peak and fade of the conversation block.
- **discord chat**: three bursts with 45s reading pauses. Tests the back-and-forth rhythm.
- **morning session**: 4 hours of coding (10 bursts/hr, 50 keys each). Tests session block accumulation.
- **intense full day**: 8 hours of heavy coding (12 bursts/hr, 60 keys each). Tests session ceiling.
- **normal work week**: 5 days, 6 hours/day. Tests sprint block accumulation.
- **crunch week**: 5 days, 10 hours/day. Tests whether sprint reaches the upper colors.
- **discord then coding**: layering test — does a conversation glow ride on top of a session baseline?
