"""Local Nehar Travels website server, CMS API, and password-protected client portal."""

from __future__ import annotations

import argparse
import hmac
import json
import os
import re
import secrets
import sqlite3
import time
from datetime import date, datetime, timezone
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from content import CMS_FIELDS, CMS_GROUPS, ITEM_DEFAULTS


PROJECT_ROOT = Path(__file__).resolve().parent.parent
SITE_ROOT = PROJECT_ROOT / "outputs"
DATA_ROOT = PROJECT_ROOT / ".nehar-travels-data"
DATABASE_PATH = DATA_ROOT / "inquiries.sqlite3"
MAX_BODY_BYTES = 24_000
SESSION_COOKIE = "NeharTravelsSession"
SESSION_TTL_SECONDS = 12 * 60 * 60
SESSIONS: dict[str, float] = {}
LOGIN_FAILURES: dict[str, list[float]] = {}
ADMIN_PASSWORD: str | None = None
ADMIN_COOKIE_SECURE = os.environ.get("NEHAR_COOKIE_SECURE") == "1"

ACCOMMODATIONS = {"Flexible", "Guesthouses", "Boutique stays", "Resorts"}
ROOM_TYPES = {"Flexible", "Single", "Double", "Twin", "Family", "Multiple room types"}
INTERESTS = {
    "Culture & heritage", "Wildlife", "Hill country", "Beaches",
    "Food & local life", "Adventure", "Scenic railways", "Slow travel",
}
CONTACT_INTERESTS = {
    "Culture & highlands", "Wildlife & wilderness", "Southern coast", "A little of everything",
}
EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
INQUIRY_ID_PATTERN = re.compile(r"^/api/admin/inquiries/(\d+)$")
ITEMS_API_PATTERN = re.compile(r"^/api/admin/items/(destinations|packages)$")
SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
ITEM_CATEGORIES = {
    "destinations": {"culture", "highlands", "coast", "wildlife"},
    "packages": {"short", "classic", "extended"},
}


class InvalidSubmission(ValueError):
    """Raised when a request fails server-side validation."""


def text_field(data: dict, key: str, label: str, *, required: bool = False, maximum: int = 500) -> str:
    value = data.get(key, "")
    if value is None:
        value = ""
    if not isinstance(value, str):
        raise InvalidSubmission(f"{label} is invalid.")
    value = value.strip()
    if required and not value:
        raise InvalidSubmission(f"{label} is required.")
    if len(value) > maximum:
        raise InvalidSubmission(f"{label} must be {maximum} characters or fewer.")
    return value


def email_field(data: dict) -> str:
    email = text_field(data, "email", "Email address", required=True, maximum=254)
    if not EMAIL_PATTERN.fullmatch(email):
        raise InvalidSubmission("Enter a valid email address.")
    return email


def integer_field(data: dict, key: str, label: str, *, minimum: int, maximum: int, default: int | None = None) -> int | None:
    value = data.get(key, "")
    if value in (None, ""):
        return default
    if isinstance(value, bool):
        raise InvalidSubmission(f"{label} is invalid.")
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise InvalidSubmission(f"{label} must be a whole number.") from None
    if number < minimum or number > maximum:
        raise InvalidSubmission(f"{label} must be between {minimum} and {maximum}.")
    return number


def choice_field(data: dict, key: str, label: str, allowed: set[str], *, default: str | None = None) -> str:
    value = text_field(data, key, label, required=default is None, maximum=100) or (default or "")
    if value not in allowed:
        raise InvalidSubmission(f"Choose a valid option for {label.lower()}.")
    return value


def validate_quote(data: dict) -> dict:
    arrival_text = text_field(data, "arrival", "Date of arrival", required=True, maximum=10)
    departure_text = text_field(data, "departure", "Date of departure", required=True, maximum=10)
    try:
        arrival = date.fromisoformat(arrival_text)
        departure = date.fromisoformat(departure_text)
    except ValueError:
        raise InvalidSubmission("Enter valid arrival and departure dates.") from None
    if arrival < date.today():
        raise InvalidSubmission("Date of arrival cannot be in the past.")
    if departure <= arrival:
        raise InvalidSubmission("Date of departure must be after arrival.")

    guests = integer_field(data, "guests", "Number of guests", minimum=1, maximum=20, default=2)
    children = integer_field(data, "children", "Children in the group", minimum=0, maximum=20, default=0)
    if children > guests:
        raise InvalidSubmission("Children cannot exceed the total number of guests.")
    rooms = integer_field(data, "rooms", "Number of rooms", minimum=1, maximum=10)

    interests_value = data.get("interests", [])
    if interests_value is None:
        interests_value = []
    if not isinstance(interests_value, list) or len(interests_value) > len(INTERESTS):
        raise InvalidSubmission("Choose valid travel interests.")
    interests: list[str] = []
    for interest in interests_value:
        if not isinstance(interest, str) or interest not in INTERESTS:
            raise InvalidSubmission("Choose valid travel interests.")
        if interest not in interests:
            interests.append(interest)

    return {
        "arrival": arrival.isoformat(),
        "departure": departure.isoformat(),
        "guests": guests,
        "children": children,
        "rooms": rooms,
        "roomType": choice_field(data, "roomType", "Room arrangement", ROOM_TYPES, default="Flexible"),
        "roomNotes": text_field(data, "roomNotes", "Room notes", maximum=1000),
        "accommodation": choice_field(data, "accommodation", "Accommodation preference", ACCOMMODATIONS),
        "interests": interests,
        "fullName": text_field(data, "fullName", "Full name", required=True, maximum=120),
        "email": email_field(data),
        "phone": text_field(data, "phone", "Phone number", maximum=40),
        "country": text_field(data, "country", "Country of residence", maximum=100),
        "notes": text_field(data, "notes", "Additional notes", maximum=2000),
        "startingPoint": text_field(data, "startingPoint", "Starting point", maximum=150),
    }


def validate_contact(data: dict) -> dict:
    return {
        "name": text_field(data, "name", "Name", required=True, maximum=120),
        "email": email_field(data),
        "interest": choice_field(data, "interest", "Travel interest", CONTACT_INTERESTS),
        "message": text_field(data, "message", "Message", required=True, maximum=3000),
    }


def initialize_database() -> None:
    DATA_ROOT.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DATABASE_PATH) as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS inquiries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                kind TEXT NOT NULL CHECK (kind IN ('quote', 'contact')),
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                payload TEXT NOT NULL,
                received_at TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'new',
                internal_note TEXT NOT NULL DEFAULT ''
            )
            """
        )
        columns = {row[1] for row in connection.execute("PRAGMA table_info(inquiries)")}
        if "status" not in columns:
            connection.execute("ALTER TABLE inquiries ADD COLUMN status TEXT NOT NULL DEFAULT 'new'")
        if "internal_note" not in columns:
            connection.execute("ALTER TABLE inquiries ADD COLUMN internal_note TEXT NOT NULL DEFAULT ''")
        connection.execute("CREATE INDEX IF NOT EXISTS inquiries_received_at ON inquiries(received_at)")
        connection.execute("CREATE TABLE IF NOT EXISTS site_content (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS site_items (
                kind TEXT NOT NULL CHECK (kind IN ('destinations', 'packages')),
                slug TEXT NOT NULL,
                position INTEGER NOT NULL,
                payload TEXT NOT NULL,
                PRIMARY KEY (kind, slug)
            )
            """
        )
        connection.execute("CREATE TABLE IF NOT EXISTS site_item_sets (kind TEXT PRIMARY KEY, initialized_at TEXT NOT NULL)")


def save_inquiry(kind: str, payload: dict) -> None:
    display_name = payload.get("fullName") or payload.get("name") or ""
    received_at = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with sqlite3.connect(DATABASE_PATH, timeout=5) as connection:
        connection.execute(
            "INSERT INTO inquiries (kind, name, email, payload, received_at) VALUES (?, ?, ?, ?, ?)",
            (kind, display_name, payload["email"], json.dumps(payload, ensure_ascii=False), received_at),
        )


def saved_content() -> dict[str, str]:
    with sqlite3.connect(DATABASE_PATH) as connection:
        rows = connection.execute("SELECT key, value FROM site_content").fetchall()
    return {key: value for key, value in rows}


def get_listing_items(kind: str) -> list[dict]:
    with sqlite3.connect(DATABASE_PATH) as connection:
        initialized = connection.execute("SELECT 1 FROM site_item_sets WHERE kind = ?", (kind,)).fetchone()
        if not initialized:
            return ITEM_DEFAULTS[kind]
        rows = connection.execute(
            "SELECT payload FROM site_items WHERE kind = ? ORDER BY position, slug", (kind,)
        ).fetchall()
    return [json.loads(row[0]) for row in rows]


def validate_listing_items(kind: str, items: object) -> list[dict]:
    if not isinstance(items, list) or len(items) > 60:
        raise InvalidSubmission("A list can contain up to 60 items.")
    cleaned: list[dict] = []
    seen_slugs: set[str] = set()
    for index, item in enumerate(items):
        if not isinstance(item, dict):
            raise InvalidSubmission("Each listing must be a set of fields.")
        name = text_field(item, "name", "Name", required=True, maximum=120)
        slug = text_field(item, "slug", "URL slug", maximum=60) or re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
        if not SLUG_PATTERN.fullmatch(slug):
            raise InvalidSubmission("Use lowercase letters, numbers, and hyphens for each URL slug.")
        if slug in seen_slugs:
            raise InvalidSubmission("Each listing needs a unique URL slug.")
        seen_slugs.add(slug)
        categories_value = item.get("categories", [])
        if not isinstance(categories_value, list) or not categories_value:
            raise InvalidSubmission(f"Choose at least one category for {name}.")
        if any(not isinstance(value, str) or value not in ITEM_CATEGORIES[kind] for value in categories_value):
            raise InvalidSubmission(f"Choose a valid category for {name}.")
        categories = list(dict.fromkeys(categories_value))
        image_url = text_field(item, "imageUrl", "Image URL", required=True, maximum=1000)
        parsed_image = urlparse(image_url)
        if parsed_image.scheme != "https" or not parsed_image.hostname or parsed_image.username or parsed_image.password:
            raise InvalidSubmission(f"Use a secure https image URL for {name}.")
        image_alt = text_field(item, "imageAlt", "Image description", required=True, maximum=220)
        description = text_field(item, "description", "Description", required=True, maximum=600)
        base = {
            "slug": slug,
            "name": name,
            "description": description,
            "imageUrl": image_url,
            "imageAlt": image_alt,
            "categories": categories,
            "position": index,
        }
        if kind == "destinations":
            base.update({
                "area": text_field(item, "area", "Location label", maximum=120),
                "kicker": text_field(item, "kicker", "Short label", maximum=140),
            })
        else:
            base.update({
                "duration": text_field(item, "duration", "Trip length", required=True, maximum=40),
                "theme": text_field(item, "theme", "Trip theme", required=True, maximum=120),
                "kicker": text_field(item, "kicker", "Short label", maximum=140),
                "routeLine": text_field(item, "routeLine", "Route stops", maximum=200),
            })
        cleaned.append(base)
    return cleaned


def save_listing_items(kind: str, values: object) -> None:
    items = validate_listing_items(kind, values)
    initialized_at = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with sqlite3.connect(DATABASE_PATH, timeout=5) as connection:
        connection.execute("DELETE FROM site_items WHERE kind = ?", (kind,))
        connection.executemany(
            "INSERT INTO site_items (kind, slug, position, payload) VALUES (?, ?, ?, ?)",
            [
                (kind, item["slug"], item["position"], json.dumps(item, ensure_ascii=False))
                for item in items
            ],
        )
        connection.execute(
            "INSERT INTO site_item_sets (kind, initialized_at) VALUES (?, ?) ON CONFLICT(kind) DO UPDATE SET initialized_at = excluded.initialized_at",
            (kind, initialized_at),
        )


def save_content(values: dict) -> None:
    if not isinstance(values, dict):
        raise InvalidSubmission("Website copy must be sent as a collection of fields.")
    unknown = set(values) - set(CMS_FIELDS)
    if unknown:
        raise InvalidSubmission("Some content fields are not recognized. Reload the portal and try again.")
    cleaned: dict[str, str] = {}
    for key, value in values.items():
        if not isinstance(value, str):
            raise InvalidSubmission("Website copy must be text.")
        value = value.strip()
        if len(value) > CMS_FIELDS[key]["limit"]:
            raise InvalidSubmission(f"{CMS_FIELDS[key]['label']} is too long.")
        cleaned[key] = value
    with sqlite3.connect(DATABASE_PATH, timeout=5) as connection:
        connection.executemany(
            "INSERT INTO site_content (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            cleaned.items(),
        )


def configure_admin_password() -> None:
    global ADMIN_PASSWORD
    configured = os.environ.get("NEHAR_ADMIN_PASSWORD")
    if configured:
        if len(configured) < 14:
            raise SystemExit("NEHAR_ADMIN_PASSWORD must be at least 14 characters long.")
        ADMIN_PASSWORD = configured
        print("Client portal password loaded from NEHAR_ADMIN_PASSWORD.")
        return
    ADMIN_PASSWORD = secrets.token_urlsafe(20)
    print("Client portal password for this run (copy it now):")
    print(ADMIN_PASSWORD)


class SiteHandler(SimpleHTTPRequestHandler):
    server_version = "NeharTravels"
    sys_version = ""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(SITE_ROOT), **kwargs)

    def end_headers(self) -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        super().end_headers()

    def send_json(self, status: int, payload: dict, *, headers: dict[str, str] | None = None) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for name, value in (headers or {}).items():
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)

    def read_json(self) -> dict:
        content_type = self.headers.get("Content-Type", "").split(";", 1)[0].strip().lower()
        if content_type != "application/json":
            raise InvalidSubmission("Send the form as JSON.")
        try:
            content_length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise InvalidSubmission("Request size is invalid.") from None
        if content_length < 1 or content_length > MAX_BODY_BYTES:
            raise InvalidSubmission("Request is empty or too large.")
        try:
            value = json.loads(self.rfile.read(content_length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise InvalidSubmission("Request body is invalid.") from None
        if not isinstance(value, dict):
            raise InvalidSubmission("Request body must be an object.")
        return value

    def same_origin(self) -> bool:
        origin = self.headers.get("Origin")
        if not origin:
            return True
        return urlparse(origin).netloc.lower() == self.headers.get("Host", "").lower()

    def admin_token(self) -> str | None:
        cookies = SimpleCookie()
        try:
            cookies.load(self.headers.get("Cookie", ""))
        except Exception:
            return None
        morsel = cookies.get(SESSION_COOKIE)
        return morsel.value if morsel else None

    def require_admin(self) -> bool:
        token = self.admin_token()
        expires = SESSIONS.get(token or "", 0)
        if expires <= time.time():
            if token:
                SESSIONS.pop(token, None)
            self.send_json(401, {"ok": False, "error": "Please sign in to the client portal."})
            return False
        return True

    def new_cookie(self, token: str) -> str:
        secure = "; Secure" if ADMIN_COOKIE_SECURE else ""
        return f"{SESSION_COOKIE}={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age={SESSION_TTL_SECONDS}{secure}"

    def clear_cookie(self) -> str:
        secure = "; Secure" if ADMIN_COOKIE_SECURE else ""
        return f"{SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0{secure}"

    def login(self) -> None:
        if not self.same_origin():
            self.send_json(403, {"ok": False, "error": "Sign-in request was rejected."})
            return
        address = self.client_address[0]
        now = time.time()
        recent = [stamp for stamp in LOGIN_FAILURES.get(address, []) if stamp > now - 900]
        LOGIN_FAILURES[address] = recent
        if len(recent) >= 5:
            self.send_json(429, {"ok": False, "error": "Too many attempts. Wait 15 minutes and try again."})
            return
        try:
            submitted = self.read_json()
            password = submitted.get("password", "")
            if not isinstance(password, str) or ADMIN_PASSWORD is None:
                raise InvalidSubmission("Enter the client portal password.")
        except InvalidSubmission as error:
            self.send_json(400, {"ok": False, "error": str(error)})
            return
        if not hmac.compare_digest(password.encode("utf-8"), ADMIN_PASSWORD.encode("utf-8")):
            LOGIN_FAILURES[address].append(now)
            self.send_json(401, {"ok": False, "error": "That password didn’t match. Try again."})
            return
        LOGIN_FAILURES.pop(address, None)
        token = secrets.token_urlsafe(32)
        SESSIONS[token] = now + SESSION_TTL_SECONDS
        self.send_json(200, {"ok": True}, headers={"Set-Cookie": self.new_cookie(token)})

    def list_inquiries(self, kind: str) -> None:
        if not self.require_admin():
            return
        if kind not in {"all", "quote", "contact"}:
            self.send_json(400, {"ok": False, "error": "Choose a valid request type."})
            return
        with sqlite3.connect(DATABASE_PATH) as connection:
            connection.row_factory = sqlite3.Row
            if kind == "all":
                rows = connection.execute(
                    "SELECT id, kind, name, email, payload, received_at, status, internal_note FROM inquiries ORDER BY id DESC LIMIT 500"
                ).fetchall()
            else:
                rows = connection.execute(
                    "SELECT id, kind, name, email, payload, received_at, status, internal_note FROM inquiries WHERE kind = ? ORDER BY id DESC LIMIT 500",
                    (kind,),
                ).fetchall()
            totals = connection.execute(
                "SELECT COUNT(*), SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END), SUM(CASE WHEN kind = 'quote' THEN 1 ELSE 0 END), SUM(CASE WHEN kind = 'contact' THEN 1 ELSE 0 END) FROM inquiries"
            ).fetchone()
        items = []
        for row in rows:
            items.append({
                "id": row["id"],
                "kind": row["kind"],
                "name": row["name"],
                "email": row["email"],
                "payload": json.loads(row["payload"]),
                "receivedAt": row["received_at"],
                "status": row["status"],
                "internalNote": row["internal_note"],
            })
        total, new_count, quote_count, contact_count = totals
        self.send_json(200, {
            "ok": True,
            "items": items,
            "counts": {"all": total or 0, "new": new_count or 0, "quote": quote_count or 0, "contact": contact_count or 0},
        })

    def get_admin_content(self) -> None:
        if not self.require_admin():
            return
        saved = saved_content()
        groups = []
        for group in CMS_GROUPS:
            groups.append({
                "title": group["title"],
                "description": group["description"],
                "fields": [
                    {**item, "value": saved.get(item["key"], item["default"])}
                    for item in group["fields"]
                ],
            })
        self.send_json(200, {"ok": True, "groups": groups})

    def get_admin_items(self, kind: str) -> None:
        if not self.require_admin():
            return
        self.send_json(200, {"ok": True, "items": get_listing_items(kind)})

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        if path in {"/admin", "/admin/"}:
            self.send_response(302)
            self.send_header("Location", "/admin.html")
            self.end_headers()
            return
        if path == "/api/health":
            self.send_json(200, {"ok": True, "service": "Nehar Travels"})
            return
        if path == "/api/content":
            self.send_json(200, saved_content())
            return
        if path in {"/api/items/destinations", "/api/items/packages"}:
            kind = path.rsplit("/", 1)[-1]
            self.send_json(200, {"items": get_listing_items(kind)})
            return
        if path == "/api/admin/session":
            if self.require_admin():
                self.send_json(200, {"ok": True, "authenticated": True})
            return
        if path == "/api/admin/content":
            self.get_admin_content()
            return
        items_match = ITEMS_API_PATTERN.fullmatch(path)
        if items_match:
            self.get_admin_items(items_match.group(1))
            return
        if path == "/api/admin/inquiries":
            kind = parse_qs(parsed.query).get("kind", ["all"])[0]
            self.list_inquiries(kind)
            return
        if path.startswith("/api/"):
            self.send_json(404, {"ok": False, "error": "Endpoint not found."})
            return
        super().do_GET()

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/admin/login":
            self.login()
            return
        if path == "/api/admin/logout":
            if not self.same_origin():
                self.send_json(403, {"ok": False, "error": "Sign-out request was rejected."})
                return
            token = self.admin_token()
            if token:
                SESSIONS.pop(token, None)
            self.send_json(200, {"ok": True}, headers={"Set-Cookie": self.clear_cookie()})
            return
        endpoint = {"/api/quotes": ("quote", validate_quote), "/api/contact": ("contact", validate_contact)}.get(path)
        if endpoint is None:
            self.send_json(404, {"ok": False, "error": "Endpoint not found."})
            return
        try:
            submitted = self.read_json()
            kind, validator = endpoint
            save_inquiry(kind, validator(submitted))
        except InvalidSubmission as error:
            self.send_json(400, {"ok": False, "error": str(error)})
            return
        except Exception:
            self.log_error("Could not save an inquiry.")
            self.send_json(500, {"ok": False, "error": "We couldn’t save your request. Please try again."})
            return
        self.send_json(201, {"ok": True, "message": "Your request was received."})

    def do_PUT(self) -> None:
        path = urlparse(self.path).path
        items_match = ITEMS_API_PATTERN.fullmatch(path)
        if path != "/api/admin/content" and not items_match:
            self.send_json(404, {"ok": False, "error": "Endpoint not found."})
            return
        if not self.same_origin():
            self.send_json(403, {"ok": False, "error": "Content update was rejected."})
            return
        if not self.require_admin():
            return
        try:
            submitted = self.read_json()
            if path == "/api/admin/content":
                save_content(submitted.get("values", {}))
            else:
                save_listing_items(items_match.group(1), submitted.get("items"))
        except InvalidSubmission as error:
            self.send_json(400, {"ok": False, "error": str(error)})
            return
        except Exception:
            self.log_error("Could not save website content.")
            self.send_json(500, {"ok": False, "error": "We couldn’t save those changes. Please try again."})
            return
        message = "Website copy saved." if path == "/api/admin/content" else "Listings saved."
        self.send_json(200, {"ok": True, "message": message})

    def do_PATCH(self) -> None:
        match = INQUIRY_ID_PATTERN.fullmatch(urlparse(self.path).path)
        if not match:
            self.send_json(404, {"ok": False, "error": "Endpoint not found."})
            return
        if not self.same_origin():
            self.send_json(403, {"ok": False, "error": "Request update was rejected."})
            return
        if not self.require_admin():
            return
        try:
            submitted = self.read_json()
            updates = {}
            if "status" in submitted:
                status = submitted["status"]
                if not isinstance(status, str) or status not in {"new", "contacted", "archived"}:
                    raise InvalidSubmission("Choose a valid request status.")
                updates["status"] = status
            if "internalNote" in submitted:
                note = submitted["internalNote"]
                if not isinstance(note, str) or len(note) > 2000:
                    raise InvalidSubmission("Internal notes must be 2,000 characters or fewer.")
                updates["internal_note"] = note.strip()
            if not updates:
                raise InvalidSubmission("Choose a status or add an internal note.")
            assignments = ", ".join(f"{key} = ?" for key in updates)
            with sqlite3.connect(DATABASE_PATH, timeout=5) as connection:
                cursor = connection.execute(
                    f"UPDATE inquiries SET {assignments} WHERE id = ?",
                    (*updates.values(), int(match.group(1))),
                )
                if cursor.rowcount == 0:
                    self.send_json(404, {"ok": False, "error": "That request could not be found."})
                    return
        except InvalidSubmission as error:
            self.send_json(400, {"ok": False, "error": str(error)})
            return
        except Exception:
            self.log_error("Could not update a request.")
            self.send_json(500, {"ok": False, "error": "We couldn’t update that request. Please try again."})
            return
        self.send_json(200, {"ok": True, "message": "Request updated."})

    def log_message(self, format: str, *args) -> None:
        # Avoid putting customer names, emails, or form contents in server logs.
        super().log_message(format, *args)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the Nehar Travels website and client portal.")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (default: localhost only).")
    parser.add_argument("--port", type=int, default=8000, help="Port to serve on (default: 8000).")
    args = parser.parse_args()

    if not SITE_ROOT.is_dir():
        raise SystemExit(f"Site folder not found: {SITE_ROOT}")
    initialize_database()
    configure_admin_password()
    server = ThreadingHTTPServer((args.host, args.port), SiteHandler)
    print(f"Nehar Travels is running at http://{args.host}:{args.port}")
    print(f"Client portal: http://{args.host}:{args.port}/admin")
    print("Press Ctrl+C to stop the server.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping Nehar Travels server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
