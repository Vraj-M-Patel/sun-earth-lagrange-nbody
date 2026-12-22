"""Export precomputed Lagrange demo JSON + PNG figures for the showcase.

Usage (from repo root, venv active):
    python export_lagrange.py
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np

from lagrange import CASE_SPECS, KICK_VX, run_all_cases

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "showcase" / "public" / "data"
FIG_DIR = ROOT / "showcase" / "public" / "figures"
STRIDE = 10  # 20001 → 2001 samples for the browser


def _downsample(arr, stride):
    out = arr[::stride]
    if (len(arr) - 1) % stride != 0:
        out = np.concatenate([out, arr[-1:]], axis=0)
    return out


def export(t_end=20.0, n_samples=20001, stride=STRIDE):
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    FIG_DIR.mkdir(parents=True, exist_ok=True)

    print("Integrating four cases (RK4, eps=0)…")
    bundle = run_all_cases(t_end=t_end, n_samples=n_samples, method="rk4", eps=0.0)
    s = bundle["setup"]

    cases_json = {}
    metrics = {}
    for key, label, _kick in CASE_SPECS:
        case = bundle["cases"][key]
        t = _downsample(case["t"], stride)
        sat = _downsample(case["r_rotating"][:, 2, :2], stride)
        cases_json[key] = {
            "label": label,
            "x": sat[:, 0].tolist(),
            "y": sat[:, 1].tolist(),
            "max_dev": case["max_dev"],
        }
        metrics[key] = case["max_dev"]
        print(f"  {key}: max |r-r0| = {case['max_dev']:.6e} AU")

    # Sun / Earth nearly fixed in rotating frame — use first sample of L2 run
    r0 = bundle["cases"]["l2"]["r_rotating"][0]
    payload = {
        "meta": {
            "model": "circular restricted three-body model",
            "units": {"length": "AU", "time": "year", "mass": "Msun"},
            "G": float(s["g_const"]),
            "omega": float(s["omega"]),
            "duration_yr": t_end,
            "n_samples_integrated": n_samples,
            "n_samples_exported": len(cases_json["l2"]["x"]),
            "stride": stride,
            "method": "rk4",
            "eps": 0.0,
            "kick_vx": KICK_VX,
            "exported": datetime.now(timezone.utc).isoformat(),
            "metrics": metrics,
        },
        "bodies": {
            "sun": r0[0, :2].tolist(),
            "earth": r0[1, :2].tolist(),
            "l2": bundle["l2"][:2].tolist(),
            "l4": bundle["l4"][:2].tolist(),
        },
        "t": _downsample(bundle["cases"]["l2"]["t"], stride).tolist(),
        "cases": cases_json,
    }

    out_json = DATA_DIR / "lagrange.json"
    out_json.write_text(json.dumps(payload), encoding="utf-8")
    print(f"Wrote {out_json} ({out_json.stat().st_size / 1024:.0f} KiB)")

    # Four PNG figures
    titles = {
        "l2": "L2 — unstable saddle (rotating frame)",
        "l4": "L4 — stays near equilateral point",
        "l2_kick": f"L2 + vx kick ({KICK_VX:g} AU/yr)",
        "l4_kick": f"L4 + vx kick ({KICK_VX:g} AU/yr)",
    }
    for key, _label, _ in CASE_SPECS:
        case = bundle["cases"][key]
        sat = case["r_rotating"][:, 2, :2]
        sun = case["r_rotating"][0, 0, :2]
        earth = case["r_rotating"][0, 1, :2]

        fig, ax = plt.subplots(figsize=(7.2, 7.2), dpi=140)
        ax.set_facecolor("#0a1628")
        fig.patch.set_facecolor("#07101c")
        ax.plot(sat[:, 0], sat[:, 1], color="#7ec8e3", lw=1.4, label="Probe")
        if not key.startswith("l4"):
            ax.plot(sun[0], sun[1], "o", color="#f0c36a", ms=11, label="Sun")
            ax.plot(earth[0], earth[1], "o", color="#6db3ff", ms=5, label="Earth")
        ax.plot(sat[0, 0], sat[0, 1], "x", color="#e8a0a0", ms=8, label="Start")
        ax.set_aspect("equal", adjustable="box")
        title = titles[key]
        if key.startswith("l4"):
            pad = 0.004 if key == "l4" else 0.006
            ax.set_xlim(sat[:, 0].min() - pad, sat[:, 0].max() + pad)
            ax.set_ylim(sat[:, 1].min() - pad, sat[:, 1].max() + pad)
            title = titles[key] + " — L4 neighborhood"
        ax.set_xlabel("x (AU)", color="#c5d4e8")
        ax.set_ylabel("y (AU)", color="#c5d4e8")
        ax.set_title(title, color="#e8f1ff", fontsize=12)
        ax.tick_params(colors="#9eb2c9")
        for spine in ax.spines.values():
            spine.set_color("#2a3f5c")
        ax.grid(True, alpha=0.22, color="#3a5070")
        ax.legend(facecolor="#0f1c2e", edgecolor="#2a3f5c", labelcolor="#c5d4e8", fontsize=8)
        ax.text(
            0.02,
            0.02,
            "circular restricted three-body model",
            transform=ax.transAxes,
            color="#7a8fa8",
            fontsize=8,
        )
        ax.text(
            0.98,
            0.02,
            f"max |r−r0| = {case['max_dev']:.4e} AU",
            transform=ax.transAxes,
            ha="right",
            color="#9eb2c9",
            fontsize=8,
        )
        path = FIG_DIR / f"{key}.png"
        fig.tight_layout()
        fig.savefig(path, facecolor=fig.get_facecolor())
        plt.close(fig)
        print(f"Wrote {path}")

    return payload


if __name__ == "__main__":
    export()
