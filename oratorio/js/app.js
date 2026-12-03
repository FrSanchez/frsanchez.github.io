(() => {
  const { groupForDate, pagesForGroup, routes } = window.Rosary;
  const { getLocale, format } = window.RosaryLocales;
  const { getPages } = window.OratorioPages;
  const { routeForHash, menuRoutes, languageForPath, pathForLanguage } = window.OratorioNavigation;
  const language = languageForPath(window.location.pathname);
  function languageHref(selected) {
    return `${pathForLanguage(window.location.pathname, selected)}${window.location.search}${window.location.hash}`;
  }
  iconPrefix = language !== 'es' ? '../' : '';
  const menuDialog = document.getElementById('menu-dialog');
  const menuButton = document.getElementById('menu-button');
  const menuLinks = document.getElementById('menu-links');
  let menuNavigated = false;
  const elements = Object.fromEntries([
    'daily-group', 'progress', 'progress-fill', 
    'section-label', 'page-title', 'mystery-title', 'mystery-description',
    'prayers', 'next-button', 'top-next-button', 'home-button', 'closing-symbol', 'progress-panel',
  ].map(id => [id, document.getElementById(id)]));
  let groupKey = groupForDate();
  let current = routeForHash(window.location.hash, routes);
  const menuLabelKeys = ['menuPresentation', 'menuRecommendations', 'menuRosary', 'menuConsecration', 'menuFarewell', 'menuSongbook', 'menuDosDonts', 'menuAbout'];
  const menuIcons = [
    iconPrefix + 'images/presentation.svg',
    iconPrefix + 'images/recommendations.svg',
    iconPrefix + 'images/rosary-svgrepo-com.svg',
    iconPrefix + 'images/consecration.svg',
    iconPrefix + 'images/farewell.svg',
    iconPrefix + 'images/songbook.svg',
    iconPrefix + 'images/dosdonts.svg',
    iconPrefix + 'images/about.svg',
  ];

  function makeParagraph(text, section, ui) {
    const paragraph = document.createElement('p');
    paragraph.className = 'prayer-paragraph';
    
    // Right-align paragraphs if they belong to the second section of the "presentacion" page
    // We pass section index from appendContent to identify the section
    if (section._isRightAligned) {
      paragraph.style.textAlign = 'right';
    }

    if (typeof text == 'object' && text.prayer) {
      text = section.prayers[text.prayer] || text.prayer;
    }

    text.split('\n').forEach((line, index) => {
      if (index > 0) paragraph.append(document.createTextNode('\n'));
      if (section.emphasizedResponses?.includes(line)) {
        const response = document.createElement('em');
        response.className = 'litany-response';
        response.textContent = line;
        paragraph.append(response);
        return;
      }
      const label = ui.speakers.find(speaker => line.startsWith(`${speaker}:`));
      if (label) {
        const speaker = document.createElement('strong');
        speaker.textContent = `${label}: `;
        paragraph.append(speaker, document.createTextNode(line.slice(label.length + 1).trimStart()));
      } else paragraph.append(document.createTextNode(line));
    });
    return paragraph;
  }

  function appendContent(container, section, ui, sectionIndex = 0) {
    // Identify if this is the second section of the presentation page
    if (current.view === 'presentacion' && sectionIndex === 1) {
      section._isRightAligned = true;
    }

    if (section.image) {
      const image = document.createElement('img');
      image.src = section.image;
      container.append(image);
      image.classList.add('image-section');
    }

    for (const text of section.paragraphs || []) container.append(makeParagraph(text, section, ui));
    if (section.bullets) {
      const list = document.createElement('ul');
      list.className = 'devotion-list';
      for (const text of section.bullets) {
        const item = document.createElement('li');
        item.append(makeParagraph(text, section, ui));
        list.append(item);
      }
      container.append(list);
    }
    if (section.markers) {
      const list = document.createElement('ol');
      list.className = 'step-markers';
      list.id = 'step-markers';
      list.setAttribute('aria-label', ui.stagesLabel);
      list.setAttribute('data-i18n-aria', 'stagesLabel');
      const markers = [];
      for (let i = 0; i < section.numMarkers; i++) {
        const item = document.createElement('li');
        const marker = document.createElement('button');
        marker.type = 'button';
        marker.className = 'step-marker';
        marker.textContent = i + 1;
        item.append(marker);
        list.append(item);
        markers.push(marker);
      }
      let counter = 0;
      container.addEventListener('click', () => {
        if (counter >= markers.length) return;
        counter += 1;
        markers[counter - 1].classList.add('completed');
      });
      container.append(list);
    }
    if (section.items) {
      const list = document.createElement('ol');
      list.className = 'recommendation-list';
      list.start = section.start || 1;
      for (const content of section.items) {
        const item = document.createElement('li');
        appendContent(item, content, ui);
        list.append(item);
      }
      container.append(list);
    }
    for (const data of section.links || (section.link ? [section.link] : [])) {
      const paragraph = document.createElement('p');
      paragraph.className = 'prayer-paragraph page-link';
      const link = document.createElement('a');
      link.href = data.href;
      link.textContent = data.label;
      if (data.href.startsWith('https://')) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', data.ariaLabel || `${data.label} (${ui.newTab})`);
      }
      paragraph.append(link);
      container.append(paragraph);
    }
  }

  function render(moveFocus = false) {
    current = routeForHash(window.location.hash, routes);
    const isRosary = current.view === 'rosario';
    const { content, ui } = getLocale(language);
    document.documentElement.lang = language;
    document.querySelector('meta[name="description"]').content = ui.metaDescription;
    for (const element of document.querySelectorAll('[data-i18n]')) element.textContent = ui[element.dataset.i18n];
    for (const element of document.querySelectorAll('[data-i18n-aria]')) element.setAttribute('aria-label', ui[element.dataset.i18nAria]);
    for (const element of document.querySelectorAll('[data-i18n-alt]')) element.alt = ui[element.dataset.i18nAlt];
    menuLinks.replaceChildren(...menuRoutes.map((route, index) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      const icon = document.createElement('img');
      icon.src = menuIcons[index] || '';
      icon.alt ='';
      icon.className = 'menu-icon';
      
      const label = document.createElement('span');
      label.textContent = ui[menuLabelKeys[index]];
      link.href = `#${route}`;
      link.append(icon, label);
      if (route === current.view) link.setAttribute('aria-current', 'page');
      item.append(link);
      return item;
    }));
    const languageItem = document.createElement('li');
    const languageLink = document.createElement('a');
    const otherLanguage = language === 'es' ? 'en' : 'es';
    languageLink.href = languageHref(otherLanguage);
    languageLink.hreflang = otherLanguage;
    languageLink.lang = otherLanguage;
    const languageIcon = document.createElement('img');
    languageIcon.src = iconPrefix + 'images/language.svg';
    languageIcon.alt = '';
    languageIcon.className = 'menu-icon';
    const languageLabel = document.createElement('span');
    languageLabel.textContent = language === 'es' ? ui.english : ui.spanish;
    languageLink.append(languageIcon, languageLabel);
    languageItem.append(languageLink);
    menuLinks.insertBefore(languageItem, menuLinks.lastElementChild);
    const pages = pagesForGroup(groupKey, language);
    const page = isRosary ? pages[current.index] : getPages(language)[current.view];
    console.log(page);
    elements['progress-panel'].hidden = !isRosary;
    elements['daily-group'].textContent = content.groups[groupKey].name;
    const pageCount = format(ui.pageCount, { current: current.index + 1, total: pages.length });
    elements.progress.setAttribute('aria-valuemax', pages.length);
    elements.progress.setAttribute('aria-valuenow', current.index + 1);
    elements.progress.setAttribute('aria-valuetext', `${pageCount}: ${page.title}`);
    elements['progress-fill'].style.width = `${(current.index + 1) / pages.length * 100}%`;

    elements['section-label'].textContent = isRosary ? null : page.label;
    elements['page-title'].textContent = page.title;
    for (const [id, value] of [['mystery-title', page.mystery], ['mystery-description', page.description]]) {
      elements[id].textContent = value || '';
      elements[id].hidden = !value;
    }
    elements.prayers.classList.toggle('litany-columns', isRosary && routes[current.index] === 'letanias');
    elements.prayers.classList.toggle('songbook-columns', !!page.songbook);
    elements.prayers.classList.toggle('checklist-columns', !!page.checklists);
    elements.prayers.replaceChildren(...page.sections.map((section, index) => {
      const container = document.createElement('section');
      console.log('section', section);
      container.className = `prayer-section${page.songbook ? ' song-card' : ''}${section.checklist ? ` checklist-${section.checklist}` : ''}`;
      if (section.id) container.id = section.id;
      if (section.heading) {
        const heading = document.createElement('h3');
        heading.textContent = section.heading;
        if (section.id) heading.tabIndex = -1;
        container.append(heading);
      }
      section.prayers = content.prayers;
      if (page.songbook) {
        const contentWrapper = document.createElement('div');
        contentWrapper.style.display = 'none';
        appendContent(contentWrapper, section, ui, index);
        container.append(contentWrapper);
        const headingElement = container.querySelector('h3');
        if (headingElement) {
          headingElement.style.cursor = 'pointer';
          headingElement.addEventListener('click', () => {
            const isVisible = contentWrapper.style.display === 'block';
            contentWrapper.style.display = isVisible ? 'none' : 'block';
          });
        }
      } else {
        appendContent(container, section, ui, index);
      }
      return container;
    }));
    elements['closing-symbol'].hidden = !isRosary || routes[current.index] !== 'cierre';
    elements['next-button'].hidden = !isRosary || current.index === pages.length - 1;
    elements['top-next-button'].hidden = elements['next-button'].hidden;
    elements['home-button'].textContent = isRosary ? ui.home : ui.menuRosary;
    elements['home-button'].closest('footer').hidden = isRosary && current.index === 0;
    document.body.classList.toggle('at-start', isRosary && current.index === 0);
    document.title = `${page.title} · ${ui.siteTitle}`;
    if (moveFocus) {
      elements['page-title'].focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (current.anchor) {
      const target = document.getElementById(current.anchor);
      if (target && elements.prayers.contains(target)) {
        if (moveFocus) target.querySelector('h3')?.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    }
  }

  function navigateTo(hash) {
    const destination = routeForHash(hash, routes);
    if (destination.view === 'rosario' && destination.index === 0) groupKey = groupForDate();
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    render(true);
  }

  function dismissOnBackdrop(dialog, event) {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }
  menuButton.addEventListener('click', () => {
    menuNavigated = false;
    menuButton.setAttribute('aria-expanded', 'true');
    menuDialog.showModal();
  });
  menuDialog.addEventListener('close', () => {
    menuButton.setAttribute('aria-expanded', 'false');
    if (!menuNavigated) menuButton.focus({ preventScroll: true });
  });
  menuDialog.addEventListener('click', event => dismissOnBackdrop(menuDialog, event));
  menuLinks.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !link.getAttribute('href').startsWith('#') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    menuNavigated = true;
    menuDialog.close();
    navigateTo(link.getAttribute('href'));
  });
  for (const id of ['next-button', 'top-next-button']) {
    elements[id].addEventListener('click', () => {
      if (current.view === 'rosario' && current.index < routes.length - 1) navigateTo(`#${routes[current.index + 1]}`);
    });
  }
  elements['home-button'].addEventListener('click', () => navigateTo('#inicio'));
  document.querySelector('.skip-link').addEventListener('click', event => {
    event.preventDefault();
    elements['page-title'].focus();
  });
  window.addEventListener('hashchange', () => {
    const destination = routeForHash(window.location.hash, routes);
    if (destination.view === 'rosario' && destination.index === 0) groupKey = groupForDate();
    render(true);
  });
  render();
})();
