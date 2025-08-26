async function loadTheme() {
  try {
    const res = await fetch("http://localhost:1337/api/theme-setting");
    const json = await res.json();
    // Justera här: hämta temat direkt från json.data.theme
    const theme = json.data?.theme;

    if (theme) {
      document.body.classList.add(`theme-${theme}`);
    } else {
      console.warn("Inget tema hittades i Strapi.");
    }
  } catch (err) {
    console.error("Kunde inte ladda tema från Strapi:", err);
  }
}

await loadTheme();
