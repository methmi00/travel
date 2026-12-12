# Nehar Travels client portal

The site now has a password-protected client portal for editing public website copy and managing incoming quote and contact requests. It uses Python’s standard library and SQLite; there are no package installs.

## Start the site and portal locally

From the project folder, run:

```powershell
py backend\server.py
```

If an older server is already running on port 8000, stop it with `Ctrl+C` before starting this version.

Open the public site at [http://127.0.0.1:8000](http://127.0.0.1:8000) and the client portal at [http://127.0.0.1:8000/admin](http://127.0.0.1:8000/admin). Copy the one-run portal password printed in the terminal when the server starts. Keep that terminal open while using the site.

The server listens on this computer only. Open the site through the local server, not by double-clicking an HTML file.

## Portal features

- **Overview:** see counts for new requests, all requests, quote forms, and contact notes.
- **Requests:** search or filter submissions, review customer details, add private follow-up notes, and mark requests as new, contacted, or archived.
- **Website content:** edit connected headings, descriptions, destination names, package names, testimonial copy, and shared footer text. Save to publish those text changes to the public pages.
- **Export:** create a CSV copy of saved enquiries with `py backend\export_inquiries.py`. Add `--kind quote` or `--kind contact` to export one request type.

The database is stored at `.nehar-travels-data\inquiries.sqlite3`, outside the public `outputs` folder. The site editor changes text and headings; image uploads, layout changes, and package durations are not part of this portal yet. Form submissions appear in the portal inbox. The backend does not send email or WhatsApp notifications.

## Set a stable local portal password

The generated password changes whenever the server restarts. To choose a stable password in PowerShell, set an environment variable before starting the server:

```powershell
$env:NEHAR_ADMIN_PASSWORD = "use-a-long-unique-password-here"
py backend\server.py
```

Use a password at least 14 characters long. Set `NEHAR_COOKIE_SECURE=1` only when serving through HTTPS.

## Going live

This is still a local development server, not a production deployment. A remote client portal needs a Python-capable host, HTTPS, a persistent database, backups, and deployment-specific access controls. The built-in Python HTTP server should not be exposed to the public internet.
