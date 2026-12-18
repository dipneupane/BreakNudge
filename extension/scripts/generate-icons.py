#!/usr/bin/env python3
"""
Generate BreakNudge's placeholder icons (16/32/48/128 px PNGs) with no third-party
dependencies — just the standard library (zlib + struct).

The mark is a rounded indigo square with a white ring (an eye / focus target,
nodding to the 20-20-20 rule). Replace with a designed icon before shipping.

Usage:  python scripts/generate-icons.py
"""

import os
import struct
import zlib

BRAND = (79, 70, 229)      # #4f46e5
WHITE = (255, 255, 255)
SIZES = (16, 32, 48, 128)
SUPERSAMPLE = 4            # anti-aliasing quality

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "icons")


def inside_rounded_rect(x, y, n, radius):
    """True if point (x, y) is within an n x n rounded square with corner `radius`."""
    if x < 0 or y < 0 or x > n or y > n:
        return False
    cx = min(max(x, radius), n - radius)
    cy = min(max(y, radius), n - radius)
    dx, dy = x - cx, y - cy
    return dx * dx + dy * dy <= radius * radius


def sample(x, y, n):
    """Return (r, g, b, a) for a continuous point inside the n x n icon."""
    radius = n * 0.22
    if not inside_rounded_rect(x, y, n, radius):
        return (0, 0, 0, 0)

    # White annulus (eye / target) centered in the tile.
    cx, cy = n / 2, n / 2
    dist = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
    ring_outer = n * 0.34
    ring_inner = n * 0.16
    if ring_inner < dist <= ring_outer:
        return (*WHITE, 255)
    return (*BRAND, 255)


def render(n):
    """Render an n x n RGBA image (as a flat bytearray) with supersampled edges."""
    pixels = bytearray(n * n * 4)
    step = 1.0 / SUPERSAMPLE
    samples = SUPERSAMPLE * SUPERSAMPLE
    for py in range(n):
        for px in range(n):
            r = g = b = a = 0
            for sy in range(SUPERSAMPLE):
                for sx in range(SUPERSAMPLE):
                    sr, sg, sb, sa = sample(
                        px + (sx + 0.5) * step, py + (sy + 0.5) * step, n
                    )
                    # premultiply so transparent edges don't fringe dark
                    r += sr * sa
                    g += sg * sa
                    b += sb * sa
                    a += sa
            i = (py * n + px) * 4
            if a == 0:
                pixels[i : i + 4] = b"\x00\x00\x00\x00"
            else:
                pixels[i] = r // a
                pixels[i + 1] = g // a
                pixels[i + 2] = b // a
                pixels[i + 3] = a // samples
    return pixels


def write_png(path, n, pixels):
    """Encode a flat RGBA bytearray as a PNG file."""
    def chunk(tag, data):
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    raw = bytearray()
    for y in range(n):
        raw.append(0)  # filter type 0 (None)
        raw.extend(pixels[y * n * 4 : (y + 1) * n * 4])

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", n, n, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for n in SIZES:
        path = os.path.join(OUT_DIR, f"icon-{n}.png")
        write_png(path, n, render(n))
        print(f"wrote {os.path.normpath(path)}")


if __name__ == "__main__":
    main()
