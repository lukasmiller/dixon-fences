(() => {
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".primary-nav");
  if (toggle && nav) {
    document.documentElement.classList.add("js");
    const close = (focus = false) => {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
      document.body.classList.remove("menu-open");
      if (focus) toggle.focus();
    };
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.classList.toggle("menu-open", open);
    });
    nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => close()));
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") close(true);
    });
    document.addEventListener("click", event => {
      if (!nav.contains(event.target) && !toggle.contains(event.target)) close();
    });
    const desktop = matchMedia("(min-width: 801px)");
    if (desktop.addEventListener) desktop.addEventListener("change", () => close());
    else if (desktop.addListener) desktop.addListener(() => close());
    document.addEventListener("focusin", event => {
      if (toggle.getAttribute("aria-expanded") === "true" && !nav.contains(event.target) && event.target !== toggle) close();
    });
  }

  // The form is disabled until a submission endpoint is configured.
  const form = document.querySelector("#project-form");
  if (form) form.addEventListener("submit", event => event.preventDefault());

  const dialog = document.querySelector(".photo-dialog");
  const links = [...document.querySelectorAll("[data-gallery='project']")];
  if (!dialog || !links.length || typeof dialog.showModal !== "function") return;
  const image = dialog.querySelector(".photo-stage img");
  const caption = dialog.querySelector(".photo-caption");
  const count = dialog.querySelector(".photo-count");
  const closeButton = dialog.querySelector(".photo-close");
  let index = 0;
  let lastLink;
  function show(i) {
    index = (i + links.length) % links.length;
    const link = links[index];
    image.src = link.href;
    image.alt = link.querySelector("img").alt;
    caption.textContent = link.dataset.caption;
    count.textContent = `${index + 1} / ${links.length}`;
  }
  links.forEach((link, i) => link.addEventListener("click", event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    lastLink = link;
    show(i);
    dialog.showModal();
    document.body.classList.add("dialog-open");
    closeButton.focus();
  }));
  dialog.querySelector(".photo-prev").hidden = links.length < 2;
  dialog.querySelector(".photo-next").hidden = links.length < 2;
  dialog.querySelector(".photo-prev").addEventListener("click", () => show(index - 1));
  dialog.querySelector(".photo-next").addEventListener("click", () => show(index + 1));
  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") { event.preventDefault(); show(index - 1); }
    if (event.key === "ArrowRight") { event.preventDefault(); show(index + 1); }
  });
  dialog.addEventListener("close", () => {
    document.body.classList.remove("dialog-open");
    lastLink?.focus();
  });
})();
