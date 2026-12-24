"""
Opens the FileSik page on your own computer.

Run:  python server.py

It only hands the files in web/ to the browser. The counting is done by our C++
code, which runs inside the browser (web/filesik.wasm). Uses only Python's
standard library, so there is nothing to install.
"""
import os
import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = 8000
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")


class Handler(SimpleHTTPRequestHandler):
    # Windows can report the wrong type for these, so we set them ourselves.
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".wasm": "application/wasm",
        ".woff2": "font/woff2",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=WEB, **kwargs)

    def end_headers(self):
        # Always load the newest page while we are still building it.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


class Server(ThreadingHTTPServer):
    # On Windows, "reuse" would let two servers share one port by mistake.
    allow_reuse_address = os.name != "nt"


if __name__ == "__main__":
    try:
        # 127.0.0.1 means only this computer can open the page.
        server = Server(("127.0.0.1", PORT), Handler)
    except OSError:
        sys.exit(f"Port {PORT} is busy. Is FileSik already running in another terminal?")
    address = f"http://localhost:{PORT}"
    print(f"FileSik is running at {address}")
    print("Press Ctrl+C to stop.")
    webbrowser.open(address)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
