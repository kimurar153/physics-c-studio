---
unit: 7
title: Oscillations
course: mechanics
topics: [Simple harmonic motion, Period and frequency, Energy in SHM, Simple pendulums, Physical pendulums]
interactive: [sim:oscillator]
---

## Summary

An object oscillates when a **restoring force** always pulls it back toward an equilibrium point.
If that force (or torque) is proportional to the displacement, the motion is **simple harmonic
motion** (SHM). Newton's second law then becomes a differential equation of the form
$\frac{d^2x}{dt^2} = -\omega^2 x$: the acceleration is proportional to the displacement and points
the other way. Whenever you can rearrange a problem into that form, you can read off $\omega$
without solving anything else.

The solution is a sine or cosine, $x = A\cos(\omega t + \varphi)$. The **angular frequency**
$\omega$ comes from the physics (the spring constant and mass, or gravity and the pendulum's
shape). The **amplitude** $A$ and the **phase** $\varphi$ come only from how the motion starts.
That is why the period of an ideal spring does not depend on how far you pull it.

As the object moves, energy trades back and forth between kinetic and potential, and the total
stays the same if there is no friction. The speed is largest at equilibrium, where the potential
energy is smallest. The total energy is $\frac{1}{2}kA^2$, so it grows with the square of the
amplitude.

A **pendulum** is not exactly simple harmonic. Gravity's torque is proportional to $\sin\theta$,
not $\theta$. For small angles $\sin\theta \approx \theta$ (in radians), and the motion is close to
SHM. A **simple pendulum** has all its mass at one distance $L$ from the pivot. A **physical
pendulum** is any rigid body swinging about a pivot; its period depends on its moment of inertia
about the pivot and on how far its center of mass is from the pivot. At larger angles the true
period of either one is longer than the small-angle formula says.

## Key equations

### The SHM equation and its solution

$$
\frac{d^2x}{dt^2} = -\omega^2 x \quad\Longrightarrow\quad x(t) = A\cos(\omega t + \varphi)
$$

- $x$: displacement from equilibrium (m).
- $t$: time (s).
- $\omega$: angular frequency (rad/s).
- $A$: amplitude, the largest displacement (m).
- $\varphi$: phase constant, set by the starting position and velocity (rad).

### Velocity and acceleration

$$
v = \frac{dx}{dt} = -A\omega\sin(\omega t + \varphi), \qquad a = \frac{dv}{dt} = -A\omega^2\cos(\omega t + \varphi) = -\omega^2 x
$$

- $v$: velocity (m/s). Its largest size is $v_{\max} = A\omega$.
- $a$: acceleration ($\text{m/s}^2$). Its largest size is $a_{\max} = A\omega^2$.
- $A$, $\omega$, $t$, $\varphi$, $x$: as above.

### Period and frequency

$$
\omega = 2\pi f = \frac{2\pi}{T}
$$

- $\omega$: angular frequency (rad/s).
- $f$: frequency, cycles per second (Hz).
- $T$: period, the time for one full cycle (s).

### Mass on a spring

$$
\omega = \sqrt{\frac{k}{m}}, \qquad T = 2\pi\sqrt{\frac{m}{k}}
$$

- $k$: spring constant (N/m).
- $m$: mass of the oscillating object (kg). The spring is treated as massless.
- $T$: period (s). This also holds for a vertical spring; gravity only moves the equilibrium point.

### Energy in SHM

$$
E = \frac{1}{2}mv^2 + \frac{1}{2}kx^2 = \frac{1}{2}kA^2, \qquad v = \pm\,\omega\sqrt{A^2 - x^2}
$$

- $E$: total mechanical energy, constant without friction (J).
- $m$: mass (kg).
- $v$: velocity at displacement $x$ (m/s).
- $k$: spring constant (N/m).
- $x$: displacement from equilibrium (m).
- $A$: amplitude (m).
- $\omega$: angular frequency (rad/s).

### Simple pendulum (small angles)

$$
\frac{d^2\theta}{dt^2} = -\frac{g}{L}\sin\theta \approx -\frac{g}{L}\theta, \qquad T = 2\pi\sqrt{\frac{L}{g}}
$$

- $\theta$: angle from the vertical (rad).
- $g$: free fall acceleration, $9.8\ \text{m/s}^2$ near Earth's surface.
- $L$: distance from the pivot to the bob's center (m).
- $T$: period (s), valid when $\theta$ stays small enough that $\sin\theta \approx \theta$.

### Physical pendulum (small angles)

$$
I\frac{d^2\theta}{dt^2} = -mgd\sin\theta \approx -mgd\,\theta, \qquad T = 2\pi\sqrt{\frac{I}{mgd}}
$$

- $I$: moment of inertia about the pivot ($\text{kg·m}^2$). Use the parallel axis theorem,
  $I = I_{\text{cm}} + md^2$, where $I_{\text{cm}}$ is the moment of inertia about the center of
  mass ($\text{kg·m}^2$).
- $m$: mass of the body (kg).
- $g$: free fall acceleration ($\text{m/s}^2$).
- $d$: distance from the pivot to the center of mass (m).
- $\theta$: angle of the body from its hanging position (rad).
- $T$: period (s).

## Worked example

**Problem.** A uniform meter stick (length $L = 1.00\ \text{m}$, mass $m = 0.200\ \text{kg}$) hangs
from a frictionless horizontal pin through the 25 cm mark, so the pivot is $d = 0.25\ \text{m}$
from its center. It is pulled aside to $\theta_0 = 0.10\ \text{rad}$ and released from rest. Use
$g = 9.8\ \text{m/s}^2$.

(a) Write the equation of motion and find the period for small oscillations.

(b) Write $\theta(t)$ and find the largest speed of the stick's lower end.

### Solution to (a)

**Step 1. Moment of inertia about the pin.** By the parallel axis theorem,

$$
I = \frac{1}{12}mL^2 + md^2 = \frac{(0.200)(1.00)^2}{12} + (0.200)(0.25)^2 = 0.016667 + 0.012500 = 0.029167\ \text{kg·m}^2.
$$

**Step 2. Torque.** Gravity acts at the center of mass, a distance $d$ from the pin. When the stick
is at angle $\theta$, its torque about the pin is $\tau = -mgd\sin\theta$. The minus sign means it
turns the stick back toward $\theta = 0$.

**Step 3. Equation of motion.** Newton's second law for rotation, $\tau = I\alpha$, with
$\alpha = \frac{d^2\theta}{dt^2}$:

$$
I\frac{d^2\theta}{dt^2} = -mgd\sin\theta \approx -mgd\,\theta
\quad\Longrightarrow\quad
\frac{d^2\theta}{dt^2} = -\frac{mgd}{I}\,\theta.
$$

The small-angle step is fair here: at 0.10 rad, $\sin\theta$ differs from $\theta$ by less than
0.2%.

**Step 4. Read off $\omega$.** This has the SHM form $\frac{d^2\theta}{dt^2} = -\omega^2\theta$, so

$$
\omega^2 = \frac{mgd}{I} = \frac{(0.200)(9.8)(0.25)}{0.029167} = \frac{0.490}{0.029167} = 16.8\ \text{s}^{-2},
\qquad \omega = 4.099\ \text{rad/s}.
$$

**Step 5. Period.**

$$
T = \frac{2\pi}{\omega} = \frac{2\pi}{4.099} = 1.53\ \text{s}.
$$

The mass cancels: $\frac{mgd}{I} = \frac{gd}{L^2/12 + d^2}$. A simple pendulum with the same period
would have length $\frac{I}{md} = \frac{L^2/12 + d^2}{d} = 0.583\ \text{m}$.

### Solution to (b)

**Step 1. The solution.** Released from rest at $\theta_0$, the phase is zero:

$$
\theta(t) = \theta_0\cos(\omega t) = (0.10\ \text{rad})\cos\big((4.10\ \text{rad/s})\,t\big).
$$

**Step 2. Differentiate.** The angular velocity is

$$
\frac{d\theta}{dt} = -\theta_0\,\omega\sin(\omega t),
$$

so its largest size is $\theta_0\,\omega = (0.10)(4.099) = 0.410\ \text{rad/s}$, reached each time
the stick passes straight down.

**Step 3. Speed of the end.** The lower end is $\frac{L}{2} + d = 0.50 + 0.25 = 0.75\ \text{m}$
from the pin, so

$$
v_{\max} = r\,\omega_{\max} = (0.75)(0.410) = 0.307\ \text{m/s}.
$$

**Step 4. Check with energy.** The center of mass rises by $d(1 - \cos\theta_0)$, so
$\frac{1}{2}I\omega_{\max}^2 = mgd(1 - \cos\theta_0)$. That gives
$\omega_{\max}^2 = \frac{2(0.490)(0.0049958)}{0.029167} = 0.1679\ \text{s}^{-2}$ and
$\omega_{\max} = 0.410\ \text{rad/s}$, which agrees with Step 2 to better than 0.1%.

## Try it

Make each prediction **before** you look. The sim opens on **Spring**, and every oscillator shows
its period the moment you choose it or move a slider, so predict first. Choosing another oscillator
always starts it at its default settings. The sliders work by drag or touch and snap to their
steps, so you can hit each value exactly (arrow keys also work). The readings use SI prefixes:
0.5 m shows as "500 mm" and 0.628 s as "628 ms". The sim uses $g = 9.8\ \text{m/s}^2$.

### Spring

The block starts with Mass 0.5 kg, Spring constant 50 N/m, and Amplitude 20 cm, released from rest
at $x = A$.

1. **Read the defaults.** Before you scroll down to the sim, predict the period and the total energy from
   those values. You should get $T = 2\pi\sqrt{0.5/50} = 0.628\ \text{s}$ (shown as "628 ms") and
   $E = \frac{1}{2}(50)(0.20)^2 = 1\ \text{J}$. Then predict the largest speed, $A\omega$. Press
   **Play**, and press **Pause** as the block passes $x = 0$: the speed reads about 2 m/s (the sign
   of v shows the direction).
2. **Quadruple the mass.** Predict the period and the total energy when you set **Mass** to 2 kg.
   Then set it. The period doubles to 1.26 s, but the total energy stays 1 J, because
   $\frac{1}{2}kA^2$ does not contain the mass.
3. **Halve the amplitude.** Predict both readings when you set **Amplitude** to 10 cm. Then set it.
   The period stays 1.26 s and the energy drops to one quarter, shown as "250 mJ".
4. **Watch the energy graph.** Press **Reset**. The graphs trace out as the sim plays, and each
   shows two periods of $x$. Before you press **Play**, predict how many full up-and-down cycles K
   (solid) makes in one period of $x$. Then play it and count. It makes two, because
   $K \propto \sin^2(\omega t)$, which repeats every half period.

### Pendulum

The bob is 1 kg on a light rigid rod (a string would go slack above 90°). It starts at
String length 1 m and Release angle 20°.

5. **Small-angle period.** Before you choose **Pendulum**, predict $2\pi\sqrt{L/g}$ for
   $L = 1\ \text{m}$. Then choose it. "Period, small-angle" reads 2.01 s, "Period, exact" reads
   2.02 s, and "Difference" reads 0.8%.
6. **Change the length.** Predict the small-angle period when you set **String length** to 0.5 m
   (shown as "500 mm"), and then to 2 m. Then set each one. You should see 1.42 s and 2.84 s: four
   times the length gives twice the period. The exact periods read 1.43 s and 2.86 s, and the
   difference stays 0.8%, because it depends only on the angle.
7. **Find where "small" ends.** Set **String length** back to 1 m. Predict the release angle at
   which "Difference" first passes 1%. Then step **Release angle** up from 20°. It reads 1.2% at
   25°. Now predict both periods at 90°, then set it: the small-angle period stays 2.01 s, while
   the exact period is 2.37 s, 18.0% longer.

### Rod pendulum

A uniform 1 kg rod swings about one end. It starts at Rod length 1 m and Release angle 20°.

8. **Rod versus bob.** Before you choose **Rod pendulum**, predict whether a 1 m rod swings faster
   or slower than the 1 m simple pendulum, and find its small-angle period from
   $T = 2\pi\sqrt{\frac{I}{mgd}}$ with $I = \frac{1}{3}mL^2$ and $d = \frac{L}{2}$. Then choose
   it. "Period, small-angle" reads 1.64 s, faster than 2.01 s, because the rod's mass is spread
   closer to the pivot.
9. **Match the simple pendulum.** Predict the rod length whose small-angle period equals the 1 m
   simple pendulum's 2.01 s. Then set **Rod length** to your answer. A rod of 1.5 m does it, since
   $\frac{I}{md} = \frac{2}{3}L = 1\ \text{m}$.

There is no Predict mode to turn off in this sim. Leaving the page puts every oscillator back to
its defaults.

## Common mistakes

- **Using degrees in the SHM equations.** In $x = A\cos(\omega t + \varphi)$ and in
  $\sin\theta \approx \theta$, angles are in radians. Set your calculator to radians.
- **Mixing up $\omega$, $f$, and $T$.** $\omega = \sqrt{k/m}$ is in rad/s. Divide by $2\pi$ to get
  $f$ in Hz, and take $\frac{1}{f}$ to get $T$.
- **Thinking a bigger amplitude takes longer.** For a spring (and a pendulum at small angles) the
  period does not depend on the amplitude. A bigger swing just moves faster.
- **Thinking the mass changes a pendulum's period.** For a simple pendulum, $m$ cancels. For a
  physical pendulum, $m$ cancels too, but the **shape** (through $I$ and $d$) still matters.
- **Using $I_{\text{cm}}$ instead of $I$ about the pivot.** A physical pendulum rotates about the
  pivot, so add $md^2$ with the parallel axis theorem.
- **Using the small-angle period at large angles.** The exact period is longer. It is within 1% of
  $2\pi\sqrt{L/g}$ only for release angles below about 23°.
- **Adding gravity to a vertical spring's period.** A hanging mass oscillates with
  $T = 2\pi\sqrt{m/k}$, the same as on a horizontal surface. Gravity shifts the equilibrium point,
  and $x$ is measured from that new point.
- **Thinking energy splits evenly at half the amplitude.** $U = \frac{1}{2}kx^2$ grows with $x^2$,
  so at $x = \frac{A}{2}$ only one quarter of the energy is potential.
- **Putting the maximum speed at the ends.** The speed is zero at $x = \pm A$ and largest at
  equilibrium. The acceleration is the opposite: zero at equilibrium and largest at the ends.
- **Combining springs the wrong way.** Two springs pulling on the same block from either side, or
  side by side, act in parallel: $k = k_1 + k_2$. Springs joined end to end act in series:
  $\frac{1}{k} = \frac{1}{k_1} + \frac{1}{k_2}$.
