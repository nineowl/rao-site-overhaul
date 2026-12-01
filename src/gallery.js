const gallery = document.getElementById("gallery");
const lightbox = document.querySelector(".gallery-lightbox");
const expanded = lightbox.querySelector("img");
const previewLayout = new URLSearchParams(location.search).get("layout");
if (["columns", "rows", "filmstrip"].includes(previewLayout)) {
  gallery.dataset.layout = previewLayout;
}

if (gallery.dataset.layout === "filmstrip") {
  const controls = document.querySelector(".filmstrip-controls");
  const [previous, next] = controls.querySelectorAll("button");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function updateControls() {
    const end = gallery.scrollWidth - gallery.clientWidth;
    controls.hidden = end <= 1;
    previous.setAttribute("aria-disabled", String(gallery.scrollLeft <= 1));
    next.setAttribute("aria-disabled", String(gallery.scrollLeft >= end - 1));
  }

  controls.addEventListener("click", (event) => {
    const button = event.target.closest("[data-scroll]");
    if (!button || button.getAttribute("aria-disabled") === "true") return;
    gallery.scrollBy({
      left: Number(button.dataset.scroll) * gallery.clientWidth * 0.85,
      behavior: reducedMotion.matches ? "instant" : "smooth"
    });
  });

  gallery.addEventListener("scroll", updateControls, { passive: true });
  new ResizeObserver(updateControls).observe(gallery);
  updateControls();
}

gallery.addEventListener("click", (event) => {
  const photo = event.target.closest(".mosaic-item")?.querySelector("img");
  if (!photo) return;
  expanded.src = photo.currentSrc || photo.src;
  expanded.alt = photo.alt;
  lightbox.showModal();
});

lightbox.querySelector("button").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) lightbox.close();
});
