---
unit: 1
title: Kinematics
course: mechanics
topics: [Vectors, 1D motion, 2D motion, "Calculus links between x, v, and a", Projectiles, Relative motion]
interactive: [sim:projectile]
---

## Summary

Kinematics describes motion without asking what causes it. Three quantities do all the work:
**position** $x$, **velocity** $v$, and **acceleration** $a$. Velocity is how fast position changes,
and acceleration is how fast velocity changes. In calculus language, $v$ is the derivative of $x$
and $a$ is the derivative of $v$. Going the other way, you integrate: the area under a $v(t)$ graph
is the displacement, and the area under an $a(t)$ graph is the change in velocity. To get an actual
position or velocity (not just a change), you also need a starting value.

The familiar equations such as $x = x_0 + v_0 t + \frac{1}{2}at^2$ are only true when the
acceleration is **constant**. AP Physics C often gives an acceleration that changes with time, like
$a = 6t - 6$. Then you must integrate instead. Two more ideas trip people up. **Displacement** is
the change in position, while **distance** adds up every bit of path, so a particle that turns
around has more distance than displacement. And an object **speeds up** when $v$ and $a$ have the
same sign and **slows down** when they have opposite signs, whichever direction it moves.

**Vectors** carry a size and a direction. In two dimensions, break every vector into $x$ and $y$
components, work with each component separately, and recombine at the end. A **projectile** (no air
resistance) is the clearest example: horizontally nothing pushes it, so $v_x$ stays constant;
vertically it has constant acceleration $g = 9.8\ \text{m/s}^2$ downward. The two motions share only
the clock, $t$.

**Relative motion** says that velocities depend on who is watching. The velocity of A relative to
the ground is A's velocity relative to a moving frame (a river, the air, a train) plus that frame's
velocity relative to the ground, added as vectors. If the frame moves at constant velocity, every
observer measures the same acceleration.

## Key equations

### Calculus links

$$
v = \frac{dx}{dt}, \qquad a = \frac{dv}{dt} = \frac{d^2x}{dt^2}
$$

$$
v(t) = v_0 + \int_0^t a\,dt', \qquad x(t) = x_0 + \int_0^t v\,dt'
$$

- $x$: position along a line (m). $x_0$ is its value at $t = 0$.
- $v$: velocity, with its sign giving the direction (m/s). $v_0$ is its value at $t = 0$.
- $a$: acceleration, with its sign (m/s²).
- $t$: time (s), and $t'$ is the dummy variable of integration (s).

### Constant acceleration only

$$
v = v_0 + at, \qquad x = x_0 + v_0 t + \tfrac{1}{2}at^2, \qquad v^2 = v_0^2 + 2a(x - x_0)
$$

- Same symbols as above. Here $a$ must be the same at every instant (m/s²).

### Vectors in two dimensions

$$
A_x = A\cos\theta, \quad A_y = A\sin\theta, \quad A = \sqrt{A_x^2 + A_y^2}, \quad \tan\theta = \frac{A_y}{A_x}
$$

$$
\vec{A}\cdot\vec{B} = A_xB_x + A_yB_y = AB\cos\phi
$$

- $\vec{A}$, $\vec{B}$: any two vectors of the same kind, such as velocities (m/s) or
  displacements (m). $A$ and $B$ are their magnitudes, in the same unit.
- $A_x$, $A_y$, $B_x$, $B_y$: components along $x$ and $y$, in the vector's unit.
- $\theta$: angle of $\vec{A}$ measured from the $+x$ axis (degrees or rad).
- $\phi$: angle between $\vec{A}$ and $\vec{B}$ (degrees or rad). A dot product of zero means
  the vectors are perpendicular.

$$
\vec{v} = \frac{d\vec{r}}{dt}, \qquad \vec{a} = \frac{d\vec{v}}{dt}
$$

- $\vec{r}$: position vector from the origin (m).
- $\vec{v}$, $\vec{a}$: velocity (m/s) and acceleration (m/s²) vectors. Differentiate each
  component separately.

### Projectile motion (no air resistance, $+y$ up)

$$
x = v_0\cos\theta\,t, \qquad y = y_0 + v_0\sin\theta\,t - \tfrac{1}{2}gt^2
$$

$$
v_x = v_0\cos\theta, \qquad v_y = v_0\sin\theta - gt
$$

- $x$, $y$: horizontal and vertical position, with the launch point at $x = 0$ (m).
- $y_0$: launch height (m).
- $v_0$: launch speed (m/s).
- $\theta$: launch angle above the horizontal (degrees or rad).
- $v_x$, $v_y$: velocity components (m/s). $v_y$ is positive going up.
- $g$: free fall acceleration, $9.8\ \text{m/s}^2$.
- $t$: time since launch (s).

Only when the projectile lands at the **same height** it was launched from:

$$
R = \frac{v_0^2\sin 2\theta}{g}, \qquad T = \frac{2v_0\sin\theta}{g}
$$

For any landing height, the highest point above the launch height (reached only if the launch
points upward) is

$$
H = \frac{(v_0\sin\theta)^2}{2g}.
$$

- $R$: horizontal range (m).
- $T$: time of flight (s).
- $H$: rise from the launch height to the highest point (m).

### Relative velocity

$$
\vec{v}_{A/C} = \vec{v}_{A/B} + \vec{v}_{B/C}
$$

- $\vec{v}_{A/C}$: velocity of object A measured by observer C, often the ground (m/s).
- $\vec{v}_{A/B}$: velocity of A measured by observer B, such as the water or the air (m/s).
- $\vec{v}_{B/C}$: velocity of B measured by C (m/s). Note that $\vec{v}_{B/A} = -\vec{v}_{A/B}$.

## Worked example

**Problem.** A particle moves along the $x$ axis. It starts from rest at $x = 0$ at $t = 0$, and its
acceleration is $a(t) = (6.0\ \text{m/s}^3)\,t - 6.0\ \text{m/s}^2$.

(a) Find $v(t)$ and $x(t)$.

(b) When and where does the particle turn around? What is its acceleration at that instant?

(c) For the interval from $t = 0$ to $t = 3.0\ \text{s}$, find the displacement, the distance
traveled, the average velocity, and the average speed.

### Solution to (a)

The acceleration changes with time, so the constant acceleration equations do not apply. Integrate.
Units are dropped in the algebra: $t$ is in s, $v$ in m/s, $x$ in m.

**Step 1. Velocity.** Starting from $v_0 = 0$:

$$
v(t) = 0 + \int_0^t (6t' - 6)\,dt' = 3t^2 - 6t.
$$

**Step 2. Position.** Starting from $x_0 = 0$:

$$
x(t) = 0 + \int_0^t \left(3(t')^2 - 6t'\right)dt' = t^3 - 3t^2.
$$

**Step 3. Check.** Differentiate back: $\frac{dx}{dt} = 3t^2 - 6t = v$ and
$\frac{dv}{dt} = 6t - 6 = a$. Both starting values are 0, as required.

### Solution to (b)

**Step 1. Turning around means $v = 0$ with a sign change.** $v = 3t(t - 2) = 0$ at $t = 0$ and
$t = 2.0\ \text{s}$. At $t = 0$ it is just starting. Between them (try $t = 1$) $v = -3$, so it
moves in the $-x$ direction. After $t = 2$ (try $t = 3$) $v = +9$, so it moves in $+x$. It turns
around at $t = 2.0\ \text{s}$.

**Step 2. Where.** $x(2) = 8 - 12 = -4.0\ \text{m}$.

**Step 3. Acceleration.** $a(2) = 12 - 6 = 6.0\ \text{m/s}^2$. The velocity is zero there but the
acceleration is not. That is exactly why it turns around instead of staying put.

### Solution to (c)

**Step 1. Displacement.** $x(3) = 27 - 27 = 0$, so $\Delta x = x(3) - x(0) = 0$. It ends where it
started.

**Step 2. Distance.** Split the interval at the turnaround. From 0 to 2 s it moves from $0$ to
$-4.0\ \text{m}$ (4.0 m of path). From 2 to 3 s it moves from $-4.0\ \text{m}$ back to $0$
(another 4.0 m). The distance is $8.0\ \text{m}$. The same result as an integral:

$$
\int_0^3 \lvert v \rvert\,dt = \int_0^2 (6t - 3t^2)\,dt + \int_2^3 (3t^2 - 6t)\,dt = 4 + 4 = 8.0\ \text{m}.
$$

**Step 3. Averages.**

$$
v_{\text{avg}} = \frac{\Delta x}{\Delta t} = \frac{0}{3.0\ \text{s}} = 0, \qquad
\text{average speed} = \frac{8.0\ \text{m}}{3.0\ \text{s}} = 2.67\ \text{m/s}.
$$

The average velocity is zero even though the particle was moving at every instant except the start
and the turnaround. Average speed counts all of the path.

## Try it

This sim launches a ball with no air resistance and $g = 9.8\ \text{m/s}^2$. It opens at
**Launch speed** 20 m/s, **Launch angle** 45°, **Launch height** 0 m. The readings for flight time,
range, and highest point update the moment a slider moves, before you press Play, so make each
prediction **before** you scroll down to the sim or move a slider. The sliders work by dragging with a
finger or mouse; the value prints next to each slider's name, so nudge until it shows the number you
want (with a keyboard, the arrow keys move one step). Moving any slider also resets the clock.

1. **The default launch.** Before you scroll down to the sim, predict the flight time, range, and highest
   point for 20 m/s at 45° from the ground. Then open it. You should see **Flight time** 2.89 s,
   **Range** 40.8 m, and **Highest point** 10.2 m. Press Play and watch the purple $v_y$ graph: it is
   a straight line crossing zero at about 1.44 s, the moment the ball reaches the orange dot, and its slope matches the flat
   $a_y$ graph at −9.8 m/s². The green $v_x$ arrow never changes length.
2. **Complementary angles.** Predict the range at 30° and at 60°, and which one goes higher. Then
   set **Launch angle** to 30°, then 60°. Both show a range of 35.3 m, because
   $\sin 60^\circ = \sin 120^\circ$. The highest point is 5.1 m at 30° and 15.3 m at 60°, and the
   flight times are 2.04 s and 3.53 s.
3. **Halve the speed.** Set the angle back to 45°. Predict the range, flight time, and highest point
   at 10 m/s. Then set **Launch speed** to 10 m/s. The range drops to 10.2 m (one quarter, since
   $R \propto v_0^2$), the flight time to 1.44 s (one half), and the highest point to 2.55 m (one
   quarter).
4. **Horizontal launch.** Keep 10 m/s. Predict the flight time and range for a launch at 0° from
   20 m up, then set **Launch angle** to 0° and **Launch height** to 20 m. You should see 2.02 s and
   20.2 m. Now predict what doubling the speed to 20 m/s does to each, then set it. The flight time
   stays 2.02 s and the range doubles to 40.4 m: the horizontal speed does not change how long the
   fall takes. Press Play and let it land. The readings stop at **vx** 20 m/s and **vy** −19.8 m/s,
   which is $-9.8 \times 2.02$.
5. **When 45° is not best.** Keep the height at 20 m and set the speed back to 10 m/s. Predict
   whether 45° or a lower angle gives the longest range from this height. Then set the angle to 45°
   (range 20.3 m), 30° (22.5 m), 25° (22.6 m), and 20° (22.5 m). From a height, the best angle is
   below 45°: the ball falls for a long time whatever the angle, so a flatter launch with more
   horizontal speed wins.

When you are done there is nothing to turn off: this sim has no Predict mode. Press Reset to put
the clock back to 0.

## Common mistakes

- **Using constant acceleration equations when $a$ changes.** If $a$ depends on $t$, integrate
  $a$ to get $v$, then integrate $v$ to get $x$. Formulas like $x = \frac{1}{2}at^2$ give wrong
  answers.
- **Forgetting the starting value.** An integral gives a change, so add $v_0$ or $x_0$. An
  indefinite integral needs its constant found from the initial conditions.
- **Treating displacement as distance.** If the velocity changes sign, split the interval at each
  turnaround (or integrate $\lvert v \rvert$) to get distance.
- **Thinking $v = 0$ means $a = 0$.** At the top of a toss, $v_y = 0$ but $a_y = -9.8\ \text{m/s}^2$
  the whole time.
- **Saying negative acceleration means slowing down.** Slowing down means $v$ and $a$ have opposite
  signs. An object moving in $-x$ with negative $a$ is speeding up.
- **Mixing components.** In projectile motion, use only $v_x$ in the horizontal equation and only
  $v_y$ and $g$ in the vertical one. Never put the launch speed $v_0$ itself into either; use its
  components.
- **Using $R = \frac{v_0^2\sin 2\theta}{g}$ when launch and landing heights differ.** For a launch
  from a cliff, solve $y(t) = 0$ for the flight time instead.
- **Thinking the speed at the top is zero.** At the highest point only $v_y$ is zero; the speed is
  $v_x$.
- **Adding relative velocities as plain numbers.** Draw the vectors head to tail and add components.
  Speeds at right angles combine with the Pythagorean theorem.
- **Getting the order of the subscripts wrong.** In $\vec{v}_{A/C} = \vec{v}_{A/B} + \vec{v}_{B/C}$
  the inner letters match and cancel. The velocity of the ground seen from a car is
  $-\vec{v}_{\text{car/ground}}$.
- **Forgetting an object's initial velocity when it leaves a moving thing.** Something released
  from a moving vehicle starts with the vehicle's velocity, not from rest.
