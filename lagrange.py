"""Sun–Earth circular restricted three-body helpers (AU, years, Msun)."""

from __future__ import annotations

import numpy as np
from scipy.optimize import newton

from nbodygravity import NBodyGravity

M_SUN = 1.0
M_EARTH = 3.003e-6
R_EARTH_SUN = 1.0
G = 4 * np.pi**2
KICK_VX = 5e-4  # AU/yr


def sun_earth_setup(m_sun=M_SUN, m_earth=M_EARTH, r_sep=R_EARTH_SUN, g_const=G):
    """Return CoM-frame circular Sun–Earth state and Ω."""
    mu = m_earth / (m_sun + m_earth)
    omega = np.sqrt(g_const * (m_sun + m_earth) / r_sep**3)
    x_sun = -mu * r_sep
    x_earth = (1.0 - mu) * r_sep
    r_sun = np.array([x_sun, 0.0, 0.0])
    r_earth = np.array([x_earth, 0.0, 0.0])
    v_sun = np.array([0.0, omega * x_sun, 0.0])
    v_earth = np.array([0.0, omega * x_earth, 0.0])
    return {
        "mu": mu,
        "omega": omega,
        "r_sun": r_sun,
        "r_earth": r_earth,
        "v_sun": v_sun,
        "v_earth": v_earth,
        "m_sun": m_sun,
        "m_earth": m_earth,
        "r_sep": r_sep,
        "g_const": g_const,
    }


def solve_l2_x(mu, tol=1e-14, max_iter=100):
    """Barycentric x of collinear L2 from the exact quintic in q = r/R.

    q^5 + (3-μ)q^4 + (3-2μ)q^3 − μ q^2 − 2μ q − μ = 0,
    then x = (1 − μ) + q.
    """

    def poly(q):
        return (
            q**5
            + (3.0 - mu) * q**4
            + (3.0 - 2.0 * mu) * q**3
            - mu * q**2
            - 2.0 * mu * q
            - mu
        )

    def dpoly(q):
        return (
            5.0 * q**4
            + 4.0 * (3.0 - mu) * q**3
            + 3.0 * (3.0 - 2.0 * mu) * q**2
            - 2.0 * mu * q
            - 2.0 * mu
        )

    q0 = (mu / 3.0) ** (1.0 / 3.0)
    q = newton(poly, x0=q0, fprime=dpoly, tol=tol, maxiter=max_iter)
    return float((1.0 - mu) + q)


def lagrange_l2(setup=None):
    """Inertial (CoM) position and co-rotating velocity at L2."""
    s = setup or sun_earth_setup()
    r = np.array([solve_l2_x(s["mu"]), 0.0, 0.0])
    v = s["omega"] * np.array([-r[1], r[0], 0.0])
    return r, v


def lagrange_l4(setup=None):
    """Inertial (CoM) position and co-rotating velocity at triangular L4."""
    s = setup or sun_earth_setup()
    r = np.array(
        [
            (s["r_sun"][0] + s["r_earth"][0]) / 2.0,
            s["r_sep"] * np.sqrt(3.0) / 2.0,
            0.0,
        ]
    )
    v = s["omega"] * np.array([-r[1], r[0], 0.0])
    return r, v


def to_rotating_frame(r_hist, times, omega):
    """Rotate inertial histories into the frame that turns with Earth.

    r_hist : (M, N, 3)
    returns same shape
    """
    r_hist = np.asarray(r_hist, dtype=float)
    times = np.asarray(times, dtype=float)
    theta = omega * times
    c, s = np.cos(theta), np.sin(theta)
    # R @ [x,y,z] with R = [[c,s,0],[-s,c,0],[0,0,1]]
    x = r_hist[..., 0]
    y = r_hist[..., 1]
    z = r_hist[..., 2]
    out = np.empty_like(r_hist)
    out[..., 0] = c[:, None] * x + s[:, None] * y
    out[..., 1] = -s[:, None] * x + c[:, None] * y
    out[..., 2] = z
    return out


def simulate_probe(
    lagrange_pos,
    lagrange_vel,
    *,
    kick_vx=0.0,
    t_end=20.0,
    n_samples=20001,
    method="leapfrog",
    eps=0.0,
    setup=None,
):
    """Integrate massless probe; return times, rotating-frame history, metrics."""
    s = setup or sun_earth_setup()
    masses = np.array([s["m_sun"], s["m_earth"], 0.0])
    r0 = np.array([s["r_sun"], s["r_earth"], np.asarray(lagrange_pos, dtype=float)])
    v0 = np.array([s["v_sun"], s["v_earth"], np.asarray(lagrange_vel, dtype=float).copy()])
    v0[2, 0] += float(kick_vx)

    sim = NBodyGravity(masses, g_const=s["g_const"], eps=eps)
    times = np.linspace(0.0, t_end, n_samples)
    t, r_hist, v_hist = sim.integrate(r0, v0, times, method=method)
    r_rot = to_rotating_frame(r_hist, t, s["omega"])

    sat0 = r_rot[0, 2, :2]
    sat = r_rot[:, 2, :2]
    max_dev = float(np.max(np.linalg.norm(sat - sat0, axis=1)))

    e0 = sim.total_energy(r_hist[0], v_hist[0])
    e1 = sim.total_energy(r_hist[-1], v_hist[-1])
    l0 = sim.total_angular_momentum(r_hist[0], v_hist[0])
    l1 = sim.total_angular_momentum(r_hist[-1], v_hist[-1])

    return {
        "t": t,
        "r_rotating": r_rot,
        "r_inertial": r_hist,
        "v_inertial": v_hist,
        "max_dev": max_dev,
        "energy_drift": float(e1 - e0),
        "am_drift": float(np.linalg.norm(l1 - l0)),
        "setup": s,
    }


CASE_SPECS = (
    ("l2", "L2", 0.0),
    ("l4", "L4", 0.0),
    ("l2_kick", "L2 + kick", KICK_VX),
    ("l4_kick", "L4 + kick", KICK_VX),
)


def run_all_cases(t_end=20.0, n_samples=20001, method="leapfrog", eps=0.0, kick_vx=KICK_VX):
    """Run the four showcase cases; return setup + per-case results."""
    s = sun_earth_setup()
    r_l2, v_l2 = lagrange_l2(s)
    r_l4, v_l4 = lagrange_l4(s)
    out = {"setup": s, "l2": r_l2, "l4": r_l4, "cases": {}}
    for key, _label, kick in CASE_SPECS:
        pos, vel = (r_l2, v_l2) if key.startswith("l2") else (r_l4, v_l4)
        k = kick_vx if kick else 0.0
        out["cases"][key] = simulate_probe(
            pos,
            vel,
            kick_vx=k,
            t_end=t_end,
            n_samples=n_samples,
            method=method,
            eps=eps,
            setup=s,
        )
    return out
