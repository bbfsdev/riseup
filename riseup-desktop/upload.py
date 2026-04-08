#!/usr/bin/env python3
import http.server, cgi, os

SAVE_DIR = '/root/riseup'

class UploadHandler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header('Content-type', 'text/html')
        self.end_headers()
        self.wfile.write(b'''<!DOCTYPE html>
<html><body>
<h2>Upload file</h2>
<form method="POST" enctype="multipart/form-data">
  <input type="file" name="file" multiple><br><br>
  <input type="submit" value="Upload">
</form>
</body></html>''')

    def do_POST(self):
        form = cgi.FieldStorage(fp=self.rfile, headers=self.headers,
            environ={'REQUEST_METHOD': 'POST', 'CONTENT_TYPE': self.headers['Content-Type']})
        items = form['file']
        if not isinstance(items, list):
            items = [items]
        saved = []
        for item in items:
            dest = os.path.join(SAVE_DIR, os.path.basename(item.filename))
            with open(dest, 'wb') as f:
                f.write(item.file.read())
            saved.append(dest)
            print(f'[+] Saved: {dest}')
        self.send_response(200)
        self.end_headers()
        self.wfile.write(('\n'.join(f'Saved: {p}' for p in saved)).encode())

    def log_message(self, fmt, *args):
        print(f'[{self.address_string()}] ' + fmt % args)

if __name__ == '__main__':
    server = http.server.HTTPServer(('0.0.0.0', 8080), UploadHandler)
    print(f'Upload server running at http://0.0.0.0:8080')
    server.serve_forever()
