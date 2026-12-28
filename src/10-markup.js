
// The download panel in the corner. The queue itself and the history are a page of the palette.
const batchDownloadMarkup = `
<section id="pf-grid-download-bar" aria-labelledby="pf-dl-title">
  <div class="pf-dl-head">
    <div class="pf-dl-title" id="pf-dl-title"></div>
    <button type="button" class="ife-icon-btn sm" id="pf-btn-dl-minimize" aria-label="Minimize" data-ife-tip="Minimize">${ifeIcon('minus', 14)}</button>
  </div>
  <div class="pf-dl-progress-track" id="pf-dl-progress-track" role="progressbar" aria-label="Download progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
    <div class="pf-dl-progress-fill" id="pf-dl-progress-fill"></div>
  </div>
  <div class="pf-dl-status">
    <span id="pf-dl-status-text"></span>
    <span id="pf-dl-count-text"></span>
    <span id="pf-dl-eta" hidden></span>
    <span id="pf-dl-status-percent" aria-hidden="true"></span>
  </div>
  <div class="pf-dl-actions">
    <button type="button" class="ife-btn" id="pf-btn-dl-start">Download</button>
    <button type="button" class="ife-btn" id="pf-btn-dl-resume">Resume</button>
    <button type="button" class="ife-chip" id="pf-btn-dl-clear">Clear</button>
    <button type="button" class="ife-chip" id="pf-btn-dl-pause">Pause</button>
    <button type="button" class="ife-chip" id="pf-btn-dl-cancel">Cancel</button>
    <button type="button" class="ife-chip" id="pf-btn-dl-queue">Queue</button>
  </div>
</section>
`;

const body_inject = `
<div class="pf-loader-skeleton"></div>
<div id='overlay'>
  <div id="overlay-progress">Loading...</div>
</div>
${batchDownloadMarkup}
`;

