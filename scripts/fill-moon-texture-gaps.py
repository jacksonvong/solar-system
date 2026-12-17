#!/usr/bin/env python3
"""Fill unobserved polar regions on official moon mosaics for 3D wrapping.

The fill is a visualization aid, not spacecraft imagery. See
public/textures/CREDITS.txt. Run after scripts/fetch-textures.mjs if you
want the committed appearance of europa, ganymede, callisto and triton.
"""
from __future__ import annotations

from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "public" / "textures"


def connected_polar_void(gap: np.ndarray, edges: str = "both") -> np.ndarray:
    h, w = gap.shape
    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    rows = []
    if edges in ("top", "both"):
        rows.append(0)
    if edges in ("bottom", "both"):
        rows.append(h - 1)
    for y in rows:
        for x in range(w):
            if gap[y, x]:
                q.append((y, x))
                visited[y, x] = True
    while q:
        y, x = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = y + dy, (x + dx) % w
            if 0 <= ny < h and gap[ny, nx] and not visited[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))
    return visited


def fill_small_polar_gaps(path: Path, thresh: float = 12) -> None:
    arr = np.array(Image.open(path).convert("RGB")).astype(np.float32)
    h, w, _ = arr.shape
    void = connected_polar_void(arr.mean(axis=2) < thresh, "both")
    frac = float(void.mean())
    print(f"{path.name}: polar void {frac:.3f}")
    if frac < 0.005:
        return
    filled = arr.copy()
    mean_c = arr[~void].mean(axis=0)
    first = np.full(w, -1, dtype=int)
    last = np.full(w, -1, dtype=int)
    for x in range(w):
        ys = np.where(~void[:, x])[0]
        if len(ys):
            first[x] = int(ys[0])
            last[x] = int(ys[-1])
    rng = np.random.default_rng(abs(hash(path.name)) % 10**6)
    noise = rng.normal(0, 3.5, size=(h, w, 1))
    for x in range(w):
        if first[x] > 0:
            edge_c = arr[first[x], x]
            for y in range(first[x]):
                if not void[y, x]:
                    continue
                t = (1.0 - (y + 1) / (first[x] + 1)) ** 2
                t = t * (3 - 2 * np.sqrt(t) if False else t)
                t = (1.0 - (y + 1) / (first[x] + 1))
                t = t * t * (3 - 2 * t)
                filled[y, x] = edge_c * (1 - t * 0.55) + mean_c * (t * 0.55)
        if 0 <= last[x] < h - 1:
            edge_c = arr[last[x], x]
            span = h - 1 - last[x]
            for y in range(last[x] + 1, h):
                if not void[y, x]:
                    continue
                t = (y - last[x]) / span
                t = t * t * (3 - 2 * t)
                filled[y, x] = edge_c * (1 - t * 0.55) + mean_c * (t * 0.55)
    filled = np.clip(filled + noise * void[:, :, None], 0, 255)
    Image.fromarray(filled.astype(np.uint8), "RGB").save(
        path, "JPEG", quality=90, optimize=True, subsampling=0
    )


def fill_triton(path: Path) -> None:
    arr = np.array(Image.open(path).convert("RGB")).astype(np.float32)
    h, w, _ = arr.shape
    void = connected_polar_void(arr.mean(axis=2) < 12, "top")
    print(f"{path.name}: north void {float(void.mean()):.3f}")
    first = np.full(w, -1, dtype=int)
    for x in range(w):
        ys = np.where(~void[:, x])[0]
        if len(ys):
            first[x] = int(ys[0])
    inward = 18
    limb = np.zeros((w, 3), np.float32)
    for x in range(w):
        y0 = first[x]
        if y0 < 0:
            continue
        y1 = min(h - 1, y0 + inward)
        y2 = min(h - 1, y0 + inward + 10)
        limb[x] = arr[y1 : y2 + 1, x].mean(axis=0)
    for x in range(w):
        if first[x] < 0:
            for d in range(1, w):
                if first[(x + d) % w] >= 0:
                    limb[x] = limb[(x + d) % w]
                    first[x] = first[(x + d) % w]
                    break

    def circ_smooth(a: np.ndarray, sigma: float) -> np.ndarray:
        k = int(sigma * 6) | 1
        xs = np.arange(k) - k // 2
        ker = np.exp(-0.5 * (xs / sigma) ** 2)
        ker /= ker.sum()
        pad = np.pad(a, ((k // 2, k // 2), (0, 0)), mode="wrap")
        out = np.zeros_like(a)
        for i in range(3):
            out[:, i] = np.convolve(pad[:, i], ker, mode="valid")
        return out

    limb_s = circ_smooth(limb, 22)
    band = arr[int(h * 0.50) : int(h * 0.65)]
    bmask = ~void[int(h * 0.50) : int(h * 0.65)]
    pole = band[bmask].mean(axis=0)
    rng = np.random.default_rng(801)
    n = rng.normal(0, 1, size=(h // 16, w // 16)).astype(np.float32)
    n_img = Image.fromarray(((n + 3) / 6 * 255).clip(0, 255).astype(np.uint8), "L").resize(
        (w, h), Image.Resampling.BICUBIC
    )
    noise = np.array(n_img).astype(np.float32) / 255 * 6 - 3
    filled = arr.copy()
    for x in range(w):
        edge = first[x]
        if edge < 0:
            continue
        cover_to = min(h - 1, edge + inward)
        for y in range(0, cover_to + 1):
            t = np.clip(1.0 - y / max(cover_to, 1), 0, 1) ** 1.2
            col = limb_s[x] * (1 - t) + pole * t
            col = col + noise[y, x] * 3.5 * (0.3 + 0.7 * t)
            if y >= edge:
                wt = np.clip(1.0 - (y - edge) / inward, 0, 1)
                wt = wt * wt * (3 - 2 * wt)
                filled[y, x] = arr[y, x] * (1 - wt) + col * wt
            else:
                filled[y, x] = col
    Image.fromarray(np.clip(filled, 0, 255).astype(np.uint8), "RGB").save(
        path, "JPEG", quality=90, optimize=True, subsampling=0
    )


def main() -> None:
    for name in ("europa.jpg", "ganymede.jpg", "callisto.jpg"):
        path = DIR / name
        if path.exists():
            fill_small_polar_gaps(path)
        else:
            print("skip missing", name)
    triton = DIR / "triton.jpg"
    if triton.exists():
        fill_triton(triton)
    else:
        print("skip missing triton.jpg")


if __name__ == "__main__":
    main()
