#!/usr/bin/env python3
"""Local development server for Maktabah Maftoohah — Najm al-Muhtadi."""
import argparse
import http.server
import os
import socketserver
import sys
import threading
import time
import webbrowser
from pathlib import Path


def run(port: int = 8000, open_browser: bool = True):
    # Always serve from the repository root directory
    root_dir = Path(__file__).resolve().parent.parent
    os.chdir(root_dir)

    handler = http.server.SimpleHTTPRequestHandler
    handler.extensions_map.update({
        ".js": "application/javascript",
        ".mjs": "application/javascript",
        ".json": "application/json",
        ".webmanifest": "application/manifest+json",
        ".css": "text/css",
        ".html": "text/html",
        ".svg": "image/svg+xml",
    })

    socketserver.TCPServer.allow_reuse_address = True

    actual_port = port
    max_tries = 10
    httpd = None
    for offset in range(max_tries):
        try:
            actual_port = port + offset
            httpd = socketserver.TCPServer(("", actual_port), handler)
            break
        except OSError:
            continue

    if httpd is None:
        print(f"Error: Could not bind to any port in range {port}-{port + max_tries - 1}")
        sys.exit(1)

    url = f"http://localhost:{actual_port}/"
    print("\n========================================================")
    print("  Najm al-Muhtadi wa Rajm al-Mu'tadi (Maktabah Maftoohah)")
    print(f"  Serving locally at: {url}")
    print("  Press Ctrl+C to stop the server.")
    print("========================================================\n")

    if open_browser:
        def _open():
            time.sleep(0.5)
            try:
                webbrowser.open(url)
            except Exception as e:
                print(f"Notice: Could not open browser automatically ({e}). Visit {url}")

        threading.Thread(target=_open, daemon=True).start()

    with httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Serve Najm al-Muhtadi locally")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--no-browser", action="store_true", help="Do not open browser automatically")
    args = parser.parse_args()
    run(port=args.port, open_browser=not args.no_browser)
