---
unit: 6
title: Energy and Momentum of Rotating Systems
course: mechanics
topics: [Rotational kinetic energy, Work and power from torque, Rolling without slipping, Angular momentum and angular impulse, Conservation of angular momentum, "Orbits: Kepler's laws and orbital energy"]
interactive: [sim:rolling]
---

## Summary

A spinning object has kinetic energy even if its center stays put, because every piece of it is
moving. Adding up $\frac{1}{2}v^2\,dm$ over all the pieces gives the **rotational kinetic energy**
$\frac{1}{2}I\omega^2$. The moment of inertia $I$ plays the role mass plays in $\frac{1}{2}mv^2$: mass
far from the axis counts for more. A torque does work on an object as it turns it, just as a force
does work as it pushes an object along, so the work-energy theorem works for rotation too.

When a round object **rolls without slipping**, the point touching the ground is at rest for an
instant, so the center moves at $v = R\omega$. Its kinetic energy has two parts, translational and
rotational, and both depend on $v$. Static friction supplies the torque that makes it spin, but it
does no work, because it acts at a point that is not sliding. So mechanical energy is conserved for
an object rolling without slipping. An object with more of its mass near the rim (a hoop) puts a
larger share of its energy into spinning, so it moves more slowly down the same hill than a solid
sphere does, whatever its mass or radius.

**Angular momentum** is the rotational partner of momentum. For a rigid body turning about a fixed
axis it is $I\omega$. For a single particle it is $\vec{r}\times\vec{p}$, which is not zero even
for a particle moving in a straight line, unless the line passes through the reference point. A net
external torque changes angular momentum, just as a net force changes momentum. If the net external
torque about a point is zero, the angular momentum about that point stays constant. That is why a
skater spins faster when she pulls her arms in: $I$ drops, so $\omega$ rises. Her kinetic energy
goes **up**, because her muscles do work. In the opposite case, when two spinning objects grab each
other, angular momentum is conserved but kinetic energy is lost, like a perfectly inelastic
collision.

**Orbits.** Gravity on a planet or satellite points toward the central body, so it exerts no
torque about that body's center, and the orbiting object's angular momentum about that point is
conserved. Kepler's three laws follow from Newton's laws: (1) orbits are ellipses with the central
body at one focus (a circle is a special ellipse); (2) the line from the central body sweeps out
equal areas in equal times, which is conservation of angular momentum, so a planet moves fastest
when it is closest; (3) the square of the period is proportional to the cube of the semi-major axis.
For a circular orbit, gravity provides exactly the centripetal force. The total energy is negative
(the satellite is bound) and equals $-K$, so a satellite in a higher orbit has **more** total energy
but **less** kinetic energy and moves more slowly.

## Key equations

### Rotational kinetic energy

$$
K_{\text{rot}} = \frac{1}{2}I\omega^2, \qquad I = \int r^2\,dm
$$

- $K_{\text{rot}}$: kinetic energy of rotation about the axis (J).
- $I$: moment of inertia about the rotation axis ($\text{kg·m}^2$).
- $\omega$: angular speed (rad/s).
- $r$: perpendicular distance from the axis to the mass element (m).
- $dm$: mass of a tiny piece of the object (kg).

### Work and power from a torque

$$
W = \int_{\theta_1}^{\theta_2} \tau\,d\theta = \Delta K_{\text{rot}}, \qquad P = \tau\omega
$$

- $W$: work done by the torque (J). The second equal sign holds when this is the only torque.
- $\tau$: torque about the rotation axis (N·m).
- $\theta_1$, $\theta_2$: starting and ending angular positions (rad).
- $\Delta K_{\text{rot}}$: change in rotational kinetic energy (J).
- $P$: power delivered by the torque (W).
- $\omega$: angular speed (rad/s).

### Rolling without slipping

$$
v_{\text{cm}} = R\omega, \qquad a_{\text{cm}} = R\alpha, \qquad
K = \frac{1}{2}Mv_{\text{cm}}^2 + \frac{1}{2}I_{\text{cm}}\omega^2
$$

- $v_{\text{cm}}$: speed of the center of mass (m/s).
- $a_{\text{cm}}$: acceleration of the center of mass (m/s²).
- $R$: radius of the rolling object (m).
- $\omega$: angular speed about the center (rad/s).
- $\alpha$: angular acceleration (rad/s²).
- $K$: total kinetic energy (J).
- $M$: mass of the object (kg).
- $I_{\text{cm}}$: moment of inertia about the center of mass ($\text{kg·m}^2$).

For a round object with $I_{\text{cm}} = \beta MR^2$ rolling without slipping down an incline
(the speed formula assumes it starts from rest):

$$
K = \frac{1}{2}(1 + \beta)Mv_{\text{cm}}^2, \qquad
a_{\text{cm}} = \frac{g\sin\theta}{1 + \beta}, \qquad
v_{\text{cm}} = \sqrt{\frac{2gh}{1 + \beta}}
$$

- $\beta$: shape number (no unit): $\frac{2}{5}$ solid sphere, $\frac{1}{2}$ solid cylinder,
  $\frac{2}{3}$ hollow sphere, $1$ hoop.
- $g$: gravitational field strength, $9.8\ \text{m/s}^2$ near Earth's surface.
- $\theta$: angle of the incline above horizontal (rad or degrees).
- $h$: vertical height dropped (m).

### Angular momentum

$$
\vec{L} = \vec{r}\times\vec{p} \ \text{ (particle)}, \qquad L = I\omega \ \text{ (rigid body, fixed axis)}
$$

- $\vec{L}$: angular momentum about the chosen point or axis ($\text{kg·m}^2/\text{s}$).
- $\vec{r}$: position of the particle measured from the chosen point (m).
- $\vec{p}$: linear momentum of the particle (kg·m/s).
- $I$: moment of inertia about the axis ($\text{kg·m}^2$).
- $\omega$: angular speed (rad/s).

The size of a particle's angular momentum is $L = mvr_\perp$, where $m$ is its mass (kg), $v$ its
speed (m/s), and $r_\perp$ the perpendicular distance from the point to its line of motion (m).

### Torque, angular impulse, and conservation

$$
\tau_{\text{net}} = \frac{dL}{dt}, \qquad
\Delta L = \int_{t_1}^{t_2} \tau_{\text{net}}\,dt, \qquad
L_i = L_f \ \text{ when } \tau_{\text{net,ext}} = 0
$$

- $\tau_{\text{net}}$: net external torque about the chosen point (N·m).
- $L$: angular momentum about the same point ($\text{kg·m}^2/\text{s}$).
- $t$: time (s), with $t_1$ and $t_2$ the start and end of the interval.
- $\Delta L$: change in angular momentum, the angular impulse (N·m·s, the same as $\text{kg·m}^2/\text{s}$).
- $L_i$, $L_f$: total angular momentum of the system before and after ($\text{kg·m}^2/\text{s}$).

### Gravity and circular orbits

$$
F = \frac{GMm}{r^2}, \qquad U = -\frac{GMm}{r}, \qquad
v = \sqrt{\frac{GM}{r}}, \qquad
E = K + U = -\frac{GMm}{2r}
$$

- $F$: size of the gravitational force between the two bodies (N).
- $G$: gravitational constant, $6.67 \times 10^{-11}\ \text{N·m}^2/\text{kg}^2$.
- $M$: mass of the central body (kg).
- $m$: mass of the orbiting object (kg), much smaller than $M$.
- $r$: distance between the centers (m); for a circular orbit, the orbit radius.
- $U$: gravitational potential energy (J), zero when the bodies are infinitely far apart.
- $v$: orbital speed in a circular orbit (m/s).
- $K$: kinetic energy, $\frac{GMm}{2r}$ in a circular orbit (J).
- $E$: total mechanical energy (J). For an ellipse, replace $r$ with the semi-major axis $a$.

### Kepler's laws

$$
T^2 = \frac{4\pi^2}{GM}\,a^3, \qquad \frac{dA}{dt} = \frac{L}{2m} = \text{constant}
$$

- $T$: orbital period (s).
- $a$: semi-major axis (m), half the longest width of the ellipse; the radius for a circle.
- $G$, $M$: as above ($\text{N·m}^2/\text{kg}^2$ and kg).
- $\frac{dA}{dt}$: area swept per second by the line from the central body to the orbiting object
  ($\text{m}^2/\text{s}$).
- $L$: angular momentum of the orbiting object about the central body ($\text{kg·m}^2/\text{s}$).
- $m$: mass of the orbiting object (kg).

At the closest and farthest points of an ellipse the velocity is perpendicular to the radius, so
$m v_1 r_1 = m v_2 r_2$ there.

## Worked example

**Problem.** A thin uniform rod of mass $M = 1.2\ \text{kg}$ and length $\ell = 0.90\ \text{m}$ can
turn freely about a frictionless pivot at its top end. It is held horizontal and released from rest.
When it swings through vertical, its free end strikes a small lump of putty of mass
$m = 0.30\ \text{kg}$ that is at rest, and the putty sticks to the end of the rod. Use
$g = 9.8\ \text{m/s}^2$.

(a) Find the rod's moment of inertia about the pivot by integrating.

(b) Find the rod's angular speed just before it hits the putty.

(c) Find the angular speed just after the collision.

(d) How much kinetic energy is lost in the collision?

(e) How far past vertical does the rod with putty swing?

### Solution

**(a) Moment of inertia.** Measure $x$ from the pivot along the rod. A piece of length $dx$ has mass
$dm = \frac{M}{\ell}\,dx$ and is a distance $x$ from the axis:

$$
I_{\text{rod}} = \int_0^{\ell} x^2\,\frac{M}{\ell}\,dx = \frac{M}{\ell}\cdot\frac{\ell^3}{3} = \frac{1}{3}M\ell^2 = \frac{1}{3}(1.2)(0.90)^2 = 0.324\ \text{kg·m}^2
$$

**(b) Energy during the swing.** The pivot does no work (it does not move), so mechanical energy is
conserved. The rod's center of mass drops $\frac{\ell}{2} = 0.45\ \text{m}$:

$$
Mg\frac{\ell}{2} = \frac{1}{2}I_{\text{rod}}\,\omega_1^2
\quad\Rightarrow\quad
\omega_1 = \sqrt{\frac{Mg\ell}{I_{\text{rod}}}} = \sqrt{\frac{3g}{\ell}} = \sqrt{\frac{3(9.8)}{0.90}} = \sqrt{32.67} = 5.72\ \text{rad/s}
$$

The kinetic energy just before the hit is $Mg\frac{\ell}{2} = (1.2)(9.8)(0.45) = 5.292\ \text{J}$.

**(c) Angular momentum during the collision.** Linear momentum is **not** conserved: the pivot pushes
on the rod during the hit. But the pivot force acts at the axis, so it has no torque about the pivot.
Gravity is vertical and the rod is vertical, so gravity has no torque about the pivot either (and the
hit is brief). So angular momentum about the pivot is conserved. The putty ends up a distance $\ell$
from the axis, adding $m\ell^2 = (0.30)(0.81) = 0.243\ \text{kg·m}^2$:

$$
I_{\text{rod}}\,\omega_1 = (I_{\text{rod}} + m\ell^2)\,\omega_2
\quad\Rightarrow\quad
\omega_2 = \frac{0.324}{0.324 + 0.243}\,\omega_1 = \frac{4}{7}(5.716) = 3.27\ \text{rad/s}
$$

**(d) Energy lost.** After the hit,

$$
K_2 = \frac{1}{2}(0.567)(3.266)^2 = 3.024\ \text{J},
$$

so the collision turns $5.292 - 3.024 = 2.27\ \text{J}$ into thermal energy and sound. As a check,
with $L$ fixed, $K = \frac{L^2}{2I}$, so $\frac{K_2}{K_1} = \frac{I_{\text{rod}}}{I_{\text{rod}} + m\ell^2} = \frac{4}{7}$,
and $\frac{4}{7}(5.292) = 3.024\ \text{J}$.

**(e) Energy during the upswing.** Mechanical energy is conserved again. When the rod is at angle
$\varphi$ past vertical, its center has risen $\frac{\ell}{2}(1 - \cos\varphi)$ and the putty has
risen $\ell(1 - \cos\varphi)$:

$$
K_2 = \left(M\frac{\ell}{2} + m\ell\right)g\,(1 - \cos\varphi)
= (0.54 + 0.27)(9.8)(1 - \cos\varphi) = 7.938\,(1 - \cos\varphi)
$$

So $1 - \cos\varphi = \frac{3.024}{7.938} = \frac{8}{21}$, giving $\cos\varphi = \frac{13}{21} = 0.619$ and
$\varphi = 51.8^\circ$. Without the putty the rod would swing back up to horizontal, $90^\circ$.

## Try it

The rolling race starts five objects from rest at the top of a 2 m incline: a frictionless sliding
block, a solid sphere, a solid cylinder, a hollow sphere, and a hoop. It opens at an incline angle
of 20°, and its table (a, t, v and μ min for each object) and the rotational share of kinetic
energy show as soon as it opens or the angle changes. So make each prediction **before** you open
the sim or move the **Incline angle** slider. The slider moves in 1° steps and shows the angle
above it; drag it with a finger or mouse until it reads the angle you want (or tap it and use the
arrow keys). The table rounds to two decimals (three for μ min).

1. **Rank the race.** Before you scroll down to the sim, rank the five objects from first to last
   at the bottom, and predict what share of the hoop's kinetic energy is rotational. Then scroll down and
   press **Play** (the run plays at half speed). The order is block, solid sphere, solid cylinder,
   hollow sphere, hoop, and each lane shows "down in" its time when it finishes. The hoop's
   rotational share reads 50%, because for $\beta = 1$ its spin and translational energies are
   equal.
2. **Speed at the bottom.** At 30° the incline drops $h = (2\ \text{m})\sin 30^\circ = 1.0\ \text{m}$.
   Before you move the slider, predict the solid sphere's acceleration and its speed at the bottom
   from $a = \frac{g\sin\theta}{1 + \beta}$ and $v = \sqrt{\frac{2gh}{1 + \beta}}$, and the
   sliding block's speed. Also predict the ratio of the hoop's time to the sphere's time: from
   $t = \sqrt{\frac{2L}{a}}$, $t \propto \sqrt{1 + \beta}$. Then drag the slider to 30°. The sphere should read 3.50 m/s² and
   3.74 m/s (that is $\sqrt{14}$), the hoop 3.13 m/s, and the block 4.43 m/s.
3. **A ratio that ignores the hill.** Check your time ratio: it should be $\sqrt{2/1.4} = 1.195$.
   The table shows 1.28 s and 1.07 s, a ratio of about 1.20.
4. **Steepest hill.** Before you move the slider again, make two predictions for 45°. First, the
   hoop-to-sphere time ratio. Second, at 45° $\tan\theta = 1$, so μ min is just
   $\frac{\beta}{1 + \beta}$: if the incline's coefficient of static friction were 0.35, which
   objects could roll without slipping? Then drag the slider all the way to the right (45° is the
   maximum). The times read 1.07 s and 0.90 s, so the ratio is still about 1.2 (the table's
   rounding moves it slightly). The μ min column reads 0.286 (sphere), 0.333 (cylinder), 0.400
   (hollow sphere), and 0.500 (hoop), so only the sphere and the cylinder would roll; the hollow
   sphere and the hoop would slip while spinning.

Nothing needs to be turned off when you are done. **Reset** puts every object back at the top
without changing the angle.

## Common mistakes

- **Forgetting the rotational energy of a rolling object.** Rolling without slipping means
  $K = \frac{1}{2}Mv^2 + \frac{1}{2}I\omega^2$, not $\frac{1}{2}Mv^2$ alone. Leaving it out gives the
  sliding block's speed, $\sqrt{2gh}$.
- **Thinking friction on a rolling object takes away energy.** Static friction on an object that
  rolls without slipping does no work, because the contact point is not moving. It only shares the
  energy between translation and rotation. Kinetic friction while an object skids does remove
  mechanical energy.
- **Thinking heavier or bigger objects roll down faster.** For rolling without slipping, mass and
  radius cancel. Only the shape number $\beta$ matters.
- **Using $v = R\omega$ when the object slips.** That link holds only for rolling without slipping.
  A ball launched skidding with no spin has $v > R\omega$ until it starts to roll.
- **Conserving kinetic energy when angular momentum is conserved.** When objects grab each other
  or a spinner pulls its arms in, $I\omega$ stays the same but $\frac{1}{2}I\omega^2$ changes: down in
  a sticky collision, up when the spinner does work pulling in.
- **Conserving linear momentum in a collision with a pivoted object.** The pivot pushes during the
  hit. Use angular momentum about the pivot, where that force has no torque.
- **Saying a particle moving in a straight line has no angular momentum.** About a point off its
  line it has $mvr_\perp$, which is constant if no net force acts.
- **Measuring torques and angular momenta about different points.** Pick one point and use it for
  every term in $\tau = \frac{dL}{dt}$ or $L_i = L_f$.
- **Using $r$ from the planet's surface.** In $\frac{GMm}{r^2}$, $-\frac{GMm}{r}$, and Kepler's
  third law, $r$ (or $a$) is measured from the center of the central body.
- **Using the farthest distance in Kepler's third law for an ellipse.** Use the semi-major axis,
  the average of the closest and farthest distances from the central body's center.
- **Thinking a higher circular orbit has less energy because it is slower.** Kinetic energy
  drops, but potential energy rises twice as much, so the total energy $-\frac{GMm}{2r}$ rises.
