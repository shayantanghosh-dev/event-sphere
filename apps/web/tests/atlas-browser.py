"""Isolated replica-set browser/API regression. Never run against a live customer database."""
import os, re, uuid
from datetime import date, timedelta
from playwright.sync_api import sync_playwright
from pymongo import MongoClient
base=os.environ.get("ATLAS_TEST_URL","http://127.0.0.1:3011")
assert base.startswith("http://127.0.0.1:")
uri=os.environ["MONGODB_URI"]
assert uri.startswith("mongodb://127.0.0.1:")
db=MongoClient(uri)["event_sphere"]
def check(res, expected=(200,201)):
    assert res.status in expected, f"{res.url}: {res.status}: {res.text()[:300]}"
    return res.json()
with sync_playwright() as p:
    browser=p.chromium.launch()
    def account(role):
        ctx=browser.new_context(viewport={"width":390,"height":844})
        page=ctx.new_page()
        email=f"{role}-{uuid.uuid4().hex[:10]}@example.test"
        password="TestingOnly123!"
        page.goto(base+"/register?role="+role)
        page.locator("#full_name").fill("QA Test "+role)
        page.locator("#email").fill(email)
        page.locator("#password").fill(password)
        page.get_by_role("button",name="Create account",exact=True).click()
        page.get_by_text("Account created",exact=True).wait_for(timeout=30000)
        code=page.locator("code").first.inner_text()
        assert re.fullmatch("[a-f0-9]{48}",code)
        page.goto(base+"/login")
        page.locator("#email").fill(email)
        page.locator("#password").fill(password)
        page.get_by_role("button",name="Sign in",exact=True).click()
        page.wait_for_url("**/onboarding",timeout=30000)
        assert ctx.cookies()[0] is not None
        return ctx,page,email,code
    customer,cp,ce,cc=account("customer")
    vendor,vp,ve,vc=account("vendor")
    other,op,oe,oc=account("customer")
    # Use the actual browser onboarding component for customers.
    category=db.vendor_categories.find_one({"is_active":True})
    assert category
    vendor_id=check(vendor.request.post(base+"/api/v1/vendor/onboarding",data={"business_name":"QA Vendor","description":"Synthetic vendor description for integration testing.","city":"Kolkata","state":"West Bengal","pricing_type":"fixed","base_price":1000,"category_ids":[category["id"]],"primary_category_id":category["id"]}))["data"]["vendor_id"]
    event=check(customer.request.post(base+"/api/v1/events",data={"name":"Integration reception","type":"Wedding","city":"Kolkata","event_date":str(date.today()+timedelta(days=30)),"budget_total":20000}))["data"]
    eid=event["id"]
    assert event["workspace_id"]
    task=check(customer.request.post(base+f"/api/v1/events/{eid}/tasks",data={"title":"Venue shortlist","status":"done","priority":"high"}))["data"]
    assert task["status"]=="done"
    assert db.event_workspaces.find_one({"event_id":eid})["tasks_completion_pct"]==100
    assert other.request.get(base+f"/api/v1/events/{eid}/tasks").status==404
    assert vendor.request.post(base+"/api/v1/events",data={"name":"No","type":"Wedding","city":"Kolkata"}).status==403
    assert customer.request.get(base+"/api/v1/admin/categories").status==403
    check(customer.request.post(base+"/api/v1/favorites",data={"vendor_id":vendor_id,"saved":True}))
    inquiry=check(customer.request.post(base+"/api/v1/inquiries",data={"vendor_id":vendor_id,"event_id":eid,"subject":"Venue inquiry","message":"This is a synthetic integration test inquiry.","event_date":str(date.today()+timedelta(days=30))}))["data"]
    iid=inquiry["inquiry"]["id"]; cid=inquiry["conversation"]["id"]
    assert db.messages.count_documents({"conversation_id":cid})==1
    check(vendor.request.post(base+f"/api/v1/conversations/{cid}/messages",data={"content":"We can offer a sample quotation.","type":"text"}))
    assert len(check(customer.request.get(base+f"/api/v1/conversations/{cid}/messages"))["data"])==2
    assert other.request.get(base+f"/api/v1/conversations/{cid}/messages").status==403
    quote=check(vendor.request.post(base+"/api/v1/vendor/quotations",data={"inquiry_id":iid,"line_items":[{"id":"sample","description":"Venue","quantity":1,"unit_price":1000,"total":1000}],"tax_rate":0,"discount_amount":0,"validity_days":7}))["data"]
    qid=quote["id"]
    assert other.request.post(base+f"/api/v1/quotations/{qid}/respond",data={"action":"accept"}).status==403
    check(vendor.request.patch(base+f"/api/v1/vendor/quotations/{qid}",data={"status":"sent"}))
    check(customer.request.post(base+f"/api/v1/quotations/{qid}/respond",data={"action":"accept"}))
    assert db.bookings.count_documents({"inquiry_id":iid})==1
    bid=db.bookings.find_one({"inquiry_id":iid})["id"]
    assert customer.request.post(base+f"/api/v1/quotations/{qid}/respond",data={"action":"accept"}).status in (403,409)
    assert customer.request.patch(base+f"/api/v1/bookings/{bid}",data={"status":"completed"}).status==403
    check(vendor.request.patch(base+f"/api/v1/bookings/{bid}",data={"status":"in_progress"}))
    check(vendor.request.patch(base+f"/api/v1/bookings/{bid}",data={"status":"completed"}))
    check(customer.request.post(base+"/api/v1/reviews",data={"booking_id":bid,"vendor_id":vendor_id,"rating":5,"content":"Synthetic complete booking review for test."}))
    assert db.reviews.count_documents({"booking_id":bid})==1
    # Recovery revokes prior session and rotates the recovery code.
    op.goto(base+"/forgot-password")
    op.locator("#recovery-email").fill(oe);op.locator("#recovery-code").fill(oc);op.locator("#new-password").fill("NewTestingPass123!")
    op.get_by_role("button",name="Reset password").click()
    op.get_by_text("Password updated. Save your new recovery code:").wait_for(timeout=30000)
    assert other.request.get(base+"/api/v1/events").status==401
    os.makedirs("artifacts",exist_ok=True)
    failures=[]
    for page,paths in [(cp,["/dashboard","/events",f"/events/{eid}/workspace",f"/events/{eid}/tasks",f"/events/{eid}/budget",f"/events/{eid}/notes",f"/events/{eid}/inquiries","/favorites","/bookings","/messages","/notifications","/profile"]),(vp,["/vendor/dashboard","/vendor/services","/vendor/packages","/vendor/portfolio","/vendor/inquiries","/vendor/quotations","/vendor/bookings","/vendor/messages","/vendor/notifications","/vendor/reviews","/vendor/profile","/vendor/availability"])]:
        page.on("pageerror",lambda e: failures.append(str(e)))
        for width in [390,1440]:
            page.set_viewport_size({"width":width,"height":900})
            for path in paths:
                res=page.goto(base+path,wait_until="domcontentloaded")
                assert res and res.status==200,(path,res.status if res else None)
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"),(path,width)
            page.screenshot(path=f"artifacts/atlas-{width}-{ 'customer' if page==cp else 'vendor'}.png",full_page=True)
    assert not failures,failures
    browser.close()
print("Atlas browser + API role, recovery, isolation, workflow and responsive regression passed.")
