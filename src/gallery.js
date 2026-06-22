const gallery = document.getElementById("gallery");
let index = 0;
const BATCH_SIZE = 8;

const lightbox = document.createElement("div");
lightbox.className = "lightbox hidden";
lightbox.innerHTML = '<img alt="Expanded RAO gallery photo">';
document.body.appendChild(lightbox);

function closeLightbox() {
  lightbox.classList.add("hidden");
}

lightbox.addEventListener("click", closeLightbox);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeLightbox();
});

function imageLabel(filename) {
  return "RAO live photo " + filename.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ");
}

function loadImages() {
  for (let i = 0; i < BATCH_SIZE && index < IMAGES.length; i += 1, index += 1) {
    const wrapper = document.createElement("div");
    wrapper.className = "mosaic-item";

    const img = document.createElement("img");
    img.src = IMAGE_PATH + IMAGES[index];
    img.alt = imageLabel(IMAGES[index]);
    img.loading = "lazy";

    img.addEventListener("click", () => {
      const expanded = lightbox.querySelector("img");
      expanded.src = img.src;
      expanded.alt = img.alt;
      lightbox.classList.remove("hidden");
    });

    wrapper.appendChild(img);
    gallery.appendChild(wrapper);
  }
}

window.addEventListener("scroll", () => {
  if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 360) {
    loadImages();
  }
});

loadImages();
