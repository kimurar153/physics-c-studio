---
unit: 8
title: Electric Charges, Fields, and Gauss's Law
course: em
topics: [Coulomb's law, Fields of point charges, Fields of continuous distributions, Electric flux, Gauss's law]
interactive: [sim:field-lines, sim:gauss-surface]
---

## Summary

Charge comes in two signs. Like charges repel, opposite charges attract, and the total charge of an
isolated system never changes. **Coulomb's law** gives the force between two point charges: it is
proportional to each charge and falls off as one over the distance squared. With more than two
charges, find each force separately and add them as vectors (superposition).

The **electric field** describes what a charge does to the space around it. The field at a point is
the force per unit charge that a small positive test charge would feel there. It points away from
positive charges and toward negative ones. Once you know the field, the force on any charge $q$ is
$q\vec{E}$, so a negative charge is pushed opposite to the field.

For charge spread over a rod, ring, or surface, cut it into tiny pieces $dq$, treat each piece as
a point charge, and **integrate**. Field is a vector, so integrate one component at a time. Often
symmetry cancels one component before you do any calculus.

**Electric flux** measures how much field passes through a surface. **Gauss's law** says the net
flux out of any closed surface depends only on the charge inside it. The law is always true, but it
only hands you the field when the charge has spherical, cylindrical, or planar symmetry. Then you
can choose a surface on which the field strength is constant and pull it out of the integral.

## Key equations

### Coulomb's law

$$
F = \frac{1}{4\pi\varepsilon_0}\,\frac{\lvert q_1 q_2 \rvert}{r^2}
$$

- $F$: size of the force on each charge (N).
- $q_1$, $q_2$: the two point charges (C).
- $r$: distance between them (m).
- $\varepsilon_0$: vacuum permittivity, $8.85 \times 10^{-12}\ \text{C}^2/(\text{N·m}^2)$.
- The constant in front is often written
  $k = \frac{1}{4\pi\varepsilon_0} = 8.99 \times 10^9\ \text{N·m}^2/\text{C}^2$.

### Field and force

$$
\vec{E} = \frac{\vec{F}}{q}
$$

- $\vec{E}$: electric field at the location of the charge (N/C).
- $\vec{F}$: electric force on the charge (N).
- $q$: the charge that feels the force (C). Its own field is not part of $\vec{E}$.

### Field of several point charges

$$
\vec{E} = \sum_i \frac{1}{4\pi\varepsilon_0}\,\frac{q_i}{r_i^2}\,\hat{r}_i
$$

- $\vec{E}$: total field at the chosen point (N/C).
- $q_i$: charge number $i$, with its sign (C).
- $r_i$: distance from charge $i$ to the point (m).
- $\hat{r}_i$: unit vector from charge $i$ toward the point (no unit).
- $\varepsilon_0$: vacuum permittivity ($\text{C}^2/(\text{N·m}^2)$).

### Field of a continuous distribution

$$
\vec{E} = \frac{1}{4\pi\varepsilon_0}\int \frac{dq}{r^2}\,\hat{r},
\qquad dq = \lambda\,d\ell \ \text{ or }\ \sigma\,dA \ \text{ or }\ \rho\,dV
$$

- $\vec{E}$: total field at the chosen point (N/C).
- $dq$: charge of one tiny piece (C).
- $r$: distance from that piece to the point (m). It usually changes from piece to piece.
- $\hat{r}$: unit vector from the piece toward the point (no unit).
- $\lambda$: charge per length (C/m), with $d\ell$ a tiny length (m).
- $\sigma$: charge per area ($\text{C}/\text{m}^2$), with $dA$ a tiny area ($\text{m}^2$).
- $\rho$: charge per volume ($\text{C}/\text{m}^3$), with $dV$ a tiny volume ($\text{m}^3$).
- $\varepsilon_0$: vacuum permittivity ($\text{C}^2/(\text{N·m}^2)$).

### Electric flux

$$
\Phi_E = \int \vec{E}\cdot d\vec{A}
$$

- $\Phi_E$: electric flux through the surface ($\text{N·m}^2/\text{C}$).
- $\vec{E}$: field at each patch of the surface (N/C).
- $d\vec{A}$: area vector of a tiny patch ($\text{m}^2$), perpendicular to the patch. On a closed
  surface it points outward.

If the field is uniform and the surface is flat, this becomes $\Phi_E = EA\cos\theta$, where $E$ is
the field strength (N/C), $A$ is the area ($\text{m}^2$), and $\theta$ is the angle between
$\vec{E}$ and the **normal** to the surface (rad or degrees).

### Gauss's law

$$
\oint \vec{E}\cdot d\vec{A} = \frac{q_{\text{enc}}}{\varepsilon_0}
$$

- $\oint$: an integral over a whole closed surface.
- $\vec{E}$: total field at each patch, from charges inside and outside (N/C).
- $d\vec{A}$: outward area vector of a patch ($\text{m}^2$).
- $q_{\text{enc}}$: net charge inside the surface (C).
- $\varepsilon_0$: vacuum permittivity ($\text{C}^2/(\text{N·m}^2)$).

### Results from Gauss's law

Spherical symmetry, outside all the charge:

$$
E = \frac{Q}{4\pi\varepsilon_0 r^2}
$$

Spherical symmetry, inside a solid sphere with uniform $\rho$ ($r < R$):

$$
E = \frac{Q\,r}{4\pi\varepsilon_0 R^3} = \frac{\rho\,r}{3\varepsilon_0}
$$

Cylindrical symmetry, outside a very long line or cylinder:

$$
E = \frac{\lambda}{2\pi\varepsilon_0 r}
$$

Planar symmetry, on either side of a very large thin sheet:

$$
E = \frac{\sigma}{2\varepsilon_0}
$$

- $E$: field component pointing away from the charge (N/C). It is negative for negative charge.
- $Q$: total charge of the sphere (C).
- $R$: radius of the sphere (m).
- $r$: distance from the center of the sphere, or from the axis of the line (m).
- $\rho$: charge per volume ($\text{C}/\text{m}^3$).
- $\lambda$: charge per length along the axis (C/m).
- $\sigma$: charge per area of the sheet ($\text{C}/\text{m}^2$).
- $\varepsilon_0$: vacuum permittivity ($\text{C}^2/(\text{N·m}^2)$).

## Worked example

**Problem.** A thin rod of length $L = 1.0\ \text{m}$ carries charge $Q = 5.0\ \text{nC}$ spread
evenly along it. The rod lies on the $x$ axis, centered at the origin. Point P is on the $y$ axis,
a distance $a = 0.50\ \text{m}$ from the center of the rod.

(a) Find the field at P by integrating.

(b) Find the field the same distance from a **very long** line with the same charge per length,
using Gauss's law. Check that the formula from (a) agrees when $L$ is much larger than $a$.

### Solution to (a)

**Step 1. Charge density.** $\lambda = \frac{Q}{L} = \frac{5.0\ \text{nC}}{1.0\ \text{m}} = 5.0 \times 10^{-9}\ \text{C/m}$.

**Step 2. One piece.** A piece at position $x$ with length $dx$ has charge $dq = \lambda\,dx$ and is
a distance $r = \sqrt{x^2 + a^2}$ from P. Its field has size

$$
dE = \frac{k\lambda\,dx}{x^2 + a^2}.
$$

**Step 3. Symmetry.** The pieces at $+x$ and $-x$ have equal and opposite $x$ components at P, so
$E_x = 0$. Only the $y$ component survives. Let $\theta$ be the angle at P between the $y$ axis and
the line to the piece. Then $\cos\theta = \frac{a}{r}$ and $dE_y = dE\cos\theta$, so

$$
E_y = \int_{-L/2}^{L/2} \frac{k\lambda a\,dx}{(x^2 + a^2)^{3/2}}.
$$

**Step 4. Integrate.** Substitute $x = a\tan\theta$, so $dx = a\sec^2\theta\,d\theta$ and
$(x^2 + a^2)^{3/2} = a^3\sec^3\theta$:

$$
E_y = \frac{k\lambda}{a}\int_{-\theta_0}^{\theta_0}\cos\theta\,d\theta = \frac{2k\lambda}{a}\sin\theta_0,
\qquad \sin\theta_0 = \frac{L/2}{\sqrt{a^2 + (L/2)^2}}.
$$

Here $\theta_0$ is the angle to the end of the rod.

**Step 5. Numbers.** With $\frac{L}{2} = a = 0.50\ \text{m}$, the end of the rod is at
$\theta_0 = 45^\circ$ and $\sin\theta_0 = 0.7071$:

$$
E_y = \frac{2(8.99 \times 10^9)(5.0 \times 10^{-9})}{0.50}(0.7071) = (179.8)(0.7071) = 127\ \text{N/C}.
$$

The field at P is 127 N/C, pointing straight away from the rod.

### Solution to (b)

**Step 1. Surface.** A very long line has cylindrical symmetry: the field points straight out and
depends only on the distance from the line. Choose a cylinder of radius $a$ and length $\ell$
centered on the line.

**Step 2. Flux.** On the two flat ends $\vec{E}$ is parallel to the surface, so their flux is zero.
On the curved side $\vec{E}$ is parallel to $d\vec{A}$ and has constant size, so $E$ comes out of
the integral:

$$
\oint \vec{E}\cdot d\vec{A} = E\,(2\pi a\ell).
$$

**Step 3. Enclosed charge.** The length of line inside is $\ell$, so $q_{\text{enc}} = \lambda\ell$.

**Step 4. Solve.** The length $\ell$ cancels:

$$
E = \frac{\lambda}{2\pi\varepsilon_0 a} = \frac{5.0 \times 10^{-9}}{2\pi(8.85 \times 10^{-12})(0.50)} = 180\ \text{N/C}.
$$

**Step 5. Check.** In (a), when $L$ is much larger than $a$, the angle $\theta_0$ approaches
$90^\circ$ and $\sin\theta_0$ approaches 1. Then $E_y$ approaches
$\frac{2k\lambda}{a} = \frac{\lambda}{2\pi\varepsilon_0 a}$, which matches. The 1.0 m rod gives only
71% of this, so it is not close to "very long" at this distance.

Gauss's law could not replace the integral in (a). It is still true for the short rod, but the field
is not constant on any simple surface around it, so $E$ cannot be pulled out of the integral.

## Try it

Make each prediction **before** you look. Every sim opens on the Dipole setup, so each part tells
you what to choose first. The arrow keys move a selected point 0.02 m at a time. You can
also drag points with a mouse or a finger; your readings will then be close to the ones quoted, not
exact.

### Electric field lines

The green probe starts 0.25 m above the center. Do these in order, and reload the page if you have
already moved the probe.

1. **Double the distance.** Choose **One**. A 2 nC charge sits at the center, and the field at the
   probe reads 288 N/C. Predict the reading at twice the distance. To check, drag the green probe
   straight up to the top edge, which is 0.50 m from the charge. (Or press Shift+Tab until a dashed
   ring appears around it, then press the up arrow until it stops.) You should see about 71.9 N/C,
   one quarter as much.
2. **Check the worked example.** Leave the probe at the top edge and choose **Line**. It has five
   1 nC charges spaced 0.2 m apart, a rough model of the 1.0 m rod with 5.0 nC. Predict the reading
   from the integral (127 N/C). Five point charges give about 128 N/C. Why does such a coarse sum come so
   close at this distance, and where would it fail badly?
3. **Cancel or add?** Choose **Dipole**. Predict the direction of the field at the midpoint between
   the charges, and calculate its size from $2 \times \frac{kq}{r^2}$ with $q = 2\ \text{nC}$ and
   $r = 0.20\ \text{m}$. Drag the probe to the midpoint, or select it with Shift+Tab and press
   the down arrow 25 times from the top edge. You should see about 899 N/C. Now predict what happens at the same point when you
   choose **Like pair**, then check. The reading drops to essentially zero at the exact midpoint
   (rounding may leave a tiny value), and it is under 100 N/C within 1 cm of it.

### Gaussian surface explorer

The dashed sphere starts centered on the Dipole's left charge (+2 nC) with radius 0.25 m. Choosing a
new setup moves the charges but **not** the sphere, so do these in order
and leave the sphere where it is until step 3. The slider shows 0.35 m as 350 mm.

1. **Change the radius.** Predict the flux when you set **Sphere radius** to 0.35 m, then to 0.45 m.
   At 0.35 m it is still 226 N·m²/C, because the enclosed charge is still 2 nC. At 0.45 m the sphere
   also holds the −2 nC charge and the flux is 0. Look at the arrows: the field on the surface is
   not zero. Inward and outward flux cancel.
2. **Change an outside charge.** Choose **Like pair** and set the radius back to 0.35 m. Tap
   the right charge (or press Shift+Tab until the ring is around it), so the slider says **Charge 2**. Predict
   what happens to the arrows and to the flux when you raise it to 3 nC. The arrows change, but the
   flux stays 226 N·m²/C. Then predict the flux at radius 0.45 m: with 2 nC + 3 nC = 5 nC inside, it
   is 565 N·m²/C.
3. **Use symmetry to get the field.** Choose **One** and set the radius to 0.25 m. The flux is
   226 N·m²/C even though the charge is off center and the arrows are unequal. Drag the yellow disc
   onto the charge to center the sphere on it. (Or press Shift+Tab until the ring is around the disc,
   then press the right arrow 10 times.) The flux does not change, but now every arrow is the same
   length. Only in this
   position can you divide: predict $E = \frac{\Phi_E}{4\pi r^2}$. You should get 288 N/C, the same
   as the first reading in the field line sim.

## Common mistakes

- **Adding field sizes instead of vectors.** Break each field into components, use symmetry to
  cancel what you can, and then add.
- **Using the distance to the center of a spread-out charge.** For a rod you cannot put all of $Q$
  at its middle and use $\frac{kQ}{r^2}$. The distance $r$ changes from piece to piece, so it stays
  inside the integral.
- **Forgetting the component factor.** If you integrate $dE$ instead of $dE\cos\theta$, you add
  sizes of fields that point in different directions, and the answer is too large.
- **Putting the sign of the charge in twice.** For a force, find the size from absolute values, then
  choose the direction by asking whether the charges attract or repel.
- **Saying zero net flux means zero field.** A closed surface in a uniform field has zero net flux
  and a nonzero field everywhere on it.
- **Thinking that outside charges do not matter.** They add nothing to the net **flux** through the
  surface, but they do change the **field** at points on it.
- **Using Gauss's law to find $E$ without symmetry.** The law is still true, but you can only pull
  $E$ out of the integral if it has constant size on the part of the surface with flux.
- **Using the wrong enclosed charge.** When the point is inside the charged material, count only the
  charge closer in than the point. If $\rho$ varies, integrate: $dV = 4\pi r^2\,dr$ for a sphere,
  and $dV = 2\pi r\ell\,dr$ for a cylinder of length $\ell$.
- **Measuring the flux angle from the surface.** The angle in $EA\cos\theta$ is measured from the
  normal, so a field lying along the surface has zero flux.
- **Using $\frac{\sigma}{\varepsilon_0}$ for a single thin sheet.** Its field leaves through both
  faces of the pillbox, so it is $\frac{\sigma}{2\varepsilon_0}$ on each side.
