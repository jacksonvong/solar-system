#!/usr/bin/env python3
"""Generate a radial-slice texture for Uranus's rings.

Solar System Scope and NASA do not publish a public Uranus ring map comparable
to saturn_rings.png, so this script builds one from official ring radii.

Geometry (planet-centric radii):
  Inner edge — zeta's inward extension (USGS Gazetteer of Planetary
    Nomenclature): zeta at 39 600 km, width 3 500 km, plus a 5 000 km
    inward extension → 32 850 km.
  Outer edge — mu outer edge: NASA Uranian Rings Fact Sheet lists
    R/2003 U 1 (mu) at 97 700 km, width 17 000 km → 106 200 km.

Main-ring centres, widths, and optical depths: NASA NSSDC Uranian Rings
Fact Sheet (https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranringfact.html),
with PDS Ring-Moon Systems Node mean widths used when the fact sheet gives
only a range (Nicholson et al. 2018,
https://pds-rings.seti.org/uranus/uranus_rings_table.html).

Zeta is absent from the NASA fact sheet; mid-radius 39 600 km, width
3 500 km, and optical depth ~0.0045 are from the USGS table and the
PDS compilation.

The texture is a 16384 × 512 RGBA PNG. The X axis is radius from the
inner edge to the outer edge (the renderer samples v = 0.5 and uses
radial U). Narrow rings 1–4 km across would be sub-pixel at this span,
so dense rings are given a minimum width of 3 pixels (~13 km) — a
documented visual exaggeration so they remain visible when zoomed.
Mu and nu (optical depth ~10⁻⁵) are boosted just enough to be faintly
hinted at when viewed face-on; they stay far darker than the inner
system. Gaps stay fully transparent.

Output: public/textures/uranus_rings.png
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "textures" / "uranus_rings.png"

WIDTH = 16384
HEIGHT = 512
R_INNER = 32_850.0  # km, zeta inward extension
R_OUTER = 106_200.0  # km, mu outer edge

# kind: "dense" = narrow sharp rings; "diffuse" = broad dusty bands
# centre / width in km.
# RGB is a display lift, not the true ~0.015 albedo — mid-gray so the
# main rings stay readable in the dim, often edge-on scene, while still
# reading darker than Saturn's icy map. mu / nu stay tinted and fainter.
RINGS = [
    # name, centre, width, alpha_peak, rgb, kind
    ("zeta-inward", 35_350.0, 5_000.0, 0.10, (110, 106, 100), "diffuse"),
    ("zeta", 39_600.0, 3_500.0, 0.32, (128, 124, 118), "diffuse"),
    ("6", 41_837.0, 1.53, 0.80, (158, 152, 144), "dense"),
    ("5", 42_234.0, 2.28, 0.86, (162, 156, 148), "dense"),
    ("4", 42_571.0, 2.33, 0.80, (158, 152, 144), "dense"),
    ("alpha", 44_718.0, 8.46, 0.84, (166, 160, 152), "dense"),
    ("beta", 45_661.0, 9.49, 0.80, (162, 156, 148), "dense"),
    ("eta", 47_176.0, 1.6, 0.84, (162, 156, 148), "dense"),
    ("gamma", 47_627.0, 2.15, 0.80, (160, 154, 146), "dense"),
    ("delta", 48_300.0, 4.6, 0.86, (166, 160, 152), "dense"),
    ("lambda", 50_024.0, 2.3, 0.62, (150, 146, 140), "dense"),
    ("epsilon", 51_149.0, 58.1, 0.96, (180, 174, 166), "dense"),
    ("nu", 67_300.0, 3_800.0, 0.08, (140, 88, 74), "diffuse"),
    ("mu", 97_700.0, 17_000.0, 0.07, (74, 108, 150), "diffuse"),
]

# Very faint dust that permeates the main ring system (PDS optical depth 0.005).
MAIN_DUST_INNER = 37_850.0
MAIN_DUST_OUTER = 51_400.0
MAIN_DUST_ALPHA = 0.05
MAIN_DUST_RGB = (120, 116, 110)


def smoothstep(edge0: np.ndarray | float, edge1: np.ndarray | float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def dense_profile(r: np.ndarray, centre: float, width: float, pixel_km: float) -> np.ndarray:
    """Nearly rectangular band with ~1-pixel anti-aliased edges."""
    half = max(width, 3.0 * pixel_km) / 2.0
    edge = pixel_km
    dist = np.abs(r - centre)
    inner = max(half - edge, 0.0)
    return 1.0 - smoothstep(inner, half + edge, dist)


def diffuse_profile(r: np.ndarray, centre: float, width: float) -> np.ndarray:
    """Gaussian with FWHM ≈ width."""
    sigma = max(width, 1.0) / 2.35482
    return np.exp(-0.5 * ((r - centre) / sigma) ** 2)


def compose() -> Image.Image:
    pixel_km = (R_OUTER - R_INNER) / WIDTH
    # Sub-sample 4× along radius for cleaner edges on 1–2 px rings.
    ss = 4
    r = R_INNER + (np.arange(WIDTH * ss) + 0.5) / (WIDTH * ss) * (R_OUTER - R_INNER)

    premul = np.zeros((WIDTH * ss, 3), dtype=np.float64)
    alpha = np.zeros(WIDTH * ss, dtype=np.float64)

    def over(rgb_u8: tuple[int, int, int], a: np.ndarray) -> None:
        nonlocal premul, alpha
        a = np.clip(a, 0.0, 1.0)
        src = np.asarray(rgb_u8, dtype=np.float64) / 255.0
        out_a = a + alpha * (1.0 - a)
        for c in range(3):
            premul[:, c] = src[c] * a + premul[:, c] * (1.0 - a)
        alpha = out_a

    # Faint dust across the main system, fading at the edges.
    dust = MAIN_DUST_ALPHA * (
        smoothstep(MAIN_DUST_INNER, MAIN_DUST_INNER + 800.0, r)
        * (1.0 - smoothstep(MAIN_DUST_OUTER - 800.0, MAIN_DUST_OUTER, r))
    )
    over(MAIN_DUST_RGB, dust)

    for name, centre, width, peak, rgb, kind in RINGS:
        if kind == "dense":
            # pixel_km is the OUTPUT pixel size so the 3 px minimum
            # and 1 px edge still hold after 4× downsample.
            profile = dense_profile(r, centre, width, pixel_km)
        else:
            profile = diffuse_profile(r, centre, width)
        over(rgb, peak * profile)

    # Downsample 4× with a box filter.
    premul = premul.reshape(WIDTH, ss, 3).mean(axis=1)
    alpha = alpha.reshape(WIDTH, ss).mean(axis=1)

    # Straight (non-premultiplied) RGB, matching saturn_rings.png (white in
    # fully transparent pixels is fine; we use near-black to avoid a white
    # flash if a shader ignores alpha on the emissive map).
    rgb = np.zeros((WIDTH, 3), dtype=np.float64)
    visible = alpha > 1e-6
    rgb[visible] = premul[visible] / alpha[visible, None]
    rgb_u8 = np.clip(np.round(rgb * 255.0), 0, 255).astype(np.uint8)
    a_u8 = np.clip(np.round(alpha * 255.0), 0, 255).astype(np.uint8)

    # Expand to HEIGHT with a whisper of row-wise grain so the slice
    # isn't a perfectly flat color (Uranian rings are mostly uniform).
    rng = np.random.default_rng(42)
    rows_rgb = np.repeat(rgb_u8[np.newaxis, :, :], HEIGHT, axis=0)
    rows_a = np.repeat(a_u8[np.newaxis, :], HEIGHT, axis=0).astype(np.float64)
    # Smooth vertical grain: low-amplitude, low-frequency.
    grain = rng.normal(0.0, 1.0, (HEIGHT // 8 + 1, WIDTH // 16 + 1))
    grain = np.array(
        Image.fromarray((grain * 32 + 128).clip(0, 255).astype(np.uint8)).resize(
            (WIDTH, HEIGHT), Image.Resampling.BICUBIC
        ),
        dtype=np.float64,
    )
    grain = (grain - 128.0) / 128.0  # ~-1..1, actually small
    rows_a = np.clip(rows_a * (1.0 + 0.04 * grain), 0, 255).astype(np.uint8)

    rgba = np.dstack([rows_rgb, rows_a])
    image = Image.fromarray(rgba, mode="RGBA")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    image.save(OUTPUT, format="PNG", optimize=True)

    # Diagnostic summary for the log.
    mid = rows_a[HEIGHT // 2]
    print(f"wrote {OUTPUT}  {image.size[0]}x{image.size[1]}  {OUTPUT.stat().st_size} bytes")
    print(f"pixel scale {pixel_km:.2f} km/px  (3 px ≈ {3 * pixel_km:.0f} km)")
    print(f"alpha mid-row min/max/mean {int(mid.min())}/{int(mid.max())}/{mid.mean():.1f}")
    for name, centre, width, peak, rgb, kind in RINGS:
        x = int(round((centre - R_INNER) / (R_OUTER - R_INNER) * (WIDTH - 1)))
        x = min(max(x, 0), WIDTH - 1)
        print(f"  {name:12s}  r={centre:8.0f} km  x={x:5d}  mid alpha={int(mid[x]):3d}")


if __name__ == "__main__":
    compose()
