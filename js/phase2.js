// Phase 2 hooks
(function () {
  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }
  ready(function () {
    var projectsBtn = document.getElementById('projects-sidebar-btn');
    if (projectsBtn) {
      projectsBtn.addEventListener('click', function () {
        var sidebar = document.querySelector('.sidebar');
        if (!sidebar) return;
        var hidden = sidebar.classList.toggle('hidden');
        document.body.classList.toggle('sidebar-hidden', hidden);
      });
    }

    var modelBtn = document.getElementById('model-btn');
    var modelMenu = document.getElementById('model-menu');
    if (modelBtn && modelMenu) {
      modelBtn.addEventListener('click', function () {
        requestAnimationFrame(function () {
          var loading = modelMenu.querySelector('button:disabled');
          if (!loading || !loading.textContent || loading.textContent.indexOf('Loading') === -1) return;
          modelMenu.textContent = '';
          var skel = document.createElement('div');
          skel.className = 'model-skel';
          skel.setAttribute('aria-busy', 'true');
          for (var i = 0; i < 3; i++) {
            var row = document.createElement('div');
            row.className = 'model-skel-row';
            skel.appendChild(row);
          }
          modelMenu.appendChild(skel);
        });
      }, true);
    }

    var area = document.getElementById('messages-area');
    if (area && window.MutationObserver) {
      new MutationObserver(function (muts) {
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
      }).observe(area, { childList: true, subtree: true });
    }

    var artList = document.getElementById('artifact-list');
    var heading = document.getElementById('artifacts-heading');
    var empty = document.getElementById('artifacts-empty');
    if (artList && heading && window.MutationObserver) {
      var sync = function () {
        var hasTiles = !!artList.querySelector('.artifact-tile');
        heading.classList.toggle('is-empty', !hasTiles);
        if (empty) empty.hidden = hasTiles;
      };
      new MutationObserver(sync).observe(artList, { childList: true });
      sync();
    }

    var modal = document.getElementById('settings-modal');
    if (modal && !document.getElementById('api-key')) {
      fetch('settings-fragment.html').then(function (r) { return r.ok ? r.text() : Promise.reject(); }).then(function (html) {
        var tmp = document.createElement('div');
        tmp.innerHTML = html;
        var full = tmp.querySelector('#settings-modal');
        if (full) {
          modal.replaceWith(full);
          location.reload();
        }
      }).catch(function () {});
    }
  });
})();
