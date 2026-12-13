"""JACK for Tri Turf: the local Ollama model drafts captions per platform, a shot list for a piece, or a
month of content ideas grounded in the sod season. Nothing leaves the network, and nothing is saved until
you pick what to keep."""
import json
import os
import re

import httpx

from . import playbook as pb
from . import store

DEFAULT_URL = os.environ.get("AI_URL", "")
DEFAULT_MODEL = os.environ.get("AI_MODEL", "") or "qwen3:14b"

VOICE = ("You write for Tri Turf Sod Farm, a family-owned sod farm in Paris, Tennessee, founded in 1991. "
         "They grow and sell Bermuda, Zoysia, Fescue and Bluegrass sod on pallets or big rolls, deliver within about "
         "150 miles, and install. Voice: local, friendly, plain-spoken, confident, a little country, never corporate. "
         "No hype words, no em dashes, no 'elevate', no 'game-changer'. Short sentences. Emojis sparingly (0-2). "
         "Useful phrases when they fit: fresh cut daily, farm fresh sod, delivered within 150 miles, installed right.")

PLATFORM_RULES = {
    "facebook": "Facebook: 1-3 short paragraphs, conversational, end with a clear call to action. 0-3 hashtags.",
    "instagram": "Instagram: strong first line, 1-2 short paragraphs, call to action, then 5-10 relevant hashtags on their own line.",
    "tiktok": "TikTok: one punchy line under 150 characters plus 3-5 hashtags.",
    "youtube": "YouTube: a searchable title on the first line, then a 2-4 sentence description with a call to action.",
    "gbp": "Google Business Profile: 1-3 plain sentences, no hashtags, mention Paris TN or the service area, under 750 characters.",
    "website": "Website: a short intro paragraph for a blog post or page section.",
    "email": "Email: a subject line on the first line, then 3-5 short sentences.",
    "nextdoor": "Nextdoor: neighborly, 2-3 sentences, no hashtags.",
}


def config():
    return {"url": str(store.conf("ai_url", "AI_URL", DEFAULT_URL) or "").rstrip("/"),
            "model": store.conf("ai_model", "AI_MODEL", DEFAULT_MODEL) or DEFAULT_MODEL}


def _brand():
    b = store.get("brand") or {}
    bits = []
    if b.get("phone"):
        bits.append(f"Phone: {b['phone']}.")
    if b.get("website"):
        bits.append(f"Website: {b['website']}.")
    if b.get("notes"):
        bits.append(f"Notes from the owner: {b['notes']}")
    return " ".join(bits)


async def models():
    c = config()
    if not c["url"]:
        return {"ok": False, "error": "Add JACK's Ollama address first", "models": []}
    async with httpx.AsyncClient(timeout=8) as cl:
        r = await cl.get(c["url"] + "/api/tags")
        r.raise_for_status()
        names = [m["name"] for m in r.json().get("models", [])]
    return {"ok": True, "models": names, "model": c["model"], "has_model": c["model"] in names}


async def _ask(prompt, schema, temperature=0.7):
    c = config()
    if not c["url"]:
        raise ValueError("Add JACK's Ollama address in Settings first")
    msgs = [{"role": "system", "content": VOICE + " " + _brand()}, {"role": "user", "content": prompt}]
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(240, connect=10)) as cl:
            body = {"model": c["model"], "stream": False, "format": schema, "think": False, "keep_alive": "10m",
                    "options": {"temperature": temperature, "num_ctx": 8192}, "messages": msgs}
            r = await cl.post(c["url"] + "/api/chat", json=body)
            if r.status_code == 400 and "think" in r.text:   # older Ollama without the think flag
                body.pop("think")
                msgs[-1]["content"] += "\n/no_think"
                r = await cl.post(c["url"] + "/api/chat", json=body)
            r.raise_for_status()
            content = r.json()["message"]["content"]
    except httpx.HTTPStatusError as e:
        raise ValueError(f"Ollama answered {e.response.status_code}: {e.response.text[:160]}")
    except httpx.TimeoutException:
        raise ValueError("JACK took longer than 4 minutes. Is the model loaded?")
    except httpx.HTTPError as e:
        raise ValueError(f"Can't reach Ollama at {c['url']} ({e.__class__.__name__})")
    content = re.sub(r"<think>.*?</think>", "", content, flags=re.S).strip()
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        raise ValueError("JACK's answer didn't parse. Try again.")


def _describe(item):
    kind = pb.KINDS.get(item.get("kind"), ("Post",))[0]
    bits = [f"Content type: {kind}.", f"Title: {item.get('title')}."]
    if item.get("pillar"):
        bits.append(f"Content pillar: {item['pillar']}.")
    if item.get("products"):
        bits.append(f"Products / services: {', '.join(item['products'])}.")
    if item.get("notes"):
        bits.append(f"Notes: {item['notes'][:1500]}")
    if item.get("campaign"):
        bits.append(f"Campaign: {item['campaign']['name']}.")
    return " ".join(bits)


async def captions(item, platforms, extra=""):
    platforms = [p for p in platforms if p in PLATFORM_RULES] or ["facebook", "instagram"]
    schema = {"type": "object", "properties": {"captions": {"type": "array", "items": {
        "type": "object", "properties": {"platform": {"type": "string", "enum": platforms}, "text": {"type": "string"}},
        "required": ["platform", "text"]}}}, "required": ["captions"]}
    rules = "\n".join(f"- {PLATFORM_RULES[p]}" for p in platforms)
    prompt = (f"Write one caption for each of these platforms: {', '.join(platforms)}.\n{rules}\n\n"
              f"About the post: {_describe(item)}\n{('Extra direction: ' + extra) if extra else ''}\n"
              "Return JSON with a captions array.")
    out = await _ask(prompt, schema)
    seen, res = set(), []
    for c in out.get("captions", []):
        if c.get("platform") in platforms and c["platform"] not in seen and str(c.get("text", "")).strip():
            seen.add(c["platform"])
            res.append({"platform": c["platform"], "text": c["text"].strip()})
    if not res:
        raise ValueError("JACK came back empty. Try again.")
    return res


async def shotlist(item, extra=""):
    schema = {"type": "object", "properties": {"shots": {"type": "array", "items": {"type": "string"}}}, "required": ["shots"]}
    prompt = (f"Make a practical shot list (8-14 shots) for this piece. Each line: the shot, framing or lens, and "
              f"any motion (drone, gimbal, time-lapse). Shooter has a Sony a1 II with 24-70, 70-200 and 200-600.\n"
              f"{_describe(item)}\n{('Extra direction: ' + extra) if extra else ''}")
    out = await _ask(prompt, schema, 0.6)
    shots = [str(s).strip()[:200] for s in out.get("shots", []) if str(s).strip()][:20]
    if not shots:
        raise ValueError("JACK came back empty. Try again.")
    return shots


async def ideas(month: int, count=8, extra="", recent=None):
    title, blurb, seeds = pb.SEASON[month]
    kinds = list(pb.KINDS)
    schema = {"type": "object", "properties": {"ideas": {"type": "array", "items": {
        "type": "object", "properties": {
            "title": {"type": "string"}, "kind": {"type": "string", "enum": kinds},
            "pillar": {"type": "string", "enum": pb.PILLARS}, "why": {"type": "string"},
            "products": {"type": "array", "items": {"type": "string", "enum": pb.PRODUCTS}}},
        "required": ["title", "kind", "pillar", "why"]}}}, "required": ["ideas"]}
    prompt = (f"Suggest {count} specific social content ideas for Tri Turf for the month of "
              f"{['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][month]} "
              f"in West Tennessee. Season focus: {title}. {blurb} Starting points: {'; '.join(seeds)}.\n"
              "Mix short videos, photo sets and posts; at least one Google Business post. Make each title concrete "
              "(what we film or show), and 'why' one sentence on what it does for the business.\n"
              f"{('Already planned, avoid repeats: ' + '; '.join(recent[:30])) if recent else ''}\n"
              f"{('Extra direction: ' + extra) if extra else ''}")
    out = await _ask(prompt, schema, 0.8)
    res = []
    for i in out.get("ideas", [])[:count]:
        if not str(i.get("title", "")).strip():
            continue
        res.append({"title": i["title"].strip()[:160], "kind": i.get("kind") if i.get("kind") in pb.KINDS else "post",
                    "pillar": i.get("pillar") if i.get("pillar") in pb.PILLARS else None,
                    "products": [p for p in i.get("products") or [] if p in pb.PRODUCTS], "why": str(i.get("why", ""))[:300]})
    if not res:
        raise ValueError("JACK came back empty. Try again.")
    return res
