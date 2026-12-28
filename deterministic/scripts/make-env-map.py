#!/usr/bin/env python3
"""Generate an original equirectangular sky environment map (PNG) for selm-render.

No third-party HDRI is used: the image is synthesized from analytic sky gradients,
a soft sun glow and value-noise clouds. Equirect convention: +Z up, u=0.5 at +X,
v=0 at zenith, v=1 at nadir.
"""
import math
import sys
import numpy as np
from PIL import Image

W = int(sys.argv[2]) if len(sys.argv) > 2 else 1024
H = W // 2
out = sys.argv[1] if len(sys.argv) > 1 else "env-sky.png"
rng = np.random.default_rng(7)

# value-noise lattice
def noise_grid(n):
    return rng.random((n, n))

def sample_noise(grid, u, v):
    n = grid.shape[0]
    x = u * n
    y = v * n
    x0 = np.floor(x).astype(int) % n
    y0 = np.floor(y).astype(int) % n
    x1 = (x0 + 1) % n
    y1 = (y0 + 1) % n
    tx = x - np.floor(x)
    ty = y - np.floor(y)
    tx = tx * tx * (3 - 2 * tx)
    ty = ty * ty * (3 - 2 * ty)
    a = grid[y0, x0] * (1 - tx) + grid[y0, x1] * tx
    b = grid[y1, x0] * (1 - tx) + grid[y1, x1] * tx
    return a * (1 - ty) + b * ty

g1 = noise_grid(8)
g2 = noise_grid(16)
g3 = noise_grid(32)

u = (np.arange(W) + 0.5) / W
v = (np.arange(H) + 0.5) / H
uu, vv = np.meshgrid(u, v)
phi = 2 * math.pi * (uu - 0.5)
theta = math.pi * vv
dx = np.sin(theta) * np.cos(phi)
dy = np.sin(theta) * np.sin(phi)
dz = np.cos(theta)

# sky gradient: warm horizon -> deep blue zenith, darker ground below horizon
t = np.clip(dz, 0, 1) ** 0.55
zenith = np.array([0.10, 0.20, 0.48])
horizon = np.array([0.95, 0.62, 0.38])
sky = horizon[None, None, :] * (1 - t[..., None]) + zenith[None, None, :] * t[..., None]
ground = np.array([0.10, 0.09, 0.07])
below = np.clip(-dz, 0, 1) ** 0.4
sky = np.where(dz[..., None] >= 0, sky, horizon[None, None, :] * (1 - below[..., None]) + ground[None, None, :] * below[..., None])

# soft sun glow near azimuth 250 deg, altitude 12 deg (sunset)
sun_az = math.radians(250.0)
sun_alt = math.radians(12.0)
sx = math.cos(sun_alt) * math.sin(sun_az)
sy = math.cos(sun_alt) * math.cos(sun_az)
sz = math.sin(sun_alt)
cosang = np.clip(dx * sx + dy * sy + dz * sz, -1, 1)
ang = np.arccos(cosang)
glow = np.exp(-(ang / 0.35) ** 2) * 1.4 + np.exp(-(ang / 0.10) ** 2) * 2.2
sun_col = np.array([1.0, 0.62, 0.30])
sky = sky + glow[..., None] * sun_col[None, None, :]

# clouds: band above horizon, fbm noise
band = np.clip((dz - 0.02) / 0.35, 0, 1) * np.clip((0.95 - dz) / 0.3, 0, 1)
n = 0.55 * sample_noise(g1, uu, vv) + 0.30 * sample_noise(g2, uu, vv) + 0.15 * sample_noise(g3, uu, vv)
cloud = np.clip((n - 0.52) * 3.2, 0, 1) * band
cloud_col = np.array([1.0, 0.72, 0.55])
sky = sky * (1 - 0.55 * cloud[..., None]) + cloud_col[None, None, :] * (0.55 * cloud[..., None])

# encode sRGB
srgb = np.clip(sky, 0, 1) ** (1 / 2.2)
img = (srgb * 255.0 + 0.5).astype(np.uint8)
Image.fromarray(img, "RGB").save(out)
print(f"wrote {out} ({W}x{H})")
