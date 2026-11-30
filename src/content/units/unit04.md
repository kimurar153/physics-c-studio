---
unit: 4
title: Linear Momentum
course: mechanics
topics: [Momentum, Impulse as an integral of force, Conservation of momentum, Elastic and inelastic collisions, Center of mass motion]
interactive: [sim:collisions]
---

## Summary

**Momentum** is mass times velocity. It is a vector, so in one dimension its sign tells you the
direction. Newton's second law in its most general form says that the net force on an object is
the rate at which its momentum changes. A force does not need to be steady to change momentum: what
matters is the force added up over time.

That sum is the **impulse**, the integral of force over time. On a force versus time graph it is
the signed area under the curve. The impulse on an object equals its change in momentum, so a
short, hard push and a long, gentle push can give the same result. This is why padding and crumple
zones help: they stretch out the time and lower the force for the same change in momentum.

When objects interact only with each other, the forces between them come in Newton's third law
pairs. Each pair gives equal and opposite impulses, so the **total momentum of the system stays
the same**. This holds when the net external force is zero, and it is a good approximation during
a very short collision even if outside forces such as friction act, because they have little time
to deliver impulse. In two dimensions each component is conserved on its own.

Momentum is conserved in every collision, but kinetic energy is not. In an **elastic** collision
the total kinetic energy is the same afterward. In an **inelastic** collision some of it becomes
heat, sound, or deformation, and when the objects stick together (**perfectly inelastic**) the
loss is as large as momentum conservation allows. The **center of mass** of a system moves as if
all the mass were there and all the external forces acted on it. With no net external force it
moves at a constant velocity, through any collision, explosion, or push between the parts.

## Key equations

### Momentum

$$
\vec{p} = m\vec{v}
$$

- $\vec{p}$: momentum ($\text{kg·m/s}$).
- $m$: mass (kg).
- $\vec{v}$: velocity (m/s).

### Newton's second law with momentum

$$
\vec{F}_{\text{net}} = \frac{d\vec{p}}{dt}
$$

- $\vec{F}_{\text{net}}$: net force on the object (N).
- $\frac{d\vec{p}}{dt}$: rate of change of its momentum (N, the same as $\text{kg·m/s}^2$).

### Impulse

$$
\vec{J} = \int_{t_i}^{t_f} \vec{F}\,dt = \Delta\vec{p} = \vec{F}_{\text{avg}}\,\Delta t
$$

- $\vec{J}$: impulse ($\text{N·s}$, the same as $\text{kg·m/s}$).
- $\vec{F}$: the net force at each instant (N). With only one force, $\vec{J}$ is that force's
  impulse alone.
- $t_i$, $t_f$: start and end of the time interval (s), and $\Delta t = t_f - t_i$ (s).
- $\Delta\vec{p}$: change in momentum, final minus initial ($\text{kg·m/s}$).
- $\vec{F}_{\text{avg}}$: the steady force that would give the same impulse in the same time (N).

### Conservation of momentum (two objects in one dimension)

$$
m_1 v_{1i} + m_2 v_{2i} = m_1 v_{1f} + m_2 v_{2f}
$$

- $m_1$, $m_2$: masses (kg).
- $v_{1i}$, $v_{2i}$: velocities before, with sign (m/s).
- $v_{1f}$, $v_{2f}$: velocities after, with sign (m/s).
- This holds when the net external impulse on the pair is zero (or too small to matter).

### Coefficient of restitution

$$
e = \frac{v_{2f} - v_{1f}}{v_{1i} - v_{2i}}
$$

- $e$: coefficient of restitution (no unit), the separating speed divided by the closing speed.
  Here object 1 starts on the left and catches up with object 2.
- $e = 1$: elastic, and the total kinetic energy is unchanged.
- $0 \le e < 1$: inelastic. $e = 0$ means the objects stick together.

### Perfectly inelastic collision

$$
v_f = \frac{m_1 v_{1i} + m_2 v_{2i}}{m_1 + m_2}
$$

- $v_f$: the shared velocity after the objects stick (m/s).
- Other symbols as above.

### Elastic collision in one dimension

$$
v_{1f} = 2v_{\text{cm}} - v_{1i}, \qquad v_{2f} = 2v_{\text{cm}} - v_{2i}
$$

- $v_{\text{cm}}$: velocity of the center of mass (m/s), from the next box.
- Seen from the center of mass, each object simply reverses its velocity. This comes from
  momentum conservation together with $e = 1$, and it holds only for an elastic collision.

### Center of mass

$$
x_{\text{cm}} = \frac{\sum m_i x_i}{M}, \qquad
v_{\text{cm}} = \frac{\sum m_i v_i}{M} = \frac{p_{\text{total}}}{M}, \qquad
M a_{\text{cm}} = \sum F_{\text{ext}}
$$

- $x_{\text{cm}}$: position of the center of mass (m).
- $m_i$, $x_i$, $v_i$: mass (kg), position (m), and velocity (m/s) of part $i$.
- $M$: total mass of the system (kg).
- $v_{\text{cm}}$: velocity of the center of mass (m/s).
- $p_{\text{total}}$: total momentum of the system ($\text{kg·m/s}$).
- $a_{\text{cm}}$: acceleration of the center of mass ($\text{m/s}^2$).
- $\sum F_{\text{ext}}$: net force from outside the system (N). Forces between the parts cancel.

### Kinetic energy

$$
K = \frac{1}{2}mv^2 = \frac{p^2}{2m}
$$

- $K$: kinetic energy (J).
- $m$: mass (kg), $v$: speed (m/s), $p$: size of the momentum ($\text{kg·m/s}$).

## Worked example

**Problem.** A 2.0 kg cart rolls at $4.0\ \text{m/s}$ along a level, frictionless track toward a
fixed wall with a rubber bumper. Take the direction toward the wall as $+x$. During the contact,
which lasts $T = 0.030\ \text{s}$, the bumper pushes on the cart with

$$
F(t) = -F_0\,\frac{4t(T - t)}{T^2}, \qquad 0 \le t \le T,
$$

where $F_0 = 600\ \text{N}$ is the peak force, reached at $t = \frac{T}{2}$.

(a) Find the impulse on the cart and its velocity after the bounce.

(b) Find the average force during the contact.

(c) Find the kinetic energy lost and the coefficient of restitution.

### Solution to (a)

**Step 1. Impulse as an integral.** The force changes with time, so integrate it:

$$
J = \int_0^T -F_0\,\frac{4t(T - t)}{T^2}\,dt = -\frac{4F_0}{T^2}\int_0^T \left(Tt - t^2\right)dt
= -\frac{4F_0}{T^2}\left(\frac{T^3}{2} - \frac{T^3}{3}\right) = -\frac{2}{3}F_0 T.
$$

**Step 2. Numbers.**

$$
J = -\frac{2}{3}(600\ \text{N})(0.030\ \text{s}) = -12\ \text{N·s}.
$$

**Step 3. Impulse equals change in momentum.** The track is level and frictionless, so the
bumper's force is the net horizontal force. The initial momentum is
$p_i = (2.0)(4.0) = 8.0\ \text{kg·m/s}$, so

$$
p_f = p_i + J = 8.0 - 12 = -4.0\ \text{kg·m/s}, \qquad v_f = \frac{p_f}{m} = \frac{-4.0}{2.0} = -2.0\ \text{m/s}.
$$

The cart leaves at $2.0\ \text{m/s}$ moving away from the wall. Notice that the impulse is larger
than the cart's starting momentum: the bumper first has to stop the cart, then push it back.

### Solution to (b)

$$
F_{\text{avg}} = \frac{J}{\Delta t} = \frac{-12\ \text{N·s}}{0.030\ \text{s}} = -400\ \text{N}.
$$

The average force is 400 N, directed away from the wall. That is two thirds of the 600 N peak, not
half: this force curve is a rounded hump, fuller than a triangle.

### Solution to (c)

**Step 1. Energy.** Before: $K_i = \frac{1}{2}(2.0)(4.0)^2 = 16\ \text{J}$. After:
$K_f = \frac{1}{2}(2.0)(2.0)^2 = 4.0\ \text{J}$. The bounce turns $12\ \text{J}$ into heat and
sound in the rubber.

**Step 2. Restitution.** The wall stays at rest, so the closing speed is 4.0 m/s and the
separating speed is 2.0 m/s:

$$
e = \frac{2.0}{4.0} = 0.50.
$$

**Why momentum is not conserved here.** The cart's momentum changed from $+8.0$ to
$-4.0\ \text{kg·m/s}$ because the wall is outside the system and pushes on it. If you include the
wall and the Earth it is bolted to, the total momentum is conserved: the Earth picks up
$+12\ \text{N·s}$, which at its enormous mass is an unmeasurably small velocity.

## Try it

The cart sim shows two carts on an 8 m level track with no friction, with $+$ to the right. Cart 1
(blue) starts on the left. The orange triangle under the track marks the center of mass. The
readings for **after** the collision appear as soon as the sliders are set, before you press
**Play**, so make each prediction before you move a slider. Sliders move in steps: masses by
0.5 kg, velocities by 0.5 m/s, and bounciness $e$ by 0.1, so drag or tap until the label shows the
value asked for. The sim writes small values with prefixes, so $\frac{2}{3}$ m/s reads 667 mm/s.
A run stops when a cart reaches an end of the track; **Reset** starts it over.

1. **Before you scroll down to the sim**, predict what it opens with: a 2 kg cart at 2 m/s hits a
   1 kg cart at rest, and $e = 1$ (elastic). Find both velocities after, the total momentum, and
   the kinetic energy before and after. Then look. Check: "667 mm/s, 2.67 m/s", 4 kg·m/s before
   and after, and 4 J before and after. From those numbers, find the impulse on each cart (about
   $+2.67$ N·s on cart 2 and $-2.67$ N·s on cart 1). Press **Play** and watch the center of mass
   marker move at a steady 1.33 m/s through the collision.
2. **Halfway bouncy.** Predict the velocities and kinetic energy after when **Bounciness e** is
   0.5. Then set it. Check: "1 m/s, 2 m/s" and 3 J. The separating speed, 1 m/s, is half the
   closing speed of 2 m/s, and the momentum is still 4 kg·m/s.
3. **Stick together.** Predict the shared velocity and the kinetic energy after when $e$ is 0.
   Then drag it to 0 (the label says "0 (stick)"). Check: "1.33 m/s, 1.33 m/s" and 2.67 J, so one
   third of the kinetic energy is lost. The shared velocity equals the center of mass velocity
   reading. Why must it?
4. **Equal masses.** Set $e$ back to 1. Predict what happens when cart 1 has the same mass as
   cart 2, then set **Mass 1** to 1 kg. Check: "0 m/s, 2 m/s". The carts trade velocities.
5. **Zero total momentum.** Keep $e = 1$ and Mass 1 at 1 kg. You are about to set **Mass 2** to
   2 kg and **Velocity 2** to $-1$ m/s, with cart 1 still at 2 m/s. Predict the total momentum,
   the center of mass velocity, and both velocities after. Then set them. Check: 0 kg·m/s, 0 m/s,
   and "-2 m/s, 1 m/s": each cart just reverses. Press **Play**: the orange marker stays at about
   2.8 m on the scale the whole time. Now predict the velocities and the kinetic energy after when
   $e$ is 0, then set it. Check: "0 m/s, 0 m/s" and 0 J. All 3 J of kinetic energy is lost,
   which is only possible because the center of mass is at rest.

The sim has no Predict mode or other setting to turn off. Reload the page to return it to the
opening setup.

## Common mistakes

- **Dropping the signs.** Momentum is a vector. In one dimension, choose a positive direction and
  give every velocity its sign, both before and after. An object that bounces back has a change
  in momentum larger than its starting momentum.
- **Conserving kinetic energy in every collision.** Momentum is conserved in all collisions when
  the net external impulse is negligible. Kinetic energy is conserved only in elastic ones. Use
  energy only when the problem says elastic, or when you know $e = 1$.
- **Conserving momentum when an outside force acts.** A wall, the floor, a fixed pivot, or a hand
  can deliver impulse. Momentum is conserved only for a system on which the net external impulse
  is zero, and only in the directions where it is zero. A falling lump that lands on a sliding
  cart keeps the horizontal momentum, not the vertical.
- **Multiplying the peak force by the time.** When the force changes, the impulse is the integral
  (the area under the curve), not $F_{\text{max}}\,\Delta t$. Do the integral or find the area.
- **Mixing up impulse and force.** A longer stopping time lowers the force but not the impulse,
  which is fixed by the change in momentum.
- **Saying the momentum after equals the momentum of one object.** Add the momenta of every object
  in the system, before and after.
- **Thinking an internal push moves the center of mass.** Springs, explosions, and collisions
  between parts of the system cannot change $v_{\text{cm}}$. Only external forces can.
- **Using $v_{1f} = -v_{1i}$ for every elastic collision.** Each object reverses its velocity only
  in the center of mass frame. In the ground frame use $v_f = 2v_{\text{cm}} - v_i$, or solve the
  momentum and $e = 1$ equations together.
- **Forgetting that a sticky collision can still conserve momentum.** Perfectly inelastic does not
  mean "nothing is conserved". It means the most kinetic energy is lost, while momentum is the
  same as before.
