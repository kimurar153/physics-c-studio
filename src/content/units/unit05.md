---
unit: 5
title: Torque and Rotational Dynamics
course: mechanics
topics: [Rotational kinematics, Torque, Rotational inertia by integration, Parallel axis theorem, Rotational equilibrium]
interactive: [sim:atwood]
---

## Summary

Spinning motion uses the same ideas as straight line motion with new variables. The angle
$\theta$ plays the role of position, the angular velocity $\omega = \frac{d\theta}{dt}$ plays the
role of velocity, and the angular acceleration $\alpha = \frac{d\omega}{dt}$ plays the role of
acceleration. Every point on a rigid body turns through the same angle, but points farther from the
axis move faster: $v = r\omega$. The constant acceleration equations carry over, but only when
$\alpha$ is constant. Otherwise, integrate.

A **torque** is what makes something start or stop turning. It depends on how hard you push, how far
from the axis you push, and the angle of the push: $\tau = rF\sin\theta$. Only the part of the force
perpendicular to the line from the axis counts. A push aimed straight at the axis has no torque at
all.

**Rotational inertia** $I$ is the rotational version of mass. It measures how hard a body is to spin
up, and it depends on how the mass is spread out, not only on how much there is. Mass far from the
axis counts much more, because it enters as $r^2$. To find $I$ for a rod, disk, or other solid body,
cut it into tiny pieces $dm$ and integrate $r^2\,dm$. The **parallel axis theorem** then moves the
axis: start from the axis through the center of mass and add $Md^2$.

Newton's second law for rotation is $\sum\tau = I\alpha$, with every torque and $I$ taken about the
same axis. A body is in **equilibrium** when it has no linear acceleration and no angular
acceleration: the net force is zero and the net torque is zero. When the net force is zero, the net
torque is the same about every point, so you may choose any point for the torque sum. Choose the one
where unknown forces act, and they drop out.

## Key equations

### Rotational kinematics

$$
\omega = \frac{d\theta}{dt}, \qquad \alpha = \frac{d\omega}{dt} = \frac{d^2\theta}{dt^2}
$$

- $\theta$: angular position (rad).
- $\omega$: angular velocity (rad/s).
- $\alpha$: angular acceleration (rad/s²).
- $t$: time (s).

Only when $\alpha$ is constant:

$$
\omega = \omega_0 + \alpha t, \qquad
\theta = \theta_0 + \omega_0 t + \tfrac{1}{2}\alpha t^2, \qquad
\omega^2 = \omega_0^2 + 2\alpha(\theta - \theta_0)
$$

- $\omega_0$: angular velocity at $t = 0$ (rad/s).
- $\theta_0$: angular position at $t = 0$ (rad).

### Linking rotation to a point on the body

$$
s = r\theta, \qquad v = r\omega, \qquad a_t = r\alpha, \qquad a_c = \omega^2 r
$$

- $r$: distance of the point from the axis (m).
- $s$: arc length the point travels (m), with $\theta$ in radians.
- $v$: speed of the point (m/s).
- $a_t$: tangential acceleration of the point (m/s²).
- $a_c$: centripetal acceleration of the point, toward the axis (m/s²).

### Torque

$$
\vec{\tau} = \vec{r} \times \vec{F}, \qquad \tau = rF\sin\theta
$$

- $\vec{\tau}$: torque about the chosen point or axis (N·m).
- $\vec{r}$: vector from the axis to the point where the force acts (m).
- $\vec{F}$: the force (N).
- $\theta$: angle between $\vec{r}$ and $\vec{F}$ (rad or degrees).
- In components, the $z$ part is $\tau_z = xF_y - yF_x$. Positive means counterclockwise seen from
  $+z$.

### Newton's second law for rotation

$$
\sum \tau = I\alpha
$$

- $\sum \tau$: net torque about a fixed axis, or about the center of mass (N·m).
- $I$: rotational inertia about that same axis (kg·m²).
- $\alpha$: angular acceleration (rad/s²).

### Rotational inertia

$$
I = \sum_i m_i r_i^2, \qquad I = \int r^2\,dm, \qquad dm = \lambda\,dx \ \text{ or }\ \sigma\,dA \ \text{ or }\ \rho\,dV
$$

- $m_i$: mass of point particle $i$ (kg), a distance $r_i$ from the axis (m).
- $dm$: mass of a tiny piece (kg), a distance $r$ from the axis (m).
- $\lambda$: mass per length (kg/m), with $dx$ a tiny length (m).
- $\sigma$: mass per area (kg/m²), with $dA$ a tiny area (m²).
- $\rho$: mass per volume (kg/m³), with $dV$ a tiny volume (m³).

Results for uniform bodies of mass $M$ (kg):

$$
I_{\text{rod, center}} = \tfrac{1}{12}ML^2, \quad
I_{\text{rod, end}} = \tfrac{1}{3}ML^2, \quad
I_{\text{hoop}} = MR^2, \quad
I_{\text{disk}} = \tfrac{1}{2}MR^2, \quad
I_{\text{sphere}} = \tfrac{2}{5}MR^2
$$

- $L$: length of a thin rod (m), with the axis perpendicular to the rod.
- $R$: radius of the hoop, disk, or solid sphere (m), with the axis through its center (for the
  hoop and disk, perpendicular to its plane).

### Parallel axis theorem

$$
I = I_{\text{cm}} + Md^2
$$

- $I$: rotational inertia about the new axis (kg·m²).
- $I_{\text{cm}}$: rotational inertia about a parallel axis through the center of mass (kg·m²).
- $M$: total mass (kg).
- $d$: distance between the two parallel axes (m).

### Equilibrium

$$
\sum \vec{F} = 0, \qquad \sum \tau = 0 \ \text{ about any point}
$$

- $\vec{F}$: each external force on the body (N).
- $\tau$: torque of each external force about the chosen point (N·m). The body's weight acts at its
  center of mass.

## Worked example

**Problem.** A thin uniform rod of mass $M = 2.0\ \text{kg}$ and length $L = 1.2\ \text{m}$ turns
freely about a frictionless pin through one end. It is held horizontal and released from rest. Use
$g = 9.8\ \text{m/s}^2$.

(a) Find the rod's rotational inertia about the pin by integrating, and check it with the parallel
axis theorem.

(b) Find the angular acceleration just after release, and the acceleration of the free end.

(c) Find the angular velocity when the rod hangs straight down.

### Solution to (a)

**Step 1. One piece.** The mass per length is $\lambda = \frac{M}{L}$. A piece at distance $x$ from
the pin, of length $dx$, has mass $dm = \frac{M}{L}\,dx$.

**Step 2. Integrate.**

$$
I_{\text{end}} = \int_0^L x^2\,\frac{M}{L}\,dx = \frac{M}{L}\cdot\frac{L^3}{3} = \frac{1}{3}ML^2
= \frac{1}{3}(2.0)(1.2)^2 = 0.96\ \text{kg·m}^2.
$$

**Step 3. Check.** About the center the limits run from $-\frac{L}{2}$ to $\frac{L}{2}$:

$$
I_{\text{cm}} = \frac{M}{L}\left[\frac{x^3}{3}\right]_{-L/2}^{L/2} = \frac{1}{12}ML^2 = 0.24\ \text{kg·m}^2.
$$

The pin is $d = \frac{L}{2} = 0.60\ \text{m}$ from the center, so
$I = 0.24 + (2.0)(0.60)^2 = 0.24 + 0.72 = 0.96\ \text{kg·m}^2$. The two methods agree.

### Solution to (b)

**Step 1. Torques about the pin.** The pin force acts at the axis, so it has no torque. The weight
acts at the center, $\frac{L}{2}$ from the pin, perpendicular to the horizontal rod:

$$
\tau = Mg\frac{L}{2} = (2.0)(9.8)(0.60) = 11.76\ \text{N·m}.
$$

**Step 2. Newton's second law for rotation.**

$$
\alpha = \frac{\tau}{I} = \frac{11.76}{0.96} = 12.25\ \text{rad/s}^2 \approx 12.3\ \text{rad/s}^2.
$$

In symbols, $\alpha = \frac{Mg(L/2)}{ML^2/3} = \frac{3g}{2L}$.

**Step 3. The free end.** It is $r = L$ from the pin, so
$a_t = \alpha L = (12.25)(1.2) = 14.7\ \text{m/s}^2$. That is $1.5g$: the free end starts down faster
than a dropped ball would.

### Solution to (c)

**Step 1. The torque changes.** After the rod has swung down through an angle $\theta$ from the
horizontal, the weight's lever arm is $\frac{L}{2}\cos\theta$, so

$$
\alpha(\theta) = \frac{3g}{2L}\cos\theta.
$$

This is not constant, so $\omega^2 = \omega_0^2 + 2\alpha\theta$ does not apply.

**Step 2. Change variables.** By the chain rule, $\alpha = \frac{d\omega}{dt} = \frac{d\omega}{d\theta}\frac{d\theta}{dt} = \omega\frac{d\omega}{d\theta}$.
Separate and integrate from the start ($\theta = 0$, $\omega = 0$) to hanging straight down
($\theta = \frac{\pi}{2}$):

$$
\int_0^{\omega} \omega'\,d\omega' = \int_0^{\pi/2} \frac{3g}{2L}\cos\theta\,d\theta
\quad\Rightarrow\quad \frac{\omega^2}{2} = \frac{3g}{2L}.
$$

**Step 3. Numbers.**

$$
\omega = \sqrt{\frac{3g}{L}} = \sqrt{\frac{3(9.8)}{1.2}} = \sqrt{24.5} = 4.95\ \text{rad/s}.
$$

Unit 6 gets the same result from energy: the center drops $\frac{L}{2}$, and
$Mg\frac{L}{2} = \frac{1}{2}I\omega^2$ gives $\omega^2 = \frac{3g}{L}$.

## Try it

This Atwood machine hangs two blocks over a pulley that is a uniform disk of radius 10 cm, on an
axle with no friction. The string does not slip, so the pulley must turn with $\alpha = \frac{a}{R}$,
and that takes a net torque. The sim opens with Mass 1 at 1 kg, Mass 2 at 2 kg, and Pulley mass at
2 kg. The readings update as soon as a slider moves, so make each prediction **before** you move
it. Drag a slider with a mouse or a finger and watch the value beside its name. Every value below is
on the slider's steps, so you can hit it exactly. Use $g = 9.8\ \text{m/s}^2$, as the sim does.

1. **The starting setup.** Before you read the panel, predict the pulley's rotational inertia, the
   acceleration, and both tensions. Write one equation for each block and $(T_2 - T_1)R = I\alpha$
   for the pulley. For a disk $\frac{I}{R^2} = \frac{M}{2}$, so
   $a = \frac{(m_2 - m_1)g}{m_1 + m_2 + M/2}$. Then read the panel. You should see these readings:
   Pulley I 0.01 kg·m², Acceleration 2.45 m/s², Angular acceleration 24.5 rad/s², Tension on 1
   12.3 N (exactly 12.25 N), and Tension on 2 14.7 N.
2. **Rotational kinematics.** A run stops when block 2 has fallen 80 cm. Predict the time, the final
   speed, and the angle the pulley turns, then press **Play**. You should see the time stop at
   808 ms and the velocity at 1.98 m/s. The pulley turns $\frac{0.80}{0.10} = 8.0$ rad, about 1.27
   turns: watch the black spoke. Check that $\omega = \alpha t = (24.5)(0.808) = 19.8$ rad/s matches
   $\frac{v}{R} = \frac{1.98}{0.10}$. Press **Reset** before the next step (moving a slider also
   resets the clock).
3. **A massless pulley.** Predict what happens to the two tensions when you drag **Pulley mass**
   to 0 kg, and why. Then do it. The pulley needs no net torque now, so the tensions are equal:
   both read 13.1 N, and the acceleration reads 3.27 m/s².
4. **A heavier pulley.** Predict the acceleration and both tensions when you drag **Pulley mass**
   to 4 kg. You should see 1.96 m/s², 11.8 N, and 15.7 N, with Pulley I 0.02 kg·m². Check the
   pulley on its own: the net torque is $(15.68 - 11.76)(0.10) = 0.392$ N·m, and dividing by
   0.02 kg·m² gives the angular acceleration reading, 19.6 rad/s².
5. **Equilibrium.** Leave the pulley at 4 kg. Predict the tensions when you drag **Mass 1** to 2 kg,
   so both blocks are 2 kg. Then do it. The acceleration reads 0 m/s² and both tensions read
   19.6 N, each block's weight. Equal tensions at equal radii give zero net torque, so the pulley
   stays at rest whatever its mass. Pressing Play now moves nothing.

The pulley's radius is fixed in this sim, but the model shows why that is fine: for a uniform disk
$\frac{I}{R^2} = \frac{M}{2}$, so the radius cancels out of $a$ and the tensions.

## Common mistakes

- **Using constant acceleration equations when $\alpha$ changes.** If $\alpha$ depends on time or
  angle, integrate $\alpha = \frac{d\omega}{dt}$ or use $\alpha = \omega\frac{d\omega}{d\theta}$.
- **Mixing degrees and radians.** $s = r\theta$, $v = r\omega$, and $a_t = r\alpha$ only work with
  angles in radians.
- **Using the whole distance instead of the lever arm.** Torque is $rF\sin\theta$. A force along
  the line to the axis has no torque, however far away it acts.
- **Taking torques and $I$ about different axes.** $\sum\tau = I\alpha$ needs both about the same
  fixed axis (or both about the center of mass).
- **Putting all the mass at the center of mass to find $I$.** $Md_{\text{cm}}^2$ is not the
  rotational inertia. Mass enters as $r^2$, so you must integrate $r^2\,dm$ piece by piece.
- **Using the parallel axis theorem between two axes that are not through the center of mass.**
  $I = I_{\text{cm}} + Md^2$ starts from the center of mass axis. To go from one end of a rod to the
  other, first subtract down to $I_{\text{cm}}$, then add back up.
- **Assuming the tensions on a real pulley are equal.** On a frictionless axle they are equal only
  if the pulley is massless or its angular acceleration is zero. A pulley with mass that speeds up
  needs $(T_2 - T_1)R = I\alpha$.
- **Forgetting a force in equilibrium problems.** Check $\sum\vec{F} = 0$ as well as
  $\sum\tau = 0$, and include the body's own weight at its center of mass.
- **Thinking a body tips the moment a load passes a support.** It tips when one support force
  drops to zero, which happens only when the load's torque about the other support outweighs the
  body's own.
