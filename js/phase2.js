// Phase 2 hooks — model skeleton, stream classes, artifacts empty heading, projects sidebar toggle
(function () {
  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    const projectsBtn = document.getElementById('projects-sidebar-btn');
    if (projectsBtn) {
      projectsBtn.addEventListener('click', function () {
        const sidebar = document.querySelector('.sidebar');
        if (!sidebar) return;
        const hidden = sidebar.classList.toggle('hidden');
        document.body.classList.toggle('sidebar-hidden', hidden);
      });
    }

    const modelBtn = document.getElementById('model-btn');
    const modelMenu = document.getElementById('model-menu');
    if (modelBtn && modelMenu) {
      modelBtn.addEventListener('click', function () {
        requestAnimationFrame(function () {
          const loading = modelMenu.querySelector('button:disabled');
          if (!loading) return;
          if (loading.textContent && loading.textContent.indexOf('Loading') !== -1) {
            modelMenu.textContent = '';
            const skel = document.createElement('div');
            skel.className = 'model-skel';
            skel.setAttribute('aria-busy', 'true');
            skel.setAttribute('aria-label', 'Loading models');
            for (let i = 0; i < 3; i++) {
              const row = document.createElement('div');
              row.className = 'model-skel-row';
              skel.appendChild(row);
            }
            modelMenu.appendChild(skel);
          }
        });
      }, true);
    }

    const area = document.getElementById('messages-area');
    if (area && window.MutationObserver) {
      const obs = new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          m.addedNodes.forEach(function (n) {
            if (n.nodeType !== 1) return;
            if (n.classList && n.classList.contains('ai-message')) {
              n.classList.add('is-streaming');
              setTimeout(function () { n.classList.remove('is-streaming'); }, 1200);
            }
            if (n.querySelectorAll) {
              n.querySelectorAll('.message-content > div').forEach(function (blk) {
                if (!blk.classList.contains('stream-chunk') && !blk.classList.contains('thinking-block')) {
                  blk.classList.add('stream-chunk');
                }
              });
            }
          });
        });
      });
      obs.observe(area, { childList: true, subtree: true });
    }

    const artList = document.getElementById('artifact-list');
    const heading = document.getElementById('artifacts-heading');
    const empty = document.getElementById('artifacts-empty');
    if (artList && heading && window.MutationObserver) {
      const sync = function () {
        const hasTiles = artList.querySelector('.artifact-tile');
        heading.classList.toggle('is-empty', !hasTiles);
        if (empty) empty.hidden = !!hasTiles;
      };
      new MutationObserver(sync).observe(artList, { childList: true });
      sync();
    }
  });
})();
