#!/usr/bin/env python3
"""Write Fog & Bridge PNG icons for the Chrome extension (no third-party deps)."""
from __future__ import annotations

import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "icons"


def chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_png(path: Path, size: int, pixel) -> None:
    raw = bytearray()
    for y in range(size):
        raw.append(0)
        for x in range(size):
            raw.extend(pixel(x, y, size))
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    path.write_bytes(png)


def lerp(a: int, b: int, t: float) -> int:
    return int(a + (b - a) * t)


def pixel(x: int, y: int, size: int) -> tuple[int, int, int, int]:
    # Rounded square, bridge orange, cream bridge mark.
    m = size * 0.08
    r = size * 0.22
    px, py = x + 0.5, y + 0.5
    inside = True
    if px < m + r and py < m + r:
        inside = (px - (m + r)) ** 2 + (py - (m + r)) ** 2 <= r * r
    elif px > size - m - r and py < m + r:
        inside = (px - (size - m - r)) ** 2 + (py - (m + r)) ** 2 <= r * r
    elif px < m + r and py > size - m - r:
        inside = (px - (m + r)) ** 2 + (py - (size - m - r)) ** 2 <= r * r
    elif px > size - m - r and py > size - m - r:
        inside = (px - (size - m - r)) ** 2 + (py - (size - m - r)) ** 2 <= r * r
    elif px < m or py < m or px > size - m or py > size - m:
        inside = False
    if not inside:
        return (0, 0, 0, 0)

    # Bridge orange fill with a slightly darker bottom edge.
    t = y / max(size - 1, 1)
    bg = (lerp(200, 165, t), lerp(64, 51, t), lerp(26, 15, t), 255)

    nx, ny = x / size, y / size
    # Deck
    deck = 0.70 <= ny <= 0.78 and 0.16 <= nx <= 0.84
    # Towers
    left_tower = 0.30 <= nx <= 0.36 and 0.46 <= ny <= 0.78
    right_tower = 0.64 <= nx <= 0.70 and 0.46 <= ny <= 0.78
    # Arch
    cx, cy, rad = 0.50, 0.62, 0.30
    dist = ((nx - cx) ** 2 + (ny - cy) ** 2) ** 0.5
    arch = abs(dist - rad) < 0.045 and ny < 0.64 and 0.18 <= nx <= 0.82
    if deck or left_tower or right_tower or arch:
        return (244, 241, 234, 255)
    return bg


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for size in (16, 48, 128):
        write_png(OUT / f"icon{size}.png", size, pixel)


if __name__ == "__main__":
    main()
