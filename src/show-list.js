import { groupShows } from "./content-tools.js";

for (const list of document.querySelectorAll("[data-show-list]")) {
  const upcoming = list.querySelector('[data-show-group="upcoming"]');
  const past = list.querySelector('[data-show-group="past"]');
  const archive = list.querySelector("[data-show-archive]");
  const showArchive = !document.querySelector(".home-header");
  const empty = list.querySelector("[data-empty-shows]");
  const shows = [...list.querySelectorAll("[data-show]")].map((row) => ({
    row, date: row.dataset.date, endDate: row.dataset.endDate
  }));

  function refreshShows() {
    const groups = groupShows(shows);
    const upcomingRows = [...groups.upcoming, ...groups.undated];
    for (const [container, entries] of [[upcoming, upcomingRows], [past, groups.past]]) {
      if (container.children.length !== entries.length ||
          entries.some(({ row }, index) => row !== container.children[index])) {
        container.replaceChildren(...entries.map(({ row }) => row));
      }
    }
    empty.hidden = upcomingRows.length > 0;
    archive.hidden = !showArchive || groups.past.length === 0;
  }

  refreshShows();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshShows();
  });
  setInterval(refreshShows, 60_000);
}
