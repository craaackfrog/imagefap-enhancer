// ===================== [ZIP DOWNLOADS] =====================
// A gallery is collected photo by photo and saved as one zip at the end.
// The photos wait in the browser's cache, so a refresh or another page does not lose them.

const ZIP_CACHE_PREFIX = 'ife-zip-';
const ZIP_CACHE_DAYS = 2;
// Stays well under the 4 GB limit of the plain zip format. A larger gallery is saved in parts.
const ZIP_MAX_BYTES = 2e9;

function shouldZip(batch) {
  return pfDownloadZip && (batch.targets?.length || batch.count) !== 1;
}

function getZipPath(download, part) {
  var name = download.folderMode ? download.destination : cleanFilesystemName(download.title, 'Gallery');
  return name + (download.retryOf ? ' - retry' : '') + (part > 1 ? ' (' + part + ')' : '') + '.zip';
}

function getDownloadPlace(download) {
  return download.zip ? getZipPath(download) : download.destination;
}

function getZipCacheUrl(key) {
  return 'https://www.imagefap.com/ife-zip/' + encodeURIComponent(key);
}

async function keepZipFile(batch, key, blob) {
  batch.files.set(key, blob);
  try {
    await (await caches.open(batch.zipCache)).put(getZipCacheUrl(key), new Response(blob));
  } catch (error) {
    console.warn('ImageFap could not keep the photo for a refresh:', error);
  }
}

// Reads back what an earlier page collected. A photo that is gone is downloaded again.
async function restoreZipFiles(batch) {
  batch.files ||= new Map();
  batch.zipCache ||= ZIP_CACHE_PREFIX + Date.now() + '-' + crypto.randomUUID();
  for (var [key, result] of Array.from(batch.results)) {
    if (result.state === 'failed' || batch.files.has(key)) continue;
    var kept = null;
    try {
      kept = await (await caches.open(batch.zipCache)).match(getZipCacheUrl(key));
    } catch (error) {
      console.warn('ImageFap could not read a kept photo:', error);
    }
    if (kept) batch.files.set(key, await kept.blob());
    else batch.results.delete(key);
  }
}

function dropZipFiles(batch) {
  batch.files = null;
  if (batch.zipCache) window.caches?.delete(batch.zipCache).catch(function () { /* The sweep takes it later. */ });
}

// A closed tab leaves its photos behind.
async function sweepZipCaches() {
  try {
    for (var name of await caches.keys()) {
      var isOld = Date.now() - Number(name.slice(ZIP_CACHE_PREFIX.length).split('-')[0]) > ZIP_CACHE_DAYS * 864e5;
      if (name.startsWith(ZIP_CACHE_PREFIX) && isOld && !pendingDownloadBatches.some(function (batch) { return batch.zipCache === name; })) await caches.delete(name);
    }
  } catch (error) { /* Without a cache there is nothing to sweep. */ }
}

async function collectZipFile(batch, key, url, signal, reportFailure) {
  var blob = await fetchImageBlob(url, signal, reportFailure);
  if (!blob || signal?.aborted) return false;
  if (/^text\//.test(blob.type)) {
    reportFailure?.('The image server sent a page instead of the photo.');
    return false;
  }
  await keepZipFile(batch, key, blob);
  return true;
}

async function saveGalleryZip(batch) {
  var parts = [[]];
  var bytes = 0;
  batch.targets.forEach(function (target) {
    var blob = batch.files.get(target.key);
    if (!blob) return;
    if (bytes && bytes + blob.size > ZIP_MAX_BYTES) {
      parts.push([]);
      bytes = 0;
    }
    bytes += blob.size;
    parts.at(-1).push({ name: batch.results.get(target.key).filename.split('/').pop(), blob: blob });
  });
  for (var i = 0; i < parts.length; i++) {
    var zip = await buildZip(parts[i]);
    var path = getZipPath(batch, i + 1);
    // Only the download manager can save into a folder. Without it, the zip goes straight to Downloads.
    if (!path.includes('/') || !await downloadWithManager(zip, path)) downloadBlob(zip, path.split('/').pop());
  }
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, function (_, n) {
  for (var bit = 0; bit < 8; bit++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1;
  return n;
});

function getCrc32(bytes) {
  var crc = -1;
  for (var i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
  return (crc ^ -1) >>> 0;
}

function packZipRecord(fields) {
  var view = new DataView(new ArrayBuffer(fields.reduce(function (sum, field) { return sum + field[0]; }, 0)));
  var at = 0;
  fields.forEach(function ([size, value]) {
    if (size === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += size;
  });
  return view.buffer;
}

// Photos are compressed already, so the zip only stores them.
async function buildZip(files) {
  var now = new Date();
  var time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1;
  var date = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
  var body = [];
  var directory = [];
  var offset = 0;
  var directorySize = 0;
  for (var file of files) {
    var name = new TextEncoder().encode(file.name);
    var size = file.blob.size;
    var crc = getCrc32(new Uint8Array(await file.blob.arrayBuffer()));
    // Version, UTF-8 names, no compression, time, date, checksum, both sizes, name length, no extra field.
    var shared = [[2, 20], [2, 0x0800], [2, 0], [2, time], [2, date], [4, crc], [4, size], [4, size], [2, name.length], [2, 0]];
    body.push(packZipRecord([[4, 0x04034b50]].concat(shared)), name, file.blob);
    directory.push(packZipRecord([[4, 0x02014b50], [2, 20]].concat(shared, [[2, 0], [2, 0], [2, 0], [4, 0], [4, offset]])), name);
    offset += 30 + name.length + size;
    directorySize += 46 + name.length;
  }
  var end = packZipRecord([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, directorySize], [4, offset], [2, 0]]);
  return new Blob(body.concat(directory, end), { type: 'application/zip' });
}
