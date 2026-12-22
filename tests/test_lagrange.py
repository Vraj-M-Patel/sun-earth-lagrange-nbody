"""Tests for Sun–Earth Lagrange helpers and stability contrast."""

import numpy as np

from lagrange import (
    KICK_VX,
    lagrange_l2,
    lagrange_l4,
    run_all_cases,
    simulate_probe,
    solve_l2_x,
    sun_earth_setup,
)


def test_l2_quintic_matches_known_value():
    s = sun_earth_setup()
    x = solve_l2_x(s["mu"])
    assert abs(x - 1.01003357) < 1e-8
    r, _ = lagrange_l2(s)
    np.testing.assert_allclose(r, [1.01003357, 0.0, 0.0], rtol=0, atol=1e-8)


def test_l4_equilateral():
    s = sun_earth_setup()
    r, _ = lagrange_l4(s)
    np.testing.assert_allclose(r, [0.499997, 0.8660254, 0.0], rtol=0, atol=5e-7)
    d_sun = np.linalg.norm(r - s["r_sun"])
    d_earth = np.linalg.norm(r - s["r_earth"])
    assert abs(d_sun - 1.0) < 1e-12
    assert abs(d_earth - 1.0) < 1e-12


def test_l2_departs_l4_bound():
    """L2 max deviation ≫ L4 over 20 yr (circular restricted three-body)."""
    results = run_all_cases(t_end=20.0, n_samples=20001, method="rk4", eps=0.0)
    d_l2 = results["cases"]["l2"]["max_dev"]
    d_l4 = results["cases"]["l4"]["max_dev"]
    assert d_l2 > 1.0
    assert d_l4 < 0.01
    assert d_l2 / d_l4 > 100


def test_exported_l2_json_heading_stays_smooth():
    """Browser samples of the L2 trail must not kink the way coarse leapfrog does."""
    import json
    from pathlib import Path

    payload = json.loads(
        (Path(__file__).resolve().parents[1] / "showcase" / "public" / "data" / "lagrange.json").read_text(
            encoding="utf-8"
        )
    )
    x = np.asarray(payload["cases"]["l2"]["x"], dtype=float)
    y = np.asarray(payload["cases"]["l2"]["y"], dtype=float)
    heading = np.arctan2(np.diff(y), np.diff(x))
    turn = np.abs(np.diff(np.unwrap(heading)))
    assert float(np.max(turn)) < np.deg2rad(15.0)


def test_showcase_l2_heading_stays_smooth():
    """Showcase samples must not contain leapfrog-scale heading kinks on L2."""
    s = sun_earth_setup()
    r2, v2 = lagrange_l2(s)
    out = simulate_probe(r2, v2, t_end=20.0, n_samples=20001, method="rk4", eps=0.0)
    sat = out["r_rotating"][::10, 2, :2]
    heading = np.arctan2(np.diff(sat[:, 1]), np.diff(sat[:, 0]))
    turn = np.abs(np.diff(np.unwrap(heading)))
    assert float(np.max(turn)) < np.deg2rad(15.0)


def test_reference_max_devs_full_resolution():
    """Match recomputed reference metrics at 20 yr / 20001 samples (RK4, eps=0)."""
    s = sun_earth_setup()
    r2, v2 = lagrange_l2(s)
    r4, v4 = lagrange_l4(s)

    l2 = simulate_probe(r2, v2, t_end=20.0, n_samples=20001, method="rk4", eps=0.0)
    l4 = simulate_probe(r4, v4, t_end=20.0, n_samples=20001, method="rk4", eps=0.0)
    l2k = simulate_probe(r2, v2, kick_vx=KICK_VX, t_end=20.0, n_samples=20001, method="rk4", eps=0.0)
    l4k = simulate_probe(r4, v4, kick_vx=KICK_VX, t_end=20.0, n_samples=20001, method="rk4", eps=0.0)

    assert abs(l2["max_dev"] - 2.093700) < 1e-5
    assert abs(l4["max_dev"] - 7.711698e-09) < 1e-11
    assert abs(l2k["max_dev"] - 2.093722) < 1e-5
    assert abs(l4k["max_dev"] - 2.468260e-02) < 1e-7
