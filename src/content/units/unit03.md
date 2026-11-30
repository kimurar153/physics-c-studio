---
unit: 3
title: Work, Energy, and Power
course: mechanics
topics: [Work by a variable force, Work-energy theorem, Potential energy and F = −dU/dx, Conservation of energy, Power]
interactive: [sim:energy-curve]
---

## Summary

**Work** is how a force changes an object's energy. A force does positive work when it has a
component along the motion, negative work when it has a component against the motion, and no work
when it is perpendicular to the motion. For a constant force along a straight path, work is force
times displacement times the cosine of the angle between them. When the force changes with
position, cut the path into tiny steps, find the work $F\,dx$ on each, and **integrate**. On a graph
of force against position, the work is the signed area under the curve.

The **work-energy theorem** says the net work done on an object by all the forces on it equals the
change in its kinetic energy. It comes straight from Newton's second law, so it is always true for a
single object treated as a particle. Use it when a problem gives forces and distances and asks for a
speed.

Some forces, such as gravity and an ideal spring, are **conservative**: the work they do depends
only on the start and end points, not the path. For these forces you can define a **potential
energy** $U$, and the force is the negative slope of $U$: $F_x = -\frac{dU}{dx}$. On a graph of
$U(x)$, the force always points downhill. Where the slope is zero the object is in equilibrium:
stable at a valley, unstable at a hilltop.

If only conservative forces do work, the total mechanical energy $E = K + U$ stays constant. An
object can only be where $U \le E$, because $K$ cannot be negative, and it turns around where
$U = E$. Friction and pushes by people are not conservative; the work they do changes $E$. **Power**
is how fast work is done, and for a force acting on a moving object it is $\vec{F}\cdot\vec{v}$.

## Key equations

### Work

$$
W = \int_{\vec{r}_1}^{\vec{r}_2} \vec{F}\cdot d\vec{r}
\qquad\text{and, along a line,}\qquad
W = \int_{x_1}^{x_2} F_x(x)\,dx
$$

- $W$: work done by the force (J).
- $\vec{F}$: the force, which may change along the path (N).
- $d\vec{r}$: a tiny displacement along the path (m).
- $F_x(x)$: the force's component along the $x$ axis at position $x$ (N).
- $x_1$, $x_2$: start and end positions (m).

For a constant force on a straight path this becomes $W = Fd\cos\theta$, where $F$ is the size of the
force (N), $d$ is the size of the displacement (m), and $\theta$ is the angle between them.

### Work-energy theorem

$$
W_{\text{net}} = \Delta K = \tfrac{1}{2}mv_f^2 - \tfrac{1}{2}mv_i^2
$$

- $W_{\text{net}}$: total work done by all forces on the object (J).
- $K$: kinetic energy (J).
- $m$: mass (kg).
- $v_i$, $v_f$: speeds at the start and end (m/s).

### Potential energy and force

$$
F_x = -\frac{dU}{dx}
\qquad\qquad
\Delta U = -W_{\text{cons}} = -\int_{x_1}^{x_2} F_x\,dx
$$

- $F_x$: the conservative force's $x$ component (N).
- $U$: potential energy of the system (J).
- $W_{\text{cons}}$: work done by that conservative force from $x_1$ to $x_2$ (J).

Common potential energies:

$$
U_s = \tfrac{1}{2}kx^2
\qquad\qquad
U_g = mgy
\qquad\qquad
U_G = -\frac{Gm_1m_2}{r}
$$

- $k$: spring constant (N/m).
- $x$: stretch or compression of the spring from its natural length (m).
- $g$: free-fall acceleration near Earth's surface, $9.8\ \text{m/s}^2$.
- $y$: height above a chosen zero level (m).
- $G$: gravitational constant, $6.67 \times 10^{-11}\ \text{N·m}^2/\text{kg}^2$.
- $m_1$, $m_2$: the two masses (kg).
- $r$: distance between their centers (m). $U_G = 0$ when they are infinitely far apart.

### Conservation of energy

$$
K_i + U_i + W_{\text{nc}} = K_f + U_f
$$

- $K_i$, $K_f$: kinetic energy at the start and end (J).
- $U_i$, $U_f$: potential energy at the start and end (J).
- $W_{\text{nc}}$: work done by nonconservative forces such as friction or an applied push (J).
  It is negative for kinetic friction. With $W_{\text{nc}} = 0$, mechanical energy is conserved.

### Power

$$
P = \frac{dW}{dt} = \vec{F}\cdot\vec{v}
\qquad\qquad
P_{\text{avg}} = \frac{W}{\Delta t}
$$

- $P$: instantaneous power delivered by the force (W, which is J/s).
- $\vec{v}$: velocity of the object the force acts on (m/s).
- $P_{\text{avg}}$: average power over the time interval (W).
- $\Delta t$: time interval (s).

## Worked example

**Problem.** A 2.0 kg block rests at $x = 0$ on a frictionless horizontal track. A horizontal force
pushes it in the $+x$ direction with size $F(x) = cx^2$, where $c = 3.0\ \text{N/m}^2$.

(a) How much work does the force do as the block moves from $x = 0$ to $x = 2.0\ \text{m}$?

(b) What is the block's speed at $x = 2.0\ \text{m}$?

(c) What power does the force deliver at that moment?

(d) Treat the force as conservative and find a potential energy $U(x)$ for it, with $U(0) = 0$.
Check that $-\frac{dU}{dx}$ gives back the force.

### Solution

1. **Work as an integral.** The force changes with position, so $W = Fd$ does not apply. Integrate:

   $$
   W = \int_0^{2.0} cx^2\,dx = \frac{c x^3}{3}\Big|_0^{2.0} = \frac{(3.0)(2.0)^3}{3} = 8.0\ \text{J}.
   $$

2. **Work-energy theorem.** The track is frictionless and level, so gravity and the normal force are
   perpendicular to the motion and do no work. The applied force does all the net work:

   $$
   W_{\text{net}} = \tfrac{1}{2}mv^2 - 0
   \quad\Rightarrow\quad
   v = \sqrt{\frac{2W}{m}} = \sqrt{\frac{2(8.0)}{2.0}} = \sqrt{8.0} = 2.83\ \text{m/s}.
   $$

3. **Power.** At $x = 2.0\ \text{m}$ the force is $F = (3.0)(2.0)^2 = 12\ \text{N}$, in the same
   direction as the velocity, so

   $$
   P = Fv = (12\ \text{N})(2.83\ \text{m/s}) = 33.9\ \text{W}.
   $$

   This is the power at that instant. The average power over the trip is smaller, because the force
   and the speed were both smaller earlier.

4. **Potential energy.** From $\Delta U = -\int F\,dx$ with $U(0) = 0$:

   $$
   U(x) = -\int_0^x cx'^2\,dx' = -\frac{cx^3}{3} = -(1.0\ \text{N/m}^2)\,x^3.
   $$

   Check: $-\frac{dU}{dx} = -\frac{d}{dx}\left(-\frac{cx^3}{3}\right) = cx^2$, which is the force.
   At $x = 2.0\ \text{m}$, $U = -8.0\ \text{J}$ and $K = 8.0\ \text{J}$, so $K + U = 0$, the same
   total as at the start. The potential energy lost became kinetic energy.

## Try it

The explorer moves a 1 kg particle along $x$ with no friction, so $E = K + U$ stays fixed. The
**readings update the moment you choose a curve or move a slider**, before you press Play, so make
each prediction before the step that shows it. The sim opens on **Double well**. Move a slider by
dragging it until its label shows the value given; on a computer you can also click it and use the
arrow keys. Lengths under 1 m show in mm (0.5 m shows as "500 mm"), and small energies in mJ.
Nothing needs to be turned off at the end; choosing a curve again resets it.

### Spring ($U = \frac{1}{2}kx^2$ with $k = 8\ \text{N/m}$)

1. **Energy and force at the start.** Choosing **Spring** starts the particle at rest at
   $x = 1.5\ \text{m}$. Predict $E$, the force $F = -\frac{dU}{dx}$, and the two turning points.
   Then choose **Spring**. You should see $E$ = 9 J, $F$ = −12 N (pointing back toward the center),
   and turning points −1.5 m and 1.5 m.
2. **Fastest point.** Predict the speed as the particle passes $x = 0$. Press **Play** and pause
   when the $x$ reading is near 0. The $v$ reading should be about 4.24 m/s (or −4.24 m/s), which
   is $\sqrt{2E/m} = \sqrt{18}$. Watch the bars: $K$ grows as $U$ shrinks and $E$ never changes.
3. **Double the speed.** Set **Starting position** to 0 m. Predict the turning points if it starts
   there at 2 m/s, then set **Starting velocity** to 2 m/s. You should see $E$ = 2 J and turning
   points −500 mm and 500 mm. Now predict them for 4 m/s, then set it. You should see $E$ = 8 J and
   turning points −1 m and 1 m: twice the speed gives four times the energy but only twice the reach,
   because $U$ grows as $x^2$.

### Double well ($U = U_0\left[(x/a)^2 - 1\right]^2$ with $U_0 = 2\ \text{J}$, $a = 1\ \text{m}$)

4. **Which way is the force?** Choose **Double well**, then predict the sign of $F$ at
   $x = 0.5\ \text{m}$ (between the hilltop at 0 and the valley at 1 m) and the turning points if the
   particle starts there at rest. Set **Starting position** to 0.5 m (velocity 0). You should see
   $F$ = 3 N (positive, downhill toward the valley), $E$ = 1.125 J (the readout rounds it to three
   figures), and turning points 500 mm and 1.32 m. With $E$ below the 2 J hill, it stays in the right
   valley.
5. **Get over the hill.** Set **Starting position** to 1 m, the bottom of the right valley where
   $U = 0$. Predict the smallest starting speed that carries the particle over the 2 J hill at
   $x = 0$. Set **Starting velocity** to 1.9 m/s: $E$ is about 1.8 J and the turning points are
   224 mm and 1.4 m, so it stays on the right. Then set 2.1 m/s: $E$ is about 2.21 J and the turning
   points are −1.43 m and 1.43 m, so it crosses. The answer is $\sqrt{2(2\ \text{J})/(1\ \text{kg})}$
   = 2 m/s. Press **Play** at 2.1 m/s and see how slowly it creeps over the top, where $K$ is only
   about 0.2 J.

### Bond (valley 3 J deep at $r_0 = 1\ \text{m}$, $U \to 0$ far away)

6. **The steep wall.** Before you choose **Bond**, note that it starts the particle at rest at
   0.8 m, closer than the bottom of the valley. Predict the sign of $F$ there, then choose **Bond**.
   You should see $F$ = 16 N, a strong push outward, $E$ about −1.74 J, and turning points 800 mm
   and 1.42 m. The valley is lopsided: the wall is steep on the left and the curve is gentle on the
   right.
7. **Break the bond.** Set **Starting position** to 1 m, where $U = -3\ \text{J}$. Predict the
   smallest starting speed that lets the particle escape ($E \ge 0$). Set **Starting velocity** to
   2.4 m/s: $E$ = −120 mJ and the turning points are 727 mm and 2.56 m, so it is still bound. Set
   2.5 m/s: $E$ = 125 mJ and the right turning point reads "none (escapes)". The answer is
   $\sqrt{6} = 2.45\ \text{m/s}$. Finally, predict what changes if it starts at −2.5 m/s instead
   (moving toward the wall), then set it. The turning points are the same, because $E$ depends only
   on speed; it bounces off the wall at 719 mm and then escapes.

## Common mistakes

- **Using $W = Fd$ for a force that changes.** If $F$ depends on position, integrate
  $\int F\,dx$ or find the area under the $F$ against $x$ graph.
- **Dropping the sign of work.** Work is negative when the force has a component opposite the
  displacement. Kinetic friction on a sliding object and gravity on a rising object both do negative
  work.
- **Counting work and potential energy for the same force.** Either include gravity's work in
  $W_{\text{net}}$ or include $mgy$ in the energy, never both.
- **Forgetting the minus sign in $F = -\frac{dU}{dx}$.** The force points toward lower $U$. Where
  $U$ rises to the right, the force points left.
- **Mixing up the value of $U$ with the force.** The force depends on the slope of $U(x)$, not its
  height. A point where $U$ is large can have zero force (a hilltop), and a point where $U = 0$ can
  have a large one.
- **Calling every equilibrium stable.** $\frac{dU}{dx} = 0$ finds equilibria. Check the curvature:
  a minimum ($\frac{d^2U}{dx^2} > 0$) is stable and a maximum is unstable.
- **Applying conservation of mechanical energy with friction present.** Friction's work $W_{\text{nc}}$
  must be included, and it removes mechanical energy.
- **Thinking an object must stop where $U$ is largest.** It turns around only where $U = E$. If $E$
  is above a hill, it passes over the hill with some kinetic energy left.
- **Using average power for instantaneous power.** $\frac{W}{\Delta t}$ is the average. The power at
  one moment is $\vec{F}\cdot\vec{v}$, or $\frac{dW}{dt}$.
- **Assuming constant acceleration when power is constant.** With constant power, $K = Pt$ (from
  rest, with no other forces doing work), so the speed grows as $\sqrt{t}$ and the force drops as the
  speed rises.
