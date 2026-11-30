---
unit: 11
title: Electric Circuits
course: em
topics: [Current, Resistivity, Power, "Kirchhoff's rules", Series and parallel, Meters, RC circuits]
interactive: [board:Series and parallel, board:Two loop (Kirchhoff), board:RC charging, board:RC discharge]
---

## Summary

Current is the rate at which charge passes through a cross section of a wire. A battery does not
create charge. It gives energy to charge that is already there, and the electric field it sets up
pushes that charge through the circuit. By convention, current points the way positive charge
would move, so electrons in a metal drift opposite to it. How hard it is to push current depends on
the material (resistivity) and on its shape: a longer wire has more resistance and a thicker wire
has less.

Every circuit follows two conservation laws. Charge does not pile up at a junction, so the current
in equals the current out (the junction rule). Energy is conserved, so the potential changes around
any closed loop add to zero (the loop rule). The series and parallel formulas are shortcuts that
come from these two rules. When no two resistors are in series or parallel, go back to the rules.

A real battery has internal resistance, so its terminal voltage drops when it delivers current.
Meters matter too. An ammeter goes in series and should have nearly zero resistance. A voltmeter
goes in parallel and should have nearly infinite resistance. A meter that is not ideal changes the
circuit it measures.

When a resistor and a capacitor share a circuit, the loop rule becomes a differential equation,
because the current is the rate of change of the charge. Its solutions are exponentials with time
constant $\tau = RC$. Just after a switch closes, an uncharged capacitor acts like a plain wire. A
long time later, in a circuit with steady sources, it acts like a break in the circuit.

## Key equations

### Current and resistivity

$$
I = \frac{dq}{dt}, \qquad J = \frac{I}{A} = n q_0 v_d, \qquad E = \rho J
$$

The form $J = I/A$ holds when the current is spread evenly over the cross section.

- $I$: current (A). $q$: charge that has passed the cross section (C). $t$: time (s).
- $J$: current density (A/m²). $A$: cross-sectional area (m²).
- $n$: number of charge carriers per volume (1/m³). $q_0$: charge of each carrier (C).
- $v_d$: drift velocity of the carriers (m/s).
- $E$: electric field in the material (V/m). $\rho$: resistivity (Ω·m).

### Resistance, Ohm's law, and power

$$
R = \frac{\rho L}{A}, \qquad R = \int_0^L \frac{\rho(x)}{A(x)}\,dx, \qquad I = \frac{\Delta V}{R}
$$

$$
P = I\,\Delta V = I^2 R = \frac{(\Delta V)^2}{R}
$$

The first resistance formula needs a uniform wire. Use the integral when the resistivity or the area
changes along the length. The form $P = I\,\Delta V$ works for any part. The other two are for
resistors.

- $R$: resistance (Ω). $L$: length along the current (m). $x$: position along the length (m).
- $\Delta V$: potential difference across the part (V).
- $P$: power, the rate of energy transfer (W).

### Series, parallel, and Kirchhoff's rules

$$
R_s = R_1 + R_2 + \cdots, \qquad \frac{1}{R_p} = \frac{1}{R_1} + \frac{1}{R_2} + \cdots
$$

$$
\sum I_{\text{in}} = \sum I_{\text{out}}, \qquad \sum_{\text{loop}} \Delta V = 0
$$

$$
\Delta V_T = \mathcal{E} - I r
$$

- $R_s$ and $R_p$: equivalent resistance in series and in parallel (Ω).
- $R_1, R_2$: the individual resistances (Ω).
- $I_{\text{in}}$ and $I_{\text{out}}$: currents into and out of a junction (A).
- $\Delta V$ in the loop rule: each signed change in potential around the loop (V).
- $\Delta V_T$: terminal voltage of a battery that is delivering current $I$ (V).
- $\mathcal{E}$: emf of the battery (V). $r$: its internal resistance (Ω).

### RC circuits

**Charging.** The loop rule with $I = dq/dt$ gives a differential equation, and separating variables
solves it for $q(0) = 0$:

$$
\mathcal{E} - R\frac{dq}{dt} - \frac{q}{C} = 0
\quad\Rightarrow\quad
\int_0^q \frac{dq'}{C\mathcal{E} - q'} = \int_0^t \frac{dt'}{RC}
$$

$$
q(t) = C\mathcal{E}\left(1 - e^{-t/\tau}\right), \qquad
I(t) = \frac{dq}{dt} = \frac{\mathcal{E}}{R}e^{-t/\tau}, \qquad \tau = RC
$$

**Discharging.** With no battery, the capacitor drives the current, so its charge falls:

$$
\frac{dq}{dt} = -\frac{q}{RC}
\quad\Rightarrow\quad
q(t) = Q_0 e^{-t/\tau}, \qquad I(t) = -\frac{dq}{dt} = \frac{Q_0}{RC}e^{-t/\tau}
$$

**Voltage and energy of the capacitor.**

$$
V_C = \frac{q}{C}, \qquad U_C = \frac{1}{2}C V_C^2
$$

- $q$: charge on the capacitor at time $t$ (C). $Q_0$: its charge at $t = 0$ (C).
- $q'$ and $t'$: integration variables for charge (C) and time (s).
- $R$: resistance in series with the capacitor (Ω). $C$: capacitance (F).
- $\mathcal{E}$: battery emf (V). $I$: current in the resistor (A).
- $\tau$: time constant (s). After one $\tau$, charging is 63.2% done, and a discharging capacitor has
  36.8% of its charge left.
- $V_C$: voltage across the capacitor (V). $U_C$: energy stored in it (J).

## Worked example

**Problem.** An ideal battery with $\mathcal{E} = 12\,\text{V}$ is connected through a switch to
$R_1 = 3.0\,\text{k}\Omega$. After $R_1$ the circuit splits into two parallel branches: a capacitor
$C = 100\,\mu\text{F}$ and a resistor $R_2 = 6.0\,\text{k}\Omega$. Both branches return to the
battery. The capacitor is uncharged when the switch closes at $t = 0$.

Find (a) the current in each branch just after $t = 0$, (b) the final capacitor voltage, (c) the
capacitor voltage $v(t)$, (d) the time when it reaches $4.0\,\text{V}$, and (e) the energy lost in
$R_2$ after the switch is opened a long time later.

### (a) Just after the switch closes

The capacitor has no charge yet, so $v = 0$. Because $R_2$ is in parallel with it, $R_2$ also has
zero voltage and zero current. All of the battery voltage is across $R_1$:

$$
I_1 = \frac{\mathcal{E}}{R_1} = \frac{12\,\text{V}}{3000\,\Omega} = 4.0\,\text{mA}
$$

All $4.0\,\text{mA}$ goes into the capacitor branch.

### (b) A long time later

The capacitor current is zero, so $R_1$ and $R_2$ carry the same current:

$$
I = \frac{12\,\text{V}}{3000\,\Omega + 6000\,\Omega} = 1.33\,\text{mA}, \qquad
V_f = \frac{R_2}{R_1 + R_2}\,\mathcal{E} = \frac{6.0}{9.0}(12\,\text{V}) = 8.0\,\text{V}
$$

The capacitor charges to $8.0\,\text{V}$, not $12\,\text{V}$.

### (c) The capacitor voltage at any time

The current into the capacitor is $dq/dt = C\,dv/dt$. Use the junction rule where the branches split:

$$
\frac{\mathcal{E} - v}{R_1} = \frac{v}{R_2} + C\frac{dv}{dt}
$$

Collect the terms with $v$:

$$
C\frac{dv}{dt} = \frac{\mathcal{E}}{R_1} - v\left(\frac{1}{R_1} + \frac{1}{R_2}\right)
$$

Let $R_p = \dfrac{R_1 R_2}{R_1 + R_2} = \dfrac{(3000)(6000)}{9000} = 2000\,\Omega$. Multiply both sides
by $R_p$, and note that $\mathcal{E}R_p/R_1 = 8.0\,\text{V} = V_f$:

$$
\tau\frac{dv}{dt} = V_f - v, \qquad \tau = R_p C = (2000\,\Omega)(100 \times 10^{-6}\,\text{F}) = 0.20\,\text{s}
$$

Separate and integrate from $v = 0$ at $t = 0$:

$$
\int_0^v \frac{dv'}{V_f - v'} = \int_0^t \frac{dt'}{\tau}
\quad\Rightarrow\quad
-\ln\left(\frac{V_f - v}{V_f}\right) = \frac{t}{\tau}
$$

$$
v(t) = (8.0\,\text{V})\left(1 - e^{-t/0.20\,\text{s}}\right)
$$

Check: $v(0) = 0$, and $v \to 8.0\,\text{V}$ as $t \to \infty$, which matches parts (a) and (b).

### (d) Time to reach 4.0 V

$$
1 - e^{-t/\tau} = \frac{4.0}{8.0} = \frac{1}{2}
\quad\Rightarrow\quad
t = \tau\ln 2 = (0.20\,\text{s})(0.693) = 0.139\,\text{s}
$$

### (e) Energy lost in the second resistor after the switch opens

With the switch open, $R_1$ carries no current, so the capacitor discharges through $R_2$ alone. The
new time constant is $\tau' = R_2 C = (6000\,\Omega)(100 \times 10^{-6}\,\text{F}) = 0.60\,\text{s}$. Let
$t = 0$ now mean the moment the switch opens, so $v(t) = V_f e^{-t/\tau'}$. Then

$$
W = \int_0^\infty \frac{v^2}{R_2}\,dt = \frac{V_f^2}{R_2}\int_0^\infty e^{-2t/\tau'}\,dt
= \frac{V_f^2}{R_2}\cdot\frac{\tau'}{2}
$$

$$
W = \frac{(8.0\,\text{V})^2}{6000\,\Omega}(0.30\,\text{s}) = 3.2 \times 10^{-3}\,\text{J}
$$

Check: the stored energy was $\frac{1}{2}CV_f^2 = \frac{1}{2}(100 \times 10^{-6}\,\text{F})(8.0\,\text{V})^2 = 3.2\,\text{mJ}$.
All of it ends up as thermal energy in $R_2$.

## Try it

Open the four circuits in order. If the board asks whether to replace your circuit, choose **Open
preset** (save yours first if you want it). Click a part to read it or to change its value. The
inspector counts current as positive when it flows from the part's first end to its second, and that
makes a battery's current negative while it is supplying power.

### 1. Series and parallel: shortcuts and meters

The battery is 12 V, R1 is 1 kΩ, and R2 and R3 are 2 kΩ each.

1. Turn on **Predict mode**. Find the equivalent resistance by hand, then predict the current in R1,
   the voltage across R1, and the current in R2.
2. Change R3 to 6k (your predictions clear). Before you check, decide whether the current in R2
   goes up or down. Then predict the currents in R1, R2, and R3.
3. Turn Predict mode off. Choose **Voltmeter**, click the top end of R2, then the bottom end of R3. It
   reads the voltage of the whole parallel pair, because wires have no voltage across them.
4. Choose **Select**, click the wire between the battery and R1, and delete it. Choose **Ammeter** and
   click the top end of the battery, then the left end of R1. The meter now carries the total
   current. Check that it equals the sum of the currents in R2 and R3. Then
   choose **Select** again.

### 2. Two loop (Kirchhoff): when shortcuts fail

Here V1 is 12 V, V2 is 6 V, R1 is 2 Ω, R2 (the middle branch) is 3 Ω, and R3 is 4 Ω.

1. Write the junction rule at the top middle node and the loop rule for each loop. Turn on
   **Predict mode** and predict the currents in R1, R2, and R3, with left to right and downward as
   positive.
2. Turn Predict mode off and select V2. Is it supplying power or absorbing it? Explain using the
   direction of the current through it.
3. Work out the value of V2 that makes the current in R3 zero. Enter it and check. (A reading of a few
   picoamperes is a tiny leakage the solver adds to every point, so count it as zero.) Then predict
   the direction of the current in R3 if V2 were 9 V, and set it to check.

### 3. RC charging: double R and predict τ

This opens in **Time** mode with a 5 V battery, R1 = 1 kΩ, and C1 = 100 µF. The scope already plots the
capacitor voltage.

1. Turn on **Predict mode** before pressing **Play**. At $t = 0$, predict the current in R1 and the
   voltage across C1. (The board may show tens of nanovolts. That means 0 and comes from the
   solver's tiny time step.) Then turn Predict mode off.
2. Select R1 and press **Plot V**. Press **Play**, then **Pause** after about 0.5 s of circuit time. At
   any moment the two voltages add to 5 V. Which rule is that?
3. You are about to double R1 to 2k. First predict the new $\tau$, the new starting current, and the
   capacitor voltage at $t = \tau$. Then press **Reset**, make the change, and check the starting
   current. The theory curve goes away because the preset was edited. Press **Play**, pause a little
   before $t = \tau$, and use **Step** to land on it. Does doubling R change the final voltage?

### 4. RC discharge: a new path and a new τ

S1 connects the 5 V battery through R1 = 1 kΩ to C1 = 100 µF. S2 connects C1 to R2 = 2 kΩ. S1 starts
closed and S2 starts open.

1. Set the speed to 4×, press **Play**, and **Pause** once the clock passes 1 s. C1 is now charged to
   about 5 V. Its theory curve describes charging only, and it disappears when you click a switch.
2. Next you will open S1 and close S2. Before you touch them, predict the current in R2 just after,
   its direction through C1, the new $\tau$, and the voltage across C1 one time constant later. Then
   click S1, click S2, and check the current. Note the clock time, press **Play**, and check the rest.
3. Challenge: close both switches and let the circuit settle. Predict the final voltage across C1
   and the time constant. (The worked example uses the same kind of circuit.)

## Common mistakes

- **Thinking current gets used up.** In a series path the current is the same everywhere. What drops
  across a resistor is the potential.
- **Treating a battery as a source of constant current.** An ideal battery keeps its voltage fixed.
  Add a parallel branch and the battery current goes up.
- **Forgetting to invert at the end.** The parallel formula gives $1/R_p$. The answer must be smaller
  than the smallest resistor in the group.
- **Sign errors in the loop rule.** Crossing a resistor along the current is $-IR$, and against it is
  $+IR$. Crossing a battery from $-$ to $+$ is $+\mathcal{E}$, whichever way the current flows.
- **Restarting when a current comes out negative.** Nothing is wrong. The current flows opposite to
  the arrow you drew.
- **Using the wrong power formula.** With the same current, the larger resistor gets more power
  ($P = I^2R$). With the same voltage, the smaller one does ($P = (\Delta V)^2/R$).
- **Putting meters in the wrong place.** An ammeter across a part shorts it. A voltmeter in series
  nearly stops the current.
- **Using $R = \rho L/A$ on a wire that is not uniform.** Cut it into slices with
  $dR = \rho\,dx/A$ and integrate.
- **Saying a capacitor always blocks current.** That is only true in the steady state. The voltage
  across a capacitor cannot jump when there is resistance in series with it, so an uncharged one
  starts like a wire, with $V_C = 0$.
- **Using the wrong R in $\tau = RC$.** Use the resistance the capacitor itself sees, with ideal
  batteries replaced by wires. Charging and discharging can have different time constants.
- **Mixing up the exponentials.** The charge and voltage rise as $1 - e^{-t/\tau}$ while charging, but
  the current falls as $e^{-t/\tau}$ in both charging and discharging.
