package web

import (
	"mime"
	"net/http"
	"net/http/httptest"
	"path"
	"regexp"
	"strings"
	"testing"
)

func TestEmbeddedPreview(t *testing.T) {
	handler := Handler()
	page := httptest.NewRecorder()
	handler.ServeHTTP(page, httptest.NewRequest(http.MethodGet, "/", nil))
	if page.Code != http.StatusOK || !strings.Contains(page.Body.String(), "<title>Sign in · FluxOS</title>") {
		t.Fatalf("root preview missing, status %d", page.Code)
	}
	assertMediaType(t, page, "text/html")
	csp := page.Header().Get("Content-Security-Policy")
	for _, directive := range []string{
		"default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self'",
		"font-src 'self'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
	} {
		if !strings.Contains("; "+csp+";", "; "+directive+";") {
			t.Errorf("missing CSP directive %q", directive)
		}
	}
	if page.Header().Get("X-Content-Type-Options") != "nosniff" || page.Header().Get("Referrer-Policy") != "no-referrer" {
		t.Error("missing preview security headers")
	}
	if page.Header().Get("Set-Cookie") != "" {
		t.Error("preview must not set a cookie")
	}

	assetLinks := regexp.MustCompile("(?:src|href)=\"(/assets/[^\" ]+)\"").FindAllStringSubmatch(page.Body.String(), -1)
	wantTypes := map[string]string{".js": "text/javascript", ".css": "text/css", ".png": "image/png"}
	seen := make(map[string]bool)
	for _, link := range assetLinks {
		url := link[1]
		extension := path.Ext(url)
		t.Run(path.Base(url), func(t *testing.T) {
			asset := httptest.NewRecorder()
			handler.ServeHTTP(asset, httptest.NewRequest(http.MethodGet, url, nil))
			if asset.Code != http.StatusOK || asset.Body.Len() == 0 {
				t.Fatalf("%s returned %d with %d bytes", url, asset.Code, asset.Body.Len())
			}
			assertMediaType(t, asset, wantTypes[extension])
		})
		seen[extension] = true
	}
	for extension := range wantTypes {
		if !seen[extension] {
			t.Errorf("preview does not reference a built %s asset", extension)
		}
	}
}

func TestPreviewRoutes(t *testing.T) {
	handler := Handler()
	tests := []struct {
		name   string
		method string
		url    string
		want   int
	}{
		{name: "head", method: http.MethodHead, url: "/", want: http.StatusOK},
		{name: "post root", method: http.MethodPost, url: "/", want: http.StatusMethodNotAllowed},
		{name: "put asset", method: http.MethodPut, url: "/assets/theme.js", want: http.StatusMethodNotAllowed},
		{name: "options root", method: http.MethodOptions, url: "/", want: http.StatusMethodNotAllowed},
		{name: "missing asset", method: http.MethodGet, url: "/assets/missing.js", want: http.StatusNotFound},
		{name: "asset directory", method: http.MethodGet, url: "/assets/", want: http.StatusNotFound},
		{name: "directory without slash", method: http.MethodGet, url: "/assets", want: http.StatusNotFound},
		{name: "environment", method: http.MethodGet, url: "/.env", want: http.StatusNotFound},
		{name: "index alias", method: http.MethodGet, url: "/index.html", want: http.StatusNotFound},
		{name: "dist directory", method: http.MethodGet, url: "/dist/", want: http.StatusNotFound},
		{name: "unimplemented session", method: http.MethodPost, url: "/api/v1/session", want: http.StatusNotFound},
		{name: "unknown API", method: http.MethodGet, url: "/api/v1/overview", want: http.StatusNotFound},
		{name: "source file", method: http.MethodGet, url: "/go.mod", want: http.StatusNotFound},
		{name: "asset parent", method: http.MethodGet, url: "/assets/%2e%2e/index.html", want: http.StatusNotFound},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			response := httptest.NewRecorder()
			handler.ServeHTTP(response, httptest.NewRequest(test.method, test.url, nil))
			if response.Code != test.want {
				t.Fatalf("%s %s returned %d, want %d", test.method, test.url, response.Code, test.want)
			}
			if test.method == http.MethodHead && response.Body.Len() != 0 {
				t.Fatal("HEAD included a response body")
			}
			if test.want == http.StatusNotFound {
				assertMediaType(t, response, "text/plain")
			}
			if test.want == http.StatusMethodNotAllowed && response.Header().Get("Allow") != "GET, HEAD" {
				t.Fatal("method rejection omitted allowed methods")
			}
		})
	}
}

func assertMediaType(t *testing.T, response *httptest.ResponseRecorder, want string) {
	t.Helper()
	header := response.Header().Get("Content-Type")
	value, _, err := mime.ParseMediaType(header)
	if err != nil || value != want {
		t.Fatalf("Content-Type = %q, want media type %q", header, want)
	}
}
