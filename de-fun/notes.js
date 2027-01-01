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

(() => {
  const viewer = document.getElementById("frame-viewer");
  const photo = viewer.querySelector("img");
  const source = viewer.querySelector("a");
  const zoom = viewer.querySelector("[data-zoom]");
  const canvas = viewer.querySelector(".image-area");

  function setZoom(on) {
    canvas.classList.toggle("magnified", on);
    zoom.textContent = on ? "Fit image" : "Zoom in";
    zoom.setAttribute("aria-pressed", String(on));
  }

  if (typeof viewer.showModal === "function") {
    document.querySelectorAll(".open-frame").forEach(link => {
      link.addEventListener("click", event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const preview = link.querySelector("img");
        const origin = link.closest("figure").querySelector(".at-time");
        photo.src = preview.src;
        photo.alt = preview.alt;
        source.href = origin.href;
        source.textContent = origin.textContent;
        setZoom(false);
        viewer.showModal();
        canvas.scrollTo(0, 0);
      });
    });
    zoom.addEventListener("click", () => setZoom(!canvas.classList.contains("magnified")));
    viewer.querySelector("[data-close]").addEventListener("click", () => viewer.close());
    viewer.addEventListener("click", event => {
      if (event.target === viewer) viewer.close();
    });
  }

  function initializeWalkthrough(walk) {
    const scenes = [...walk.querySelectorAll(".scene")];
    const controls = walk.querySelector(".controls");
    const back = controls.querySelector('[data-control="back"]');
    const next = controls.querySelector('[data-control="next"]');
    const play = controls.querySelector('[data-control="play"]');
    const last = scenes.length - 1;
    let position = 0;
    let timer = null;

    function pause() {
      clearInterval(timer);
      timer = null;
      play.textContent = "Play";
    }

    function show(index) {
      position = index;
      scenes.forEach((scene, i) => { scene.hidden = index !== i; });
      back.disabled = index === 0;
      next.disabled = index === last;
      controls.querySelector(".step-count").textContent = (index + 1) + " / " + scenes.length;
      if (index === last) pause();
    }

    controls.addEventListener("click", event => {
      const control = event.target.closest("[data-control]");
      if (!control) return;
      if (control.dataset.control === "play" && !timer) {
        if (position === last) show(0);
        play.textContent = "Pause";
        timer = setInterval(() => show(position + 1), 5500);
        return;
      }
      pause();
      if (control.dataset.control === "reset") show(0);
      if (control.dataset.control === "next" && position < last) show(position + 1);
      if (control.dataset.control === "back" && position > 0) show(position - 1);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pause();
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting) pause();
      }).observe(walk);
    }
    show(0);
    controls.hidden = false;
  }

  document.querySelectorAll(".walk").forEach(initializeWalkthrough);
  document.querySelectorAll("pre").forEach(block => {
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "copy";
    copy.textContent = "Copy code";
    if (!navigator.clipboard) return;
    block.before(copy);
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(block.querySelector("code").textContent);
        copy.textContent = "Copied";
      } catch {
        const selection = window.getSelection();
        selection.selectAllChildren(block);
        copy.textContent = "Selected · use Copy";
      }
      setTimeout(() => { copy.textContent = "Copy code"; }, 2400);
    });
  });
})();
