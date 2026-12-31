package main

import "testing"

func TestListenAddress(t *testing.T) {
	tests := []struct {
		name       string
		value      string
		configured bool
		want       string
	}{
		{name: "default", want: "127.0.0.1:8090"},
		{name: "custom port", value: "8091", configured: true, want: "127.0.0.1:8091"},
		{name: "highest port", value: "65535", configured: true, want: "127.0.0.1:65535"},
		{name: "explicit empty", configured: true},
		{name: "zero", value: "0", configured: true},
		{name: "overflow", value: "65536", configured: true},
		{name: "nondecimal", value: "0x1f9a", configured: true},
		{name: "host and port", value: "0.0.0.0:8090", configured: true},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			address, err := listenAddress(test.value, test.configured)
			if test.want == "" {
				if err == nil {
					t.Fatalf("accepted invalid port %q as %q", test.value, address)
				}
				return
			}
			if err != nil || address != test.want {
				t.Fatalf("got (%q, %v), want (%q, nil)", address, err, test.want)
			}
		})
	}
}
