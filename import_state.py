#!/usr/bin/env python3
"""One-off: push your old reading_state.json to the deployed site.
    python import_state.py https://your-project.vercel.app reading_state.json
"""
import json, sys, urllib.request

site = sys.argv[1].rstrip("/")
data = json.load(open(sys.argv[2], encoding="utf-8"))
for book, st in data.get("books", {}).items():
    body = json.dumps({"book": book, **st}).encode()
    req = urllib.request.Request(site + "/api/state", data=body, headers={"Content-Type": "application/json"}, method="POST")
    try:
        urllib.request.urlopen(req)
        print("imported", book)
    except Exception as e:
        print("FAILED  ", book, e)
