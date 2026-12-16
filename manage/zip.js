/**
 * Zero-dependency Pure-JS Browser ZIP Reader & Writer (CRC-32 + STORE/DEFLATE).
 * Works 100% offline with zero external CDN scripts.
 */
(function (global) {
  const crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    crcTable[i] = c >>> 0;
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function encodeUtf8(str) {
    return new TextEncoder().encode(str);
  }

  function decodeUtf8(bytes) {
    return new TextDecoder().decode(bytes);
  }

  const MAX_ZIP_ENTRIES = 5000;
  const MAX_ENTRY_UNCOMPRESSED_BYTES = 20 * 1024 * 1024;
  const MAX_TOTAL_UNCOMPRESSED_BYTES = 50 * 1024 * 1024;

  async function inflateRaw(bytes, maxBytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Browser does not support DecompressionStream("deflate-raw").');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    const writePromise = writer.write(bytes).then(() => writer.close());
    const reader = ds.readable.getReader();
    const chunks = [];
    let totalBytes = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
        totalBytes += chunk.byteLength;
        if (typeof maxBytes === 'number' && totalBytes > maxBytes) {
          await reader.cancel().catch(() => {});
          await writer.abort().catch(() => {});
          throw new Error(
            `ZIP entry exceeds maximum decompressed size (${maxBytes} bytes).`
          );
        }
        chunks.push(chunk);
      }
      await writePromise;
    } catch (err) {
      await reader.cancel().catch(() => {});
      await writePromise.catch(() => {});
      throw err;
    }

    const out = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return out;
  }

  async function readZip(arrayBuffer) {
    const view = new DataView(arrayBuffer);
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.length < 22) {
      throw new Error('Invalid ZIP archive: file too small.');
    }

    let eocdOffset = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) {
      throw new Error('Invalid ZIP archive: EOCD signature not found.');
    }

    const totalEntries = view.getUint16(eocdOffset + 10, true);
    const cdSize = view.getUint32(eocdOffset + 12, true);
    let cdOffset = view.getUint32(eocdOffset + 16, true);
    if (totalEntries > MAX_ZIP_ENTRIES) {
      throw new Error(
        `ZIP archive exceeds maximum entry count (${MAX_ZIP_ENTRIES}).`
      );
    }
    if (cdOffset > eocdOffset || cdSize > eocdOffset - cdOffset) {
      throw new Error('Invalid ZIP archive: central directory out of bounds.');
    }

    const files = new Map();
    let totalUncompressedBytes = 0;

    for (let i = 0; i < totalEntries; i++) {
      if (cdOffset + 46 > eocdOffset) {
        throw new Error('Invalid ZIP archive: truncated central directory header.');
      }
      if (view.getUint32(cdOffset, true) !== 0x02014b50) {
        throw new Error('Invalid ZIP central directory header.');
      }
      const method = view.getUint16(cdOffset + 10, true);
      const expectedCrc = view.getUint32(cdOffset + 16, true);
      const compSize = view.getUint32(cdOffset + 20, true);
      const declaredUncompSize = view.getUint32(cdOffset + 24, true);
      const nameLen = view.getUint16(cdOffset + 28, true);
      const extraLen = view.getUint16(cdOffset + 30, true);
      const commentLen = view.getUint16(cdOffset + 32, true);
      const localOffset = view.getUint32(cdOffset + 42, true);
      const nextCdOffset = cdOffset + 46 + nameLen + extraLen + commentLen;
      if (nextCdOffset > eocdOffset) {
        throw new Error('Invalid ZIP archive: central directory entry out of bounds.');
      }
      const name = decodeUtf8(bytes.slice(cdOffset + 46, cdOffset + 46 + nameLen));
      cdOffset = nextCdOffset;

      if (name.endsWith('/')) continue;

      if (localOffset + 30 > bytes.length) {
        throw new Error(`Invalid ZIP archive: local file header out of bounds for ${name}.`);
      }
      if (view.getUint32(localOffset, true) !== 0x04034b50) {
        throw new Error(`Invalid ZIP local file header signature for ${name}.`);
      }
      const lfhNameLen = view.getUint16(localOffset + 26, true);
      const lfhExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lfhNameLen + lfhExtraLen;
      if (dataStart > bytes.length || compSize > bytes.length - dataStart) {
        throw new Error(`Invalid ZIP archive: entry data out of bounds for ${name}.`);
      }

      if (declaredUncompSize > MAX_ENTRY_UNCOMPRESSED_BYTES) {
        throw new Error(
          `ZIP entry "${name}" exceeds maximum size (${MAX_ENTRY_UNCOMPRESSED_BYTES} bytes).`
        );
      }
      if (totalUncompressedBytes + declaredUncompSize > MAX_TOTAL_UNCOMPRESSED_BYTES) {
        throw new Error(
          `ZIP archive exceeds maximum total uncompressed size (${MAX_TOTAL_UNCOMPRESSED_BYTES} bytes).`
        );
      }

      const remainingBudget = Math.min(
        MAX_ENTRY_UNCOMPRESSED_BYTES,
        MAX_TOTAL_UNCOMPRESSED_BYTES - totalUncompressedBytes
      );
      const rawSlice = bytes.slice(dataStart, dataStart + compSize);
      let extracted;

      if (method === 0) {
        if (rawSlice.length > remainingBudget) {
          throw new Error(
            `ZIP entry "${name}" exceeds maximum uncompressed size limit.`
          );
        }
        extracted = rawSlice;
      } else if (method === 8) {
        extracted = await inflateRaw(rawSlice, remainingBudget);
      } else {
        throw new Error(`Unsupported ZIP compression method ${method} for ${name}`);
      }

      totalUncompressedBytes += extracted.length;
      if (totalUncompressedBytes > MAX_TOTAL_UNCOMPRESSED_BYTES) {
        throw new Error(
          `ZIP archive exceeds maximum total uncompressed size (${MAX_TOTAL_UNCOMPRESSED_BYTES} bytes).`
        );
      }

      const actualCrc = crc32(extracted);
      if (actualCrc !== expectedCrc) {
        throw new Error(`ZIP CRC-32 mismatch for "${name}" (corrupted archive).`);
      }

      files.set(name, extracted);
    }

    return files;
  }

  function writeZip(fileEntries) {
    if (fileEntries.length > 0xffff) {
      throw new Error(
        `ZIP archive exceeds ZIP32 maximum entry count (65535).`
      );
    }
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const [rawName, data] of fileEntries) {
      const nameBytes = encodeUtf8(rawName);
      const contentBytes =
        data instanceof Uint8Array ? data : encodeUtf8(String(data));
      if (contentBytes.length >= 0xffffffff) {
        throw new Error(
          `ZIP entry "${rawName}" exceeds ZIP32 maximum entry size.`
        );
      }
      if (offset + 30 + nameBytes.length + contentBytes.length >= 0xffffffff) {
        throw new Error(
          `ZIP archive exceeds ZIP32 maximum 4 GiB offset limit.`
        );
      }
      const crc = crc32(contentBytes);

      const lfh = new Uint8Array(30 + nameBytes.length);
      const lfhView = new DataView(lfh.buffer);
      lfhView.setUint32(0, 0x04034b50, true);
      lfhView.setUint16(4, 20, true);
      lfhView.setUint16(6, 0x0800, true);
      lfhView.setUint16(8, 0, true); // STORE
      lfhView.setUint32(14, crc, true);
      lfhView.setUint32(18, contentBytes.length, true);
      lfhView.setUint32(22, contentBytes.length, true);
      lfhView.setUint16(26, nameBytes.length, true);
      lfh.set(nameBytes, 30);

      localParts.push(lfh, contentBytes);

      const cdh = new Uint8Array(46 + nameBytes.length);
      const cdhView = new DataView(cdh.buffer);
      cdhView.setUint32(0, 0x02014b50, true);
      cdhView.setUint16(4, 20, true);
      cdhView.setUint16(6, 20, true);
      cdhView.setUint16(8, 0x0800, true);
      cdhView.setUint16(10, 0, true);
      cdhView.setUint32(16, crc, true);
      cdhView.setUint32(20, contentBytes.length, true);
      cdhView.setUint32(24, contentBytes.length, true);
      cdhView.setUint16(28, nameBytes.length, true);
      cdhView.setUint32(42, offset, true);
      cdh.set(nameBytes, 46);

      centralParts.push(cdh);
      offset += lfh.length + contentBytes.length;
    }

    let centralSize = 0;
    for (const c of centralParts) centralSize += c.length;
    if (centralSize >= 0xffffffff || offset + centralSize >= 0xffffffff) {
      throw new Error(
        `ZIP archive exceeds ZIP32 central directory 4 GiB limit.`
      );
    }

    const eocd = new Uint8Array(22);
    const eocdView = new DataView(eocd.buffer);
    eocdView.setUint32(0, 0x06054b50, true);
    eocdView.setUint16(8, centralParts.length, true);
    eocdView.setUint16(10, centralParts.length, true);
    eocdView.setUint32(12, centralSize, true);
    eocdView.setUint32(16, offset, true);

    return new Blob([...localParts, ...centralParts, eocd], {
      type: 'application/zip',
    });
  }

  global.PageManagerZip = { readZip, writeZip, encodeUtf8, decodeUtf8 };
})(window);
