import asyncio
import json
import sys

async def scrape(target_url: str):
    try:
        import nodriver as uc
    except ImportError:
        print(json.dumps({"ok": False, "error": "nodriver not installed", "items": []}))
        return

    browser = None
    try:
        browser = await uc.start(
            headless=False,
            browser_args=[
                "--window-position=-32000,-32000",
                "--window-size=800,600",
                "--no-first-run",
                "--no-default-browser-check",
                "--disable-notifications",
            ]
        )
        page = await browser.get(target_url)

        marker = '<script id="__NEXT_DATA__" type="application/json">'
        content = ""
        for _ in range(15):
            await asyncio.sleep(1)
            content = await page.evaluate("document.documentElement.outerHTML")
            if marker in content:
                break

        if marker not in content:
            print(json.dumps({"ok": False, "error": "Cloudflare block: __NEXT_DATA__ not found", "items": []}))
            return

        idx = content.find(marker)
        end = content.find("</script>", idx)
        data = json.loads(content[idx + len(marker):end])

        props = data.get("props", {}).get("pageProps", {})
        ssr_hits = props.get("ssrHits", [])

        items = []
        for hit in ssr_hits:
            info = hit.get("job_information") or {}
            company = hit.get("enriched_company_data") or {}
            processed = hit.get("v5_processed_job_data") or {}
            org = hit.get("attributed_org") or {}

            obj_id = hit.get("objectID") or hit.get("requisition_id")
            if not obj_id:
                continue
            if hit.get("is_expired"):
                continue

            title = (info.get("title") or processed.get("core_job_title") or "İlan").strip()
            institution = (
                company.get("name")
                or processed.get("company_name")
                or org.get("name")
                or "Özel Sektör"
            ).strip()

            workplace_type = (processed.get("workplace_type") or "").strip()
            location = (processed.get("formatted_workplace_location") or "").strip()
            department = " • ".join(filter(None, [workplace_type, location]))

            commitment = processed.get("commitment") or []
            if isinstance(commitment, list):
                employment_type = ", ".join(commitment)
            else:
                employment_type = str(commitment)

            website = (
                company.get("homepage_uri")
                or processed.get("company_website")
                or org.get("website")
                or ""
            ).replace("https://", "").replace("http://", "").split("/")[0]
            logo_path = f"https://www.google.com/s2/favicons?domain={website}&sz=128" if website else ""

            apply_url = hit.get("apply_url") or f"https://hiringcafe.com/job/{obj_id}"
            pub_date = processed.get("estimated_publish_date")

            items.append({
                "externalId": f"hiringcafe_{obj_id}",
                "title": title,
                "institution": institution,
                "department": department,
                "employmentType": employment_type,
                "listingType": 2,
                "status": "Aktif",
                "keyword": "php",
                "startDate": pub_date,
                "endDate": None,
                "applyUrl": apply_url,
                "logoPath": logo_path,
            })

        print(json.dumps({"ok": True, "count": len(items), "items": items}, ensure_ascii=False))

    except Exception as e:
        print(json.dumps({"ok": False, "error": str(e), "items": []}))
    finally:
        if browser:
            try:
                browser.stop()
            except Exception:
                pass


if __name__ == "__main__":
    url = sys.argv[1] if len(sys.argv) > 1 else "https://hiringcafe.com/?searchState=%7B%22searchQuery%22%3A%22php%22%7D"
    asyncio.run(scrape(url))
