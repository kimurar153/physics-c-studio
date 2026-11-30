// Physical constants, SI (CODATA 2018). No React here.

/** Vacuum permittivity, F/m. */
export const EPS0 = 8.8541878128e-12;
/** Coulomb constant 1/(4 pi eps0), N m^2/C^2. */
export const K = 1 / (4 * Math.PI * EPS0);
/** Vacuum permeability, T m/A. */
export const MU0 = 1.25663706212e-6;
/** Elementary charge, C. */
export const E_CHARGE = 1.602176634e-19;
/** Proton and electron mass, kg. */
export const M_PROTON = 1.67262192369e-27;
export const M_ELECTRON = 9.1093837015e-31;
/** Alpha particle mass, kg. */
export const M_ALPHA = 6.6446573357e-27;
/** Free fall acceleration, m/s^2: the 9.8 the AP course uses. */
export const G = 9.8;
