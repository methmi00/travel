"""Editable website copy exposed to the Nehar Travels client portal."""


def field(key: str, label: str, default: str, *, help_text: str = "", multiline: bool = False, limit: int = 500) -> dict:
    return {
        "key": key,
        "label": label,
        "default": default,
        "help": help_text,
        "multiline": multiline,
        "limit": limit,
    }


CMS_GROUPS = [
    {
        "title": "Shared website copy",
        "description": "Small pieces of text used across the site.",
        "fields": [
            field("shared.footerTagline", "Footer description", "A field guide to slower, more personal journeys through Sri Lanka.", limit=240),
        ],
    },
    {
        "title": "Home page · Hero",
        "description": "The first message visitors see on the home page.",
        "fields": [
            field("home.hero.eyebrow", "Top line", "A LITTLE ISLAND, A WORLD OF ITS OWN", limit=120),
            field("home.hero.title", "Main title", "SRI LANKA", limit=100),
            field("home.hero.deck", "Short description", "CULTURE · WILDERNESS · THE INDIAN OCEAN", limit=160),
            field("home.hero.cta", "Main button", "GET MY FREE QUOTE", limit=60),
            field("home.inquiry.description", "Quick quote introduction", "Share the outline. We’ll help shape the rest around the places you want to see.", multiline=True, limit=400),
        ],
    },
    {
        "title": "Home page · About, reviews & contact",
        "description": "Edit the about story, reviews, FAQs, and contact introduction. Manage route cards in Listings.",
        "fields": [
            field("home.about.body1", "About paragraph 1", "Nehar Travels is built around a simple idea: a good journey leaves space for the place to surprise you. Our sample routes connect landscapes and stories, while leaving the days open enough to find your own rhythm.", multiline=True, limit=700),
            field("home.about.body2", "About paragraph 2", "We believe in thoughtful pacing, curious stops, and travel that listens to the people and places that make an island feel like itself.", multiline=True, limit=500),
            field("home.review.one", "Traveler note 1", "“The train through the hills was everything we hoped for. The slower days made the whole trip feel like ours.”", multiline=True, limit=500),
            field("home.review.two", "Traveler note 2", "“We loved how the ancient sites, forest mornings, and time by the sea all fit together without feeling rushed.”", multiline=True, limit=500),
            field("home.review.three", "Traveler note 3", "“Every day had a different rhythm. We came home with a camera full of green and no wish to hurry back.”", multiline=True, limit=500),
            field("home.faq.q1", "FAQ 1 · Question", "Can I change one of the sample packages?", limit=220),
            field("home.faq.a1", "FAQ 1 · Answer", "Yes. The routes are starting points. Use the inquiry form to share the places, pace, and kind of stay you have in mind.", multiline=True, limit=650),
            field("home.faq.q2", "FAQ 2 · Question", "How much time should I allow?", limit=220),
            field("home.faq.a2", "FAQ 2 · Answer", "A week works well for a more focused route. With ten days or more, you can usually combine highlands, heritage, and time by the coast at an easier pace.", multiline=True, limit=650),
            field("home.faq.q3", "FAQ 3 · Question", "Can the trip work for families or a small group?", limit=220),
            field("home.faq.a3", "FAQ 3 · Answer", "Routes can be adjusted for different ages, interests, and energy levels. Mention your group when you get in touch so the itinerary can be shaped around you.", multiline=True, limit=650),
            field("home.faq.q4", "FAQ 4 · Question", "Does the contact form send a message?", limit=220),
            field("home.faq.a4", "FAQ 4 · Answer", "Yes. Your message is submitted to the Nehar Travels server and saved for follow-up. You can also reach us through WhatsApp.", multiline=True, limit=650),
            field("home.contact.description", "Contact introduction", "Tell us what draws you to Sri Lanka. Send a note and we’ll start shaping a route around you.", multiline=True, limit=400),
        ],
    },
    {
        "title": "Destinations page · Introduction",
        "description": "Edit the destinations page hero and section introduction.",
        "fields": [
            field("destinations.hero.eyebrow", "Top line", "A SMALL ISLAND, MANY WORLDS", limit=120),
            field("destinations.hero.title", "Main title", "Find your\nkind of Sri Lanka.", multiline=True, limit=160),
            field("destinations.hero.description", "Hero description", "Ancient stone, cool green hills, open wilderness, and a long coast. Start with the places that call to you.", multiline=True, limit=400),
            field("destinations.hero.cta", "Hero button", "EXPLORE DESTINATIONS", limit=60),
            field("destinations.list.eyebrow", "Section top line", "CHOOSE A DIRECTION", limit=120),
            field("destinations.list.title", "Section heading", "Places to begin.", limit=160),
            field("destinations.list.description", "Section description", "Each stop has its own pace. Combine a few, or let one place hold the whole journey.", multiline=True, limit=400),
        ],
    },
    {
        "title": "Tour packages page · Introduction",
        "description": "Edit the tour packages page hero and section introduction.",
        "fields": [
            field("packages.hero.eyebrow", "Top line", "ROUTES · RHYTHMS · ROOM TO WANDER", limit=120),
            field("packages.hero.title", "Main title", "Journeys made\nto feel like yours.", multiline=True, limit=160),
            field("packages.hero.description", "Hero description", "Choose a route to begin. Leave the details open enough to make it your own.", multiline=True, limit=400),
            field("packages.hero.cta", "Hero button", "FIND YOUR ROUTE", limit=60),
            field("packages.list.eyebrow", "Section top line", "START WITH A SHAPE", limit=120),
            field("packages.list.title", "Section heading", "Routes for every rhythm.", limit=160),
            field("packages.list.description", "Section description", "These sample itineraries are starting points. Ask for a quote to adjust the pace, route, and stops around you.", multiline=True, limit=400),
        ],
    },
    {
        "title": "Quote page · Introduction",
        "description": "Edit the copy above the travel request form.",
        "fields": [
            field("quote.hero.eyebrow", "Top line", "A FEW DETAILS. A WORLD OF POSSIBILITY.", limit=120),
            field("quote.hero.title", "Main title", "Let’s plan\nyour island journey.", multiline=True, limit=160),
            field("quote.hero.description", "Hero description", "Tell us what you’re imagining. We’ll use your dates, group, and interests as a starting point.", multiline=True, limit=400),
            field("quote.intro.title", "Form introduction heading", "A better route begins with what matters to you.", limit=200),
            field("quote.intro.description", "Form introduction", "Share as much as you know. Dates and room details can be adjusted later.", multiline=True, limit=400),
        ],
    },
]

CMS_FIELDS = {item["key"]: item for group in CMS_GROUPS for item in group["fields"]}
CMS_DEFAULTS = {key: item["default"] for key, item in CMS_FIELDS.items()}

ITEM_DEFAULTS = {
    "destinations": [
        {
            "slug": "sigiriya", "name": "Sigiriya & Dambulla", "area": "01 · CULTURAL TRIANGLE",
            "kicker": "STONE · FOREST · FIRST LIGHT",
            "description": "Follow ancient paths through the island’s cultural heart, with time to look beyond the landmarks.",
            "imageUrl": "https://images.unsplash.com/photo-1559038331-02f4bae92a3d?auto=format&fit=crop&w=1000&q=84",
            "imageAlt": "Sigiriya above the forest canopy", "categories": ["culture"],
        },
        {
            "slug": "kandy", "name": "Kandy", "area": "02 · CENTRAL HILLS",
            "kicker": "GARDENS · HERITAGE · HILLS",
            "description": "A lively hill city and a natural pause between the Cultural Triangle and tea country.",
            "imageUrl": "https://images.unsplash.com/photo-1665849050332-8d5d7e59afb6?auto=format&fit=crop&w=1000&q=84",
            "imageAlt": "The Temple of the Sacred Tooth Relic in Kandy", "categories": ["culture", "highlands"],
        },
        {
            "slug": "ella", "name": "Ella", "area": "03 · HILL COUNTRY",
            "kicker": "RAILWAYS · RIDGELINES · TEA",
            "description": "Take the scenic route into a landscape of tea gardens, forest paths, and far-reaching views.",
            "imageUrl": "https://images.unsplash.com/photo-1559038267-bfa6d8d3a160?auto=format&fit=crop&w=1000&q=84",
            "imageAlt": "A blue train crossing Sri Lanka’s green hill country", "categories": ["highlands"],
        },
        {
            "slug": "nuwara-eliya", "name": "Nuwara Eliya", "area": "04 · TEA COUNTRY",
            "kicker": "COOL AIR · TEA ESTATES · SLOW DAYS",
            "description": "Make room for misty mornings and an unhurried look at the highland tea country.",
            "imageUrl": "https://images.unsplash.com/photo-1559038300-07cb5d6c3d27?auto=format&fit=crop&w=1000&q=84",
            "imageAlt": "Curving rows of tea across the highlands", "categories": ["highlands"],
        },
        {
            "slug": "galle", "name": "Galle", "area": "05 · SOUTHERN COAST",
            "kicker": "OLD WALLS · SALT AIR · OCEAN",
            "description": "Wander the old fort, then follow the coastline toward beaches, coves, and small towns.",
            "imageUrl": "https://images.unsplash.com/photo-1704797390682-76479a29dc9a?auto=format&fit=crop&w=1000&q=84",
            "imageAlt": "Galle Fort’s ramparts beside the Indian Ocean", "categories": ["coast"],
        },
        {
            "slug": "yala", "name": "Yala & the wild south", "area": "06 · WILD PLACES",
            "kicker": "FOREST · OPEN COUNTRY · WILDLIFE",
            "description": "Build in space for nature, open landscapes, and responsible wildlife experiences.",
            "imageUrl": "https://images.unsplash.com/photo-1677741447050-e166cf1a1f14?auto=format&fit=crop&w=1000&q=84",
            "imageAlt": "An Asian elephant moving through green forest", "categories": ["wildlife"],
        },
    ],
    "packages": [
        {
            "slug": "island-in-layers", "name": "The Island in Layers", "duration": "8 DAYS",
            "theme": "CULTURE & HIGHLANDS", "kicker": "A BALANCED FIRST JOURNEY",
            "description": "Connect the Cultural Triangle, Kandy, and the green hill country at an unhurried pace.",
            "routeLine": "SIGIRIYA · KANDY · ELLA",
            "imageUrl": "https://images.unsplash.com/photo-1559038331-02f4bae92a3d?auto=format&fit=crop&w=1000&q=84",
            "imageAlt": "Sigiriya and forest at dawn", "categories": ["classic"],
        },
        {
            "slug": "wild-heart", "name": "Follow the Wild", "duration": "10 DAYS",
            "theme": "WILDLIFE & WILDERNESS", "kicker": "OPEN COUNTRY & WILD QUIET",
            "description": "Pair forest and wildlife experiences with ancient places and a few slow days near the sea.",
            "routeLine": "CULTURAL TRIANGLE · WILD SOUTH · COAST",
            "imageUrl": "https://images.unsplash.com/photo-1677741447050-e166cf1a1f14?auto=format&fit=crop&w=1000&q=84",
            "imageAlt": "An Asian elephant walking through green forest", "categories": ["extended"],
        },
        {
            "slug": "coast-country", "name": "Coast & Country", "duration": "7 DAYS",
            "theme": "SOUTHERN COAST", "kicker": "SALT AIR & OLD STREETS",
            "description": "Wander Galle’s old streets, trace the southern shore, and keep space for unplanned stops.",
            "routeLine": "GALLE · SOUTHERN COAST · COLOMBO",
            "imageUrl": "https://images.unsplash.com/photo-1704797390682-76479a29dc9a?auto=format&fit=crop&w=1000&q=84",
            "imageAlt": "Galle Fort along the Indian Ocean", "categories": ["classic"],
        },
        {
            "slug": "tea-trails", "name": "Tea Trail Pause", "duration": "5 DAYS",
            "theme": "TEA COUNTRY", "kicker": "A DEEP BREATH IN THE HILLS",
            "description": "Slow down among tea gardens, hill towns, and the quiet views of the central highlands.",
            "routeLine": "KANDY · NUWARA ELIYA · ELLA",
            "imageUrl": "https://images.unsplash.com/photo-1559038300-07cb5d6c3d27?auto=format&fit=crop&w=1000&q=84",
            "imageAlt": "Tea gardens following the contours of a hill", "categories": ["short"],
        },
        {
            "slug": "southern-light", "name": "Southern Light", "duration": "6 DAYS",
            "theme": "COAST & WILDLIFE", "kicker": "A LITTLE OF LAND & SEA",
            "description": "Combine the coast’s old towns with a wildlife stop and a few open days by the water.",
            "routeLine": "GALLE · WILD SOUTH · MIRISSA",
            "imageUrl": "https://images.unsplash.com/photo-1704797390682-76479a29dc9a?auto=format&fit=crop&w=1000&q=84",
            "imageAlt": "A lighthouse above Galle’s ocean-facing ramparts", "categories": ["classic"],
        },
        {
            "slug": "grand-island", "name": "Grand Island Loop", "duration": "14 DAYS",
            "theme": "THE WHOLE ISLAND", "kicker": "A WIDER ISLAND LOOP",
            "description": "Bring together cultural landmarks, hill country, wildlife, and coastal time in one longer route.",
            "routeLine": "CULTURAL TRIANGLE · HIGHLANDS · SOUTH COAST",
            "imageUrl": "https://images.unsplash.com/photo-1559038267-bfa6d8d3a160?auto=format&fit=crop&w=1000&q=84",
            "imageAlt": "A blue train crossing a green Sri Lankan valley", "categories": ["extended"],
        },
    ],
}
