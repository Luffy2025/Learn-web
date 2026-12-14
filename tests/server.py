# The test runner's little web server (used by run.ps1). It serves the
# tests folder, and /slow?ms=N holds a page "still loading" so headless
# Edge waits before dumping it. /slow?ms=N&key=K answers as
# soon as the page calls /done?key=K (when its test has finished), instead of
# always waiting the whole N milliseconds. N is only the time limit now.
import http.server, sys, time, urllib.parse, os, threading

events = {}
lock = threading.Lock()


def event_for(key):
    with lock:
        return events.setdefault(key, threading.Event())


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        query = urllib.parse.parse_qs(url.query)
        key = query.get("key", [""])[0]
        if url.path == "/slow":
            ms = int(query.get("ms", ["1000"])[0])
            if key:
                event_for(key).wait(ms / 1000)
            else:
                time.sleep(ms / 1000)
            self.send_response(200)
            self.send_header("Content-Type", "image/gif")
            self.end_headers()
            self.wfile.write(b"GIF89a\x01\x00\x01\x00\x00\x00\x00;")
            return
        if url.path == "/done":
            if key:
                event_for(key).set()
            self.send_response(204)
            self.end_headers()
            return
        super().do_GET()

    def end_headers(self):
        if "cors" in self.path:
            self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()

    def log_message(self, *args):
        pass


os.chdir(sys.argv[2])
# (World loads many model files at once: a longer queue, so none are refused)
http.server.ThreadingHTTPServer.request_queue_size = 256
server = http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), Handler)
server.daemon_threads = True
server.serve_forever()
