# Sun–Earth Lagrange Points (N-body)

Computational physics case study: a massless satellite at the Sun–Earth **L2** and **L4** points, integrated with a three-body solver and shown in the **rotating frame**.

**Takeaway:** L2 is an unstable saddle (the probe leaves). L4 stays co-orbital for the Earth–Sun mass ratio. The same small \(v_x\) kick still ejects L2 and only opens a short tadpole arc at L4.

Units: AU, years, solar masses, with \(G = 4\pi^2\). Model label on plots: *circular restricted three-body model*. JWST is context for L2 station-keeping only; Trojans are the analogy for L4.

## Recomputed metrics

20 yr · 20001 samples · RK4 · \(\varepsilon = 0\) · kick \(v_x{+}{=}5\times10^{-4}\) AU/yr

Leapfrog is still in the solver. At the old 0.001 yr step it kinks the L2 trail in the rotating frame, so the showcase and these metrics use RK4.

| Case | max \(\|r-r_0\|\) (AU) |
|------|------------------------|
| L2 | ≈ 2.093700 |
| L4 | ≈ 7.711698×10⁻⁹ |
| L2 + kick | ≈ 2.093722 |
| L4 + kick | ≈ 2.468260×10⁻² |

## Setup

```powershell
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
```

## Notebook

```powershell
jupyter notebook lagrange_points.ipynb
```

Narrative demo using importable helpers in `lagrange.py`.

## Export (JSON + PNG for the site)

```powershell
python export_lagrange.py
```

Writes `showcase/public/data/lagrange.json` and `showcase/public/figures/{l2,l4,l2_kick,l4_kick}.png`.

## Showcase site

```powershell
cd showcase
npm install
npm run dev
```

Production build: `npm run build`. Tests: `npm test`.

Page: Hero → Interactive demo (play/scrubber, L2/L4/±kick) → How it works → Results → Footer.

## Python tests

```powershell
python -m pytest tests/ -q
```

## Repo map

| Path | Role |
|------|------|
| `nbodygravity.py` | N-body integrator (leapfrog / RK4) |
| `lagrange.py` | Sun–Earth setup, L2/L4, rotating frame, cases |
| `lagrange_points.ipynb` | Narrative notebook |
| `export_lagrange.py` | Precompute JSON + figures |
| `tests/` | Physics regression tests |
| `showcase/` | Vite + React recruiter site |

## Notes

Circular restricted three-body problem (Sun + Earth + test mass). Real spacecraft near L2 need station-keeping; Trojan asteroids occupy triangular points of a much heavier planet.
