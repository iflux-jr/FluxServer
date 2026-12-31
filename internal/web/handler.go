package web

import (
	"embed"
	"io/fs"
	"net/http"
	"path"
	"strings"
)

//go:embed all:dist
var dashboard embed.FS

// Handler serves the sign-in preview and regular files from Vite's asset directory.
func Handler() http.Handler {
	return http.HandlerFunc(servePreview)
}

func servePreview(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Referrer-Policy", "no-referrer")

	name := strings.TrimPrefix(r.URL.Path, "/")
	switch {
	case r.URL.Path == "/":
		name = "index.html"
	case !strings.HasPrefix(name, "assets/") || !fs.ValidPath(name):
		http.NotFound(w, r)
		return
	}

	filename := "dist/" + name
	info, err := fs.Stat(dashboard, filename)
	if err != nil || !info.Mode().IsRegular() {
		http.NotFound(w, r)
		return
	}
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		w.Header().Set("Allow", "GET, HEAD")
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Keep module and stylesheet media types independent of the host MIME registry.
	switch path.Ext(name) {
	case ".html":
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
	case ".js":
		w.Header().Set("Content-Type", "text/javascript; charset=utf-8")
	case ".css":
		w.Header().Set("Content-Type", "text/css; charset=utf-8")
	case ".woff2":
		w.Header().Set("Content-Type", "font/woff2")
	case ".png":
		w.Header().Set("Content-Type", "image/png")
	case ".txt":
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	default:
		http.NotFound(w, r)
		return
	}
	http.ServeFileFS(w, r, dashboard, filename)
}
