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
    writePreference("pyspark-theme", root.dataset.theme);
    updateTheme();
  });

  const key = "pyspark-reading-v1";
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
    button.hidden = false;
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
  document.querySelectorAll("pre:has(code)").forEach(block => {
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

(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const menu = $('#menu'), rail = $('#rail'), find = $('#find');
  const articles = all('.lesson'), links = all('.outline a');
  const normalized = s => s.toLowerCase().replace(/\s+/g,' ');
  const index = articles.map(a => normalized(a.textContent));
  function toggle(open) {
    rail.classList.toggle('visible',open);
    menu.setAttribute('aria-expanded',String(open));
  }
  menu.onclick = () => toggle(!rail.classList.contains('visible'));
  document.addEventListener('keydown', e => {
    if ($('#frame-viewer').open) return;
    if (e.key==='Escape' && !find.value) toggle(false);
    if ((e.key==='/' && e.target !== find) && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      toggle(true);
      find.focus();
    }
  });
  find.hidden = false;
  find.oninput = () => {
    const q = normalized(find.value.trim());
    let n = 0;
    links.forEach((a,i) => {
      a.hidden = !index[i].includes(q);
      if(!a.hidden) n++;
    });
    all('.outline h3').forEach(el=>el.hidden=!!q);
    $('#matches').textContent = q ? n+' matching lesson'+(n===1?'':'s') : '';
  };
  find.onkeydown = e => {
    if(e.key === 'Enter') links.find(a=>!a.hidden)?.click();
  };
  links.forEach(a=>a.addEventListener('click',()=>{
    toggle(false);
    find.blur();
    find.value = '';
    find.oninput();
  }));
  document.addEventListener('click',e=>{
    if(!rail.contains(e.target) && e.target!==menu) toggle(false);
  });
  const resume = $('#resume');
  function update(){
    const next=articles.find(a=>a.querySelector('.read-button').getAttribute('aria-pressed')==='false');
    const started=$('#progress').value>0;
    resume.href=next?'#'+next.id:'#engine';
    resume.textContent=next ? (started?'Resume lesson '+(articles.indexOf(next)+1)+' →':'Start reading →'):'Review lessons →';
  }
  update();
  all('.read-button').forEach(b=>b.addEventListener('click',update));
  let active=-1;
  function track(){
    const i=articles.findLastIndex(a=>a.getBoundingClientRect().top<135);
    if(i===active) return;
    active=i;
    links.forEach((l,j)=>{
      if(i===j)l.setAttribute('aria-current','location');
      else l.removeAttribute('aria-current');
    });
    if(i<0 || find.value || window.innerWidth<=880 || rail.matches(':hover'))return;
    const r=links[i].getBoundingClientRect();
    if(r.top<$('.rail-head').getBoundingClientRect().bottom || r.bottom>innerHeight)
      rail.scrollTop+=r.top-innerHeight*0.5;
  }
  window.addEventListener('scroll',track,{passive:true});
  track();
  const widget=$('#join-demo');
  const rows=[
    ['d01','gaur','HR'],['d02','kit','Marketing'],['d03','sam','Accounts'],
    ['d03','tim','Accounts'],['d04',null,'IT'],['d05','aman','Finance'],['d06','nad',null]
  ];
  const options=['inner','left','right','full','left_semi','left_anti'];
  function draw(how) {
    const leftOnly=how.startsWith('left_');
    const visible=rows.filter(([,e,d])=>({inner:e&&d,left:e,right:d,full:true,left_semi:e&&d,left_anti:e&&!d})[how]);
    const markup=visible.map(r=>'<tr>'+r.slice(0,leftOnly?2:3).map(x=>'<td>'+(x||'<b>NULL</b>')+'</td>').join('')+'</tr>').join('');
    widget.lastElementChild.innerHTML='<table><thead><tr><th>dept_id</th><th>employee</th>'+(leftOnly?'':'<th>department</th>')+'</tr></thead><tbody>'+markup+'</tbody></table><b>'+visible.length+' row'+(visible.length===1?'':'s')+' · '+how+'</b>';
    [...widget.firstElementChild.children].forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===how)));
  }
  for(const name of options){
    const b=document.createElement('button'); b.textContent=name;
    b.onclick=()=>draw(name);
    widget.firstElementChild.append(b);
  }
  draw('inner');
  widget.hidden=false;
  all('.cell pre').forEach(pre=>{
    const wrap=document.createElement('button');
    wrap.className='copy wrap-code';
    wrap.textContent='Wrap';
    wrap.setAttribute('aria-pressed','false');
    wrap.onclick=()=>{
      const on=pre.classList.toggle('wrapped');
      wrap.textContent=on?'Unwrap':'Wrap';
      wrap.setAttribute('aria-pressed',String(on));
    };
    pre.before(wrap);
  });
  all('[data-control]').forEach(btn=>btn.setAttribute('aria-label',btn.dataset.control+' step'));
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) $('.river').pauseAnimations();
})();
