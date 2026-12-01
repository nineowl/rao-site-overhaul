const showCalendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
  year: "numeric", month: "2-digit", day: "2-digit"
});

export function dateKey(value) {
  const text = String(value ?? "").trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const local = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(text);
  if (!iso && !local) return "";
  const [, year, month, day] = iso ?? [
    "", local[3].length === 2 ? "20" + local[3] : local[3],
    local[1].padStart(2, "0"), local[2].padStart(2, "0")
  ];
  const key = [year, month, day].join("-");
  const date = new Date(key + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === key ? key : "";
}

export function showStatus(show, today = showCalendar.format(new Date())) {
  const start = dateKey(show.date);
  if (!start) return "undated";
  const end = dateKey(show.endDate);
  return (end >= start ? end : start) < today ? "past" : "upcoming";
}

export function groupShows(shows, today) {
  const groups = { upcoming: [], past: [], undated: [] };
  shows.forEach((show) => groups[showStatus(show, today)].push(show));
  const chronological = (a, b) => dateKey(a.date).localeCompare(dateKey(b.date));
  groups.upcoming.sort(chronological);
  groups.past.sort((a, b) => chronological(b, a));
  return groups;
}

export function orderedGallery(files, preferred = []) {
  const actual = new Set(files);
  const ordered = [...new Set(preferred)].filter((file) => actual.has(file));
  const chosen = new Set(ordered);
  return [...ordered, ...files.filter((file) => !chosen.has(file))];
}

export function visibleGallery(files, preferred, hidden = []) {
  const excluded = new Set(hidden);
  return orderedGallery(files, preferred).filter((file) => !excluded.has(file));
}

export function youtubeId(value) {
  const text = String(value ?? "").trim();
  const validId = /^[\w-]{11}$/;
  if (validId.test(text)) return text;
  try {
    const url = new URL(text);
    if (!["https:", "http:"].includes(url.protocol)) return "";
    let id;
    if (url.hostname === "youtu.be") {
      id = url.pathname.split("/")[1];
    } else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) {
      id = url.pathname === "/watch" ? url.searchParams.get("v") :
        url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
    }
    return id && validId.test(id) ? id : "";
  } catch {
    return "";
  }
}

export function featuredVideo(videos = [], selected) {
  const id = youtubeId(selected);
  return id ? videos.find((video) => youtubeId(video.youtubeId) === id) : undefined;
}

export function bandcampPlayer(value) {
  const text = String(value ?? "").trim();
  const source = /^<iframe\b/i.test(text)
    ? text.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1] : text;
  try {
    const url = new URL(source);
    if (url.protocol === "https:" && url.host === "bandcamp.com" &&
        !url.username && !url.password &&
        /^\/EmbeddedPlayer\/(?:v=\d+\/)?(?:album|track)=\d+(?:\/|$)/.test(url.pathname)) {
      return url.href;
    }
  } catch {}
  return "";
}
