
# Newton's Law of Cooling

A hot object cools at a rate proportional to how much hotter it is than its surroundings. That's it. One sentence, and it governs everything from a coffee mug on a desk to a cannon barrel after firing.

The equation:

**dT/dt = -k · (T - T_env)**

The rate of temperature change equals a constant times the difference between the object's temperature and the environment's. A hot mug in a cool room cools fast. As it approaches room temperature, the difference shrinks, and the cooling slows. It approaches the environment's temperature asymptotically — always approaching, never arriving.

If we measure temperature as the excess above the environment — writing θ = T - T_env — the equation simplifies to:

**dθ/dt = -k · θ**

Which solves to:

**θ(t) = θ₀ · e^(-kt)**

Pure exponential decay. The excess temperature at any future time is the starting excess multiplied by a shrinking exponential. The curve is the same shape regardless of the starting temperature. A white-hot block and a lukewarm block both take the same amount of time to halve their excess temperature. This timescale — the half-life — depends only on the material properties and geometry of the object, not on how hot it happens to be.

**Half-life = ln(2) / k**

After one half-life, half the excess temperature is gone. After two, three-quarters. After ten, 99.9%. The curve is steep at first and gentle later. This matters for human perception: our eyes perceive brightness roughly logarithmically, so exponential decay in the physical value produces a smooth, natural-feeling fade. Things that cool by Newton's law look right.

Isaac Newton published this observation in 1701, anonymously, in a short paper describing how he used the cooling rates of heated objects to estimate the temperatures of various phenomena, including a kitchen fire and molten iron. The law bears his name, though the mathematical formalization came later. It's a simplification — it assumes the object has a uniform temperature throughout, that the environment stays at a constant temperature, and that the heat transfer coefficient doesn't change. It describes convective and conductive cooling well. At high temperatures, where thermal radiation dominates (following the Stefan-Boltzmann T⁴ law, not a linear relationship), Newton's law is only a rough approximation. For a warm object cooling in air — a mug on a desk, a rod on a workbench — it works well. For a white-hot furnace, it does not.

# Fourier's Rod

## The man

Joseph Fourier was born in Auxerre, France in 1768, orphaned by age nine, and raised by a Benedictine abbey where he showed early talent in mathematics. He was swept up in the French Revolution — first as a supporter, then nearly executed during the Terror. He talked his way out, was appointed to teach at the newly founded École Polytechnique, and caught the attention of Napoleon.

In 1798, Napoleon brought Fourier along on his military expedition to Egypt. Not as a soldier — as a scholar. Fourier served as secretary of the Institut d'Égypte in Cairo, helped organize the scientific survey of Egyptian antiquities that would eventually produce the *Description de l'Égypte*, and served as a diplomatic negotiator. When the French were expelled from Egypt in 1801, Fourier returned to France and was appointed prefect of the Isère department by Napoleon, essentially the governor of a region centered on Grenoble.

It was during his time as prefect — a political administrator, not a professor — that Fourier became obsessed with heat. Some historians believe the obsession was literally born in Egypt. Fourier had been fascinated by the desert climate, the extreme temperature swings between day and night, the way the tombs stayed cool while the surface baked. He reportedly kept his rooms uncomfortably warm and wore heavy coats indoors for the rest of his life. Whether this was medical or psychological, the man was preoccupied with heat.

## The problem

Fourier wanted to understand how heat moves through solid objects. Not the simple case of a uniformly hot object cooling — Newton had that. The harder question: if part of a metal bar is hot and the rest is cold, what happens everywhere along it, at every point, as time passes? Every point along the bar is simultaneously receiving heat from its hotter neighbor on one side and losing heat to its cooler neighbor on the other. Everything is coupled. The temperature at any point depends on the temperatures at nearby points, which are all changing simultaneously.

He wrote down the equation governing this process:

**∂T/∂t = α · ∂²T/∂x²**

The rate of temperature change at any point equals the thermal diffusivity of the material times the curvature of the temperature profile at that point. In plain language: heat flows away from peaks and toward valleys in the temperature profile. Wherever a point is hotter than its neighbors — a peak in the curve — heat rushes away from it. Wherever a point is cooler than its neighbors — a valley — heat flows in.

This is a partial differential equation. Temperature depends on both position and time, and the equation links them. Solving it for an arbitrary starting temperature profile seemed impossible.

## The insight

Fourier asked a strange question: are there any temperature shapes that don't change form as they evolve? That just shrink in place, getting shorter without distorting?

Consider an iron rod, one meter long, with both ends clamped to blocks of ice (held at zero degrees). If the temperature profile along the rod is a sine wave — zero at both ends, a single smooth hump in the middle — something wonderful happens. The curvature of a sine wave is a negative scaled copy of itself. Plug it into the heat equation and the spatial part separates cleanly from the time part. The shape just decays:

**T(x, t) = sin(πx/L) · e^(-t/τ₁)**

The sine shape stays a sine shape forever. It just gets shorter over time. This is mode 1, the fundamental mode. Its time constant τ₁ = L²/(π²α) depends only on the length of the rod and the thermal diffusivity of the material.

But there are more such shapes. Two humps — sin(2πx/L) — also works. It decays four times faster, because the tighter wiggles mean steeper gradients mean faster heat flow. Three humps decays nine times faster. Mode n decays n² times faster than the fundamental.

Each of these is an eigenmode of the system — a natural pattern that maintains its shape as it evolves, only changing in amplitude. The corresponding eigenvalue determines how fast it decays. High-frequency modes (fine spatial detail) die almost instantly. Low-frequency modes (broad, smooth shapes) persist.

## The claim

Here is where Fourier made the leap that changed mathematics. He claimed that any starting temperature profile — any arbitrary shape, no matter how jagged or discontinuous — could be decomposed into a sum of these sinusoidal modes:

**f(x) = A₁·sin(πx/L) + A₂·sin(2πx/L) + A₃·sin(3πx/L) + ...**

The coefficients A₁, A₂, A₃... can be calculated for any function f. This is the Fourier series.

Because each mode decays independently at its own known rate, the solution at any future time is simply:

**T(x, t) = A₁·sin(πx/L)·e^(-t/τ₁) + A₂·sin(2πx/L)·e^(-t/τ₂) + ...**

At t=0, this reproduces the original shape. A fraction of a second later, the high-frequency modes have died, and the sharp features of the original profile have softened. After a short time, mostly mode 1 remains — a single smooth hump that slowly sinks toward zero.

The solution decomposes the impossible problem (a coupled partial differential equation over continuous space and time) into infinitely many trivial problems (independent exponential decays), solves each one, and adds the results. This is the superposition principle, valid because the heat equation is linear.

## The controversy

Fourier presented this work to the French Academy of Sciences in 1807. The committee reviewing it included Lagrange, Laplace, Monge, and Lacroix — among the foremost mathematicians in France. The physics was accepted. The mathematical claim was not.

Lagrange in particular was hostile. The assertion that any function could be represented as a sum of smooth sine waves struck him as absurd. A sawtooth? A step function? A completely arbitrary curve? As a sum of sines? He couldn't accept it, and as the most senior mathematician in France, his opposition carried weight.

The Academy refused to publish the memoir. Fourier continued to develop the work, and in 1822 he finally published it as *Théorie analytique de la chaleur* — The Analytical Theory of Heat. By this time Lagrange had died, and the mathematical community was beginning to come around, though the rigorous foundations were far from settled.

Fourier was right. But proving exactly when and how Fourier series converge took another century of mathematics. Dirichlet gave the first rigorous convergence proof for a broad class of functions in 1829. Riemann extended the theory in the 1850s. The question of whether a Fourier series converges *pointwise almost everywhere* for any square-integrable function remained open until Lennart Carleson proved it in 1966. He was awarded the Abel Prize in 2006 in part for this result. A claim from 1807, fully proved in 1966.

## The reach

Fourier invented the series to solve one problem: heat flow in metal. It turned out to be one of the most universal tools in mathematics.

Any signal — sound, light, radio, electrical — can be decomposed into its constituent frequencies using Fourier analysis. This is the foundation of signal processing. An audio engineer looking at a spectrogram is performing Fourier's decomposition on sound waves. A radio receiver selecting a station is isolating one mode from a superposition of signals.

The MP3 audio format works by transforming audio into frequency components, then discarding the ones human ears can't hear. JPEG image compression does something similar in two spatial dimensions, using the closely related Discrete Cosine Transform. CT scans reconstruct cross-sectional images of the body by inverting Fourier transforms of X-ray absorption data. MRI machines encode spatial information in the frequency of nuclear magnetic resonance signals, then Fourier-transform them into images.

Quantum mechanics is written in the language of Fourier analysis. The Heisenberg uncertainty principle is a direct consequence of the mathematical properties of Fourier transforms — a function that is narrow in position space must be broad in frequency space, and vice versa. This isn't an analogy. The quantum wavefunction in position space and in momentum space are Fourier transforms of each other.

None of this was anticipated. Fourier was a political administrator who kept his rooms too warm and wanted to understand why one end of a metal bar gets hot before the other. The tool he built for that purpose turned out to be fundamental to the description of the physical world. Every MP3, every JPEG, every MRI, every radio, every quantum calculation is a descendant of a Frenchman's obsession with heat.

# The Discrete Rod

## The same problem, on a grid

Fourier's rod is a continuous object — temperature is defined at every point along an unbroken line. This is elegant for mathematics but impossible for computation. A computer can't store infinitely many values. To simulate the rod, we have to break it into a finite number of pieces.

Take the same iron rod, one meter long, with both ends clamped to ice at zero degrees. Instead of treating it as a continuous bar, divide it into N blocks of equal size and equal mass. Each block has a single temperature — the average over its small segment of the rod. Heat flows between adjacent blocks, and the two end blocks drain to the ice walls.

This is Fourier's problem, discretized.

## The setup

N blocks in a row. All the same mass M, all the same material. The left ice wall sits to the left of block 1. The right ice wall sits to the right of block N. Each block exchanges heat with its neighbors, and the two outermost blocks additionally exchange heat with their adjacent ice wall, which is fixed at zero. Between any two adjacent blocks, heat flows proportional to their temperature difference:

**flow = k · (T_a - T_b)**

The constant k is the thermal coupling between neighbors. It depends on the material's conductivity, the cross-sectional area of the rod, and the size of each block. For a given rod divided into N equal pieces, k is determined — it's not a free parameter.

The ice walls are Dirichlet boundaries — fixed at zero, the same as in Fourier's continuous rod. All N blocks are free to evolve.

For an initial condition, heat the middle of the rod — give the center blocks a high temperature while the rest start at zero. A triangle profile works: temperature ramping up from zero at the left to a peak at the center, then back down to zero at the right. This is the same starting condition Fourier analyzed.

## The update rule

Each block's temperature changes based on the heat it exchanges with its two neighbors. For a block in the interior:

**dT_n/dt = k · (T_{n-1} - 2·T_n + T_{n+1}) / C**

where C = M·c is the thermal capacitance of each block — the product of its mass and the specific heat capacity of the material. This is the amount of energy needed to raise the block's temperature by one degree. A block with large thermal capacitance absorbs a lot of heat with little temperature change.

This expression — the temperature to the left, minus twice the center, plus the temperature to the right — is the discrete version of Fourier's second derivative ∂²T/∂x². It measures how different a block's temperature is from the average of its neighbors. If a block is hotter than its neighbors, this quantity is negative, and the block cools. If cooler, it warms. The system is always smoothing itself out.

For the blocks at the boundaries, one neighbor is the ice wall at zero.

In a simulation, time is discretized too. Each timestep, every block's temperature is updated according to this rule. The system evolves frame by frame.

## What happens

The simulation begins with the triangle profile — hot in the middle, cold at the edges. In the first few timesteps, the blocks near the peak lose heat rapidly. The peak flattens. The blocks on either side of the peak warm slightly, receiving heat from the center.

Over time, the sharp triangle softens into a smooth hump. The hump sinks. Eventually only a gentle curve remains, warm in the middle and tapering to zero at the ice walls. This last shape sinks slowly and uniformly, maintaining its form as it decays.

This is exactly what Fourier's continuous solution predicts. The high-frequency detail — the sharp peak of the triangle — is carried by high-order modes that decay quickly. What remains is mode 1, the fundamental, which is a smooth half-sine and decays at the slowest rate.

## The eigenmodes

The discrete system has exactly N eigenmodes — one for each block. These are the natural patterns that, once established, decay without changing shape.

For equal-mass blocks with ice on both ends, the eigenmodes are discrete samples of Fourier's sine waves. Mode 1 is the values of sin(πx/L) sampled at N points — a single smooth hump. Mode 2 is sin(2πx/L) sampled — two humps, one positive, one negative. Mode 3 is three humps. And so on, up to mode N, which alternates sign at every block — the sharpest zigzag N points can produce.

Each mode decays exponentially at its own rate. The higher modes decay faster because they have steeper gradients between adjacent blocks, driving more rapid heat flow. The fundamental mode has the gentlest gradient and persists longest.

Any starting temperature profile — any set of N block temperatures — can be decomposed into a sum of these N modes. Each mode decays independently. The temperature of any block at any future time is the sum of the mode contributions at that block.

This is Fourier's method, operating on a finite set of points rather than a continuous function.

## The convergence

With 4 blocks, the triangle looks blocky and the eigenmodes are coarse approximations of sine waves. But the qualitative behavior is correct: fast modes die first, the fundamental persists, and the system smooths itself toward zero.

With 10 blocks, the triangle looks like a triangle and the first few eigenmodes are close to their continuous counterparts.

With 100 blocks, the simulation is nearly indistinguishable from the exact continuous solution. The discrete eigenvalues converge to the Fourier decay rates. The discrete modes converge to the sine waves. The approximation becomes as precise as you need.

This is the finite difference method — one of the foundational techniques of computational physics. Replace continuous derivatives with differences between neighbors on a grid, and solve the resulting system step by step. The same approach applies to fluid dynamics, electromagnetics, structural mechanics, and anywhere else a partial differential equation governs a physical process.

In electrical engineering, the same mathematical structure appears as a resistor-capacitor ladder network: charge plays the role of heat, voltage plays temperature, resistors play the thermal coupling, and capacitors play the thermal capacitance. The equations are identical. The physics is different. The math doesn't care.
