import os, json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
BASE=os.environ.get("QA_BASE","http://127.0.0.1:8891")
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,args=["--no-sandbox"])
 page=browser.new_page(viewport={"width":1440,"height":1000});errors=[]
 page.on("pageerror",lambda e:errors.append(str(e)))
 page.goto(BASE);expect(page.get_by_role("heading",name="Overview",exact=True)).to_be_visible()
 assert "91,000" in page.locator("#view").inner_text()
 if os.getenv("SCREENSHOT_DIR"):
  d=Path(os.environ["SCREENSHOT_DIR"]);d.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(d/"overview.png"),full_page=True)
 for label in ("Overview","Tasks","Budget","Vendor directory","Notes"):
  page.get_by_role("link",name=label,exact=False).first.click()
  for width in (1440,768,390,320):
   page.set_viewport_size({"width":width,"height":900});page.wait_for_timeout(70)
   w=page.evaluate("({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})")
   assert w["scroll"]<=w["width"]+2,(label,width,w)
 page.get_by_role("link",name="Tasks",exact=False).click();page.get_by_label("New task").fill("QA synthetic task");page.get_by_role("button",name="Add task").click()
 expect(page.get_by_text("QA synthetic task",exact=True)).to_be_visible();page.get_by_role("checkbox",name="QA synthetic task").check()
 page.get_by_role("link",name="Budget",exact=True).click();page.get_by_label("Item",exact=True).fill("QA printing");page.get_by_label("Amount (INR)").fill("500");page.get_by_role("button",name="Add item").click();expect(page.get_by_text("QA printing",exact=True)).to_be_visible()
 page.get_by_role("link",name="Vendor directory").click();page.get_by_label("Category").select_option("Photography");page.get_by_role("button",name="Apply filters").click();expect(page.get_by_role("heading",name="Frame & Field")).to_be_visible();page.get_by_role("button",name="Shortlist",exact=True).click();page.get_by_role("button",name="Simulate inquiry").click();expect(page.get_by_role("button",name="Inquiry noted")).to_be_disabled()
 page.get_by_role("link",name="Notes").click();page.get_by_label("New note").fill("QA synthetic note");page.get_by_role("button",name="Save note").click();page.reload();expect(page.get_by_text("QA synthetic note",exact=True)).to_be_visible()
 page.get_by_role("button",name="Reset sample").click();page.get_by_role("button",name="Reset demo").click();expect(page.get_by_role("heading",name="Overview",exact=True)).to_be_visible();page.get_by_role("link",name="Notes").click();expect(page.get_by_text("QA synthetic note",exact=True)).to_have_count(0)
 assert not errors,errors
 print("PASS: five views at four widths, tasks, budget, vendor search/shortlist/inquiry, notes, persistence, reset and no browser errors")
 browser.close()
