package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"syscall"
	"time"

	"github.com/iflux-jr/FluxServer/internal/web"
)

const defaultPort = "8090"

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}

func listenAddress(value string, configured bool) (string, error) {
	if !configured {
		value = defaultPort
	}
	port, err := strconv.ParseUint(value, 10, 16)
	if err != nil || port == 0 {
		return "", errors.New("FLUXOS_PORT must be a decimal integer from 1 to 65535")
	}
	return net.JoinHostPort("127.0.0.1", strconv.FormatUint(port, 10)), nil
}

func run() error {
	address, err := listenAddress(os.LookupEnv("FLUXOS_PORT"))
	if err != nil {
		return err
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	listener, err := net.Listen("tcp4", address)
	if err != nil {
		return fmt.Errorf("cannot listen on %s: %w", address, err)
	}

	server := &http.Server{
		Handler:           web.Handler(),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    16 << 10,
	}
	serveError := make(chan error, 1)
	go func() {
		serveError <- server.Serve(listener)
	}()

	log.Printf("FluxOS listening at http://%s", listener.Addr())
	select {
	case err := <-serveError:
		return fmt.Errorf("HTTP server: %w", err)
	case <-ctx.Done():
		stop()
		shutdown, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := server.Shutdown(shutdown); err != nil {
			_ = server.Close()
			return fmt.Errorf("HTTP shutdown: %w", err)
		}
		return nil
	}
}
