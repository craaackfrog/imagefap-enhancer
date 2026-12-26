// ==UserScript==
// @name         Imagefap Enhancer
// @namespace    http://tampermonkey.net/
// @version      0.1.0
// @description  Restyles ImageFap with a dark glass theme and one accent color
// @author       crackfrog
// @updateURL    https://raw.githubusercontent.com/craaackfrog/imagefap-enhancer/main/dist/imagefap-enhancer.user.js
// @downloadURL  https://raw.githubusercontent.com/craaackfrog/imagefap-enhancer/main/dist/imagefap-enhancer.user.js
// @match        https://imagefap.com/*
// @match        https://www.imagefap.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=imagefap.com
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function () {
  'use strict';

  if (window.__ifeLoaded) return;
  window.__ifeLoaded = true;

  const VERSION = '0.1.0';

