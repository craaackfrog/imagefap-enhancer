
const batchDownloadMarkup = `
<section id="pf-grid-download-bar" aria-labelledby="pf-dl-title">
  <div class="pf-dl-bar-header">
    <span class="pf-dl-mark" aria-hidden="true"><svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg></span>
    <div>
      <div class="pf-dl-title" id="pf-dl-title">Batch download</div>
      <div class="pf-dl-count-text" id="pf-dl-count-text"></div>
    </div>
    <div class="pf-dl-bar-actions">
      <button type="button" class="pf-btn-dl-clear" id="pf-btn-dl-clear">Clear</button>
      <button type="button" class="pf-btn-dl-start" id="pf-btn-dl-start">Download</button>
      <button type="button" class="pf-btn-dl-queue" id="pf-btn-dl-queue" aria-expanded="false" aria-controls="pf-dl-queue-details">Queue</button>
      <button type="button" id="pf-btn-dl-pause" aria-label="Pause after this file" title="Pause after this file" hidden>Pause</button>
      <button type="button" class="pf-btn-dl-cancel" id="pf-btn-dl-cancel">Cancel</button>
      <button type="button" id="pf-btn-dl-resume" hidden>Resume</button>
      <button type="button" id="pf-btn-dl-close-history" hidden>Close</button>
    </div>
  </div>
  <div class="pf-dl-progress-container">
    <div class="pf-dl-progress-status">
      <span id="pf-dl-status-text">Preparing download…</span>
      <span id="pf-dl-status-percent" aria-hidden="true">0%</span>
    </div>
    <div class="pf-dl-progress-track" id="pf-dl-progress-track" role="progressbar" aria-label="Batch download progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
      <div class="pf-dl-progress-fill" id="pf-dl-progress-fill"></div>
    </div>
    <p class="pf-dl-queue-destination" id="pf-dl-queue-destination"></p>
    <p class="pf-dl-eta" id="pf-dl-eta" hidden></p>
  </div>
  <div class="pf-dl-queue-details" id="pf-dl-queue-details" hidden>
    <div class="pf-dl-queue-heading">Waiting</div>
    <p class="pf-dl-queue-empty" id="pf-dl-queue-empty">No galleries waiting.</p>
    <ul class="pf-dl-queue-list" id="pf-dl-queue-list" aria-label="Waiting downloads"></ul>
    <div id="pf-dl-queue-results" hidden>
      <div class="pf-dl-history-header">
        <h3 class="pf-dl-queue-heading">Download history</h3>
        <button type="button" class="pf-dl-history-button" id="pf-btn-dl-clear-history">Clear history</button>
      </div>
      <input type="search" id="pf-dl-history-search" placeholder="Search history" aria-label="Search download history">
      <p class="pf-dl-queue-empty" id="pf-dl-history-empty" role="status" hidden></p>
      <ul class="pf-dl-queue-list" id="pf-dl-history-list" aria-label="Download history"></ul>
      <button type="button" class="pf-dl-history-button" id="pf-btn-dl-show-more-history" hidden>Show more</button>
    </div>
  </div>
</section>
<dialog id="pf-download-dialog" aria-label="Queue &amp; History"></dialog>
`;

const body_inject = `
<div id="fap-gal" style=""></div>
<div class="pf-loader-skeleton"></div>
<div id='overlay'>
  <div id="overlay-progress">Loading...</div>
</div>
<div id="pf-grid-modal">
  <div id="pf-grid-header">
    <div>
      <div id="pf-grid-title">Gallery Grid</div>
      <div id="pf-grid-progress" role="status"></div>
    </div>
    <div id="pf-grid-controls">
      <button type="button" class="pf-col-btn" id="pf-btn-grid-info">ⓘ</button>
      <button type="button" class="pf-col-btn" id="pf-btn-select-10">Select 10</button>
      <button type="button" class="pf-col-btn" id="pf-btn-select-all">Select All</button>
      <button type="button" class="pf-col-btn" data-cols="2">2 Cols</button>
      <button type="button" class="pf-col-btn" data-cols="3">3 Cols</button>
      <button type="button" class="pf-col-btn active" data-cols="4">4 Cols</button>
      <button type="button" id="pf-grid-close" title="Close Grid (Esc)">&times;</button>
    </div>
  </div>
  <div id="pf-grid-body">
    <div id="pf-grid-masonry" class="cols-4"></div>
  </div>
  <button type="button" id="pf-scroll-top" title="Scroll to Top">
    <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>
  </button>
</div>
${batchDownloadMarkup}
`;

