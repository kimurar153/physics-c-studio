---
unit: 9
title: Electric Potential
course: em
topics: [Electric potential energy, Potential from the field, Equipotentials, Potential of charge distributions]
interactive: sim:equipotential
---

## Summary

The electric force from charges at rest is conservative: the work it does on a charge depends only
on where the charge starts and ends, not on the path. So a charge $q$ near other fixed charges
has a **potential energy** $U$ with them, counting only the pairs that contain $q$. Dividing that
energy by $q$ gives the **electric potential** $V = U/q$, which belongs to the location, not to the
charge you put there. Potential is measured in volts, and 1 V is 1 J/C. Only differences in $V$
matter, so you choose where it is zero. For a limited amount of charge, the usual choice is $V = 0$
infinitely far away.

Potential is a **scalar**. To find it for several charges, add numbers with signs. There are no
components. For a continuous object, cut it into small pieces $dq$, write $k\,dq/r$ for each piece,
and integrate. This is often much easier than integrating the vector field.

Field and potential hold the same information. Integrate the field along a path to get a potential
difference. Differentiate the potential to get the field. The minus sign in both says that the
field points **downhill**, toward lower potential.

An **equipotential** is a set of points with the same $V$. Moving a charge along one takes no work,
so the field is always perpendicular to it. Where equipotentials drawn at equal voltage steps crowd
together, the field is strong. A positive charge released from rest starts toward lower potential.
A negative charge starts toward higher potential. Both start toward lower potential energy.

## Key equations

**Potential energy of two point charges** (zero when they are infinitely far apart):

$$
U = \frac{1}{4\pi\varepsilon_0}\,\frac{q_1 q_2}{r} = \frac{k\,q_1 q_2}{r}
$$

- $U$: potential energy of the pair (J).
- $q_1$, $q_2$: the charges, with their signs (C).
- $r$: distance between them (m).
- $\varepsilon_0$: vacuum permittivity, $8.85 \times 10^{-12}\ \text{C}^2/(\text{N}\cdot\text{m}^2)$.
- $k = 1/(4\pi\varepsilon_0)$: Coulomb constant, $8.99 \times 10^{9}\ \text{N}\cdot\text{m}^2/\text{C}^2$ (about $9.0 \times 10^9$).

For more than two charges, add $U$ over every **pair** once.

**Potential difference, potential energy, and work** (the other charges stay fixed):

$$
\Delta U = q\,\Delta V = -W_{\text{field}}
$$

- $\Delta U$: change in potential energy (J).
- $q$: charge that moves, with its sign (C).
- $\Delta V$: final potential minus initial potential (V, the same as J/C).
- $W_{\text{field}}$: work done by the electric force (J). If you move the charge slowly, from rest
  to rest, your work is the opposite, $+q\,\Delta V$.

**Energy conservation** when only the electric force does work and the other charges stay fixed:

$$
\tfrac{1}{2} m v_i^2 + qV_i = \tfrac{1}{2} m v_f^2 + qV_f
$$

- $m$: mass of the moving particle (kg).
- $q$: its charge, with its sign (C).
- $v_i$, $v_f$: initial and final speed (m/s).
- $V_i$, $V_f$: potential at the initial and final points, due to the other charges (V).

**Potential of point charges** (zero at infinity):

$$
V = k \sum_j \frac{q_j}{r_j}
$$

- $V$: potential at the chosen point (V).
- $q_j$: each source charge, with its sign (C).
- $r_j$: distance from that charge to the chosen point (m).
- $k$: Coulomb constant ($\text{N}\cdot\text{m}^2/\text{C}^2$).

**Potential of a continuous distribution** (zero at infinity):

$$
V = k \int \frac{dq}{r}, \qquad dq = \lambda\,d\ell \ \text{ or } \ \sigma\,dA \ \text{ or } \ \rho\,d\tau
$$

- $V$: potential at the chosen point (V).
- $dq$: charge of one small piece (C).
- $r$: distance from that piece to the chosen point (m). It usually changes during the integral.
- $\lambda$: charge per length (C/m), with length element $d\ell$ (m).
- $\sigma$: charge per area ($\text{C}/\text{m}^2$), with area element $dA$ ($\text{m}^2$).
- $\rho$: charge per volume ($\text{C}/\text{m}^3$), with volume element $d\tau$ ($\text{m}^3$).
- $k$: Coulomb constant ($\text{N}\cdot\text{m}^2/\text{C}^2$).

**Potential from the field:**

$$
V_B - V_A = -\int_A^B \vec{E}\cdot d\vec{\ell}
$$

- $V_A$, $V_B$: potential at the start and end of the path (V).
- $\vec{E}$: electric field along the path (V/m, the same as N/C).
- $d\vec{\ell}$: small step along any path from $A$ to $B$ (m).

In a uniform field, moving a distance $d$ (m) in the direction of the field gives $\Delta V = -Ed$.

**Field from the potential:**

$$
E_x = -\frac{\partial V}{\partial x}, \qquad E_y = -\frac{\partial V}{\partial y}, \qquad E_r = -\frac{dV}{dr}
$$

- $E_x$, $E_y$: field components (V/m).
- $E_r$: radial component when $V$ depends only on $r$ (V/m).
- $V$: potential as a function of position (V).
- $x$, $y$, $r$: position coordinates (m). For $\partial V/\partial x$, hold $y$ constant.

## Worked example

**Problem.** A thin, flat insulating washer has inner radius $a = 0.050$ m and outer radius
$b = 0.160$ m. It carries a uniform surface charge $\sigma = 8.85\ \text{nC}/\text{m}^2$. Take
$V = 0$ at infinity and $\varepsilon_0 = 8.85 \times 10^{-12}\ \text{C}^2/(\text{N}\cdot\text{m}^2)$.

(a) Find $V(z)$ on the washer's axis, a distance $z$ from its center, and its value at $z = 0.120$ m.

(b) Find the field on the axis from $V(z)$, and its value at $z = 0.120$ m.

(c) Check part (a) by integrating the field.

(d) A bead with charge $+4.0$ nC and mass $7.0 \times 10^{-8}$ kg is released from rest at
$z = 0.120$ m. Ignoring gravity, how fast is it moving when it is very far away?

### Solution

1. **Choose the piece.** Cut the washer into thin rings of radius $r$ and width $dr$. Every bit of
   one ring is the same distance $\sqrt{r^2 + z^2}$ from the point on the axis, and the ring has
   charge $dq = \sigma\,(2\pi r\,dr)$.

2. **Integrate for the potential.** Add the rings from $r = a$ to $r = b$, with $z$ constant:

   $$
   V(z) = \frac{1}{4\pi\varepsilon_0}\int_a^b \frac{\sigma\,2\pi r\,dr}{\sqrt{r^2+z^2}}
   = \frac{\sigma}{2\varepsilon_0}\Big[\sqrt{r^2+z^2}\Big]_a^b
   = \frac{\sigma}{2\varepsilon_0}\left(\sqrt{b^2+z^2} - \sqrt{a^2+z^2}\right)
   $$

3. **Put in numbers.** The constant in front is

   $$
   \frac{\sigma}{2\varepsilon_0} = \frac{8.85\times10^{-9}}{2(8.85\times10^{-12})} = 500\ \text{V/m}
   $$

   The distances are $\sqrt{0.160^2 + 0.120^2} = 0.200$ m and $\sqrt{0.050^2 + 0.120^2} = 0.130$ m,
   so $V = 500(0.200 - 0.130) = 35.0$ V.

4. **Differentiate for the field.** By symmetry the field on the axis has only a $z$ component.
   Differentiate the formula, not the number 35.0 V:

   $$
   E_z = -\frac{dV}{dz} = \frac{\sigma z}{2\varepsilon_0}\left(\frac{1}{\sqrt{a^2+z^2}} - \frac{1}{\sqrt{b^2+z^2}}\right)
   $$

   At $z = 0.120$ m this is

   $$
   E_z = 500(0.120)\left(\frac{1}{0.130} - \frac{1}{0.200}\right) = 60.0\,(7.692 - 5.000) = 162\ \text{V/m}
   $$

   It is positive, so it points away from the washer, toward lower potential.

5. **Integrate the field to check.** Start at infinity, where $V = 0$, and come in to $z$. Here $s$
   is the position along the way:

   $$
   V(z) - 0 = -\int_\infty^z E_z\,ds = \frac{\sigma}{2\varepsilon_0}\Big[\sqrt{b^2+s^2} - \sqrt{a^2+s^2}\Big]_\infty^z
   $$

   As $s \to \infty$ the two square roots approach each other, so the lower limit gives 0. The
   upper limit gives the same $V(z)$ as step 2.

6. **Use energy for the bead.** On the axis the field has no sideways component, so a bead released
   there stays on it. Its potential energy goes from $qV$ to 0:

   $$
   \tfrac{1}{2}mv^2 = qV = (4.0\times10^{-9})(35.0) = 1.4\times10^{-7}\ \text{J}
   $$

   $$
   v = \sqrt{\frac{2(1.4\times10^{-7})}{7.0\times10^{-8}}} = \sqrt{4.0} = 2.0\ \text{m/s}
   $$

   The force shrinks as the bead moves away, so a constant acceleration formula would be wrong here.

## Try it

The map opens on the dipole, so first choose **One**. That puts a single $+2$ nC charge at the
center. Before you move anything, probe A is at $(-0.35, 0.20)$ m and probe B is at
$(0.30, 0.25)$ m, measured from the center. Reload the page if you need to put the probes back.

1. **Predict V.** Work out the potential at A and at B with $V = kq/r$, using
   $k = 8.99 \times 10^9$ as the sim does. Is the work to move $+1$ nC
   from A to B positive or negative? Then check the readings. You should see about 44.6 V, 46 V,
   and 1.44 nJ. B is closer to the charge, so you must push the positive charge uphill.

2. **Halve the charge.** Before you touch the **Charge 1** slider, predict V at A, E at A, and the
   work when the charge is $+1$ nC. Then predict all three for $-1$ nC. Halving $q$ halves all
   three. Changing the sign of $q$ flips the sign of V and of the work, but the size of E stays the
   same and the green arrow reverses.

3. **Read the curves.** Choose **One** again. The three full circles are 160 V, 80 V, and 40 V,
   from the inside out. Each step out halves V. Predict the radius of each circle, then explain why
   the circles are not evenly spaced.

4. **Measure a slope** (needs a keyboard). Press Tab or Shift+Tab until the dashed ring is on probe A. Each arrow key
   press moves it 0.02 m. With A still at its starting point, press Down 10 times, which puts it at
   $(-0.35, 0)$ m. Write down E at A. Press Left once and write down V. Press Right twice and write
   down V again. The two values are 0.04 m apart, so divide their difference by 0.04 m. You should
   get about 147 V/m, which matches E at A: the field is the slope of the potential. (On a phone, use
   these readings instead: 48.6 V at $x = -0.37$ m, 54.5 V at $x = -0.33$ m, and 147 N/C in between.)

5. **Zero V or zero E?** Choose **Dipole** and drag A as close as you can to the midpoint between
   the two charges. Predict whether V and E are zero there before you look. V is small (within
   about 10 V of 0 if you are within 1 cm), but E is about 900 N/C. Now predict what happens when
   you choose **Like pair**, and then check. V is about 180 V, while E is under 100 N/C within 1 cm
   and shrinks toward 0 at the exact midpoint.

6. **Work along an equipotential.** Choose **Dipole** again. Drag A to the top of the gray 0 V line
   and B to the bottom, far from the charges. Predict the work to move $+1$ nC from A to B. It should
   be within 1 nJ of 0, even though the probes are far apart.

## Common mistakes

- **Adding potentials like vectors.** $V$ has no direction. Add $kq/r$ with the sign of each charge,
  and do not use components or cosines.
- **Thinking $V = 0$ means $E = 0$, or the reverse.** Halfway between equal and opposite charges,
  $V = 0$ but the field is strong. Halfway between equal like charges, $E = 0$ but $V$ is not zero.
  The field depends on how $V$ **changes**, not on its value.
- **Dividing instead of differentiating.** $E = V/d$ works only for the size of a uniform field,
  with $V$ meaning the potential difference. Otherwise find $V$ as a function and differentiate.
  Substitute numbers after the derivative.
- **Dropping the minus sign.** $E_x = -\partial V/\partial x$ points toward lower $V$. If your
  field points uphill, check this sign.
- **Mixing up $V$ and $U$.** A negative charge moving to higher potential **loses** potential
  energy, because $\Delta U = q\,\Delta V$ and $q$ is negative.
- **Using $r^2$ for potential.** Field and force go as $1/r^2$. Potential and potential energy of
  point charges go as $1/r$.
- **Putting all the charge at the center of an object.** In $V = k\int dq/r$ the distance $r$ is
  different for each piece. Unless every piece is equally far away, as on the axis of a ring, $r$
  must stay inside the integral.
- **Using one field formula across a boundary.** If $E$ has one formula inside an object and
  another outside, split the integral at the surface. Start where you know $V$, usually infinity.
- **Counting pairs twice.** Three charges have three pairs, not six. The work to bring in one more
  charge includes only the pairs that contain that charge.
