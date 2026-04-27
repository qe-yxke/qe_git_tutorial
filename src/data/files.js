export const FILE_CONTENTS = {
  'app.js': `function renderPage() {
  const title = "Welcome to the App";
  const el = document.getElementById("app");

  el.innerHTML = \`<h1>\${title}</h1>\`;
  el.setAttribute("data-version", "2.0");
}

renderPage();`,

  'styles.css': `body {
  margin: 0;
  font-family: "Inter", sans-serif;
  background: #0f0f0f;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}`,

  'index.html': `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>My App</title>
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <div id="app"></div>
    <script src="app.js"></script>
  </body>
</html>`,

  'README.md': `# My Project

A modern web app built with vanilla JS.

## Getting Started

Open \`index.html\` in your browser.`,

  'feature.js': `// New feature module

export function initFeature() {
  const banner = document.createElement("div");
  banner.textContent = "New Feature!";
  banner.className = "feature-banner";
  document.body.prepend(banner);
}`,

  'server.py': `from http.server import HTTPServer, SimpleHTTPRequestHandler

HOST = "localhost"
PORT = 8080


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        print(f"[{self.address_string()}] {format % args}")


if __name__ == "__main__":
    server = HTTPServer((HOST, PORT), Handler)
    print(f"Serving on http://{HOST}:{PORT}")
    server.serve_forever()`,
};

// Per-level overrides for files that differ from FILE_CONTENTS.
// Keyed by level id (matches the `id` field in each level module).
export const LEVEL_FILE_CONTENTS = {
  'revert-commit': {
    // "Add broken feature" is already committed, so app.js contains the broken code.
    'app.js': `function renderPage() {
  const title = "Welcome to the App";
  const el = document.getElementById("app");

  // ── broken feature ──────────────────
  const data = fetchSync("/api/data");
  if (data.status = 200) {
    el.innerHTML = data.body;
  }
  // ────────────────────────────────────

  el.innerHTML = \`<h1>\${title}</h1>\`;
  el.setAttribute("data-version", "2.0");
}

renderPage();`,
  },
};

// What each file looked like before the tutorial's edits (the committed baseline).
// index.html and feature.js are untracked (status 'U') — they have no committed version.
export const COMMITTED_CONTENTS = {
  'app.js': `function renderPage() {
  const title = "Hello World";
  const el = document.getElementById("app");

  el.innerHTML = \`<h1>\${title}</h1>\`;
}

renderPage();`,

  'styles.css': `body {
  margin: 0;
  font-family: Arial, sans-serif;
}`,

  'README.md': `# My Project

A simple web app.`,
};

export const ALL_PROJECT_FILES = [
  { name: 'app.js',     type: 'javascript' },
  { name: 'styles.css', type: 'css' },
  { name: 'index.html', type: 'html' },
  { name: 'README.md',  type: 'markdown' },
  { name: 'feature.js', type: 'javascript' },
  { name: 'server.py',  type: 'python' },
];
