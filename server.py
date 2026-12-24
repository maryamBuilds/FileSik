"""
FileSik web server.

The page (web/) sends a file here. This server runs our C++ program on it and
sends the numbers back as JSON. All the counting happens in C++; Python only
connects the browser to the program.

Run:  python server.py
Uses only Python's standard library, so there is nothing to install.
"""
import json
import os
import subprocess
import sys
import tempfile
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = 8000
MAX_BYTES = 100 * 1024 * 1024  # keep equal to MAX_BYTES in web/app.js

ROOT = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(ROOT, "web")
PROGRAM = os.path.join(ROOT, "filesik.exe" if os.name == "nt" else "filesik")


class AnalyzeError(Exception):
    """A problem we can explain to the person using the page."""


def parse_output(text):
    """Turn the text printed by src/main.cpp into numbers."""
    total = None
    counts = []
    in_table = False
    for line in text.splitlines():
        if in_table:
            columns = line.split("\t")
            if len(columns) == 3:
                counts.append({"byte": int(columns[0]), "count": int(columns[2])})
        elif line.startswith("Total bytes: "):
            total = int(line.split(": ")[1])
        elif line == "Byte\tChar\tCount":
            in_table = True
    if total is None or not in_table:
        raise ValueError("unexpected output")
    return {"totalBytes": total, "counts": counts}


def analyze(path):
    if not os.path.isfile(PROGRAM):
        raise AnalyzeError("The C++ program is not built yet. Build it with the g++ "
                           "command in README.md, then try again.")
    try:
        run = subprocess.run([PROGRAM, path], capture_output=True, timeout=120)
    except subprocess.TimeoutExpired:
        raise AnalyzeError("Counting took too long. Try a smaller file.")
    except OSError:
        raise AnalyzeError("The C++ program could not start. Build it again, then retry.")
    if run.returncode != 0:
        raise AnalyzeError("The C++ program could not read this file.")
    try:
        return parse_output(run.stdout.decode("utf-8", "replace"))
    except (ValueError, IndexError):
        raise AnalyzeError("The C++ program printed something the page does not "
                           "understand. If main.cpp changed, update parse_output "
                           "in server.py.")


class Handler(SimpleHTTPRequestHandler):
    # Windows can report the wrong type for these, so we set them ourselves.
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".woff2": "font/woff2",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=WEB, **kwargs)

    def end_headers(self):
        # Always load the newest page while we are still building it.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_POST(self):
        if self.path != "/api/analyze":
            return self.send_json(404, {"error": "Unknown address."})
        try:
            length = int(self.headers.get("Content-Length", ""))
        except ValueError:
            length = -1
        if length < 0:
            return self.send_json(400, {"error": "The file did not arrive. Try again."})
        if length > MAX_BYTES:
            return self.send_json(413, {"error": "This file is larger than 100 MB. "
                                                 "Choose a smaller one."})

        # The program reads files from disk, so save the upload to a temporary
        # folder. It is deleted when the "with" block ends.
        try:
            with tempfile.TemporaryDirectory() as folder:
                path = os.path.join(folder, "upload.bin")
                if not self.save_body(path, length):
                    return self.send_json(400, {"error": "The file did not arrive "
                                                         "completely. Try again."})
                self.send_json(200, analyze(path))
        except AnalyzeError as error:
            self.send_json(500, {"error": str(error)})

    def save_body(self, path, length):
        with open(path, "wb") as out:
            while length > 0:
                chunk = self.rfile.read(min(length, 64 * 1024))
                if not chunk:
                    return False
                out.write(chunk)
                length -= len(chunk)
        return True

    def send_json(self, status, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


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
    if not os.path.isfile(PROGRAM):
        print("Note: the C++ program is not built yet. See README.md.")
    webbrowser.open(address)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
