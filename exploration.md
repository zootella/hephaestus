
# Exploration of an experiment

## The laboratory

The experiment takes place in a room with no air. The floor is made of copper, massive enough that its temperature never changes — it just absorbs heat from anything sitting on it.

On the floor can be arranged some number of solid copper blocks, side by side. Each block is like a cone with its tip shaved off, or a trapezoid — wider at one end, narrower at the other, circular on top and bottom but not the same diameter. Each one sits flat on the floor. Each has its own top area facing the ceiling and its own bottom area in contact with the floor. These two areas can differ.

Far above on the ceiling is an energy source. When it fires, it floods the room with a flash of energy. Each block receives energy in proportion to how much of that flash its top surface catches — a wider top catches more.

Each block has a thermometer attached to it and there is a clock on the wall. We are recording temperature versus time for all of them, and printing the graphs.

## Lumped capacitance

We treat each block as having one temperature — not warmer at the top and cooler at the bottom, but one number, uniform throughout, at every moment. This is called the lumped capacitance assumption: we imagine that heat distributes instantly within the block, so there are no internal gradients. The only temperature differences that matter are between the block and the floor beneath it.

## The properties of our lab

Before any math, here is everything we need to describe the experiment.

### The room

| Role | Name | Units | Description |
|------|------|-------|-------------|
| constant | floor_temp | kelvin | Temp of the massive floor, which never changes |
| constant | flash_intensity | joules / square meter | Energy per unit area delivered by a flash from above |

*floor_temp* is the temperature of the floor, which because it is so massive, never changes. It just absorbs heat from any and all blocks sitting on it. They start at this temperature, cool back toward it after being hit, and can never drop below it.

*flash_intensity* describes the strength of the flash — how many joules land per square meter of surface facing upward. It exists independently of the blocks. The flash illuminates the entire floor whether there are ten blocks present, one, or none.

### A block

| Role | Name | Units | Description |
|------|------|-------|-------------|
| material | specific_heat | joules / (kilogram × kelvin) | Energy needed to raise 1 kg of this material by 1 kelvin — for copper, 385 |
| interface | conductance | watts / (square meter × kelvin) | How easily heat passes across the interface between this block and the floor |
| shape | mass | kilograms | How much material is in this block |
| shape | top_area | square meters | Surface area facing the ceiling — catches energy from the flash |
| shape | bottom_area | square meters | Surface area in contact with the floor — drains heat downward |
| output | temp | kelvin | We calculate the block's current temperature |

*specific_heat* is a property of the material. All our blocks are copper, so it is the same for all of them. To raise 1 kg of copper by 1 degree, you need 385 joules. To raise 2 kg by 1 degree, you need 770. The product of a block's *mass* and *specific_heat* is called its thermal capacitance — the total energy needed to change that block's temperature by one degree, in joules per kelvin.

*mass*, *top_area*, and *bottom_area* are the three inputs that can differ between blocks. Everything else — the material, the contact, the floor, the flash — is shared. *temp* starts at *floor_temp* and the two operations below update it over time.

## What happens when the flash hits

The flash fires and delivers *flash_intensity* × *top_area* joules to the block. How much does the temperature rise?

```
temp_after = temp_before + flash_intensity × top_area / (mass × specific_heat)
```

The units: joules per square meter times square meters gives joules — the energy caught. Divided by kilograms times joules per kilogram per kelvin — the kilograms cancel and the joules cancel, leaving kelvin. That's the temperature rise from one flash.

A block with a wider *top_area* catches more energy and heats up more. A block with more *mass* has more thermal capacitance and heats up less. The top catches; the mass resists.

## What happens between flashes: Newton's law of cooling

In 1701, Isaac Newton published an observation about hot objects: they cool at a rate proportional to how much hotter they are than their surroundings. Not proportional to their absolute temperature — proportional to the excess. A block at 500 K on a 300 K floor cools at the same rate as a block at 200 K on a 0 K floor, because both are 200 K above their surroundings.

This is Newton's law of cooling:

```
dT/dt = -(conductance × bottom_area) / (mass × specific_heat) × (temp - floor_temp)
```

In words: the rate of temperature change equals the drain rate (conductance times bottom area) divided by the thermal capacitance (mass times specific heat), times the current excess above the floor. The minus sign means the temperature is falling.

The units: *conductance* × *bottom_area* is watts per square meter per kelvin times square meters, which gives watts per kelvin — the drain rate. Divided by *mass* × *specific_heat* in joules per kelvin — the kelvins cancel, leaving watts per joule. Since a watt is a joule per second, this simplifies to 1/seconds. Multiply by the excess temperature in kelvin, and the result is kelvin per second — a rate of temperature change.

Three things make a block cool faster.

Being much hotter than the floor increases the excess, which drives more heat flow through the base.

Having a wider *bottom_area* increases the drain rate — more surface in contact with the floor means more square meters through which heat can escape.

Having less *mass* means less thermal capacitance. Think of thermal capacitance as how much energy is backing up each degree of temperature. A heavy block has a lot of energy behind every degree — you have to pull out many joules before the temperature drops by one. A light block has very little energy behind each degree — pull out a few joules and the temperature drops immediately.

## Exponential decay and half-life

Newton's law has a remarkable consequence. Because the cooling rate is proportional to the current excess, and the excess is shrinking as the block cools, the cooling slows down as it progresses. The result is exponential decay — a curve that is steep at first and gentle later.

The key property of exponential decay is that it has a constant half-life: the time for the excess to drop by half is always the same, regardless of where it starts. It takes the same amount of time to go from 1000 K above the floor to 500 K above as it does to go from 500 K above to 250 K above. The block approaches *floor_temp* asymptotically — always getting closer, never quite arriving.

After one half-life, the excess is 50% of where it started. After two, 25%. After three, 12.5%. After ten, about 0.1%.

## All together

```javascript
// the room
const floor_temp      = 293     // kelvin — room temperature
const flash_intensity = 3e9     // joules / square meter — an absurdly powerful flash

// the material — look these up for copper
const specific_heat = 385       // joules / (kilogram × kelvin)
const conductance   = 20_000    // watts / (square meter × kelvin) — copper on copper

// the block — turn these knobs
let mass        = 907           // kilograms — a short ton of copper
let top_area    = 0.10          // square meters — 36cm diameter circular top
let bottom_area = 0.25          // square meters — 56cm diameter circular footprint
let temp        = floor_temp    // kelvin — starts at floor temperature

// derived from the knobs above
const hit_energy = flash_intensity * top_area
const half_life  = mass * specific_heat * Math.log(2) / (conductance * bottom_area)

// a flash hits: energy arrives from above, temperature instantly rises
function hit() {
  temp = temp + hit_energy / (mass * specific_heat)
}

// time passes: the block cools toward the floor
function later(delay) {
  let excess = temp - floor_temp  // extra heat we're draining into the floor
  temp = floor_temp + (excess * Math.pow(0.5, (delay / half_life)))
}
```

The `hit` function is the flash equation from earlier: energy caught divided by thermal capacitance gives kelvin. The `later` function is Newton's law resolved into a half-life: the excess above the floor decays by however many halvings fit into the delay.

The half-life calculation is the bridge between them. It takes the thermal capacitance (*mass* × *specific_heat*) and divides by the drain rate (*conductance* × *bottom_area*). The ln(2) converts from the exponential decay constant to a half-life in seconds.

## What each knob does

Each block has three inputs: *mass*, *top_area*, and *bottom_area*. Each one has a distinct role.

**mass** appears in both `hit` and `later`. More mass means a smaller temperature rise per flash and also a longer half-life. It is the only knob that touches both sides. Changing mass always affects everything.

**top_area** appears only in `hit`. A wider top catches more energy per flash. It has no effect on how fast the block cools. It only controls how much energy arrives from above.

**bottom_area** appears only in the half-life calculation, which feeds `later`. A wider base means a higher drain rate and a shorter half-life. It has no effect on how much energy the flash delivers. It only controls how fast energy escapes below.

No two changes are equivalent. Doubling the mass is not the same as halving the top area — both reduce the flash response, but only mass also slows the cooling. Doubling the bottom area is not the same as halving the mass — both speed up the cooling, but only mass also changes the flash response.
