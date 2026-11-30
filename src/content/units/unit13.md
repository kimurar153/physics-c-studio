---
unit: 13
title: Electromagnetic Induction
course: em
topics: [Magnetic flux, "Faraday's and Lenz's laws", Motional EMF, Inductance, LR circuits, LC circuits]
interactive: [sim:sliding-rod, board:RL circuit, board:LC oscillation]
---

## Summary

Magnetic flux measures how much magnetic field passes through a surface. **Faraday's law** says that
whenever the flux through a loop changes, an EMF appears around that loop. What matters is how
*fast* the flux changes, not how large it is. The flux can change because the field changes,
because the area changes, or because the loop turns.

**Lenz's law** gives the direction, which is the meaning of the minus sign in Faraday's law. The
induced current makes its own field, and that field opposes the *change* in flux. If flux into the
page is growing, the induced field inside the loop points out of the page. If flux into the page is
shrinking, the induced field points into the page to prop it up. Lenz's law is energy conservation:
a generator is hard to turn because the induced current pushes back on whatever drives it.

A conductor moving through a field has a **motional EMF**, because the magnetic force pushes its
charges along its length. In a closed loop, the work done by the outside pull becomes kinetic energy
of the conductor and heat in the resistance.

A coil also responds to changes in its own flux. That is **inductance**: an inductor opposes any
change in its current with an EMF of size $L\,dI/dt$. So its current cannot jump. With a resistor,
the current approaches its final value exponentially. With a capacitor and no resistance, the
current and charge oscillate, exactly like a mass on a spring.

## Key equations

### Flux and induced EMF

$$
\Phi_B = \int \vec{B}\cdot d\vec{A} \qquad \Phi_B = BA\cos\theta \ \text{(uniform field, flat loop)}
$$

$$
\mathcal{E} = -N\frac{d\Phi_B}{dt} \qquad \oint \vec{E}\cdot d\vec{\ell} = -\frac{d\Phi_B}{dt}
$$

- $\Phi_B$: magnetic flux through one turn (Wb, where 1 Wb = 1 T·m²).
- $\vec{B}$, $B$: magnetic field and its size (T).
- $d\vec{A}$: a small piece of area, pointing perpendicular to the surface (m²). $A$: total area (m²).
- $\theta$: angle between the field and the *normal* to the loop (rad, or degrees).
- $\mathcal{E}$: induced EMF (V).
- $N$: number of turns, all with the same flux (no unit).
- $t$: time (s).
- $\vec{E}$: induced electric field (N/C). $d\vec{\ell}$: a small step around the closed path (m). The
  second form is for one loop at rest, and shows that a changing magnetic field makes an electric
  field that is not conservative.

### Motional EMF

$$
\mathcal{E} = \int (\vec{v}\times\vec{B})\cdot d\vec{\ell} \qquad \mathcal{E} = B\ell v \ \text{(rod, velocity, and uniform field all perpendicular)}
$$

$$
I = \frac{\mathcal{E}}{R} \qquad F_B = I\ell B = \frac{B^2\ell^2 v}{R} \qquad P = I^2R
$$

- $\mathcal{E}$: motional EMF (V). $\vec{B}$, $B$: magnetic field and its size (T).
- $\vec{v}$, $v$: velocity of the rod and its size (m/s).
- $\ell$: length of the rod between the rails (m). $d\vec{\ell}$: a small step along the rod (m).
- $I$: induced current (A). $R$: total resistance of the loop (Ω).
- $F_B$: magnetic force on the rod, directed against its motion (N).
- $P$: power turned into heat (W).

For a rod of mass $m$ (kg) pulled from rest at $t = 0$ by a constant force $F$ (N) with no friction,
Newton's second law is a separable differential equation:

$$
m\frac{dv}{dt} = F - \frac{B^2\ell^2}{R}v \quad\Rightarrow\quad v(t) = v_t\left(1 - e^{-t/\tau}\right), \qquad v_t = \frac{FR}{B^2\ell^2}, \qquad \tau = \frac{mR}{B^2\ell^2}
$$

- $v_t$: terminal speed (m/s). $\tau$: time constant (s).
- $m$, $F$, $t$, and the other symbols are defined above.

### Inductance

$$
L = \frac{N\Phi_B}{I} \qquad \mathcal{E}_L = -L\frac{dI}{dt} \qquad L_{\text{solenoid}} = \frac{\mu_0 N^2 A}{d} \qquad U_L = \frac{1}{2}LI^2
$$

- $L$: inductance (H). $\Phi_B$: flux through each turn made by the coil's own current (Wb).
- $N$: number of turns (no unit). $I$: current in the inductor (A). $t$: time (s).
- $\mathcal{E}_L$: self-induced EMF (V).
- $\mu_0 = 4\pi\times 10^{-7}$ T·m/A: vacuum permeability.
- $A$: cross-sectional area of the solenoid (m²). $d$: its length (m), much longer than it is wide.
- $U_L$: energy stored in the inductor's magnetic field (J).

### LR circuits

$$
V_0 - IR - L\frac{dI}{dt} = 0 \quad\Rightarrow\quad I(t) = \frac{V_0}{R}\left(1 - e^{-t/\tau}\right), \qquad \tau = \frac{L}{R}
$$

$$
\text{Decay, with no battery:}\quad I(t) = I_0\,e^{-t/\tau}
$$

- $V_0$: battery voltage (V). $R$: total series resistance (Ω). $L$: inductance (H).
- $I$: current (A). $t$: time since the switch closed, or since the decay began (s).
- $\tau$: time constant (s). $I_0$: current when the decay begins (A).
- The rising form assumes $I = 0$ at $t = 0$. Just after the switch closes the inductor acts like an
  open circuit. Long after, it acts like a plain wire.

### LC circuits

$$
\frac{Q}{C} + L\frac{dI}{dt} = 0,\quad I = \frac{dQ}{dt} \quad\Rightarrow\quad \frac{d^2Q}{dt^2} = -\frac{1}{LC}Q, \qquad \omega = \frac{1}{\sqrt{LC}}
$$

$$
Q(t) = Q_{\max}\cos(\omega t + \phi) \qquad I_{\max} = \omega Q_{\max} \qquad T = \frac{2\pi}{\omega} = 2\pi\sqrt{LC}
$$

$$
\frac{Q^2}{2C} + \frac{1}{2}LI^2 = \frac{Q_{\max}^2}{2C} = \frac{1}{2}LI_{\max}^2
$$

- $Q$: charge on the plate that positive current flows into (C). $Q_{\max}$: its largest value (C).
- $C$: capacitance (F). $L$: inductance (H). $I$: current (A). $I_{\max}$: its largest value (A).
- $\omega$: angular frequency (rad/s). $T$: period (s). $t$: time (s).
- $\phi$: phase angle set by the starting conditions (rad).
- These are for an inductor and a capacitor alone, with no resistance and no battery in the loop.

## Worked example

**Problem.** An ideal inductor with $L = 0.20$ H, a resistor with $R = 50$ Ω, and a battery with
$V_0 = 10$ V are in series with an open switch. The switch closes at $t = 0$.

(a) Derive $I(t)$ and find when the current reaches 0.15 A.

(b) After a long time, how much energy is in the inductor?

(c) Then the inductor is switched out of that circuit and across an uncharged capacitor with
$C = 5.0$ µF, so quickly that its current is not interrupted. There is no resistance in the new
loop, and the battery is not part of it. Restart the clock at $t = 0$. Derive $Q(t)$ for the
capacitor, then find its largest voltage and when it first happens.

### Solution

**Step 1: loop rule.** Going around with the current, the battery raises the potential by $V_0$, the
resistor drops it by $IR$, and the inductor opposes the growing current:

$$
V_0 - IR - L\frac{dI}{dt} = 0 \quad\Rightarrow\quad \frac{dI}{dt} = \frac{R}{L}\left(\frac{V_0}{R} - I\right)
$$

**Step 2: separate and integrate.** The current starts at 0 because it cannot jump:

$$
\int_0^{I} \frac{dI'}{V_0/R - I'} = \int_0^{t} \frac{R}{L}\,dt' \quad\Rightarrow\quad -\ln\left(\frac{V_0/R - I}{V_0/R}\right) = \frac{R}{L}t
$$

$$
I(t) = \frac{V_0}{R}\left(1 - e^{-Rt/L}\right) = (0.20\ \text{A})\left(1 - e^{-t/\tau}\right), \qquad \tau = \frac{L}{R} = \frac{0.20}{50} = 4.0\times 10^{-3}\ \text{s}
$$

**Step 3: solve for the time.** Set $I = 0.15$ A, so $1 - e^{-t/\tau} = 0.75$ and $e^{-t/\tau} = 0.25$:

$$
t = \tau\ln 4 = (4.0\times 10^{-3}\ \text{s})(1.386) = 5.55\times 10^{-3}\ \text{s}
$$

**Step 4: energy after a long time.** The current is steady at $I_0 = V_0/R = 0.20$ A, so

$$
U_L = \frac{1}{2}LI_0^2 = \frac{1}{2}(0.20)(0.20)^2 = 4.0\times 10^{-3}\ \text{J}
$$

**Step 5: the LC loop.** Let $Q$ be the charge on the plate the current flows into, so $I = dQ/dt$.
The loop rule has only two terms:

$$
\frac{Q}{C} + L\frac{dI}{dt} = 0 \quad\Rightarrow\quad \frac{d^2Q}{dt^2} = -\frac{1}{LC}Q
$$

This is the equation of simple harmonic motion. Its general solution is
$Q = a\cos\omega t + b\sin\omega t$, where $a$ and $b$ are constants (C). Differentiating twice gives
$-\omega^2 Q$, so it works if

$$
\omega = \frac{1}{\sqrt{LC}} = \frac{1}{\sqrt{(0.20)(5.0\times 10^{-6})}} = \frac{1}{\sqrt{1.0\times 10^{-6}}} = 1000\ \text{rad/s}
$$

**Step 6: starting conditions.** $Q(0) = 0$ gives $a = 0$. The current is continuous, so
$I(0) = b\,\omega = I_0$ and $b = I_0/\omega$:

$$
Q(t) = \frac{I_0}{\omega}\sin\omega t = (2.0\times 10^{-4}\ \text{C})\sin(1000\,t), \qquad I(t) = \frac{dQ}{dt} = (0.20\ \text{A})\cos(1000\,t)
$$

with $t$ in seconds.

**Step 7: largest voltage.** The charge first peaks when $\omega t = \pi/2$:

$$
V_{\max} = \frac{Q_{\max}}{C} = \frac{2.0\times 10^{-4}}{5.0\times 10^{-6}} = 40\ \text{V}, \qquad t = \frac{\pi/2}{1000} = 1.57\times 10^{-3}\ \text{s}
$$

**Check with energy.** At the peak, the capacitor holds
$\frac{1}{2}CV_{\max}^2 = \frac{1}{2}(5.0\times 10^{-6})(40)^2 = 4.0\times 10^{-3}$ J, the same as step 4.
The 40 V is four times the battery voltage. Nothing is wrong: the energy stored in the inductor sets
it, not the battery.

## Try it

### Sliding rod sim

The field points into the page and the rod moves right. The sim calls the rod length $L$, so its
"EMF = BLv" is $B\ell v$ above. The sim opens with $B = 0.5$ T, rod length 40 cm, resistance 0.2 Ω,
mass 100 g, pull 0.2 N, and starting speed 0. Each run lasts five time constants, so the last
readings are slightly short of their final values. The sim writes small values with prefixes, so 0.2 Ω
reads 200 mΩ. Predict before you press **Play**.

1. Leave the sliders alone. Use Lenz's law to predict which way the current flows in the rod, then
   check the blue arrow. Compute the terminal speed and the time constant, and check both readings.
2. **Double the field** to 1 T. What happens to the terminal speed, the time constant, and the
   current near the end of the run? Check: the speed and the time constant each drop to one quarter
   (0.25 m/s and 0.125 s). The current drops to one half (about 0.5 A), because $I\ell B$ still has
   to balance the same pull.
3. Set the field back to 0.5 T and **double the resistance** to 0.4 Ω. Will the current near the end
   be larger, smaller, or the same as in step 1? Use a force balance on the rod to explain.
4. Set the resistance back to 0.2 Ω, the pull to 0, and the starting speed to 2 m/s. Predict the
   total heat in R. Then predict whether doubling the resistance changes that total, or only how long
   the rod takes to stop. Check both: the heat ends at 0.2 J either way, all of the starting kinetic
   energy.

### RL circuit on the board

The preset has a 5 V battery, a 100 Ω resistor, and a 0.1 H inductor, and the scope already plots the
inductor's current. If your board holds a circuit of your own, the app asks before replacing it.
Turn Predict mode off if it is on, since it hides the scope.

1. Predict the current at $t = 1$ ms and after a long time. Set **Speed** to 0.25×, press **Play**,
   and **Pause** near 1 ms. Check: about 31.6 mA, then 50 mA.
2. Press **Reset**, set **Speed** to 4×, then select the resistor and **double R** to 200 Ω. Predict the new $\tau$, the
   final current, and the starting slope $dI/dt$. Run it. Check: 0.5 ms, 25 mA, and the same 50 A/s
   as before, because at the first instant $V_0 = L\,dI/dt$.
3. While current is flowing, pause and open the switch. Read the board's warning, then explain it
   with $\mathcal{E}_L = -L\,dI/dt$.

### LC oscillation on the board

This loop has a 5 V battery in it as well as the 10 mH inductor and the 100 µF capacitor, so energy
moves among all three: the battery supplies energy while the current flows forward and takes it
back while the current reverses. The loop rule is $V_0 - Q/C - L\,dI/dt = 0$. The battery shifts the
center of the capacitor's swing to 5 V, but $\omega$ is still $1/\sqrt{LC}$.

1. Before running, predict the capacitor's largest voltage and its voltage at the moment the current
   is largest. (Hint: where is $dI/dt = 0$?) Select the inductor and press **Plot I** to add its
   current to the scope, then press **Play**. Check: 10 V, and the current peaks at 0.5 A when the
   capacitor is at 5 V.
2. Press **Reset** and change C to 400 µF. Predict the new period, the capacitor's largest voltage,
   and the largest current. Check: the period doubles to about 12.6 ms, the voltage still peaks at
   10 V, and the current peak doubles to 1 A.

## Common mistakes

- **Thinking a large flux means a large EMF.** EMF depends on the *rate of change* of flux. Flux can
  be at its maximum while the EMF is zero.
- **Opposing the field instead of the change.** If flux is decreasing, the induced field points the
  *same* way as the original field inside the loop.
- **Measuring the angle from the plane of the loop.** In $\Phi_B = BA\cos\theta$, the angle is between
  the field and the normal. If a problem gives the angle to the plane, subtract it from 90°.
- **Forgetting the turns.** A coil of $N$ turns has $N$ times the EMF of one loop.
- **Using $BA$ when the field is not uniform.** If $B$ depends on position, integrate. For example,
  near a long wire, use thin strips on which $B$ is constant.
- **Counting energy twice.** The work done against the magnetic force *is* the heat in the resistor.
  Do not add them together.
- **Mixing up the limits for inductors and capacitors.** At first, an inductor with no current acts
  like an open circuit and an uncharged capacitor acts like a wire. After a long time with a DC
  source, they trade roles.
- **Letting an inductor's current jump.** The current is continuous, but the voltage across the
  inductor can jump, even past the battery voltage.
- **Expecting more resistance to slow an LR circuit.** For RC, $\tau = RC$, but for LR,
  $\tau = L/R$, so more resistance makes it *faster*.
- **Assuming LC energy always moves only between L and C.** That holds when nothing else is in the
  loop. A battery in the loop also supplies and takes back energy.
