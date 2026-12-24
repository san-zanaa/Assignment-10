import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { setTimeout as wait } from "node:timers/promises"
import { randomBytes } from "node:crypto"

export async function checkBrowser({
  serviceAreasOnly,
  origin,
  env,
  db,
  date,
  operatorId,
  auth,
  customer,
  setFailureMode,
}) {
  const edge =
    process.env.E2E_BROWSER ||
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
  const profile = mkdtempSync(join(tmpdir(), "ecocycle-browser-"))
  const browser = spawn(
    edge,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      "--remote-debugging-port=0",
      "--user-data-dir=" + profile,
      "about:blank",
    ],
    { windowsHide: true, stdio: "ignore" }
  )
  let ws
  try {
    const { readFile } = await import("node:fs/promises")
    let targets
    for (let i = 0; i < 60; i++) {
      try {
        const port = (
          await readFile(join(profile, "DevToolsActivePort"), "utf8")
        ).split("\n")[0]
        targets = await (
          await fetch("http://127.0.0.1:" + port + "/json/list")
        ).json()
        if (targets.length) break
      } catch {
        /* Wait for Edge to start. */
      }
      await wait(250)
    }
    assert.ok(targets?.length, "Browser unavailable")
    ws = new WebSocket(
      targets.find((target) => target.type === "page").webSocketDebuggerUrl
    )
    await new Promise((resolve, reject) => {
      ws.onopen = resolve
      ws.onerror = reject
    })
    let id = 0
    const pending = new Map()
    let signInStatus
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data)
      if (
        msg.method === "Network.responseReceived" &&
        msg.params.response.url.endsWith("/api/auth/sign-in/email")
      ) {
        signInStatus = msg.params.response.status
      }
      if (pending.has(msg.id)) {
        pending.get(msg.id)(msg.result)
        pending.delete(msg.id)
      }
    }
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const commandId = ++id
        const timeout = setTimeout(() => {
          pending.delete(commandId)
          reject(new Error("Browser command timed out: " + method + " at " + step))
        }, 15000)
        pending.set(commandId, (result) => {
          clearTimeout(timeout)
          resolve(result)
        })
        ws.send(JSON.stringify({ id, method, params }))
      })
    await send("Network.enable")
    let step = "start"
    async function evaluate(expression) {
      const result = await send("Runtime.evaluate", {
        expression,
        returnByValue: true,
      })
      if (result.exceptionDetails)
        throw new Error(
          "Browser expression failed at " +
            step +
            ": " +
            result.exceptionDetails.exception?.className
        )
      return result.result.value
    }
    async function until(condition, label) {
      for (let i = 0; i < 100; i++) {
        if (await evaluate(condition)) return
        await wait(250)
      }
      const dialog = await evaluate("document.querySelector('[role=dialog]')?.innerText.slice(0, 240) ?? 'No open dialog'")
      throw new Error(label + " (" + step + ") " + dialog)
    }
    async function open(path, text) {
      step = path
      await send("Page.navigate", { url: origin + path })
      await until(
        "location.pathname === " +
          JSON.stringify(path) +
          " && document.body?.innerText.includes(" +
          JSON.stringify(text) +
          ")",
        path + " missing " + text
      )
      await wait(450)
    }
    async function fill(selector, value) {
      step = "fill " + selector
      await until(
        "Boolean(document.querySelector(" + JSON.stringify(selector) + "))",
        step
      )
      await evaluate(`(()=>{
        const el=document.querySelector(${JSON.stringify(selector)})
        const proto=Object.getPrototypeOf(el)
        Object.getOwnPropertyDescriptor(proto,"value").set.call(el,${JSON.stringify(value)})
        el.dispatchEvent(new Event("input",{bubbles:true}))
        el.dispatchEvent(new Event("change",{bubbles:true}))
      })()`)
    }
    async function click(text) {
      step = "click " + text
      const button = `[...document.querySelectorAll("button")].find(el=>el.innerText.trim()===${JSON.stringify(text)} && !el.disabled)`
      await until("Boolean(" + button + ")", "Button unavailable: " + text)
      await evaluate(button + ".click()")
    }
    async function submit(selector) {
      step = "submit " + selector
      await evaluate(
        "document.querySelector(" +
          JSON.stringify(selector) +
          ").closest('form').requestSubmit()"
      )
    }
    async function signIn(email, password, path) {
      await send("Network.clearBrowserCookies")
      await open("/login", "Password")
      await wait(350)
      await fill("#email", email)
      await fill("#password", password)
      signInStatus = undefined
      await submit("#email")
      await until(
        "document.body?.innerText.includes('Sign-in failed') || location.pathname !== '/login'",
        "Sign-in response"
      )
      if (signInStatus === 429) {
        await wait(11000)
        await submit("#email")
        await until("location.pathname !== '/login'", "Sign-in retry")
      } else {
        assert.equal(signInStatus, 200, "Browser sign-in HTTP " + signInStatus)
      }
      await until(
        "location.pathname === " +
          JSON.stringify(path) +
          " && !!document.querySelector('main')",
        "Login redirect " + path
      )
    }
    async function signOut() {
      const { cookies } = await send("Network.getCookies", { urls: [origin] })
      const cookie = cookies.map((c) => c.name + "=" + c.value).join("; ")
      await auth("sign-out", {}, cookie)
      await send("Network.clearBrowserCookies")
    }
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 860,
      deviceScaleFactor: 1,
      mobile: false,
    })
    if (customer) {
      await send("Emulation.setDeviceMetricsOverride", {
        width: 1440, height: 900, deviceScaleFactor: 1, mobile: false,
      })
      const name = "Collection workflow fixture"
      const categories = db.collection("categories")
      const row = `[...document.querySelectorAll("tr")].find(el => el.innerText.includes("${name}"))`
      const areaId = String((await db.collection("serviceAreas").findOne({ active: true }))._id)
      const openAdmin = async () => {
        await signIn(env.ADMIN_EMAIL, env.ADMIN_PASSWORD, "/admin/dashboard")
        await open("/admin/categories", "Create a waste category")
      }
      const openPickup = async () => {
        await signIn(customer.email, customer.password, "/dashboard")
        await until("!!document.querySelector('#overview button')", "Pickup trigger missing")
        await wait(600)
        await evaluate("document.querySelector('#overview button').click()")
      }
      await openAdmin()
      await fill('input[name="name"]', name)
      await fill('textarea[name="description"]', "Material for isolated pickup verification.")
      await fill('input[name="pricePerKg"]', "12.50")
      await click("Add category")
      await until(`Boolean(${row})`, "Draft category did not appear")
      const draft = await categories.findOne({ name, isDemo: false })
      assert.equal(draft.active, false)
      assert.equal(draft.pricePerKg, 12.5)
      const selectFee = async () => {
        await fill('select[name="feeCategory"]', String(draft._id))
        await fill('select[name="feeArea"]', areaId)
        await until("!!document.querySelector('input[name=fee]')", "Fee form unavailable")
      }
      await selectFee()
      await fill('input[name="fee"]', "12.50")
      await click("Save fee")
      console.log("Checking unpublished fee")
      await until("document.body.innerText.includes('Approve and publish')", "Unpublished fee missing")
      const pending = (await categories.findOne({ _id: draft._id })).collectionFees[0]
      assert.equal(pending.serviceAreaId, areaId)
      assert.equal(pending.active, false)
      await signOut()
      await openPickup()
      console.log("Checking pickup availability before approval")
      await fill("#serviceAreaId", areaId)
      await until("document.body.innerText.includes('No approved collection fees for this area')", "Draft was visible to customer")
      setFailureMode("invalid-options")
      await click("Check availability again")
      await until("document.body.innerText.includes('incomplete or invalid options')", "Malformed API response was not flagged")
      setFailureMode("options-error")
      await click("Retry loading options")
      await until("document.body.innerText.includes('backend database is not ready')", "Database error was not shown")
      setFailureMode("")
      await click("Retry loading options")
      await until("document.body.innerText.includes('No approved collection fees for this area')", "Retry failed")
      await signOut()
      await openAdmin()
      await selectFee()
      await click("Approve and publish")
      console.log("Checking approved fee")
      await until("document.body.innerText.includes('Deactivate fee')", "Publication failed")
      const published = (await categories.findOne({ _id: draft._id })).collectionFees[0]
      assert.equal(published.active, true)
      assert.equal(published.approvedPricePerKg, 12.5)
      assert.ok(published.approvedBy && published.approvedAt)
      await signOut()
      await openPickup()
      console.log("Checking customer estimate and submission")
      await fill("#serviceAreaId", areaId)
      await until("!!document.querySelector('#category-0')", "Published category missing")
      assert.ok(await evaluate("document.querySelector('#category-0').options[1].text.includes('12.50')"))
      const categoryId = String(draft._id)
      assert.deepEqual(await evaluate("Array.from(document.querySelector('#category-0').options, o => o.value)"), ["", categoryId])
      await fill("#category-0", categoryId)
      await fill("#weight-0", "2")
      await fill("#phone", "01700000000")
      await fill("#address", "House 12, test collection area")
      await fill("#preferredDate", date)
      await fill("#preferredTime", "10:30")
      await click("Review request")
      await until("document.body.innerText.includes('Confirm & Submit Request')", "Review could not be reached")
      await click("Confirm & Submit Request")
      await until("document.body.innerText.includes('Pickup request submitted!')", "Request was not submitted")
      const saved = await db.collection("collectionRequests").findOne({ "categories.categoryId": categoryId })
      assert.equal(saved.estimatedFee, 25)
      await signOut()
      await openAdmin()
      await selectFee()
      await fill('input[name="fee"]', "15")
      await click("Update fee")
      await until("document.body.innerText.includes('Approve and publish')", "Fee edit did not require reapproval")
      const edited = (await categories.findOne({ _id: draft._id })).collectionFees[0]
      assert.equal(edited.pricePerKg, 15)
      assert.equal(edited.active, false)
      await click("Approve and publish")
      await click("Deactivate fee")
      await until("document.body.innerText.includes('Approve and publish')", "Deactivation failed")
      assert.equal((await categories.findOne({ _id: draft._id })).collectionFees[0].active, false)
      assert.equal((await db.collection("collectionRequests").findOne({ _id: saved._id })).estimatedFee, 25)
      await signOut()
      console.log("PASS Admin category creation, approval, edit and deactivation, customer retries and MongoDB pickup persistence")
      return
    }
    const email = "browser@example.test"
    const password = randomBytes(32).toString("base64url")
    await open("/", "Request a pickup")
    await click("Request a pickup")
    await until(
      "location.pathname === '/login' && new URLSearchParams(location.search).has('returnTo')",
      "Anonymous pickup action starts the login flow"
    )
    await evaluate("[...document.querySelectorAll('a')].find(link => link.textContent.includes('Create an account')).click()")
    await until("location.pathname === '/register' && !!document.querySelector('#name')", "Pickup signup redirect")
    await until("!!document.querySelector('#name')", "Registration form")
    await submit("#name")
    await until(
      "document.body?.innerText.includes('Enter your full name')",
      "Registration validation"
    )
    await fill("#name", "Browser Customer")
    await fill("#email", email)
    await fill("#password", password)
    await fill("#confirm-password", password)
    await submit("#name")
    await until(
      "location.pathname==='/' && !!document.querySelector('[role=dialog] #serviceAreaId')",
      "Signup returns to the original page and opens the pickup dialog"
    )
    await evaluate("document.querySelector('[role=dialog] button[aria-label=\"Close dialog\"]').click()")
    await signOut()
    await signIn(email, password, "/dashboard")
    await open("/dashboard/profile", "Full name")
    await fill("#profile-name", "Browser Customer Updated")
    await submit("#profile-name")
    await until(
      "document.body?.innerText.includes('Your profile was updated')",
      "Customer profile"
    )
    await open("/waste-categories", "Explore waste materials")
    await click("Request a pickup")
    await until(
      "!!document.querySelector('[role=dialog] #serviceAreaId')",
      "Waste Categories CTA opens the shared pickup dialog"
    )
    await evaluate("document.querySelector('[role=dialog] button[aria-label=\"Close dialog\"]').click()")
    await open("/dashboard", "New Pickup Request")
    await evaluate("document.querySelector('#overview button').click()")
    await until(
      "!!document.querySelector('[role=dialog] #serviceAreaId')",
      "Dashboard CTA opens the shared pickup dialog"
    )
    const areaId = String(
      (await db.collection("serviceAreas").findOne({ isDemo: false, kind: "area", active: true }))._id
    )
    await fill("#serviceAreaId", areaId)
    await until("!!document.querySelector('#category-0')", "Selected area has no categories")
    assert.equal(
      await evaluate("!document.querySelector('#pickup') && !document.body.innerText.includes('Request waste pickup')"),
      true,
      "Customer dashboard no longer has a separate pickup card"
    )
    assert.equal(
      await evaluate("!!document.querySelector('[role=dialog] #address') && !!document.querySelector('[role=dialog] #serviceAreaId') && !!document.querySelector('[role=dialog] #weight-0') && !!document.querySelector('[role=dialog] #preferredDate') && !!document.querySelector('[role=dialog] #preferredTime') && !!document.querySelector('[role=dialog] #instructions')"),
      true,
      "All pickup detail fields render inside the mounted dialog"
    )
    for (const width of [320, 390, 768, 1440]) {
      await send("Emulation.setDeviceMetricsOverride", {
        width,
        height: 860,
        deviceScaleFactor: 1,
        mobile: width < 768,
      })
      await wait(150)
      assert.equal(
        await evaluate("document.documentElement.scrollWidth <= innerWidth + 1 && document.querySelector('[role=dialog]').getBoundingClientRect().width <= innerWidth"),
        true,
        "Pickup request dialog fits at " + width + "px"
      )
    }
    step = "get category"
    const categoryId = await evaluate(
      "document.querySelector('#category-0').options[1].value"
    )
    await fill("#category-0", categoryId)
    await fill("#weight-0", "3.5")
    await fill("#phone", "01000000002")
    assert.deepEqual(await evaluate("Array.from(document.querySelector('#serviceAreaId').options, option => option.value)"), ["", areaId])
    await fill("#address", "House 12, Mirpur, Dhaka")
    await fill("#preferredDate", date)
    await fill("#preferredTime", "10:30")
    await fill("#instructions", "Use the side entrance.")
    await click("Review request")
    await until(
      "document.body?.innerText.includes('Estimated line:') && document.body?.innerText.includes('House 12, Mirpur, Dhaka')",
      "Server-priced pickup review"
    )
    await click("Edit details")
    await until(
      "document.querySelector('#address')?.value === 'House 12, Mirpur, Dhaka' && document.querySelector('#instructions')?.value === 'Use the side entrance.'",
      "Edit details preserves entered pickup data"
    )
    await click("Review request")
    await until(
      "document.body?.innerText.includes('Confirm & Submit Request')",
      "Review step confirm action"
    )
    assert.equal(
      await evaluate("document.body.innerText.includes('01000000002') && document.body.innerText.includes('Mirpur') && document.body.innerText.includes('10:30') && document.body.innerText.includes('Use the side entrance.')"),
      true,
      "Review step summarizes the entered pickup information"
    )
    await click("Confirm & Submit Request")
    await until(
      "document.body?.innerText.includes('Pickup request submitted!')",
      "Pickup confirmation"
    )
    step = "read pickup number"
    const number = await evaluate(
      "document.body.innerText.match(/ECO-[A-Z0-9]{16}/)[0]"
    )
    const requests = db.collection("collectionRequests")
    const saved = await requests.findOne({ requestNumber: number })
    assert.ok(saved, "Dialog submission persisted a request in MongoDB")
    assert.equal(saved.customerId, (await db.collection("user").findOne({ email }))._id.toString())
    assert.equal(saved.pickup.address, "House 12, Mirpur, Dhaka")
    assert.equal(saved.status, "REQUESTED")
    assert.equal(saved.estimatedFee, 3.5 * saved.categories[0].unitPrice)
    await evaluate("document.querySelector('a[href=\"/dashboard/my-requests\"]').click()")
    await until(
      "location.pathname==='/dashboard/my-requests' && document.body?.innerText.includes(" +
        JSON.stringify(number) +
        ")",
      "Created request appears in My Requests"
    )
    await signOut()
    console.log("PASS customer dialog, validation, review/edit, MongoDB persistence, My Requests and responsive layouts")
    if (serviceAreasOnly) return
    await signIn(env.ADMIN_EMAIL, env.ADMIN_PASSWORD, "/admin/dashboard")
    await open("/admin/requests/" + number, "Approve")
    await click("Approve")
    await click("Approve request")
    await until(
      "document.body?.innerText.includes('Assign & schedule')",
      "Approval refresh"
    )
    await click("Assign & schedule")
    await until(
      "Boolean(document.querySelector('select[name=operatorId]'))",
      "Assignment dialog"
    )
    await fill("select[name=operatorId]", operatorId)
    await fill("input[name=scheduledDate]", date)
    await fill("input[name=scheduledTime]", "12:00")
    await click("Assign operator and schedule pickup")
    await until(
      "document.body?.innerText.includes('Reschedule')",
      "Assignment refresh"
    )
    assert.equal(
      (await requests.findOne({ requestNumber: number })).operator.id,
      operatorId
    )
    await signOut()
    console.log("PASS browser Admin approval and scheduling")
    console.log("Checking operator login")
    await signIn(
      "operator@example.test",
      env.E2E_OPERATOR_PASSWORD,
      "/operator/dashboard"
    )
    await open("/operator/requests/" + number, "Mark as collected")
    await open("/operator/profile", "Full name")
    await fill("#operator-profile-name", "Operator Browser Updated")
    await submit("#operator-profile-name")
    await until(
      "document.body?.innerText.includes('Operator Browser Updated')",
      "Operator profile update"
    )
    assert.equal(
      (await db.collection("user").findOne({ email: "operator@example.test" }))
        .name,
      "Operator Browser Updated"
    )
    await signOut()
    console.log("Checking demo operator login")
    await signIn(
      "demo.operator.01@ecocycle.test",
      env.DEMO_OPERATOR_PASSWORD,
      "/operator/dashboard"
    )
    await open("/operator/requests/ECO-DEMO-27", "Mark as collected")
    assert.equal(
      await evaluate("!!document.querySelector('a[href^=tel]')"),
      false
    )
    await click("Mark as collected")
    await click("Confirm collection")
    await until(
      "Boolean(document.querySelector('#actual-weight-0'))",
      "Weight form after collection"
    )
    await fill("#actual-weight-0", "3")
    await fill("#actual-weight-1", "4")
    await click("Save actual weights")
    await until(
      "document.body?.innerText.includes('Actual weights saved')",
      "Weights saved"
    )
    assert.equal(
      (await requests.findOne({ requestNumber: "ECO-DEMO-27" })).status,
      "AWAITING_PAYMENT"
    )
    await signOut()
    console.log("PASS browser demo collection and weight submission")
    await signIn(email, password, "/dashboard")
    await open("/dashboard/my-requests/" + number, "Scheduled")
    await click("Cancel request")
    await click("Confirm cancellation")
    await until(
      "document.body?.innerText.includes('Cancellation confirmed')",
      "Cancellation dialog"
    )
    assert.equal(
      (await requests.findOne({ requestNumber: number })).status,
      "CANCELLED"
    )
    await signOut()
    console.log("PASS browser cancellation")
  } finally {
    ws?.close()
    browser.kill()
  }
}
