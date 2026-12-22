"""Tests for NBodyGravity integrator."""

import numpy as np
import pytest

from nbodygravity import NBodyGravity


def test_invalid_method_raises():
    sim = NBodyGravity([1.0, 1e-6], eps=0.0)
    r = np.zeros((2, 3))
    v = np.zeros((2, 3))
    with pytest.raises(ValueError, match="method"):
        sim.integrate(r, v, [0.0, 1.0], method="euler")


def test_two_body_period_approx_one_year():
    """1 Msun + tiny mass at 1 AU circular → period ≈ 1 yr (G=4π²)."""
    m = np.array([1.0, 1e-8])
    g = 4 * np.pi**2
    r = 1.0
    omega = np.sqrt(g * m.sum() / r**3)
    # CoM frame
    mu = m[1] / m.sum()
    r0 = np.array([[-mu * r, 0.0, 0.0], [(1 - mu) * r, 0.0, 0.0]])
    v0 = np.array([[0.0, omega * r0[0, 0], 0.0], [0.0, omega * r0[1, 0], 0.0]])

    sim = NBodyGravity(m, g_const=g, eps=0.0)
    times = np.linspace(0.0, 1.0, 2001)
    t, r_hist, _ = sim.integrate(r0, v0, times, method="leapfrog")

    # Planet returns near starting angle after 1 yr
    xy0 = r_hist[0, 1, :2]
    xy1 = r_hist[-1, 1, :2]
    ang0 = np.arctan2(xy0[1], xy0[0])
    ang1 = np.arctan2(xy1[1], xy1[0])
    dtheta = (ang1 - ang0 + np.pi) % (2 * np.pi) - np.pi
    assert abs(dtheta) < 0.02  # ~1 degree
    assert abs(np.linalg.norm(xy1) - np.linalg.norm(xy0)) < 1e-4


def test_energy_and_am_drift_bounds_leapfrog():
    m = np.array([1.0, 3e-6])
    g = 4 * np.pi**2
    r = 1.0
    omega = np.sqrt(g * m.sum() / r**3)
    mu = m[1] / m.sum()
    r0 = np.array([[-mu * r, 0.0, 0.0], [(1 - mu) * r, 0.0, 0.0]])
    v0 = np.array([[0.0, omega * r0[0, 0], 0.0], [0.0, omega * r0[1, 0], 0.0]])

    sim = NBodyGravity(m, g_const=g, eps=0.0)
    times = np.linspace(0.0, 5.0, 5001)
    t, r_hist, v_hist = sim.integrate(r0, v0, times, method="leapfrog")

    e = [sim.total_energy(r_hist[i], v_hist[i]) for i in (0, -1)]
    L = [sim.total_angular_momentum(r_hist[i], v_hist[i]) for i in (0, -1)]
    assert abs(e[-1] - e[0]) / abs(e[0]) < 1e-6
    assert np.linalg.norm(L[-1] - L[0]) / np.linalg.norm(L[0]) < 1e-6


def test_rk4_runs_and_conserves_roughly():
    m = np.array([1.0, 1e-6])
    g = 4 * np.pi**2
    r0 = np.array([[0.0, 0.0, 0.0], [1.0, 0.0, 0.0]])
    v0 = np.array([[0.0, 0.0, 0.0], [0.0, 2 * np.pi, 0.0]])
    sim = NBodyGravity(m, g_const=g, eps=1e-9)
    t, r_hist, v_hist = sim.integrate(r0, v0, np.linspace(0, 0.5, 501), method="rk4")
    assert r_hist.shape == (501, 2, 3)
    e0 = sim.total_energy(r_hist[0], v_hist[0])
    e1 = sim.total_energy(r_hist[-1], v_hist[-1])
    assert abs(e1 - e0) / abs(e0) < 1e-4
