---
unit: 12
title: Magnetic Fields and Electromagnetism
course: em
topics: [Force on moving charges, Force on wires, Biot-Savart law, "Ampère's law", Fields of wires and solenoids]
interactive: [sim:charged-particle, sim:wire-field]
---

## Summary

**Magnetic fields push on moving charges.** The force is $q\vec{v} \times \vec{B}$. It is
perpendicular to both the velocity and the field, so it turns a charge without speeding it up or
slowing it down: the magnetic force does no work. A charge at rest, or one moving along the field,
feels no magnetic force. A charge moving perpendicular to a uniform field travels in a circle.

**A wire is a line of moving charges, so a field pushes on it too.** Each short piece of wire feels
$I\,d\vec{\ell} \times \vec{B}$. If the field or the direction of the wire changes along its length,
add the pieces with an integral.

**Currents make magnetic fields.** The Biot-Savart law gives the field of each short piece of
current, and integrating adds up the pieces. It works for any steady current. The field circles the
current: point your right thumb along a long straight wire's current and your fingers curl the way
the field goes. Magnetic field lines are closed loops, because there are no separate magnetic
charges for them to start or end on.

**Ampère's law is the shortcut.** Around any closed path, the line integral of $\vec{B}$ equals
$\mu_0$ times the steady current through the path. Like Gauss's law, it is always true for steady
currents, but it only gives you $B$ easily when there is enough symmetry: long straight wires,
long cylinders, and long solenoids.

## Key equations

### Force on a moving charge

$$
\vec{F} = q\vec{v} \times \vec{B}, \qquad F = |q|vB\sin\theta
$$

- $\vec{F}$, $F$: magnetic force and its magnitude (N).
- $q$: charge, with its sign (C).
- $\vec{v}$, $v$: velocity and speed of the charge (m/s).
- $\vec{B}$, $B$: magnetic field and its magnitude (T, where 1 T = 1 N/(A·m)).
- $\theta$: angle between $\vec{v}$ and $\vec{B}$ (rad or degrees).

With an electric field as well, the total force is

$$
\vec{F} = q\left(\vec{E} + \vec{v} \times \vec{B}\right)
$$

- $\vec{F}$: total electric and magnetic force (N).
- $\vec{E}$: electric field (N/C, the same as V/m).
- $q$, $\vec{v}$, $\vec{B}$: charge (C), velocity (m/s), and magnetic field (T), as above.

If $\vec{E}$, $\vec{B}$, and $\vec{v}$ are perpendicular to each other and the two forces are
opposite, a charge goes straight only at the speed $v = E/B$ (a velocity selector), where $E$ is
the magnitude of the electric field (N/C).

### Circular motion in a uniform field

For $\vec{v}$ perpendicular to $\vec{B}$, set $|q|vB = mv^2/r$:

$$
r = \frac{mv}{|q|B}, \qquad T = \frac{2\pi r}{v} = \frac{2\pi m}{|q|B}
$$

- $r$: radius of the circle (m).
- $T$: period, the time for one turn (s). Here $T$ is a time, not the tesla.
- $m$: mass (kg).
- $q$: charge (C).
- $v$: speed (m/s).
- $B$: magnetic field (T).

### Force on a wire

$$
\vec{F} = \int I\,d\vec{\ell} \times \vec{B}, \qquad F = I\ell B\sin\theta \ \text{ (straight wire, uniform field)}
$$

- $\vec{F}$, $F$: magnetic force on the wire and its magnitude (N).
- $I$: current (A).
- $d\vec{\ell}$: short piece of the wire, pointing along the current (m).
- $\ell$: length of the straight wire in the field (m).
- $\vec{B}$, $B$: magnetic field from everything else, and its magnitude (T).
- $\theta$: angle between the current and the field (rad or degrees).

### Biot-Savart law

$$
d\vec{B} = \frac{\mu_0}{4\pi}\frac{I\,d\vec{\ell} \times \hat{r}}{r^2}
$$

- $d\vec{B}$: field made by one short piece of current (T).
- $\mu_0$: vacuum permeability, $4\pi \times 10^{-7}$ T·m/A.
- $I$: current (A).
- $d\vec{\ell}$: short piece of the wire, pointing along the current (m).
- $\hat{r}$: unit vector from the piece of wire to the point where you want the field (no unit).
- $r$: distance from the piece of wire to that point (m).

For a circular loop, every $d\vec{\ell}$ is the same distance from a point on the axis. Only the
components along the axis survive, and the integral gives

$$
B = \frac{\mu_0 I R^2}{2\left(R^2 + x^2\right)^{3/2}}, \qquad B_{\text{center}} = \frac{\mu_0 I}{2R}
$$

- $B$: field on the axis (T).
- $B_{\text{center}}$: field at the center of the loop, where $x = 0$ (T).
- $\mu_0$: vacuum permeability (T·m/A).
- $I$: current (A).
- $R$: radius of the loop (m).
- $x$: distance along the axis from the center (m).

### Ampère's law

$$
\oint \vec{B} \cdot d\vec{\ell} = \mu_0 I_{\text{enc}}
$$

- $\vec{B}$: magnetic field on the path (T).
- $d\vec{\ell}$: short step along the closed path you choose (m).
- $\mu_0$: vacuum permeability (T·m/A).
- $I_{\text{enc}}$: net steady current through the path (A). Curl your right fingers the way you go
  around: currents along your thumb count as positive. If the current is spread out with current
  density $J$ (A/m²), then $I_{\text{enc}} = \int J\,dA$, where $dA$ is a piece of the
  cross-section area (m²).

### Long straight wire

A circle of radius $r$ centered on the wire gives $B(2\pi r) = \mu_0 I$, so

$$
B = \frac{\mu_0 I}{2\pi r}, \qquad \frac{F}{\ell} = \frac{\mu_0 I_1 I_2}{2\pi d}
$$

- $B$: field at distance $r$ outside the wire (T).
- $\mu_0$: vacuum permeability (T·m/A).
- $I$: current in the wire (A).
- $r$: distance from the center of the wire (m).
- $F/\ell$: force per length between two long parallel wires (N/m). Currents in the same direction
  attract, and opposite currents repel.
- $I_1$, $I_2$: currents in the two wires (A).
- $d$: distance between the wires (m).

### Long solenoid

Draw a rectangle with one side of length $\ell$ inside the solenoid, parallel to the axis, and the
opposite side outside. The inside side contributes $B\ell$. The outside side contributes about 0,
because the field outside a long solenoid is very weak. The two short sides contribute 0, because
the field inside is perpendicular to them. The rectangle encloses $n\ell$ turns, so
$B\ell = \mu_0 (n\ell) I$ and

$$
B = \mu_0 n I, \qquad n = \frac{N}{L}
$$

- $B$: field inside, well away from the ends (T).
- $\mu_0$: vacuum permeability (T·m/A).
- $n$: turns per meter (1/m).
- $I$: current in the wire (A).
- $N$: number of turns (no unit).
- $L$: length of the solenoid (m).
- $\ell$: length of the rectangle in the derivation (m). It cancels.

## Worked example

**Problem.** A straight piece of wire 8.0 cm long lies along the $x$ axis, centered on the origin.
It carries $I = 15$ A in the $+x$ direction. Point P is on the $y$ axis at $D = 3.0$ cm. The $z$
axis points out of the page.

(a) Use the Biot-Savart law to find the magnetic field at P due to this piece of wire alone.

(b) Let the wire become very long. Find the field at P and check it with Ampère's law.

(c) A proton passes P, moving in the $+x$ direction at $2.0 \times 10^5$ m/s, near the very long
wire. Find the magnetic force on it.

### Solution

**Part (a), set up.** Let $a = 4.0$ cm be half the length. A piece $dx$ of wire at position $x$ is a
distance $r = \sqrt{x^2 + D^2}$ from P. Let $\theta$ be the angle between the current and the line
from the piece to P, so $\sin\theta = D/r$. By the right-hand rule,
$\hat{x} \times \hat{r}$ points out of the page for every piece, so the magnitudes simply add:

$$
dB = \frac{\mu_0 I}{4\pi}\frac{\sin\theta\,dx}{r^2} = \frac{\mu_0 I}{4\pi}\frac{D\,dx}{\left(x^2 + D^2\right)^{3/2}}
$$

**Part (a), integrate.** Substitute $x = D\tan\phi$, so $dx = D\sec^2\phi\,d\phi$ and
$(x^2 + D^2)^{3/2} = D^3\sec^3\phi$:

$$
\int \frac{D\,dx}{\left(x^2 + D^2\right)^{3/2}} = \frac{1}{D}\int \cos\phi\,d\phi = \frac{\sin\phi}{D} = \frac{x}{D\sqrt{x^2 + D^2}}
$$

Use the limits $x = -a$ and $x = a$:

$$
B = \frac{\mu_0 I}{4\pi}\left[\frac{x}{D\sqrt{x^2 + D^2}}\right]_{-a}^{a} = \frac{\mu_0 I}{4\pi D}\,\frac{2a}{\sqrt{a^2 + D^2}}
$$

**Part (a), numbers.** $\sqrt{a^2 + D^2} = \sqrt{0.040^2 + 0.030^2} = 0.050$ m, so

$$
B = \left(10^{-7}\right)\frac{15}{0.030} \times \frac{2(0.040)}{0.050} = \left(5.0 \times 10^{-5}\right)(1.6) = 8.0 \times 10^{-5}\ \text{T}
$$

The field from this piece points out of the page ($+z$).

**Part (b).** As $a \to \infty$, the fraction $a/\sqrt{a^2 + D^2} \to 1$, so

$$
B = \frac{\mu_0 I}{2\pi D} = \frac{\left(2 \times 10^{-7}\right)(15)}{0.030} = 1.0 \times 10^{-4}\ \text{T}
$$

Check with Ampère's law. Take a circle of radius $D$ around the wire. By symmetry $\vec{B}$ is along
the circle and has the same size all the way around, so

$$
\oint \vec{B} \cdot d\vec{\ell} = B(2\pi D) = \mu_0 I \quad \Rightarrow \quad B = \frac{\mu_0 I}{2\pi D}
$$

The two agree. Notice that this shortcut would have given the wrong answer for part (a). The rest of
the circuit, which carries the current to and from the short piece, also makes a field, and the
short piece alone does not have the symmetry of a long wire.

**Part (c).** The velocity is perpendicular to $\vec{B}$, so

$$
F = qvB = \left(1.60 \times 10^{-19}\right)\left(2.0 \times 10^5\right)\left(1.0 \times 10^{-4}\right) = 3.2 \times 10^{-18}\ \text{N}
$$

For the direction, $\hat{x} \times \hat{z} = -\hat{y}$, so the force points toward the wire. This
matches the rule that currents in the same direction attract.

## Try it

### Charged particle

It opens with a proton at 500 km/s in a 50 mT field out of the page. The radius reads 104 mm and the
period 1.31 µs. Press Play and watch the force arrow (red) stay perpendicular to the velocity arrow
(blue).

1. **Double the speed and predict.** Before you move the Speed slider to 1 Mm/s, predict the new
   radius, period, and force. You should find that the radius and force double and the period does
   not change. Why does going faster not finish the circle sooner?
2. **Double the field.** Put the speed back to 500 km/s. Predict the radius and period, then set the
   field to 100 mT out of the page. Both are cut in half.
3. **Flip something.** Put the field back to 50 mT out of the page. Predict which way the electron
   will turn, then choose Electron. Read the scale bar: its circle is far smaller than the proton's.
   Then set the field to 50 mT into the page and see which way it turns now.
4. **Compare the alpha particle.** Choose Alpha at 500 km/s and 50 mT out of the page. It has twice
   the proton's charge and about 4 times its mass. Predict the force and the radius compared with
   the proton. Each particle has its own scale bar, so compare the readings, not the pictures.

### Wires and solenoids

1. **One wire.** It opens with 10 A out of the page and the green probe 5 cm above the wire, where
   $B$ is 40 µT. Predict $B$ at 10 cm and the direction of the green arrow. Then drag the probe
   straight up to the top edge (or focus it and press the up arrow until it stops). The distance
   reads 100 mm when you are there.
2. **Two wires.** Choose Two wires. The currents start at 10 A out (left) and 10 A in (right), and
   the probe is above the midpoint, reading 40 µT. Leave the probe where it is. Predict what happens
   to the size and direction of $B$ if you change the right current to 10 A out, and whether the
   wires will attract or repel. Then try it, and explain why only the direction of $B$ changed.
   (Draw the field of each wire at the probe. They are perpendicular.)
3. **Closer wires.** Change the distance apart from 10 cm to 5 cm. Predict the force per meter first.
4. **Solenoid.** Choose Solenoid. It opens with 500 turns, length 25 cm, radius 2.0 cm, and 2 A.
   Compare the ideal $\mu_0 n I$, 5.03 mT, with the reading at the center. Predict what happens to
   the ideal value if you double the length to 50 cm and keep 500 turns. Then double the turns to
   1000 as well.
5. **When Ampère's law stops being a good shortcut.** Set the solenoid back to 500 turns and 25 cm,
   and raise the radius to 8.0 cm. The ideal value does not change, but the center reading drops to
   4.23 mT. Explain why, using the assumption that the solenoid is long.

## Common mistakes

- **Forgetting the sign of the charge.** The right-hand rule gives the direction of
  $\vec{v} \times \vec{B}$. For an electron, reverse it.
- **Thinking a magnetic force can speed up a charge.** It is always perpendicular to the velocity,
  so it does no work. It changes direction only.
- **Using $F = qvB$ when the velocity is not perpendicular to the field.** Include $\sin\theta$. A
  charge moving along $\vec{B}$ feels no magnetic force.
- **Thinking the period depends on speed.** For a given charge, mass, and field, a faster particle
  makes a bigger circle in the same time. The period does change if $B$ changes.
- **Using $I\ell B$ when $B$ changes along the wire.** For a wire perpendicular to $\vec{B}$,
  integrate $I B\,dx$ instead.
- **Pointing $\hat{r}$ the wrong way in the Biot-Savart law.** It goes from the piece of current to
  the point where you want the field.
- **Adding magnetic fields as numbers.** Fields are vectors. Before integrating, use symmetry to
  find which components cancel, and keep only the ones that survive.
- **Counting straight pieces that point at the field point.** There $d\vec{\ell}$ is parallel to
  $\hat{r}$, so the cross product is 0 and the piece makes no field at that point.
- **Using all of the current in Ampère's law.** Use only the current through your path. Inside a
  thick wire that is less than the total, and you may need $\int J\,(2\pi r)\,dr$.
- **Saying $B = 0$ because $I_{\text{enc}} = 0$.** That makes the line integral 0, not the field.
  Currents outside the path still make a field on it.
- **Mixing up $N$ and $n$.** In $B = \mu_0 n I$, $n$ is turns per meter. Stretching a solenoid
  lowers $n$ even though $N$ stays the same.
