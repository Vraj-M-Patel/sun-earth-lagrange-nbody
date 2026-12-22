"""N-body Newtonian gravity in 3D.

Default units for solar-system work: length = AU, time = year, mass = Msun,
so G = 4π² makes a 1 AU circular orbit around 1 Msun have period ≈ 1 year.
"""

from __future__ import annotations

import numpy as np

METHODS = ("leapfrog", "rk4")


class NBodyGravity:
    """General N-body gravity solver with optional force softening."""

    def __init__(self, masses, g_const=4 * np.pi**2, eps=1e-6):
        self.m = np.asarray(masses, dtype=float).reshape(-1)
        if self.m.ndim != 1 or self.m.size < 1:
            raise ValueError("masses must be a non-empty 1-D sequence")
        self.N = int(self.m.size)
        self.G = float(g_const)
        self.eps = float(eps)

    def accelerations(self, r):
        """Compute accelerations for all bodies. ``r`` shape (N, 3).

        Pair loops keep the classic accumulation order (important for the
        unstable L2 saddle over long integrations). Energy/AM use vector forms.
        """
        r = np.asarray(r, dtype=float)
        if r.shape != (self.N, 3):
            raise ValueError(f"r must have shape ({self.N}, 3), got {r.shape}")

        a = np.zeros_like(r)
        for i in range(self.N):
            for j in range(self.N):
                if i == j:
                    continue
                rij = r[j] - r[i]
                dist2 = np.dot(rij, rij) + self.eps**2
                a[i] += self.G * self.m[j] * rij / (dist2**1.5)
        return a

    def total_energy(self, r, v):
        """Total mechanical energy = kinetic + softened Newtonian potential."""
        r = np.asarray(r, dtype=float)
        v = np.asarray(v, dtype=float)
        kinetic = 0.5 * np.sum(self.m[:, None] * v * v)

        rij = r[None, :, :] - r[:, None, :]
        dist = np.sqrt(np.einsum("ijk,ijk->ij", rij, rij) + self.eps**2)
        i, j = np.triu_indices(self.N, k=1)
        potential = -self.G * np.sum(self.m[i] * self.m[j] / dist[i, j])
        return float(kinetic + potential)

    def total_angular_momentum(self, r, v):
        """Total angular momentum vector (3,)."""
        r = np.asarray(r, dtype=float)
        v = np.asarray(v, dtype=float)
        return np.sum(self.m[:, None] * np.cross(r, v), axis=0)

    def f(self, r, v):
        """Return (dr/dt, dv/dt) = (v, a(r))."""
        return v, self.accelerations(r)

    def step_leapfrog(self, r, v, h):
        """Kick–Drift–Kick leapfrog step."""
        a0 = self.accelerations(r)
        v_half = v + 0.5 * h * a0
        r_new = r + h * v_half
        a1 = self.accelerations(r_new)
        v_new = v_half + 0.5 * h * a1
        return r_new, v_new

    def step_rk4(self, r, v, h):
        """Classic 4th-order Runge–Kutta step."""
        k1_r, k1_v = self.f(r, v)
        k2_r, k2_v = self.f(r + 0.5 * h * k1_r, v + 0.5 * h * k1_v)
        k3_r, k3_v = self.f(r + 0.5 * h * k2_r, v + 0.5 * h * k2_v)
        k4_r, k4_v = self.f(r + h * k3_r, v + h * k3_v)

        r_new = r + (h / 6.0) * (k1_r + 2 * k2_r + 2 * k3_r + k4_r)
        v_new = v + (h / 6.0) * (k1_v + 2 * k2_v + 2 * k3_v + k4_v)
        return r_new, v_new

    def integrate(self, r0, v0, times, method="leapfrog"):
        """Integrate along a strictly increasing time array.

        Parameters
        ----------
        r0, v0 : array_like, shape (N, 3)
        times : array_like, shape (M,)
            Output sample times; must be increasing.
        method : {'leapfrog', 'rk4'}

        Returns
        -------
        t : ndarray (M,)
        r_hist : ndarray (M, N, 3)
        v_hist : ndarray (M, N, 3)
        """
        if method not in METHODS:
            raise ValueError(f"method must be one of {METHODS}, got {method!r}")

        t = np.asarray(times, dtype=float)
        if t.ndim != 1 or t.size < 2:
            raise ValueError("times must be a 1-D array with at least 2 samples")
        if np.any(np.diff(t) <= 0):
            raise ValueError("times must be strictly increasing")

        r = np.asarray(r0, dtype=float).copy()
        v = np.asarray(v0, dtype=float).copy()
        if r.shape != (self.N, 3) or v.shape != (self.N, 3):
            raise ValueError(f"r0 and v0 must have shape ({self.N}, 3)")

        r_hist = np.empty((t.size, self.N, 3), dtype=float)
        v_hist = np.empty((t.size, self.N, 3), dtype=float)
        r_hist[0] = r
        v_hist[0] = v

        step = self.step_leapfrog if method == "leapfrog" else self.step_rk4
        for k in range(1, t.size):
            h = t[k] - t[k - 1]
            r, v = step(r, v, h)
            r_hist[k] = r
            v_hist[k] = v

        return t, r_hist, v_hist
