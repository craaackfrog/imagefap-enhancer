// ===================== [FOLDER OF PHOTOS IN THE VIEWER] =====================
// The photos of a favorites folder come from many galleries. The viewer shows the folder as one album.
// The folder has only thumbnails, so the original and the gallery of a photo come from its own page.

function createFolderItem(tile, album) {
  var thumb = getImgSrc(tile.querySelector('img'));
  return { src: thumb, thumb: thumb, photoId: tile.dataset.photoId, href: tile.href, isPreview: true, downloadAlbum: album };
}

function openFolderAlbum(photoId) {
  var page = document.querySelector('.ife-folders-page');
  var title = page.querySelector('.ife-page-head h1').textContent;
  resetGalleryLaunch();
  activeFetchContext = null;
  currentGalleryTitle = title;
  currentGalleryPageUrl = location.href;
  selectedGridIndices.clear();
  lastSelect10Index = 0;
  folderAlbum = { title: title, owner: page.dataset.owner, fromFavorites: 'favorites' in page.dataset };
  var items = Array.from(page.querySelectorAll('.ife-photo'), function (tile) { return createFolderItem(tile, folderAlbum); });
  isGalleryShown = true;
  isCurrentGalleryFullyLoaded = !folderList?.hasMore();
  showGallery(items, Math.max(0, items.findIndex(function (item) { return item.photoId === photoId; })));
}

// The page also loads more photos by itself, while the viewer is open.
function addToFolderAlbum(tiles) {
  if (!folderAlbum) return;
  updateActiveGalleryItems(currentLightboxItems.concat(tiles.map(function (tile) { return createFolderItem(tile, folderAlbum); })));
}

async function loadMoreFolderPhotos() {
  var album = folderAlbum;
  var isLoaded = await folderList.load();
  if (folderAlbum !== album) return false;
  isCurrentGalleryFullyLoaded = !folderList.hasMore();
  updateLightboxGalleryTotal();
  updateLightboxNavigationAvailability();
  if (!isLoaded) showToast('Could not load more photos of this folder.');
  return isLoaded;
}

async function loadWholeFolder() {
  if (folderList?.hasMore()) showToast('Loading the whole folder...');
  while (folderList?.hasMore()) {
    if (!await loadMoreFolderPhotos()) return false;
  }
  return true;
}

// Returns { original, frame, gallery }: the addresses of the full and the screen-size image, and { url, title }.
// `read` takes an address and resolves to its document.
// The strip of 24 photos on the page often has the original, but not always. With `isForSaving`, this then looks
// through the gallery, from the nearest part on.
async function readFolderPhoto(photoId, read, isForSaving) {
  var find = function (doc) {
    var item = doc && readGalleryPhotoBatch(doc).items.find(function (candidate) { return candidate.photoId === photoId; });
    return item && isFullSizeDownload(item.src) ? item.src : '';
  };
  var doc = await read('https://www.imagefap.com/photo/' + photoId + '/');
  if (!doc) return {};
  var link = Array.from(doc.querySelectorAll('a[href*="gallery.php?gid="]')).find(function (item) { return item.textContent.trim(); });
  var gallery = link ? { url: link.href, title: link.textContent.trim().replace(/\\(['"])/g, '$1') } : null;
  var original = find(doc);
  if (!original && isForSaving && gallery) {
    var strip = doc.querySelector('#_navi_cavi, ._navi_cavi');
    var index = Number(strip?.getAttribute('data-idx')) || 0;
    var offsets = Array.from({ length: Math.ceil((Number(strip?.getAttribute('data-total')) || 0) / 24) }, function (_, page) { return page * 24; });
    offsets.sort(function (a, b) { return Math.abs(a - index) - Math.abs(b - index); });
    var context = { photoId: photoId, galId: new URL(gallery.url).searchParams.get('gid') };
    for (var offset of offsets.slice(0, 12)) {
      original = find(await read(getNativeGalleryPhotoUrl(context, offset)));
      if (original) break;
    }
  }
  return { original: original, frame: doc.getElementById('mainPhoto')?.dataset.src || '', gallery: gallery };
}

async function loadFolderOriginal(item) {
  try {
    var photo = await readFolderPhoto(item.photoId, fetchPage, true);
    if (photo.original) item.src = photo.original;
  } catch (error) {
    console.warn('[Imagefap Enhancer] Could not read the original of a photo:', error);
  }
}

function loadFolderPhoto(item) {
  if (!item.isPreview) return Promise.resolve();
  item.loading = item.loading || readFolderPhoto(item.photoId, fetchPage).then(function (photo) {
    item.gallery = photo.gallery;
    if (!photo.original && !photo.frame) throw new Error('No image for photo ' + item.photoId);
    item.src = photo.original || photo.frame;
    item.isPreview = false;
  }).catch(function (error) {
    console.warn('[Imagefap Enhancer] Could not read a photo of the folder:', error);
  }).then(function () { item.loading = null; });
  return item.loading;
}

// Loads the original of the current photo, and then of the next two.
async function showFolderPhoto(index) {
  var request = lightboxSlideRequestId;
  var isCurrent = function () { return folderAlbum && request === lightboxSlideRequestId; };
  if (index + 8 >= currentLightboxItems.length && folderList?.hasMore()) loadMoreFolderPhotos();
  // Going through the photos fast asks only for the one you stop at.
  await delay(150);
  if (!isCurrent()) return;
  var item = currentLightboxItems[currentLightboxIndex];
  await loadFolderPhoto(item);
  if (!isCurrent()) return;
  if (item.isPreview) showToast('Could not load the full-size photo.');
  // It can also have arrived after the slide was drawn, while the photo before it was open.
  else if (!lightboxFullImageLoading && document.getElementById('pf-lightbox-img').getAttribute('src') !== item.src) {
    upgradeLightboxToFullImage(document.getElementById('pf-lightbox-img'), item.src);
  }
  renderViewerInfo();
  for (var next of currentLightboxItems.slice(currentLightboxIndex + 1, currentLightboxIndex + 3)) {
    await loadFolderPhoto(next);
    if (!isCurrent()) return;
  }
  queuePreloadImages(currentLightboxItems, currentLightboxIndex + 1, 2);
}

async function openPhotoGallery() {
  var item = currentLightboxItems[currentLightboxIndex];
  if (!folderAlbum || !item) return;
  if (!item.gallery) await loadFolderPhoto(item);
  if (item.gallery) goTo(item.gallery.url);
  else showToast('Could not find the gallery of this photo.');
}
