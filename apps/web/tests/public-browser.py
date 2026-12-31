"""Smoke-test the actual Next.js build without connecting to any hosted database."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
base=os.environ.get("QA_BASE","http://127.0.0.1:3010")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":1440,"height":960})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    for path in ("/","/login","/register","/forgot-password","/verify-email","/privacy","/terms"):
        result=page.goto(base+path,wait_until="networkidle")
        assert result and result.status==200,(path,result.status if result else None)
        expect(page.locator("h1").first).to_be_visible()
        for width in (1440,768,390,320):
            page.set_viewport_size({"width":width,"height":960})
            page.wait_for_timeout(150)
            w=page.evaluate("({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})")
            assert w["scroll"]<=w["width"]+3,(path,width,w)
        if os.getenv("SCREENSHOT_DIR"):
            directory=Path(os.environ["SCREENSHOT_DIR"]);directory.mkdir(parents=True,exist_ok=True)
            page.set_viewport_size({"width":1440,"height":960})
            page.screenshot(path=str(directory / (path.strip("/") or "landing"))+".png", full_page=True)
    page.goto(base+"/login")
    password=page.locator("input[type=password]").first
    expect(password).to_be_visible()
    page.get_by_role("button",name="Show password").click()
    expect(page.locator("#password")).to_have_attribute("type", "text")
    page.get_by_role("button",name="Hide password").click()
    expect(password).to_be_visible()
    for path in ("/dashboard","/events","/vendor/dashboard","/admin","/bookings"):
        page.goto(base+path)
        assert page.url.endswith("/login"),(path,page.url)
    for path in ("/api/v1/events","/api/v1/vendor/profile","/api/v1/conversations"):
        response=page.request.get(base+path)
        assert response.status==401,(path,response.status)
    assert not errors,errors
    browser.close()
    print("PASS: public pages at four viewport widths, password visibility, protected page redirects, unauthorized API denial, no page errors")
