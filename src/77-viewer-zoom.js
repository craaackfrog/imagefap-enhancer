// ===================== [ZOOM] =====================
// Wheel, pinch, double click and the + - 0 A keys zoom inside the photo's box. Drag moves the zoomed photo.
var currentZoomLevel = 1;
var lightboxZoomX = 0;
var lightboxZoomY = 0;
var clearLightboxPhotoGesture = function () {};

function setupViewerZoom(stage, photo) {
  var box = photo.parentElement;
  var pointers = new Map();
  var previous = null;
  var start = null;
  var webkitScale = null;
  var hasMoved = false;

  function readPinch() {
    if (pointers.size !== 2) return null;
    var [first, second] = pointers.values();
    return {
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2,
      distance: Math.hypot(first.x - second.x, first.y - second.y),
    };
  }

  box.addEventListener('pointerdown', function (event) {
    if (event.button !== 0 || !photo.naturalWidth) return;
    if (!pointers.size) {
      hasMoved = false;
      start = { x: event.clientX, y: event.clientY };
    } else {
      hasMoved = true;
      start = null;
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    previous = readPinch();
    box.setPointerCapture(event.pointerId);
  });
  box.addEventListener('pointermove', function (event) {
    var last = pointers.get(event.pointerId);
    if (!last) return;
    var point = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, point);
    var pinch = readPinch();
    if (previous?.distance && pinch?.distance) {
      setLightboxPhotoZoom(photo, currentZoomLevel * pinch.distance / previous.distance, pinch, previous);
    } else if (pointers.size === 1 && currentZoomLevel > 1) {
      setLightboxPhotoZoom(photo, currentZoomLevel, point, last);
    }
    previous = pinch;
    if (start && Math.hypot(point.x - start.x, point.y - start.y) > 6) hasMoved = true;
  });
  function finish(event) {
    if (!pointers.delete(event.pointerId)) return;
    previous = readPinch();
    if (event.type !== 'pointerup' || !start || event.pointerType !== 'touch' || currentZoomLevel > 1) return;
    var distance = event.clientX - start.x;
    if (Math.abs(distance) < 48 || Math.abs(distance) < Math.abs(event.clientY - start.y)) return;
    if (distance < 0) lightboxNext();
    else lightboxPrev();
  }
  box.addEventListener('pointerup', finish);
  box.addEventListener('pointercancel', finish);
  // A tap shows and hides the controls. A mouse does that by moving.
  box.addEventListener('click', function (event) {
    if (event.pointerType === 'touch' && !hasMoved) toggleHudVisibility();
  });
  box.addEventListener('dblclick', function (event) {
    setLightboxPhotoZoom(photo, currentZoomLevel > 1 ? 1 : 2.5, { x: event.clientX, y: event.clientY });
    box.classList.remove('is-moving');
  });

  stage.addEventListener('wheel', function (event) {
    if (!event.cancelable) return;
    event.preventDefault();
    if (!photo.naturalWidth || webkitScale !== null || pointers.size) return;
    var delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1);
    // A trackpad pinch arrives as Ctrl and wheel, in smaller steps.
    var step = event.ctrlKey ? 100 : 500;
    setLightboxPhotoZoom(photo, currentZoomLevel * Math.exp(-delta / step), { x: event.clientX, y: event.clientY });
  }, { passive: false });

  // Safari trackpads can send these events instead.
  stage.addEventListener('gesturestart', function (event) {
    event.preventDefault();
    if (!pointers.size) webkitScale = event.scale || 1;
  }, { passive: false });
  stage.addEventListener('gesturechange', function (event) {
    event.preventDefault();
    if (webkitScale === null || !(event.scale > 0)) return;
    setLightboxPhotoZoom(photo, currentZoomLevel * event.scale / webkitScale, { x: event.clientX, y: event.clientY });
    webkitScale = event.scale;
  }, { passive: false });
  stage.addEventListener('gestureend', function () { webkitScale = null; });

  clearLightboxPhotoGesture = function () {
    pointers.clear();
    previous = null;
    start = null;
    webkitScale = null;
  };
}

// The zoom at which one pixel of the photo is one pixel of the page.
function readOriginalZoom(photo) {
  return photo.naturalWidth / photo.offsetWidth || 1;
}

function setLightboxPhotoZoom(photo, level, point, previousPoint) {
  photo.parentElement.classList.toggle('is-moving', Boolean(point));
  var zoom = Math.min(Math.max(6, readOriginalZoom(photo)), Math.max(1, level));
  if (zoom <= 1) {
    lightboxZoomX = 0;
    lightboxZoomY = 0;
  } else if (point) {
    previousPoint = previousPoint || point;
    var stage = photo.parentElement.getBoundingClientRect();
    var factor = 1 - zoom / currentZoomLevel;
    lightboxZoomX += (previousPoint.x - stage.left - stage.width / 2 - lightboxZoomX) * factor + point.x - previousPoint.x;
    lightboxZoomY += (previousPoint.y - stage.top - stage.height / 2 - lightboxZoomY) * factor + point.y - previousPoint.y;
  }
  if (zoom > 1) {
    var maxX = Math.abs(photo.offsetWidth * zoom - photo.parentElement.clientWidth) / 2;
    var maxY = Math.abs(photo.offsetHeight * zoom - photo.parentElement.clientHeight) / 2;
    lightboxZoomX = Math.max(-maxX, Math.min(maxX, lightboxZoomX));
    lightboxZoomY = Math.max(-maxY, Math.min(maxY, lightboxZoomY));
  }
  currentZoomLevel = zoom;
  applyLightboxPhotoTransform(photo);
}

function applyLightboxPhotoTransform(photo) {
  photo.style.transform = 'translate(' + lightboxZoomX + 'px, ' + lightboxZoomY + 'px) scale(' + currentZoomLevel + ')';
  photo.parentElement.classList.toggle('is-zoomed', currentZoomLevel > 1);
}

function resetLightboxPhotoZoom(photo) {
  clearLightboxPhotoGesture();
  setLightboxPhotoZoom(photo, 1);
}

function zoomViewer(level) {
  setLightboxPhotoZoom(document.getElementById('pf-lightbox-img'), level);
}

function toggleOriginalSize() {
  var photo = document.getElementById('pf-lightbox-img');
  zoomViewer(currentZoomLevel > 1 ? 1 : readOriginalZoom(photo));
}
