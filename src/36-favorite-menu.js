// ===================== [FAVORITE MENU] =====================
// Saves a gallery or a photo to one of the user's favorite folders, without leaving the page.
// ImageFap's own request does both jobs: alone it returns the folder list, with a folder or a new name it saves.

function requestFavorite(type, id, extra) {
  return fetch('/gallery_add_favorites.php?gid=' + id + '&type=' + type + (extra || '')).then(function (response) {
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.text();
  });
}

function createFavoriteButton(type, id, title) {
  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'ife-icon-btn';
  setIfeButton(button, 'Add ' + title + ' to favorites', 'heart');
  button.dataset.ifeTip = 'Add to favorites';
  button.addEventListener('click', function () {
    openFavoriteMenu(button, type, id, function () { button.classList.add('on'); });
  });
  return button;
}

function openFavoriteMenu(anchor, type, id, onSaved) {
  document.getElementById('ife-favorite-menu')?.remove();
  requestFavorite(type, id).then(function (html) {
    var select = new DOMParser().parseFromString(html, 'text/html').querySelector('#user_favorite_maps, select');
    if (!select) return showToast('Log in to save to your favorites');
    var menu = document.createElement('div');
    menu.id = 'ife-favorite-menu';
    menu.className = 'ife-menu';
    // The browser closes a popover on Esc and on a click outside.
    menu.popover = 'auto';
    menu.setAttribute('aria-label', 'Favorite folders');

    function save(extra, folder) {
      requestFavorite(type, id, extra).then(function (reply) {
        menu.remove();
        var isRepeat = reply.trim() === '502';
        showToast(isRepeat ? 'Already in ' + folder : 'Saved to ' + folder);
        onSaved();
      }).catch(function () { showToast('Could not save it. Try again.', { variant: 'error' }); });
    }

    var list = document.createElement('div');
    Array.from(select.options).forEach(function (option) {
      // 0 stands for a new folder.
      if (!Number(option.value)) return;
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'ife-menu-row';
      row.textContent = option.textContent.trim();
      row.addEventListener('click', function () { save('&folder=' + encodeURIComponent(option.value), row.textContent); });
      list.appendChild(row);
    });
    var form = document.createElement('form');
    form.className = 'ife-editor';
    form.innerHTML = '<input type="text" placeholder="New folder" aria-label="New folder"><button type="submit" class="ife-btn pill">Create</button>';
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var name = form.querySelector('input').value.trim();
      if (name) save('&name=' + encodeURIComponent(name), name);
    });
    menu.append(list, form);
    menu.addEventListener('toggle', function (event) {
      if (event.newState === 'closed') {
        menu.remove();
        anchor.focus();
      }
    });
    // Keys typed here must not reach the viewer behind it.
    menu.addEventListener('keydown', function (event) { event.stopPropagation(); });
    (anchor.closest('dialog') || document.body).appendChild(menu);
    menu.showPopover();
    var box = anchor.getBoundingClientRect();
    var room = window.innerHeight - box.bottom - 8;
    menu.style.left = Math.max(12, Math.min(window.innerWidth - menu.offsetWidth - 12, box.right - menu.offsetWidth)) + 'px';
    menu.style.top = Math.max(12, room >= menu.offsetHeight ? box.bottom + 8 : box.top - menu.offsetHeight - 8) + 'px';
    (list.querySelector('button') || form.querySelector('input')).focus();
  }).catch(function () { showToast('Could not reach your favorites. Try again.', { variant: 'error' }); });
}
