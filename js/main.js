(() => {
  const byId = id => document.getElementById(id);
  let projects = [];
  const more = byId('more');
  const showAll = byId('show-all');
  const toggle = byId('toggle');

  let currentProject = 0;
  const sheet = byId('project-sheet');
  const zoom = byId('enlarge');
  const still = byId('wordi-still');

  function setZoom(large) {
    sheet.classList.toggle('large',large);
    zoom.setAttribute('aria-pressed',String(large));
    zoom.setAttribute('aria-label',large ? 'Return to project notes' : 'Enlarge image');
    zoom.querySelector('.zoom').textContent = large ? '⤡' : '⤢';
    sheet.scrollTop = 0;
  }


  function textNode(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  function showProject(project) {
    currentProject = projects.indexOf(project);
    byId('sheet-year').textContent = 'Project notebook  /  ' + project.year;
    byId('position').textContent = (currentProject + 1) + ' of ' + projects.length;
    byId('detail-title').textContent = project.displayTitle || project.title;
    byId('description').textContent = project.summary;
    byId('tools').textContent = project.tech.join(' · ');
    const notes = project.buildNotes || project.highlights;
    byId('highlights').replaceChildren(...notes.map(point => textNode('li', point)));
    byId('technical').open = false;
    byId('long-description').replaceChildren(...project.description.map(text => textNode('p', text)));

    const img = byId('project-image');
    const caption = project.mediaCaption || project.title;
    byId('photo-caption').textContent = caption;
    still.hidden = project.art !== 'wordi';
    still.parentElement.classList.toggle('wordi-view', !still.hidden);
    img.hidden = !still.hidden;
    img.alt = caption;
    if (still.hidden) {
      img.src = project.media;
    } else {
      img.removeAttribute('src');
      if (stillFrame.dataset.src && !stillFrame.src) stillFrame.src = stillFrame.dataset.src;
    }
    for (const [id, url] of [['repo', project.github], ['demo', project.demo]]) {
      const link = byId(id);
      link.hidden = !url;
      if (url) link.href = url;
      else link.removeAttribute('href');
    }
    setZoom(false);
    if (!sheet.open) sheet.showModal();
  }

  function stepProject(delta) {
    showProject(projects[(currentProject + delta + projects.length) % projects.length]);
  }
  byId('close-sheet').addEventListener('click',()=>sheet.close());
  byId('prev-project').addEventListener('click',()=>stepProject(-1));
  byId('next-project').addEventListener('click',()=>stepProject(1));
  zoom.addEventListener('click',()=>setZoom(!sheet.classList.contains('large')));
  sheet.addEventListener('keydown',e=>{
    if(e.altKey || e.ctrlKey || e.metaKey) return;
    if(e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault();
      stepProject(e.key==='ArrowRight' ? 1 : -1);
    }
  });
  sheet.addEventListener('cancel',e=>{
    if(sheet.classList.contains('large')) {
      e.preventDefault();
      setZoom(false);
      zoom.focus();
    }
  });
  sheet.addEventListener('close', () => {
    setZoom(false);
    byId('project-image').removeAttribute('src');
  });
  const stillFrame = still.querySelector('iframe');
  new ResizeObserver(() => {
    if(still.clientWidth) stillFrame.style.transform='scale('+(still.clientWidth/540)+')';
  }).observe(still);

  function part(name, text = '') {
    const span = document.createElement('span');
    span.className = name;
    span.textContent = text;
    return span;
  }

  const archive = byId('archive');
  const strip = document.querySelector('.preview-strip');

  function addCard(project, index) {
    const title = project.displayTitle || project.title;
    const card = document.createElement('button');
    card.className = 'project';
    card.setAttribute('aria-haspopup', 'dialog');
    card.setAttribute('aria-label', title + ' — ' + project.cardSummary);
    const print = part('print');
    if (project.art) {
      print.append(part('art ' + project.art));
    } else {
      const thumbnail = document.createElement('img');
      thumbnail.src = project.thumbnail;
      thumbnail.alt = '';
      print.append(thumbnail);
    }

    const front = part('front');
    const caption = part('caption');
    caption.append(part('project-title', title), part('summary', project.cardSummary));
    const foot = part('foot');
    foot.append(part('year', project.year), part('read', 'View details ↗'));
    front.append(print, caption, foot);

    const back = part('back');
    back.append(part('project-title', title), part('story', project.summary),
      part('tools', [project.year, ...project.tech].join(' · ')), part('read', 'Open project ↗'));
    card.append(front, back);
    card.addEventListener('click', () => showProject(project));
    byId(index < 3 ? 'featured' : 'archive').append(card);

    // On phones, keep three prints in the teaser even with single-column cards.
    if (index >= 3 && index < 6) strip.append(print.cloneNode(true));
  }

  sheet.addEventListener('click', event => {
    const r = sheet.getBoundingClientRect();
    if (event.target === sheet && (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom)) sheet.close();
  });

  // Use rendered heights so text wrapping, zoom and late fonts don't cut off cards.
  const phone = matchMedia('(max-width: 680px)');
  function sizeArchive() {
    const first = archive.firstElementChild;
    const peek = phone.matches ? strip.offsetHeight : first.offsetTop + first.offsetHeight / 2;
    more.style.setProperty('--peek', Math.round(peek) + 'px');
    more.style.setProperty('--full', archive.offsetHeight + 'px');
  }
  showAll.addEventListener('click', event => {
    const open = more.inert;
    more.inert = !open;
    showAll.setAttribute('aria-expanded', String(open));
    showAll.firstElementChild.textContent = open ? 'Show less' : 'View all';
    showAll.lastElementChild.textContent = open ? '↑' : '↓';
    byId('project-title').textContent = open ? 'All projects' : 'Selected projects';
    if (!open) {
      byId('projects').scrollIntoView({block:'start'});
    } else if (event.detail === 0) {
      archive.firstElementChild.focus({preventScroll:true});
    } else {
      // The button slides to the bottom, so don't leave keyboard focus down there.
      showAll.blur();
    }
  });

  function observeReveals() {
    // Never hide content that has already been painted in view. Read all positions
    // before changing styles, then put offscreen items in their starting state.
    if ('IntersectionObserver' in window) {
      const targets = document.querySelectorAll(
        '#featured .project, #about > *, .interests article, .timeline h3, .entry, #contact'
      );
      const pending = [...targets].filter(item => item.getBoundingClientRect().top >= window.innerHeight);

      function revealOnce(item, delay) {
        reveal.unobserve(item);
        item.style.setProperty('--delay', delay + 'ms');
        item.classList.replace('awaiting', 'arrive');
      }

      const reveal = new IntersectionObserver(entries => {
        let order = 0;
        for (const {target, isIntersecting} of entries) {
          if (!isIntersecting || !target.classList.contains('awaiting')) continue;
          revealOnce(target, Math.min(order++, 5) * 100);
        }
      }, {rootMargin: '0px 0px 40px'}); // Account for the downward starting offset.

      for (const item of pending) {
        item.classList.add('awaiting');
        reveal.observe(item);
      }
      document.addEventListener('focusin', event => {
        const item = event.target.closest('.awaiting');
        if (item) revealOnce(item, 0);
      });
    }
  }

  document.addEventListener('click', event => {
    const opening = toggle.contains(event.target) && toggle.getAttribute('aria-expanded') === 'false';
    toggle.setAttribute('aria-expanded',String(opening));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      toggle.setAttribute('aria-expanded','false');
      toggle.focus();
    }
  });

  // Use layout offsets so the entry's upward reveal never shifts the rail.
  function observeTimelines() {
    const timelines = [...document.querySelectorAll('.timeline')].map(section => ({
      section,
      track: section.querySelector('.track'),
      markers: section.querySelectorAll('.marker'),
      progress: 0
    }));
    const hero = document.querySelector('.hero');
    const markerTop = marker => marker.offsetParent.offsetTop + marker.offsetTop;
    let frame = 0;

    function draw() {
      frame = 0;
      const paused = hero.classList.contains('paused');
      for (const line of timelines) {
        const top = line.section.getBoundingClientRect().top + line.start;
        const fraction = (window.innerHeight * .76 - top) / Math.max(1, line.height);
        line.progress = Math.min(1, Math.max(line.progress, fraction));
        line.track.style.setProperty('--progress', paused ? 1 : line.progress);
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function measure() {
      for (const line of timelines) {
        line.start = markerTop(line.markers[0]);
        line.height = markerTop(line.markers[line.markers.length - 1]) - line.start;
        line.track.style.top = line.start + 'px';
        line.track.style.height = line.height + 'px';
      }
      schedule();
    }

    const sizing = new ResizeObserver(measure);
    for (const line of timelines) sizing.observe(line.section);
    sizing.observe(byId('projects'));
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', measure);
    new MutationObserver(schedule).observe(hero, {attributes:true, attributeFilter:['class']});
    measure();
  }

  async function loadProjects() {
    const response = await fetch('data/projects.json');
    if (!response.ok) throw new Error('Project catalog returned ' + response.status);
    return response.json();
  }

  async function init() {
    const status = byId('project-status');
    status.textContent = 'Loading projects…';
    try {
      projects = await loadProjects();
      projects.forEach(addCard);
      status.hidden = true;
      if (archive.firstElementChild) {
        more.hidden = showAll.hidden = false;
        const sizing = new ResizeObserver(sizeArchive);
        [archive, archive.firstElementChild, strip].forEach(item => sizing.observe(item));
        sizeArchive();
      }
    } catch (error) {
      console.error(error);
      status.textContent = location.protocol === 'file:'
        ? 'Serve this folder over HTTP to load the project catalog.'
        : 'Projects couldn’t load. Please refresh the page to try again.';
    }

    // Keep incoming links from the previous site usable after the grid loads.
    const aliases = {
      'fh5co-blog':'projects', 'fh5co-about':'about', 'fh5co-features':'interests',
      'fh5co-resume':'experience', 'fh5co-footer':'contact', 'fh5co-header':'home'
    };
    const id = location.hash.slice(1);
    if (id) byId(aliases[id] || id)?.scrollIntoView({behavior:'instant'});
    observeTimelines();
    observeReveals();
  }

  init();
})();
