(() => {
  const root = document.documentElement;
  const theme = document.querySelector(".theme");

  function writePreference(key, value) {
    try { localStorage.setItem(key, value); } catch { }
  }

  function updateTheme() {
    const light = root.dataset.theme === "light";
    theme.textContent = light ? "Dark mode" : "Light mode";
    theme.setAttribute("aria-pressed", String(light));
  }

  theme.hidden = false;
  updateTheme();
  theme.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    writePreference("de-fun-theme", root.dataset.theme);
    updateTheme();
  });

  const key = "de-fun-reading-v1";
  const lessons = [...document.querySelectorAll(".lesson")];
  const ids = new Set(lessons.map(lesson => lesson.id));
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { }
  const read = new Set(Array.isArray(saved) ? saved.filter(id => ids.has(id)) : []);
  const links = new Map([...document.querySelectorAll(".outline a")].map(link => [link.hash.slice(1), link]));
  const progress = document.querySelector("#progress");
  const count = document.querySelector("#progress-count");

  function updateProgress() {
    progress.value = read.size;
    count.textContent = read.size + " / " + lessons.length;
  }

  function updateLesson(id, button) {
    const complete = read.has(id);
    button.setAttribute("aria-pressed", String(complete));
    button.textContent = complete ? "Read ✓" : "Mark as read";
    links.get(id).querySelector(".read-dot").hidden = !complete;
  }

  for (const lesson of lessons) {
    const footer = lesson.querySelector(".lesson-foot");
    const button = footer.querySelector(".read-button");
    footer.hidden = false;
    updateLesson(lesson.id, button);
    button.addEventListener("click", () => {
      if (read.has(lesson.id)) read.delete(lesson.id);
      else read.add(lesson.id);
      writePreference(key, JSON.stringify([...read]));
      updateLesson(lesson.id, button);
      updateProgress();
    });
  }

  updateProgress();
  document.querySelector("#study-progress").hidden = false;
  function markAnchor() {
    for (const [id, link] of links) {
      if (location.hash === "#" + id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }
  markAnchor();
  window.addEventListener("hashchange", markAnchor);
})();
