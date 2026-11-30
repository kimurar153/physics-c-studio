---
unit: 2
title: Force and Translational Dynamics
course: mechanics
topics: [Center of mass, "Newton's laws", Free body diagrams, Friction, Springs, Velocity-dependent drag, Circular motion]
interactive: [sim:terminal-velocity]
---

## Summary

The **center of mass** is the average position of a system's mass, weighted by how much mass sits
at each place. For a few point masses you take a weighted average. For a rod, plate, or other
spread-out object, you cut it into tiny pieces $dm$ and **integrate**. If the density is uniform
and the object is symmetric, the center of mass sits at the center of symmetry. If the density
changes along the object, the center of mass shifts toward the denser end. The net external force
on a system sets the acceleration of its center of mass, no matter how the parts move.

**Newton's laws** connect force and motion. The first law: with zero net force, the velocity stays
constant. The second law: the net force equals the rate of change of momentum, which is $m\vec{a}$
when the mass is constant. The third law: when A pushes on B, B pushes back on A with a force of
equal size in the opposite direction. Those two forces act on **different** objects, so they never
cancel in one object's equation.

A **free body diagram** shows one object and every force acting on it, each drawn from the object
and labeled by what exerts it (Earth, a rope, a surface, a spring, the air). Then you pick axes,
often one along the acceleration, and write Newton's second law for each axis. Contact with a
surface gives a **normal force** perpendicular to it and a **friction** force along it. Static
friction takes whatever value is needed to prevent sliding, up to a maximum $\mu_s N$. Kinetic
friction, once sliding starts, has the size $\mu_k N$ and opposes the sliding. An ideal **spring**
pulls or pushes in proportion to how far it is stretched or compressed from its natural length.

Air and water push back with a **drag** force that grows with speed. For linear drag, $F = bv$,
Newton's second law becomes a differential equation. Its solution shows the speed approaching a
**terminal speed** exponentially, with a time constant $\frac{m}{b}$. At terminal speed drag
balances the other forces and the acceleration is zero. (For faster, larger objects drag is closer
to $cv^2$. The terminal speed of a falling object is then $\sqrt{mg/c}$.)

An object moving in a circle at constant speed still accelerates, because its velocity keeps
changing direction. That **centripetal** acceleration points toward the center and has size
$\frac{v^2}{r}$. No new force causes it. Some real force or combination of forces (tension,
gravity, normal force, friction) must add up to $\frac{mv^2}{r}$ toward the center. If the speed
is also changing, there is a tangential acceleration too.

## Key equations

### Center of mass

$$
x_{\text{cm}} = \frac{\sum_i m_i x_i}{\sum_i m_i},
\qquad
x_{\text{cm}} = \frac{\int x\,dm}{\int dm},
\qquad dm = \lambda\,dx
$$

- $x_{\text{cm}}$: position of the center of mass (m). Use the same formula for $y$ and $z$.
- $m_i$: mass of point object $i$ (kg), at position $x_i$ (m).
- $dm$: mass of one tiny piece (kg), at position $x$ (m).
- $\lambda$: mass per length (kg/m), which may depend on $x$. For a plate or solid use mass per
  area (kg/m²) or per volume (kg/m³) instead.

### Motion of the center of mass

$$
\sum \vec{F}_{\text{ext}} = M\vec{a}_{\text{cm}}
$$

- $\sum \vec{F}_{\text{ext}}$: net force from outside the system (N). Internal forces cancel in pairs.
- $M$: total mass of the system (kg).
- $\vec{a}_{\text{cm}}$: acceleration of the center of mass (m/s²).

### Newton's second and third laws

$$
\sum \vec{F} = \frac{d\vec{p}}{dt} = m\vec{a} \ \text{(constant mass)},
\qquad
\vec{F}_{\text{A on B}} = -\vec{F}_{\text{B on A}}
$$

- $\sum \vec{F}$: net force on the object (N).
- $\vec{p} = m\vec{v}$: momentum (kg·m/s), with $\vec{v}$ the velocity (m/s).
- $m$: mass (kg).
- $\vec{a}$: acceleration (m/s²).
- $\vec{F}_{\text{A on B}}$: force object A exerts on object B (N).

### Weight

$$
\vec{F}_g = m\vec{g}
$$

- $\vec{F}_g$: gravitational force near Earth's surface (N), pointing down.
- $m$: mass (kg).
- $\vec{g}$: free fall acceleration, $9.8\ \text{m/s}^2$ downward.

### Friction

$$
f_s \le \mu_s N, \qquad f_k = \mu_k N
$$

- $f_s$: static friction (N). It is only as large as needed to prevent sliding.
- $f_k$: kinetic friction (N), opposite to the sliding.
- $\mu_s$, $\mu_k$: coefficients of static and kinetic friction (no unit). Usually $\mu_k < \mu_s$.
- $N$: normal force (N), perpendicular to the surface. It is not always $mg$.

### Springs

$$
F_x = -kx, \qquad k_{\text{parallel}} = k_1 + k_2, \qquad \frac{1}{k_{\text{series}}} = \frac{1}{k_1} + \frac{1}{k_2}
$$

- $F_x$: force an ideal spring exerts on the object attached to it (N).
- $k$: spring constant (N/m).
- $x$: stretch (positive) or compression (negative) from the spring's natural length (m).
- $k_1$, $k_2$: spring constants of two ideal springs (N/m). In parallel they share the stretch;
  in series they carry the same force.

### Linear drag

$$
m\frac{dv}{dt} = mg - bv, \qquad v(t) = v_T\left(1 - e^{-t/\tau}\right), \qquad v_T = \frac{mg}{b}, \qquad \tau = \frac{m}{b}
$$

- $v$: downward speed of a falling object (m/s). The formula for $v(t)$ is for an object that
  starts from rest at $t = 0$.
- $m$: mass (kg).
- $g$: free fall acceleration (m/s²).
- $b$: drag constant (kg/s), so the drag force $bv$ is in newtons.
- $v_T$: terminal speed (m/s).
- $\tau$: time constant (s). After one $\tau$ the speed is $1 - e^{-1} \approx 63\%$ of $v_T$.
- $t$: time (s).

### Circular motion

$$
a_c = \frac{v^2}{r} = \omega^2 r, \qquad \sum F_{\text{toward center}} = \frac{mv^2}{r}, \qquad a_t = \frac{dv}{dt}
$$

- $a_c$: centripetal acceleration, toward the center (m/s²).
- $v$: speed (m/s).
- $r$: radius of the circle (m).
- $\omega$: angular speed (rad/s).
- $m$: mass (kg).
- $\sum F_{\text{toward center}}$: sum of the force components pointing toward the center (N).
- $a_t$: tangential acceleration, along the velocity (m/s²). It is zero at constant speed.

## Worked example

**Problem.** A small foam ball of mass $m = 0.20\ \text{kg}$ is released from rest. Air exerts a
drag force $bv$ upward on it, with $b = 0.40\ \text{kg/s}$. Use $g = 9.8\ \text{m/s}^2$ and take
down as positive.

(a) Solve Newton's second law for the speed $v(t)$.

(b) Find the terminal speed and the time constant.

(c) How long does the ball take to reach half its terminal speed?

(d) How far has it fallen by then?

### Solution

**Step 1. Free body diagram.** Two forces act: the weight $mg$ down and the drag $bv$ up. Newton's
second law, with down positive:

$$
m\frac{dv}{dt} = mg - bv.
$$

**Step 2. Separate the variables.** Divide by $m$ and move everything with $v$ to one side:

$$
\frac{dv}{g - \frac{b}{m}v} = dt.
$$

**Step 3. Integrate.** The speed goes from 0 at time 0 to $v$ at time $t$:

$$
\int_0^v \frac{dv'}{g - \frac{b}{m}v'} = \int_0^t dt'
\quad\Rightarrow\quad
-\frac{m}{b}\ln\!\left(\frac{g - \frac{b}{m}v}{g}\right) = t.
$$

**Step 4. Solve for $v$.** Multiply by $-\frac{b}{m}$ and exponentiate:
$1 - \frac{b}{mg}v = e^{-bt/m}$, so

$$
v(t) = \frac{mg}{b}\left(1 - e^{-bt/m}\right).
$$

Check: at $t = 0$, $v = 0$, and $\frac{dv}{dt} = g$, because drag is zero at the start.

**Step 5. Terminal speed and time constant.** As $t$ grows, $e^{-bt/m}$ goes to 0:

$$
v_T = \frac{mg}{b} = \frac{(0.20)(9.8)}{0.40} = 4.9\ \text{m/s},
\qquad
\tau = \frac{m}{b} = \frac{0.20}{0.40} = 0.50\ \text{s}.
$$

You can also get $v_T$ without calculus: at terminal speed the acceleration is zero, so $bv_T = mg$.

**Step 6. Time to half the terminal speed.** Set $v = \frac{1}{2}v_T$, so
$1 - e^{-t/\tau} = \frac{1}{2}$ and $e^{-t/\tau} = \frac{1}{2}$:

$$
t = \tau\ln 2 = (0.50)(0.6931) = 0.347\ \text{s}.
$$

At that moment drag is half the weight, so the acceleration is $\frac{g}{2} = 4.9\ \text{m/s}^2$.

**Step 7. Distance fallen.** Integrate the speed:

$$
y(t) = \int_0^t v_T\left(1 - e^{-t'/\tau}\right)dt' = v_T\left[t - \tau\left(1 - e^{-t/\tau}\right)\right].
$$

With $t = 0.347\ \text{s}$ and $e^{-t/\tau} = \frac{1}{2}$:

$$
y = 4.9\left[0.3466 - (0.50)(0.50)\right] = 4.9(0.0966) = 0.473\ \text{m}.
$$

Without air the ball would fall $\frac{1}{2}gt^2 = 0.589\ \text{m}$ in the same time, so drag has
already cut the distance by about 20%.

## Try it

Make each prediction **before** you look. The sim shows the terminal speed, the time constant, and
every reading at $t = 0$ as soon as a slider moves, so predict first, then move the slider. Moving
any slider also resets the clock. The sliders work by touch, mouse, or arrow keys, and each snaps
to its step, so you can set the exact values below; watch the value printed above each slider.
Down is positive, and the sim uses $g = 9.8\ \text{m/s}^2$. Each run lasts five time constants
(about 8 seconds of real time) and then stops.

The sim opens with **Mass** at 0.5 kg, **Drag constant b** at 0.25 kg/s, and **Starting speed,
down** at 0 m/s. If you have moved anything, set those back or reload the page.

1. **Read the defaults.** Before you scroll down to the sim, predict the terminal speed and the
   time constant from $\frac{mg}{b}$ and $\frac{m}{b}$ for its opening settings (0.5 kg and
   0.25 kg/s). The readings show 19.6 m/s and 2 s. Then predict the speed and the acceleration at
   $t = 2\ \text{s}$, then press **Play** and **Pause** as close to 2 s as you can. You should see
   about 12.4 m/s and about 3.6 m/s². Now predict the speed and the distance fallen when the run
   ends at 10 s, and press **Play** again to finish. It reads 19.5 m/s and 157 m, with an
   acceleration of 66 mm/s² (0.066 m/s²): close to terminal speed, but not exactly there.
2. **Double the mass.** Predict the new terminal speed and time constant, and the distance fallen
   at the end of the run, before you move the slider. Then set **Mass** to 1 kg. You should see
   39.2 m/s and 4 s. Press **Play** and let the run finish at 20 s: the distance is 628 m, four
   times as far, because both the terminal speed and the length of the run doubled.
3. **Double the drag instead.** Predict the terminal speed and time constant for 0.5 kg with
   $b = 0.50\ \text{kg/s}$. Then set **Mass** back to 0.5 kg and **Drag constant b** to
   0.50 kg/s. You should see 9.8 m/s and 1 s. Doubling the mass doubled both numbers, but doubling
   $b$ halves both, because $b$ sits in the denominator of each.
4. **Start faster than terminal.** Set **Drag constant b** back to 0.25 kg/s, so the terminal speed
   is 19.6 m/s again. Before you move the last slider, predict the drag force and the acceleration
   (with its sign) for a starting speed of 30 m/s. Then set **Starting speed, down** to 30 m/s. The
   readings show a drag of 7.5 N, larger than the 4.9 N weight, and an acceleration of
   $-5.2\ \text{m/s}^2$ (shown as "-5.2 m/s²"): the object is still moving down but slowing.
   Predict the shape of the speed graph, then press **Play**. The speed drops toward 19.6 m/s from
   above and reads 19.7 m/s at the end. It never goes below terminal speed.

When you are done, set **Starting speed, down** back to 0 m/s, or reload the page to return to the
defaults. There is nothing else to turn off.

## Common mistakes

- **Putting the center of mass at the middle of a nonuniform object.** If the density changes
  along a rod, integrate $\int x\,dm$ with $dm = \lambda(x)\,dx$. Remember to divide by the total
  mass, which also takes an integral.
- **Canceling a third law pair.** The two forces of a pair act on different objects. Only forces
  on the same object go into that object's free body diagram.
- **Drawing $m\vec{a}$ or "centripetal force" as a force.** A free body diagram holds only real
  forces from real objects. The net of those forces equals $m\vec{a}$, and for circular motion
  their sum toward the center equals $\frac{mv^2}{r}$.
- **Assuming $N = mg$.** The normal force is whatever the perpendicular equation requires. On an
  incline with nothing else pushing it is $mg\cos\theta$. In an accelerating elevator, at the top
  of a loop, or with a tilted pull it is different again.
- **Using $\mu_s N$ when nothing slides.** Static friction is only as large as it needs to be.
  $\mu_s N$ is its limit, reached just before sliding starts.
- **Getting the friction direction wrong.** Friction opposes the slipping (or the tendency to
  slip) between the two surfaces, which is not always opposite to the motion of the object.
- **Mixing up springs in series and in parallel.** Two springs side by side (parallel) are stiffer,
  $k_1 + k_2$. Two springs end to end (series) are softer, and each feels the full force.
- **Treating a drag problem as constant acceleration.** The acceleration changes as the speed
  changes, so the kinematics formulas for constant $a$ do not apply. Write $m\frac{dv}{dt}$,
  separate the variables, and integrate.
- **Thinking the terminal speed is reached at some time.** With linear drag, starting from rest,
  the speed approaches $v_T$ exponentially. After $5\tau$ it is still 0.7% short.
- **Losing track of signs in the drag equation.** Drag always opposes the velocity. Pick a
  positive direction first, then write each force with its sign along that axis before you
  integrate.
- **Pointing the normal force outward at the top of a loop.** On the inside of a track the surface
  pushes toward the center of the circle, so at the top the normal force points down, the same way
  as gravity.
