"""The fixed vocabulary of the Tri Turf tracker: content types and their checklists, stages, platforms,
pillars, the West Tennessee sod-season playbook, and starter lists. Plain data so it's easy to edit."""

STAGES = [
    ("idea", "Idea"), ("planned", "Planned"), ("production", "Shooting"), ("editing", "Editing"),
    ("review", "Review"), ("ready", "Ready"), ("scheduled", "Scheduled"), ("posted", "Posted"),
]
STAGE_KEYS = [k for k, _ in STAGES]

PLATFORMS = [
    ("facebook", "Facebook"), ("instagram", "Instagram"), ("tiktok", "TikTok"), ("youtube", "YouTube"),
    ("gbp", "Google Business"), ("website", "Website"), ("email", "Email"), ("nextdoor", "Nextdoor"),
]
PLATFORM_KEYS = [k for k, _ in PLATFORMS]

# kind: (label, default platforms, checklist)
KINDS = {
    "reel": ("Short video", ["instagram", "facebook", "tiktok"], [
        "Hook for the first 3 seconds", "Shot list", "Shoot vertical (9:16)", "Ingest + back up (2 copies)",
        "Edit under 30 seconds", "Text overlays + captions", "Music or trending audio", "Cover frame", "Approve"]),
    "video": ("Long video", ["youtube", "facebook"], [
        "Goal, audience and hook", "Script or talking points", "Shot list", "Gear packed, cards formatted", "Shoot",
        "Ingest + back up (2 copies)", "Rough cut", "Fine cut / picture lock", "Color", "Audio mix + music license",
        "Captions / subtitles", "Thumbnail", "Export 16:9 + 9:16 cutdown", "Review / approval", "Archive project + footage"]),
    "photo": ("Photo set", ["facebook", "instagram", "gbp"], [
        "Shot list", "Gear packed, cards formatted", "Shoot", "Ingest + back up (2 copies)", "Cull", "Edit in Lightroom",
        "Keywords + file names", "Export web + social sizes", "Upload to the library", "Pick hero shots"]),
    "post": ("Social post", ["facebook", "instagram"], [
        "Pick the photo or video", "Write caption + call to action", "Hashtags + location tag", "Approve"]),
    "gbp": ("Google Business post", ["gbp"], [
        "Photo (720x720 or bigger)", "Update, offer or event text", "Button link (with UTM)", "Post"]),
    "blog": ("Website article", ["website", "facebook"], [
        "Outline", "Draft", "Photos", "SEO title + description", "Publish", "Share on socials"]),
    "email": ("Email / newsletter", ["email"], ["Draft", "Images", "Test send", "Send"]),
    "print": ("Print / sign / flyer", [], ["Design", "Proof", "Approve", "Order or print", "Hand out / install"]),
    "ad": ("Paid ad", ["facebook", "instagram"], [
        "Audience + radius", "Creative", "Copy + call to action", "Budget + dates", "Launch", "Check results after 7 days"]),
    "website": ("Website change", ["website"], ["Plan", "Make the change", "Test on a phone", "Publish"]),
}

PILLARS = ["Projects (before/after)", "How-to & lawn tips", "On the farm", "Grass & products", "Customers & reviews",
           "Family & team", "Offers & booking", "Community"]

PRODUCTS = ["Bermuda", "Zoysia", "Fescue", "Bluegrass", "Big roll", "Pallet", "Delivery", "Installation"]

TASK_AREAS = ["Marketing", "IT", "Website", "Equipment", "Office", "Farm"]
TASK_STATUS = [("todo", "To do"), ("doing", "Doing"), ("waiting", "Waiting"), ("done", "Done")]

SYSTEM_KINDS = ["Account", "Domain", "Hosting", "Software", "Device", "Service"]
ASSET_KINDS = ["Logo", "Brand", "Photos", "Footage", "Template", "Music", "Font", "Document", "Other"]
SNIPPET_KINDS = ["Caption", "Call to action", "Hashtags", "Reply", "Bio"]
LEAD_SOURCES = ["Facebook", "Instagram", "TikTok", "YouTube", "Google", "Website", "Referral", "Repeat customer",
                "Drive-by / sign", "Nextdoor", "Other"]
LEAD_STATUS = [("new", "New"), ("quoted", "Quoted"), ("won", "Won"), ("lost", "Lost")]

# ---- orders + deliveries (1.0.1)
GRASSES = ["Bermuda", "Zoysia", "Fescue", "Bluegrass"]
ORDER_STATUS = [("quote", "Quote"), ("booked", "Booked"), ("cut", "Cut"), ("out", "Out for delivery"),
                ("delivered", "Delivered"), ("paid", "Paid"), ("cancelled", "Cancelled")]
ORDER_ACTIVE = ("booked", "cut", "out")
SERVICES = [("pickup", "Pickup at the farm"), ("delivery", "Delivery"), ("install", "Delivery + install")]
UNITS = [("pallet", "Pallets"), ("roll", "Big rolls"), ("sqft", "Square feet")]
# Placeholders until Preston fills in real numbers in Settings -> Pricing. Prices start at 0 on purpose.
DEFAULT_PRICING = {"pallet_sqft": 450, "roll_sqft": 500, "price": {g: 0 for g in GRASSES},
                   "delivery_base": 0, "per_mile": 0, "free_miles": 0, "install_sqft": 0, "tax_pct": 0}

DEFAULT_GEAR = ["Sony a1 II", "24-70mm f/2.8", "70-200mm f/2.8", "200-600mm", "Batteries charged", "Cards formatted",
                "Drone + batteries", "Gimbal", "Mic / audio", "ND filters", "Tripod", "Release form"]

# West Tennessee (Paris, TN) sod year. Warm-season grass (Bermuda, Zoysia) roots best late spring through summer;
# cool-season (Fescue, Bluegrass) does best laid in fall or early spring. Sod can go down any month the ground isn't frozen.
SEASON = {
    1: ("Plan the year", "Dormant Bermuda and Zoysia can still go down. Good month for farm and equipment stories.",
        ["Year-in-numbers recap from last season", "Equipment maintenance behind the scenes", "Why dormant sod is fine to lay in winter",
         "Meet the family: how Tri Turf started in 1991", "Book-early list for spring installs"]),
    2: ("Book spring early", "Spring calendar fills up. Push soil prep and early booking.",
        ["Soil testing through UT Extension, how and why", "Harvester prep on the farm", "Pallet vs big roll: which one fits your job",
         "Spring booking reminder with delivery radius", "What to do before your sod arrives"]),
    3: ("Fescue spring installs", "Cool-season installs and the first spring rush.",
        ["Fescue and Bluegrass spring installs", "Green-up watch: field updates", "How to measure your yard for sod",
         "Crew intro reel", "First big-roll job of the year"]),
    4: ("Spring rush", "Green-up. Installs pick up across the board.",
        ["Watering new sod: week 1 to week 3", "Before and after: spring install", "Time-lapse install",
         "Customer review spotlight", "Fresh cut daily: sunrise harvest"]),
    5: ("Warm-season season", "Bermuda and Zoysia are actively growing. Prime install window opens.",
        ["Bermuda vs Zoysia, side by side", "Sports field or big commercial job", "Graduation and party-ready lawns",
         "Mowing height for new sod", "Delivery day: loading the truck"]),
    6: ("Peak installs", "Busiest stretch. Keep posting short and often.",
        ["Watering in the heat", "Install crew day-in-the-life", "Drone flyover of the farm",
         "FAQ: how soon can I mow new sod", "Customer before and after"]),
    7: ("Summer care", "Heat and drought stress. Help customers keep new lawns alive.",
        ["Signs your new sod needs water (bluish-gray, wilting)", "4th of July post", "Early morning harvest footage",
         "Fertilizing new sod: when to start", "Zoysia shade tolerance explainer"]),
    8: ("Late summer + fall prep", "Last good window for warm-season. Start the fall Fescue push.",
        ["Back-to-school / football field turf", "Last call for Bermuda and Zoysia", "Fall Fescue pre-booking",
         "Farm field update", "Commercial project recap"]),
    9: ("Fall is for Fescue", "Best time of year to lay Fescue and Bluegrass.",
        ["Why fall is the best time for Fescue", "Fescue vs Bluegrass for shady yards", "Fall booking campaign",
         "Install time-lapse", "Customer review spotlight"]),
    10: ("Fall installs", "Cool-season installs peak. Great light for farm footage.",
         ["Fall color drone footage", "Before and after: fall Fescue", "Prepping your yard for winter",
          "Harvest and loading behind the scenes", "Team photo"]),
    11: ("Wind down + thank you", "Last Fescue installs. Thank customers.",
         ["Thanksgiving thank-you to customers", "Dormancy explained: why Bermuda turns tan", "Year-end commercial recap",
          "Ask happy customers for Google reviews", "Winter install FAQ"]),
    12: ("Year in review", "Recap the year and plant seeds for spring.",
         ["Year in review reel", "Christmas / holiday post", "Top 5 jobs of the year", "Plan next year's content",
          "Spring booking teaser"]),
}

STARTER_TASKS = [
    # (area, title, repeat_days, notes)
    ("Marketing", "Post an update to Google Business Profile", 7, "Once a week with a real photo beats daily filler."),
    ("Marketing", "Reply to reviews, comments and messages", 3, ""),
    ("Marketing", "Plan next week's posts", 7, "Fill the calendar from the board and the season ideas."),
    ("Marketing", "Ask recent installs for a Google review", 14, ""),
    ("Marketing", "Monthly content recap: what worked, leads by source", 30, "Insights on the Today tab."),
    ("Website", "Update the website's seasonal banner and photos", 90, ""),
    ("IT", "Back up photo and video cards to the NAS (2 copies)", 7, "Don't format a card until both copies exist."),
    ("IT", "Check the website and email still work, backups ran", 30, ""),
    ("IT", "Install updates on computers, phones and the router", 30, ""),
    ("IT", "Review account logins, 2FA and who has access", 90, "Use the Systems list. Remove anyone who left."),
    ("IT", "Test restoring a file from backup", 90, ""),
    ("Equipment", "Clean camera sensors and lenses, check batteries", 30, ""),
]

STARTER_SYSTEMS = [
    ("Website hosting", "Hosting"), ("Domain name", "Domain"), ("Business email", "Account"),
    ("Google Business Profile", "Account"), ("Facebook Page / Meta Business Suite", "Account"), ("Instagram", "Account"),
    ("TikTok", "Account"), ("YouTube", "Account"), ("Canva", "Software"), ("Adobe Creative Cloud", "Software"),
    ("Accounting software", "Software"), ("Business phone / text line", "Service"),
]

STARTER_SNIPPETS = [
    ("Call to action", "Book it", "Fresh cut daily. Call or text {phone} to get on the schedule."),
    ("Call to action", "Delivery", "Farm fresh sod delivered within 150 miles of Paris, TN. Pallets or big rolls."),
    ("Call to action", "Installed right", "Want it done for you? We install it right. Call {phone} for a quote."),
    ("Hashtags", "Everyday", "#TriTurf #SodFarm #FreshSod #ParisTN #WestTennessee #NewLawn"),
    ("Hashtags", "Grass types", "#Bermuda #Zoysia #Fescue #Bluegrass #Sod #LawnCare"),
    ("Reply", "Thanks for the review", "Thank you! We appreciate you choosing Tri Turf. Enjoy the new lawn."),
    ("Bio", "Short bio", "Family-owned sod farm in Paris, TN since 1991. Bermuda, Zoysia, Fescue and Bluegrass. "
                        "Delivery within 150 miles and installation."),
]
