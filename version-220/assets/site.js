(function () {
  var body = document.body;
  var menuToggle = document.querySelector('.menu-toggle');

  if (menuToggle) {
    menuToggle.addEventListener('click', function () {
      body.classList.toggle('nav-open');
    });
  }

  var slides = Array.prototype.slice.call(document.querySelectorAll('.hero-slide'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('.hero-dot'));
  var activeIndex = 0;

  function activateHero(index) {
    if (!slides.length) {
      return;
    }
    activeIndex = (index + slides.length) % slides.length;
    slides.forEach(function (slide, slideIndex) {
      slide.classList.toggle('is-active', slideIndex === activeIndex);
    });
    dots.forEach(function (dot, dotIndex) {
      dot.classList.toggle('is-active', dotIndex === activeIndex);
    });
  }

  dots.forEach(function (dot, dotIndex) {
    dot.addEventListener('click', function () {
      activateHero(dotIndex);
    });
  });

  if (slides.length > 1) {
    window.setInterval(function () {
      activateHero(activeIndex + 1);
    }, 5600);
  }

  Array.prototype.slice.call(document.querySelectorAll('.search-form')).forEach(function (form) {
    form.addEventListener('submit', function () {
      var input = form.querySelector('input[name="q"]');
      if (input) {
        input.value = input.value.trim();
      }
    });
  });

  function textOf(card) {
    return ((card.getAttribute('data-title') || '') + ' ' + (card.getAttribute('data-meta') || '')).toLowerCase();
  }

  function setupFilters() {
    var filterInput = document.querySelector('.filter-input');
    var filterCards = Array.prototype.slice.call(document.querySelectorAll('[data-filter-card]'));
    var chips = Array.prototype.slice.call(document.querySelectorAll('.filter-chip'));
    var status = document.querySelector('.filter-status');
    var chipValue = '';

    if (!filterInput || !filterCards.length) {
      return;
    }

    function applyFilter() {
      var query = filterInput.value.trim().toLowerCase();
      var hasAny = false;
      filterCards.forEach(function (card) {
        var haystack = textOf(card);
        var visible = (!query || haystack.indexOf(query) !== -1) && (!chipValue || haystack.indexOf(chipValue.toLowerCase()) !== -1);
        card.classList.toggle('is-hidden-card', !visible);
        if (visible) {
          hasAny = true;
        }
      });
      if (status) {
        status.textContent = hasAny ? '已显示匹配的影视内容' : '没有匹配内容，请尝试其他关键词';
      }
    }

    filterInput.addEventListener('input', applyFilter);
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chips.forEach(function (item) {
          item.classList.remove('is-active');
        });
        chip.classList.add('is-active');
        chipValue = chip.getAttribute('data-filter-value') || '';
        applyFilter();
      });
    });
  }

  function movieCard(movie) {
    var tags = (movie.tags || []).slice(0, 3).map(function (tag) {
      return '<span>' + escapeHtml(tag) + '</span>';
    }).join('');
    return [
      '<article class="movie-card" data-filter-card data-title="' + escapeHtml(movie.title) + '" data-meta="' + escapeHtml([movie.region, movie.type, movie.year, movie.genre, (movie.tags || []).join(' ')].join(' ')) + '">',
      '<a class="poster-link" href="' + escapeHtml(movie.url) + '" aria-label="' + escapeHtml(movie.title) + '">',
      '<img src="' + escapeHtml(movie.cover) + '" alt="' + escapeHtml(movie.title) + '">',
      '<span class="poster-glow"></span>',
      '</a>',
      '<div class="movie-body">',
      '<div class="movie-meta"><span>' + escapeHtml(movie.year) + '</span><span>' + escapeHtml(movie.region) + '</span><span>' + escapeHtml(movie.type) + '</span></div>',
      '<h3><a href="' + escapeHtml(movie.url) + '">' + escapeHtml(movie.title) + '</a></h3>',
      '<p>' + escapeHtml(movie.oneLine || '') + '</p>',
      '<div class="tag-row">' + tags + '</div>',
      '</div>',
      '</article>'
    ].join('');
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function setupSearchPage() {
    var list = window.SEARCH_MOVIES;
    var input = document.getElementById('search-page-input');
    var results = document.getElementById('search-results');
    var title = document.getElementById('search-title');
    var status = document.getElementById('search-status');

    if (!list || !input || !results) {
      return;
    }

    var params = new URLSearchParams(window.location.search);
    var query = (params.get('q') || '').trim();
    input.value = query;

    function render(queryText) {
      var normalized = queryText.trim().toLowerCase();
      var matched = list.filter(function (movie) {
        if (!normalized) {
          return true;
        }
        var haystack = [movie.title, movie.region, movie.type, movie.year, movie.genre, (movie.tags || []).join(' '), movie.oneLine].join(' ').toLowerCase();
        return haystack.indexOf(normalized) !== -1;
      }).slice(0, 120);

      results.innerHTML = matched.map(movieCard).join('');
      if (title) {
        title.textContent = normalized ? '搜索结果' : '热门推荐';
      }
      if (status) {
        status.textContent = matched.length ? '已显示匹配的影视内容' : '没有匹配内容，请尝试其他关键词';
      }
    }

    render(query);
    input.addEventListener('input', function () {
      render(input.value);
    });
  }

  function setupPlayer() {
    var configNode = document.getElementById('player-config');
    var video = document.querySelector('.video-player');
    var overlay = document.querySelector('.player-overlay');

    if (!configNode || !video || !overlay) {
      return;
    }

    var config;
    try {
      config = JSON.parse(configNode.textContent);
    } catch (error) {
      return;
    }

    var started = false;
    var hlsInstance = null;

    function hideOverlay() {
      overlay.classList.add('is-hidden');
    }

    function startPlayback() {
      if (started) {
        hideOverlay();
        video.play();
        return;
      }

      started = true;
      hideOverlay();

      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = config.source;
        video.play().catch(function () {
          overlay.classList.remove('is-hidden');
        });
        return;
      }

      if (window.Hls && window.Hls.isSupported()) {
        hlsInstance = new window.Hls({
          enableWorker: true,
          lowLatencyMode: true
        });
        hlsInstance.loadSource(config.source);
        hlsInstance.attachMedia(video);
        hlsInstance.on(window.Hls.Events.MANIFEST_PARSED, function () {
          video.play().catch(function () {
            overlay.classList.remove('is-hidden');
          });
        });
        return;
      }

      video.src = config.source;
      video.play().catch(function () {
        overlay.classList.remove('is-hidden');
      });
    }

    overlay.addEventListener('click', startPlayback);
    video.addEventListener('click', function () {
      if (!started) {
        startPlayback();
      }
    });
    window.addEventListener('beforeunload', function () {
      if (hlsInstance) {
        hlsInstance.destroy();
      }
    });
  }

  setupFilters();
  setupSearchPage();
  setupPlayer();
})();
