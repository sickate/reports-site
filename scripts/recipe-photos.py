"""Public recipe photo service. Bind only to loopback behind the site's TLS proxy."""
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
dishes = set(Path(__file__).with_name("dishes.txt").read_text().splitlines())
db = root / "album.sqlite"
with closing(sqlite3.connect(db)) as conn:
    conn.execute("CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY,dish TEXT NOT NULL,image BLOB NOT NULL)")
    conn.execute("CREATE TABLE IF NOT EXISTS owners(id TEXT PRIMARY KEY, secret TEXT NOT NULL)")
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
        match = re.fullmatch(r"/api/recipe-photos/([^/?]{1,900})(?:/([a-f0-9]{32}))?", self.path)
        if not match:
            return self.reply(404)
        dish, pid = unquote(match[1]), match[2]
        if dish not in dishes:
            return self.reply(404)
        with closing(sqlite3.connect(db)) as con, con:
            if self.command == "GET" and not pid:
                items = con.execute("SELECT id,image FROM photos WHERE dish=? ORDER BY rowid", (dish,))
                return self.reply(200, [{"id": k, "src": "data:image/jpeg;base64," +
                                         base64.b64encode(v).decode()} for k,v in items])
            if self.command == "DELETE" and pid:
                owner = con.execute("SELECT secret FROM owners WHERE id=?", (pid,)).fetchone()
                if not owner or not secrets.compare_digest(owner[0].encode(), self.headers.get("X-Delete-Key","").encode()):
                    return self.reply(403)
                if not con.execute("SELECT 1 FROM photos WHERE id=? AND dish=?", (pid,dish)).fetchone():
                    return self.reply(404)
                con.execute("DELETE FROM owners WHERE id=?", (pid,))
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
            photo_id, secret = secrets.token_hex(16), secrets.token_hex(32)
            con.execute("INSERT INTO owners VALUES(?,?)", (photo_id,secret))
            con.execute("INSERT INTO photos VALUES(?,?,?)",
                        (photo_id,dish,stream.getvalue()))
            con.commit()
            return self.reply(201, {"id":photo_id, "deleteKey":secret})

    do_GET = do_POST = do_DELETE = serve


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 3174), Album).serve_forever()
