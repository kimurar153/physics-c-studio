---
unit: 10
title: Conductors and Capacitors
course: em
topics: [Conductors in equilibrium, Capacitance, Parallel plates, Dielectrics, Combinations, Stored energy]
interactive: [sim:plate-explorer, board:Capacitors in series, board:Capacitors in parallel]
---

## Summary

**Conductors in equilibrium.** Charges in a conductor are free to move, so they keep moving until
nothing pushes them. Once they stop, the field inside the metal is zero. Everything else follows
from that. Gauss's law puts any net charge on the surfaces. The whole conductor sits at one
potential. The field just outside is perpendicular to the surface, with size $\sigma/\varepsilon_0$.
If a hollow cavity holds no charge, the field in the cavity is zero too (shielding). If the cavity
holds a charge $q$, the cavity wall carries $-q$. When two conductors touch or are joined by a
wire, charge moves between them until their **potentials** are equal. Their charges usually are not
equal.

**Capacitance.** Two conductors with charges $+Q$ and $-Q$ form a capacitor. The potential
difference grows in proportion to $Q$, so the ratio $C = Q/\Delta V$ depends only on the shape,
the size, and the material in between. To find $C$ from scratch, assume a charge $Q$, use Gauss's
law to get $E$, integrate $E$ across the gap to get $\Delta V$, and divide. The $Q$ always cancels.

**Dielectrics.** An insulator in the gap polarizes, and its own field partly cancels the original
one. Filling the gap multiplies $C$ by the dielectric constant $\kappa$. What happens next depends
on what is held fixed. With the battery **connected**, $\Delta V$ is fixed, so charge flows in and
$Q$ and the stored energy are multiplied by $\kappa$. With the battery **disconnected**, $Q$ is
fixed, so $\Delta V$, $E$, and the stored energy are divided by $\kappa$.

**Combinations and energy.** Parallel capacitors share the same $\Delta V$, and their
capacitances add. Series capacitors that started uncharged hold the same $Q$, and their reciprocals
add. Charging a capacitor means moving each bit of charge $dq$ against the voltage already there,
and that work is stored in the electric field.

## Key equations

### Conductors in equilibrium

$$
E_{\text{inside}} = 0 \qquad E_{\text{surface}} = \frac{|\sigma|}{\varepsilon_0}
$$

- $E_{\text{inside}}$: field in the metal itself (V/m, the same as N/C).
- $E_{\text{surface}}$: size of the field just outside the surface, perpendicular to it (V/m).
- $\sigma$: surface charge density at that point (C/m²).
- $\varepsilon_0$: vacuum permittivity, $8.85 \times 10^{-12}$ C²/(N·m²), the same as F/m.

### Isolated conducting sphere

$$
V_{\text{sphere}} = \frac{kQ}{R} \qquad k = \frac{1}{4\pi\varepsilon_0}
$$

- $V_{\text{sphere}}$: potential of the sphere, taking zero at infinity (V).
- $Q$: charge on the sphere (C).
- $R$: radius of the sphere (m).
- $k$: Coulomb constant, $8.99 \times 10^{9}$ N·m²/C² (about $9.0 \times 10^9$).
- $\varepsilon_0$: vacuum permittivity (C²/(N·m²)).

### Capacitance from the field

$$
C = \frac{Q}{\Delta V} \qquad \Delta V = \left|\int_a^b \vec{E} \cdot d\vec{\ell}\,\right|
$$

- $C$: capacitance (F, where 1 F = 1 C/V).
- $Q$: size of the charge on either conductor (C). The two carry $+Q$ and $-Q$.
- $\Delta V$: size of the potential difference between the conductors (V). The plate explorer labels
  it V.
- $\vec{E}$: electric field in the gap (V/m).
- $d\vec{\ell}$: small step along a path across the gap (m).
- $a$, $b$: the ends of the path, one on each conductor (positions, m).

### Parallel plates

$$
E = \frac{Q}{\kappa\varepsilon_0 A} \qquad C = \frac{\kappa\varepsilon_0 A}{d}
$$

- $E$: uniform field between the plates, ignoring the edges (V/m).
- $Q$: size of the charge on either plate (C).
- $\kappa$: dielectric constant of the material filling the gap (no unit; 1 for vacuum and very
  nearly 1 for air).
- $\varepsilon_0$: vacuum permittivity (F/m).
- $A$: area of one plate (m²).
- $C$: capacitance (F).
- $d$: distance between the plates (m).

### Stored energy

$$
U = \int_0^Q \frac{q}{C}\,dq = \frac{Q^2}{2C} = \frac{1}{2}Q\,\Delta V = \frac{1}{2}C(\Delta V)^2
$$

- $U$: energy stored (J).
- $q$: charge already moved partway through charging (C).
- $dq$: the next small bit of charge moved (C).
- $Q$: final charge (C).
- $C$: capacitance (F).
- $\Delta V$: final potential difference (V).

### Energy density of the field

$$
u = \frac{1}{2}\kappa\varepsilon_0 E^2
$$

- $u$: energy per volume in the field (J/m³). Integrate it over volume to get $U$.
- $\kappa$: dielectric constant (no unit).
- $\varepsilon_0$: vacuum permittivity (F/m).
- $E$: size of the field at that point (V/m).

### Combinations

$$
C_{\text{parallel}} = C_1 + C_2 + \cdots \qquad \frac{1}{C_{\text{series}}} = \frac{1}{C_1} + \frac{1}{C_2} + \cdots
$$

- $C_{\text{parallel}}$, $C_{\text{series}}$: equivalent capacitance of the group (F).
- $C_1$, $C_2$: the individual capacitances (F).

## Worked example

**Problem.** A solid metal sphere of radius $a = 4.5$ cm sits at the center of a thin metal shell of
radius $b = 9.0$ cm, with vacuum between them. A 600 V battery is connected between the sphere
(positive) and the shell. Use $k = 1/(4\pi\varepsilon_0) = 9.0 \times 10^{9}$ N·m²/C².

1. Derive the capacitance and evaluate it.
2. Find the charge and the stored energy.
3. Confirm the energy by integrating the energy density of the field.
4. The gap is now filled with oil, $\kappa = 3.0$. Find $\Delta V$, $Q$, and $U$ if the battery was
   disconnected first, and again if it stays connected.

### Part 1: capacitance from the field

Let the sphere carry $+Q$ and the inside of the shell carry $-Q$. Use a spherical Gaussian surface
of radius $r$ with $a < r < b$. By symmetry $E$ is the same all over it and points outward, so

$$
E\,(4\pi r^2) = \frac{Q}{\varepsilon_0} \quad\Rightarrow\quad E(r) = \frac{Q}{4\pi\varepsilon_0 r^2} = \frac{kQ}{r^2}.
$$

The field changes with $r$, so $\Delta V$ needs an integral, not $E$ times the gap:

$$
\Delta V = \int_a^b \frac{kQ}{r^2}\,dr = kQ\left[-\frac{1}{r}\right]_a^b = kQ\left(\frac{1}{a} - \frac{1}{b}\right) = kQ\,\frac{b-a}{ab}.
$$

Divide, and $Q$ cancels:

$$
C = \frac{Q}{\Delta V} = \frac{ab}{k(b-a)} = \frac{(0.045)(0.090)}{(9.0 \times 10^{9})(0.045)} = 1.0 \times 10^{-11}\ \text{F} = 10\ \text{pF}.
$$

### Part 2: charge and energy

$$
Q = C\,\Delta V = (1.0 \times 10^{-11})(600) = 6.0 \times 10^{-9}\ \text{C}
$$

$$
U = \tfrac{1}{2}Q\,\Delta V = \tfrac{1}{2}(6.0 \times 10^{-9})(600) = 1.8 \times 10^{-6}\ \text{J}
$$

### Part 3: energy from the field

A thin shell of space at radius $r$ has volume $4\pi r^2\,dr$, so the energy in it is

$$
dU = \tfrac{1}{2}\varepsilon_0 E^2 (4\pi r^2\,dr) = \tfrac{1}{2}\varepsilon_0\left(\frac{kQ}{r^2}\right)^2 4\pi r^2\,dr = \frac{kQ^2}{2r^2}\,dr,
$$

using $4\pi\varepsilon_0 k = 1$. Integrate over the gap:

$$
U = \frac{kQ^2}{2}\int_a^b \frac{dr}{r^2} = \frac{kQ^2}{2}\left(\frac{1}{a} - \frac{1}{b}\right).
$$

Here $kQ^2/2 = (9.0 \times 10^{9})(6.0 \times 10^{-9})^2/2 = 1.62 \times 10^{-7}$ J·m, and
$1/a - 1/b = 22.22 - 11.11 = 11.11$ m⁻¹. The product is $U = 1.8 \times 10^{-6}$ J, which matches
Part 2. The stored energy is in the field.

### Part 4: adding the oil

The new capacitance is $\kappa C = 3.0(10\ \text{pF}) = 30$ pF either way.

- **Disconnected, so $Q$ is fixed:** $Q = 6.0$ nC,
  $\Delta V = Q/(\kappa C) = (6.0 \times 10^{-9})/(3.0 \times 10^{-11}) = 200$ V, and
  $U = \frac{1}{2}Q\,\Delta V = 6.0 \times 10^{-7}$ J. The energy fell to a third because the field
  does work pulling the oil in.
- **Connected, so $\Delta V$ is fixed:** $\Delta V = 600$ V,
  $Q = (\kappa C)\,\Delta V = (3.0 \times 10^{-11})(600) = 18$ nC, and
  $U = \frac{1}{2}Q\,\Delta V = 5.4 \times 10^{-6}$ J. The energy tripled because the battery pushed
  12 nC more onto the conductors.

## Try it

**Plate explorer.** It opens with the battery connected at 12 V, area 200 cm², gap 1.0 mm, and
$\kappa = 1.0$. Check those settings, then write down C, Q, V, E, and Energy U.

1. Battery **connected**: you are about to raise $\kappa$ from 1.0 to 3.0. For each of C, Q, V, E,
   and U, predict whether it triples, stays the same, or drops to a third. Move the slider and check.
2. Put $\kappa$ back to 1.0, then click **Disconnected**. Predict the same five again for
   $\kappa = 3.0$, and check. Which quantity was held fixed this time?
3. Put $\kappa$ back to 1.0 (still disconnected). Double the gap to 2.0 mm. Predict V, E, and U
   first. E surprises most people. Explain it with $E = Q/(\kappa\varepsilon_0 A)$, and say where
   the extra energy came from.
4. Put the gap back to 1.0 mm, click **Connected**, and double the gap again. Why does E change
   this time?

**Capacitors in series (board).** The board opens in DC steady state, which assumes the capacitors
started uncharged. A 12 V battery feeds C1 = 1 µF and C2 = 3 µF in series through a resistor. Turn on
Predict mode. Find $C_{\text{eq}}$, then the shared charge, then each voltage. Click each capacitor
and enter your voltage. The Inspector does not show charge, so multiply each $C$ by its voltage
reading yourself: the two products should match. Next, turn Predict mode off, click each capacitor
and press **Plot V**, switch to **Time**, and press **Play**. Is the ratio of the two voltages the
same at every moment? Last, go back to DC steady state, turn Predict mode on, change C2 to 1u, and
predict again. Turn Predict mode off when you finish.

**Capacitors in parallel (board).** The same battery, resistor, and capacitor values, now with the
capacitors side by side. If you edited the last circuit, the app asks before replacing it.
Turn Predict mode on. Predict both voltages, then work out the charge on each. Turn
Predict mode off, press **Plot I** for each capacitor, switch to **Time**, and press **Play**.
Predict the ratio of the two charging currents before you look, using $I = C\,dV/dt$.

## Common mistakes

- **Saying connected conductors share charge equally.** They reach equal potential. For two distant
  spheres joined by a wire, $Q_1/R_1 = Q_2/R_2$, so the larger sphere holds more charge, but the
  smaller one has the stronger field at its surface.
- **Treating "grounded" as "no charge."** Grounding sets the potential to zero. A grounded conductor
  near another charge usually carries induced charge.
- **Using the single sheet field for plates.** One sheet of charge alone gives $\sigma/(2\varepsilon_0)$ on
  each side. Between two plates with $+\sigma$ and $-\sigma$ the fields add to $\sigma/\varepsilon_0$.
- **Writing $\Delta V = Ed$ for every shape.** That needs a uniform field. For spheres and cylinders,
  integrate $E(r)\,dr$.
- **Thinking $C$ depends on $Q$ or $\Delta V$.** Doubling the voltage doubles the charge and leaves
  $C$ alone. Only geometry and the dielectric change $C$.
- **Not asking what is fixed.** Before any "insert a dielectric" or "move the plates" question,
  decide: battery connected means $\Delta V$ is fixed, and disconnected means $Q$ is fixed. Then pick
  the energy formula that uses the fixed quantity.
- **Using the resistor rules.** Capacitors are the reverse: capacitances add in parallel, and
  reciprocals add in series. The series result must be smaller than the smallest capacitor.
- **Adding the charges in series.** Two series capacitors with 9 µC each draw 9 µC from the
  battery, not 18 µC. This sharing also assumes they started uncharged.
- **Assuming energy is conserved when capacitors are joined.** Charge is conserved. Joining
  capacitors at different voltages in parallel always loses some stored energy, mostly as heat in the wires.
