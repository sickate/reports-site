"""Private recipe photo service. Bind only to loopback behind the site's TLS proxy."""
import base64
import io
import json
import os
import re
import secrets
import sqlite3
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote
from PIL import Image, ImageOps

root = Path(os.environ.get("STATE_DIRECTORY", "/var/lib/recipe-photos"))
token = (root / "album.key").read_text().strip()
assert len(token) >= 32
db = root / "album.sqlite"
with closing(sqlite3.connect(db)) as conn:
    conn.execute("CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY,dish TEXT NOT NULL,image BLOB NOT NULL)")
    conn.commit()


class Album(BaseHTTPRequestHandler):
    def reply(self, status, data=None):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "private, no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def serve(self):
        if not secrets.compare_digest(self.headers.get("Authorization", "").encode(),
                                      ("Bearer " + token).encode()):
            return self.reply(401)
        match = re.fullmatch(r"/api/recipe-photos/([^/?]{1,900})(?:/([a-f0-9]{32}))?", self.path)
        if not match:
            return self.reply(404)
        dish, pid = unquote(match[1]), match[2]
        with closing(sqlite3.connect(db)) as con, con:
            if self.command == "GET" and not pid:
                items = con.execute("SELECT id,image FROM photos WHERE dish=? ORDER BY rowid", (dish,))
                return self.reply(200, [{"id": k, "src": "data:image/jpeg;base64," +
                                         base64.b64encode(v).decode()} for k,v in items])
            if self.command == "DELETE" and pid:
                con.execute("DELETE FROM photos WHERE dish=? AND id=?", (dish,pid))
                con.commit()
                return self.reply(200)
            if self.command != "POST" or pid:
                return self.reply(405)
            size = self.headers.get("Content-Length", "")
            if not size.isdigit() or not 1 <= int(size) <= 4*1024*1024:
                return self.reply(413)
            if self.headers.get("Content-Type") != "image/jpeg":
                return self.reply(415)
            try:
                with Image.open(io.BytesIO(self.rfile.read(int(size))), formats=["JPEG"]) as img:
                    if max(img.size) > 1600:
                        return self.reply(413)
                    stream = io.BytesIO()
                    ImageOps.exif_transpose(img).convert("RGB").save(stream, "JPEG", quality=88)
            except (OSError, ValueError, Image.DecompressionBombError):
                return self.reply(400)
            con.execute("BEGIN IMMEDIATE")
            if con.execute("SELECT count(*) FROM photos WHERE dish=?", (dish,)).fetchone()[0] >= 12:
                return self.reply(409)
            con.execute("INSERT INTO photos VALUES(?,?,?)",
                        (secrets.token_hex(16),dish,stream.getvalue()))
            con.commit()
            return self.reply(201)

    do_GET = do_POST = do_DELETE = serve


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 3174), Album).serve_forever()
