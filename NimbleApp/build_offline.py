"""Build a self-contained spellbook for modern desktop browsers."""

import json
import re
import sqlite3
from base64 import b64encode
from contextlib import closing
from html import escape
from io import BytesIO
from pathlib import Path

from PIL import Image

from NimbleApp.class_features import feature_index
from NimbleApp.expansion_flavor import add_expansion_flavor
from NimbleApp.extract_class_spells import CLASS_SHEETS

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "Nimble-Spellbook-Offline.html"


def main_markup(filename: str) -> str:
    html = (ROOT / filename).read_text(encoding="utf-8")
    match = re.search(r"<main>(.*?)</main>", html, flags=re.DOTALL)
    if match is None:
        raise ValueError(f"{filename} is missing its main element")
    return re.sub(r'\n[ \t]*<nav class="page-nav"[^>]*>.*?</nav>', "", match[1], flags=re.DOTALL)


def pdf_version(filename: str) -> str:
    match = re.search(r"(\d+\.\d+(?:\.\d+)?)(?: \(\d+\))?\.pdf$", filename, re.I)
    if match is None:
        raise ValueError(f"No PDF version found in {filename}")
    return match[1]


def build() -> str:
    database = (ROOT / "spells.sqlite3").as_uri() + "?mode=ro"
    with closing(sqlite3.connect(database, uri=True)) as db:
        db.row_factory = sqlite3.Row
        indexed = [dict(row) for row in db.execute(
            """SELECT name, school, tier, is_utility, is_secret, casting_time,
                      tags, source_details, description, source_file, pdf_page
               FROM spells ORDER BY id"""
        )]
    spells = [spell for spell in indexed if not spell["is_secret"]]
    if not spells:
        raise ValueError("The database contains no player spells")
    # Do not let spell text terminate the script data element.
    payload = json.dumps(spells, ensure_ascii=False).replace("<", "\\u003c")
    secrets = json.dumps([spell for spell in indexed if spell["is_secret"]], ensure_ascii=False).replace("<", "\\u003c")
    classes = feature_index(CLASS_SHEETS)
    class_count = len(classes)
    class_versions = "\n".join(
        f"<li>{escape(name)} {pdf_version(data['file'])}</li>"
        for name, data in sorted(classes.items())
    )
    add_expansion_flavor(classes, CLASS_SHEETS.parent / "Homebrew",
                         (ROOT / "blue_subclasses.js").read_text(encoding="utf-8"))
    features = json.dumps(classes, ensure_ascii=False).replace("<", "\\u003c")
    origins = json.dumps(json.loads((ROOT / "character_origins.json").read_text(encoding="utf-8")),
                         ensure_ascii=False).replace("<", "\\u003c")
    css = (ROOT / "styles.css").read_text(encoding="utf-8")
    image_dir = ROOT.parent / "adorable-accretion" / "public" / "images" / "NimbleSheet"
    images = sorted(path for path in image_dir.glob("*.png") if path.stem not in {"TotalLayout", "DuckPortrait"})
    css += "\n:root {" + "".join(
        f"--image-{path.stem}:url(data:image/png;base64,{b64encode(path.read_bytes()).decode('ascii')});"
        for path in images
    ) + "}"
    for path in sorted((image_dir / "Class_Icons").glob("*.png")):
        name, theme = path.stem.lower().rsplit("_", 1)
        selector = ":root.dark " if theme == "dark" else ""
        full = b64encode(path.read_bytes()).decode("ascii")
        with Image.open(path) as image, BytesIO() as buffer:
            preview = image.convert("RGBA")
            preview.thumbnail((64, 64), Image.Resampling.LANCZOS)
            preview.save(buffer, format="PNG")
            small = b64encode(buffer.getvalue()).decode("ascii")
        css += (f'\n{selector}[data-class-emblem="{name}"]{{'
                f'--class-emblem-full:url(data:image/png;base64,{full});'
                f'--class-emblem-small:url(data:image/png;base64,{small});}}')
    picker_path = ROOT.parent / "node_modules" / "@jaames" / "iro" / "dist" / "iro.min.js"
    if not picker_path.is_file():
        raise FileNotFoundError("Run npm ci at the repository root to install the offline color picker.")
    picker = picker_path.read_text(encoding="utf-8").split("//# sourceMappingURL=", 1)[0]
    scripts = f"<script>\n{picker}\n</script>\n" + "\n".join(
        f"<script{ ' id=\"offline-character-script\"' if filename == 'my_character.js' else ''}>\n{(ROOT / filename).read_text(encoding='utf-8')}\n</script>"
        for filename in ("homebrew.js", "oak_spells.js", "oak_conduit.js", "oak_homebrewer.js", "oak_shaman.js", "oak_sharpshooter.js",
                         "oak_virtuoso.js", "oak_classes.js", "oak_options.js", "blue_rules.js", "blue_spells.js",
                         "blue_classes.js", "blue_subclasses.js", "character.js", "sheet.js", "app.js", "conditions.js",
                         "reference_sources.js", "my_character.js")
    )
    spells_markup = main_markup("index.html")
    conditions_markup = main_markup("conditions.html").replace("library-title", "conditions-title")
    character_markup = main_markup("my_character.html")
    return f"""<!doctype html>
<html lang="en" class="offline-reference">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:">
  <title>Nimble Spellbook | Offline</title>
  <style>{css}</style>
</head>
<body>
  <div class="page-frame">
    <main>
      <div class="reference-nav-row">
        <nav class="page-nav" aria-label="Reference pages">
          <a href="#spells">Spells</a>
          <a href="#conditions">Conditions</a>
          <a href="#character">My Character</a>
        </nav>
      </div>
      <p class="notice">This app is free to use for anyone who already owns the content, is trying the system out, or cannot afford to buy it right now. If you enjoy Nimble and are able, please support the game by purchasing the official content at <a href="https://www.nimblerpg.com/">nimbleRPG.com</a>.</p>
      <div class="reference-sources" role="group" aria-label="Content sources">
        <button type="button" class="school-button active" aria-pressed="true" disabled>Core</button>
        <button type="button" class="school-button" id="my-source-blue" aria-pressed="false">Blue's Codex</button>
        <button type="button" class="school-button" id="my-source-oak" aria-pressed="false">Oak's Nimble Expansion</button>
      </div>
      <p class="notice error" id="reference-source-error" role="alert" hidden></p>
      <div id="offline-spell-view">{spells_markup}</div>
      <div id="offline-condition-view" hidden>{conditions_markup}</div>
      <!-- character-view-start --><div id="offline-character-view" hidden>{character_markup}</div><!-- character-view-end -->
    </main>
    <footer>
      <span>NIMBLE <b>&#10022;</b> OFFLINE PLAYER REFERENCE</span>
      <span>PDF SOURCES ARE CITED, NOT INCLUDED</span>
      <div class="footer-sources">
        <p>Nimble Offline Player Reference is an independent product published under the Nimble 3rd Party Creator License. Nimble TTRPG &copy; Nimble Co.</p>
        <p>PDF versions: Core Rules 3.3 &middot; Game Master&rsquo;s Guide 3.0</p>
        <details>
          <summary>Class sheet versions ({class_count})</summary>
          <ul>{class_versions}</ul>
        </details>
      </div>
    </footer>
    <noscript>Enable JavaScript in your browser to use the spellbook.</noscript>
  </div>
  <script id="offline-spells" type="application/json">{payload}</script>
  <script id="offline-secret-spells" type="application/json">{secrets}</script>
  <script id="offline-features" type="application/json">{features}</script>
  <script id="offline-origins" type="application/json">{origins}</script>
  {scripts}
  <script>
    (() => {{
      if (new URLSearchParams(location.search).get("embed") === "1") {{
        document.body.classList.add("reference-embedded");
      }}
      function showPage() {{
        const view = location.hash === "#conditions" ? "condition"
          : location.hash === "#character" && document.getElementById("offline-character-view") ? "character" : "spell";
        const panel = document.getElementById(`offline-${{view}}-view`);
        for (const id of ["spell", "condition", "character"]) {{
          const section = document.getElementById(`offline-${{id}}-view`);
          if (section) section.hidden = id !== view;
        }}
        const href = view === "character" ? "#character" : view === "condition" ? "#conditions" : "#spells";
        for (const link of document.querySelectorAll(".reference-nav-row .page-nav a")) {{
          if (link.getAttribute("href") === href) link.setAttribute("aria-current", "page");
          else link.removeAttribute("aria-current");
        }}
        const title = panel.querySelector("h1");
        document.title = `Nimble ${{title.textContent}} | Offline`;
        window.scrollTo(0, 0);
      }}
      window.addEventListener("hashchange", showPage);
      showPage();
    }})();
  </script>
</body>
</html>
"""


if __name__ == "__main__":
    OUTPUT.write_text(build(), encoding="utf-8")
    print(f"Built {OUTPUT.name} ({OUTPUT.stat().st_size:,} bytes)")
