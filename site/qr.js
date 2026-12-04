/**
 * Hafif, sıfır bağımlılıklı ISO/IEC 18004 QR Kod Üreteci (Byte Mode, ECC Level M)
 * Versiyon 1-10 arası (213 UTF-8 bayta kadar URL destekler) SVG çıktısı üretir.
 */
(function (global) {
  "use strict";

  // Level M için versiyon 1..10 parametreleri:
  // [toplamCodeword, ecPerBlock, group1Blocks, group1Data, group2Blocks, group2Data]
  const VERSION_INFO_M = [
    null,
    [26, 10, 1, 16, 0, 0],     // v1 (max 14 byte)
    [44, 16, 1, 28, 0, 0],     // v2 (max 26 byte)
    [70, 26, 1, 44, 0, 0],     // v3 (max 42 byte)
    [100, 18, 2, 32, 0, 0],    // v4 (max 62 byte)
    [134, 24, 2, 43, 0, 0],    // v5 (max 84 byte)
    [172, 16, 4, 27, 0, 0],    // v6 (max 106 byte)
    [196, 18, 4, 31, 0, 0],    // v7 (max 122 byte)
    [242, 22, 2, 38, 2, 39],   // v8 (max 152 byte)
    [292, 22, 3, 36, 2, 37],   // v9 (max 180 byte)
    [346, 26, 4, 43, 1, 44],   // v10 (max 213 byte)
  ];

  // Versiyon 1..10 alignment pattern merkez koordinatları
  const ALIGNMENT_POS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
  ];

  // Versiyon 7..10 için 18-bit BCH versiyon bilgisi
  const VERSION_BITS = {
    7: 0x07c94,
    8: 0x085bc,
    9: 0x09a99,
    10: 0x0a4d3,
  };

  // Level M (00) + mask 0..7 için önceden hesaplanmış 15-bit format bilgisi (0x5412 maskeli)
  const FORMAT_BITS_M = [
    0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
  ];

  // GF(256) log ve exp tabloları (polinom 0x11d)
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGalois() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeRemainder(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const rem = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      for (let j = 0; j < ecCount - 1; j++) {
        rem[j] = rem[j + 1];
      }
      rem[ecCount - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecCount; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") {
      return Array.from(new TextEncoder().encode(str));
    }
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      if (code < 0x80) bytes.push(code);
      else if (code < 0x800) {
        bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      } else {
        bytes.push(
          0xe0 | (code >> 12),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f)
        );
      }
    }
    return bytes;
  }

  function selectVersion(byteLen) {
    for (let v = 1; v <= 10; v++) {
      const info = VERSION_INFO_M[v];
      const dataCap = info[2] * info[3] + info[4] * info[5];
      const headerBits = v <= 9 ? 4 + 8 : 4 + 16; // Byte mode indicator + char count
      const totalBits = headerBits + byteLen * 8;
      if (totalBits <= dataCap * 8) return v;
    }
    throw new Error("QR verisi çok uzun (maks 213 bayt).");
  }

  function encodeDataCodewords(bytes, version) {
    const info = VERSION_INFO_M[version];
    const dataCap = info[2] * info[3] + info[4] * info[5];
    const bits = [];

    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >>> i) & 1);
      }
    }

    // Byte mode = 0100
    pushBits(0b0100, 4);
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) {
      pushBits(bytes[i], 8);
    }

    // Terminator (en fazla 4 sıfır)
    const maxBits = dataCap * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    pushBits(0, termLen);

    // Bayt hizalama
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      codewords.push(b);
    }

    // Pad bytes (0xEC, 0x11)
    let padToggle = true;
    while (codewords.length < dataCap) {
      codewords.push(padToggle ? 0xec : 0x11);
      padToggle = !padToggle;
    }

    return codewords;
  }

  function interleaveBlocks(dataCodewords, version) {
    const [, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] = VERSION_INFO_M[version];
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (let i = 0; i < g1Blocks; i++) {
      const slice = dataCodewords.slice(offset, offset + g1Data);
      offset += g1Data;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeRemainder(slice, ecPerBlock));
    }
    for (let i = 0; i < g2Blocks; i++) {
      const slice = dataCodewords.slice(offset, offset + g2Data);
      offset += g2Data;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeRemainder(slice, ecPerBlock));
    }

    const result = [];
    const maxDataLen = Math.max(g1Data, g2Data);
    for (let col = 0; col < maxDataLen; col++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (col < dataBlocks[b].length) result.push(dataBlocks[b][col]);
      }
    }
    for (let col = 0; col < ecPerBlock; col++) {
      for (let b = 0; b < ecBlocks.length; b++) {
        result.push(ecBlocks[b][col]);
      }
    }
    return result;
  }

  function createMatrix(size) {
    return Array.from({ length: size }, () => new Int8Array(size));
  }

  function placeFinder(modules, isFunc, r0, c0) {
    const size = modules.length;
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inside =
          (dr >= 0 && dr <= 6 && (dc === 0 || dc === 6)) ||
          (dc >= 0 && dc <= 6 && (dr === 0 || dr === 6)) ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4);
        modules[r][c] = inside ? 1 : 0;
        isFunc[r][c] = 1;
      }
    }
  }

  function placeAlignment(modules, isFunc, cr, cc) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dist = Math.max(Math.abs(dr), Math.abs(dc));
        modules[cr + dr][cc + dc] = dist !== 1 ? 1 : 0;
        isFunc[cr + dr][cc + dc] = 1;
      }
    }
  }

  function placeFunctionPatterns(modules, isFunc, version) {
    const size = modules.length;

    // 3 Finder pattern
    placeFinder(modules, isFunc, 0, 0);
    placeFinder(modules, isFunc, 0, size - 7);
    placeFinder(modules, isFunc, size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      const bit = i % 2 === 0 ? 1 : 0;
      modules[6][i] = bit;
      isFunc[6][i] = 1;
      modules[i][6] = bit;
      isFunc[i][6] = 1;
    }

    // Alignment patterns
    const pos = ALIGNMENT_POS[version];
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        const isCorner =
          (i === 0 && j === 0) ||
          (i === 0 && j === pos.length - 1) ||
          (i === pos.length - 1 && j === 0);
        if (!isCorner) {
          placeAlignment(modules, isFunc, pos[i], pos[j]);
        }
      }
    }

    // Dark module + format info reserve
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        isFunc[8][i] = 1;
        isFunc[i][8] = 1;
      }
    }
    for (let i = size - 8; i < size; i++) {
      isFunc[8][i] = 1;
      isFunc[i][8] = 1;
    }
    modules[size - 8][8] = 1;
    isFunc[size - 8][8] = 1;

    // Version info (v >= 7)
    if (version >= 7) {
      const vbits = VERSION_BITS[version];
      for (let i = 0; i < 18; i++) {
        const bit = (vbits >>> i) & 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        modules[a][b] = bit;
        isFunc[a][b] = 1;
        modules[b][a] = bit;
        isFunc[b][a] = 1;
      }
    }
  }

  function placeDataBits(modules, isFunc, codewords) {
    const size = modules.length;
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let upward = true;

    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = right - dx;
          if (!isFunc[r][c]) {
            let bit = 0;
            if (bitIdx < totalBits) {
              bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            modules[r][c] = bit;
          }
        }
      }
      upward = !upward;
    }
  }

  function applyMask(base, isFunc, mask) {
    const size = base.length;
    const out = createMatrix(size);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let bit = base[r][c];
        if (!isFunc[r][c]) {
          let invert = false;
          switch (mask) {
            case 0: invert = (r + c) % 2 === 0; break;
            case 1: invert = r % 2 === 0; break;
            case 2: invert = c % 3 === 0; break;
            case 3: invert = (r + c) % 3 === 0; break;
            case 4: invert = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
            case 5: invert = ((r * c) % 2) + ((r * c) % 3) === 0; break;
            case 6: invert = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0; break;
            case 7: invert = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0; break;
          }
          if (invert) bit ^= 1;
        }
        out[r][c] = bit;
      }
    }
    return out;
  }

  function writeFormatBits(modules, mask) {
    const size = modules.length;
    const bits = FORMAT_BITS_M[mask];

    // Sol üst dikey + sol alt dikey
    for (let i = 0; i <= 5; i++) modules[i][8] = (bits >>> i) & 1;
    modules[7][8] = (bits >>> 6) & 1;
    modules[8][8] = (bits >>> 7) & 1;
    modules[8][7] = (bits >>> 8) & 1;
    for (let i = 9; i < 15; i++) modules[8][14 - i] = (bits >>> i) & 1;

    // Sağ üst yatay + sol alt dikey kopya
    for (let i = 0; i < 8; i++) modules[8][size - 1 - i] = (bits >>> i) & 1;
    for (let i = 8; i < 15; i++) modules[size - 15 + i][8] = (bits >>> i) & 1;
  }

  function calcPenalty(modules) {
    const size = modules.length;
    let penalty = 0;

    // Kural 1: 5+ ardışık aynı renk modül
    for (let r = 0; r < size; r++) {
      let runColor = modules[r][0];
      let runLen = 1;
      for (let c = 1; c < size; c++) {
        if (modules[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }
    for (let c = 0; c < size; c++) {
      let runColor = modules[0][c];
      let runLen = 1;
      for (let r = 1; r < size; r++) {
        if (modules[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }

    // Kural 2: 2x2 aynı renk bloklar
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = modules[r][c];
        if (
          v === modules[r][c + 1] &&
          v === modules[r + 1][c] &&
          v === modules[r + 1][c + 1]
        ) {
          penalty += 3;
        }
      }
    }

    // Kural 4: Koyu modül oranı dengesi
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) dark += modules[r][c];
    }
    const ratio = (dark * 100) / (size * size);
    penalty += Math.floor(Math.abs(ratio - 50) / 5) * 10;

    return penalty;
  }

  function generateMatrix(text) {
    const bytes = toUtf8Bytes(String(text));
    const version = selectVersion(bytes.length);
    const size = version * 4 + 17;
    const dataCw = encodeDataCodewords(bytes, version);
    const fullCw = interleaveBlocks(dataCw, version);

    const base = createMatrix(size);
    const isFunc = createMatrix(size);
    placeFunctionPatterns(base, isFunc, version);
    placeDataBits(base, isFunc, fullCw);

    let bestMatrix = null;
    let bestPenalty = Infinity;

    for (let mask = 0; mask < 8; mask++) {
      const candidate = applyMask(base, isFunc, mask);
      writeFormatBits(candidate, mask);
      const p = calcPenalty(candidate);
      if (p < bestPenalty) {
        bestPenalty = p;
        bestMatrix = candidate;
      }
    }

    return bestMatrix;
  }

  function toSvg(text, quietZone) {
    const matrix = generateMatrix(text);
    const size = matrix.length;
    const margin = typeof quietZone === "number" ? quietZone : 2;
    const total = size + margin * 2;
    const parts = [];

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c]) {
          parts.push(`M${c + margin},${r + margin}h1v1h-1z`);
        }
      }
    }

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" ` +
      `shape-rendering="crispEdges" role="img" aria-label="Doğrulama QR Kodu">` +
      `<rect width="${total}" height="${total}" fill="#ffffff"/>` +
      `<path d="${parts.join("")}" fill="#090c19"/>` +
      `</svg>`
    );
  }

  global.ESOGU_QR = { generateMatrix, toSvg };
})(typeof window !== "undefined" ? window : globalThis);
