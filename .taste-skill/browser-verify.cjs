const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");

const profile = path.resolve(".taste-skill", "auth-motion-browser-" + process.pid);
const browser = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", "--disable-extensions", "--no-first-run", "--remote-debugging-port=0",
  "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--user-data-dir=" + profile, "about:blank",
], { windowsHide: true, stdio: "ignore" });
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function verify() {
  const portFile = path.join(profile, "DevToolsActivePort");
  for (let i = 0; !fs.existsSync(portFile) && i < 100; i++) await delay(100);
  const [port] = fs.readFileSync(portFile, "utf8").split(/\r?\n/);
  const pages = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
  const socket = new WebSocket(pages.find(({ type }) => type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, {once: true});
    socket.addEventListener("error", reject, {once: true});
  });
  let next = 0;
  const requests = new Map();
  socket.addEventListener("message", (event) => {
    const { id, result, error } = JSON.parse(event.data);
    if (requests.has(id)) { const { resolve, reject } = requests.get(id); requests.delete(id); if (error) reject(error); else resolve(result); }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++next;
    requests.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const read = async (expression) => {
    const value = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (value.exceptionDetails) throw new Error(value.exceptionDetails.text);
    return value.result.value;
  };
  const until = async (expression) => {
    for (let i = 0; i < 55; i++) {
      try { const result = await read(expression); if (result) return result; } catch {}
      await delay(100);
    }
    console.log(await read('JSON.stringify({href:location.href,y:scrollY,height:innerHeight, gallery:document.querySelector("#gallery-title")?.getBoundingClientRect().toJSON(),reduced:matchMedia("(prefers-reduced-motion: reduce)").matches,revealed:document.querySelectorAll("[data-revealed]").length, title:document.querySelector("h1")?.textContent,error:document.querySelector("[role=alert]")?.textContent})')); throw new Error("Condition did not become true: " + expression);
  };

  const screen = (width, height, mobile) => send("Emulation.setDeviceMetricsOverride", {width,height,deviceScaleFactor:1,mobile});
  const open = async (route, selector) => {
    await send("Page.navigate", {url:"http://localhost:3100"+route});
    await until('location.pathname === '+JSON.stringify(route)+' && !!document.querySelector('+JSON.stringify(selector)+') && document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect().height > 0');
    await delay(360);
  };
  const saveShot = async (name) => {
    const {data} = await send("Page.captureScreenshot",{format:"png"});
    fs.mkdirSync(".taste-skill/pane-qa",{recursive:true});
    fs.writeFileSync(".taste-skill/pane-qa/"+name+".png",Buffer.from(data,"base64"));
  };
  const fill = (selector, value) => read('((selector,value)=>{const field=document.querySelector(selector);const type=field.tagName==="TEXTAREA"?HTMLTextAreaElement:HTMLInputElement;Object.getOwnPropertyDescriptor(type.prototype,"value").set.call(field,value);field.dispatchEvent(new Event("input",{bubbles:true}));})( '+JSON.stringify(selector)+','+JSON.stringify(value)+')');
  const jsClick = (selector) => read('document.querySelector('+JSON.stringify(selector)+').click()');
  const click = async (selector,mobile=false) => {
    const rect = await read('(()=>{const node=document.querySelector('+JSON.stringify(selector)+');node.scrollIntoView({block:"center",behavior:"instant"});const r=node.getBoundingClientRect();return {x:r.x+r.width*.65,y:r.y+r.height*.5};})()');
    if(mobile){
      await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[rect]});
      await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    } else {
      await send("Input.dispatchMouseEvent",{type:"mousePressed",...rect,button:"left",clickCount:1});
      await send("Input.dispatchMouseEvent",{type:"mouseReleased",...rect,button:"left",clickCount:1});
    }
  };
  const toggle = async (name,label,mobile) => {
    const field='input[name="'+name+'"]';
    await fill(field,"PanePassword-987!");
    await read('document.querySelector('+JSON.stringify(field)+').focus()');
    await click('button[aria-label="Show '+label+'"]',mobile);
    assert.equal(await read('document.querySelector('+JSON.stringify(field)+').type'),"text");
    assert.equal(await read('document.querySelector('+JSON.stringify(field)+').value'),"PanePassword-987!");
    assert.equal(await read('document.activeElement===document.querySelector('+JSON.stringify(field)+')'),true);
    await click('button[aria-label="Hide '+label+'"]',mobile);
    assert.equal(await read('document.querySelector('+JSON.stringify(field)+').type'),"password");
  };
  try {
    for (const mobile of [false,true]) {
      await send("Network.clearBrowserCookies");
      await screen(mobile?390:1440,mobile?844:900,mobile);
      await send("Emulation.setTouchEmulationEnabled",{enabled:mobile});
      await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
      await open("/",".hero h1");
      await click('.hero-swatches button[aria-label="Paper"]',mobile);
      await until('document.querySelector(".hero-browser .profile").dataset.theme === "paper"');
      if(mobile) await saveShot("mobile-theme-preview");
      await read('document.querySelector("#gallery-title").scrollIntoView({block:"center",behavior:"instant"})');
      await until('!!document.querySelector("#gallery-title[data-revealed]")');
      assert.equal(await read('getComputedStyle(document.querySelector("#gallery-title")).animationName'),"pane-heading-reveal");
      await delay(650);
      if(!mobile){
        await saveShot("desktop-landing-examples");
        await read('window.scrollTo({top:document.querySelector("#how-it-works").offsetTop,behavior:"instant"})');
        await until('!!document.querySelector(".workflow-stage[data-revealed]")');
        await delay(650);
        await saveShot("desktop-landing-workflow");
      }
      await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
      assert.equal(await read('getComputedStyle(document.querySelector("#gallery-title")).animationName'),"none");
      await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
      await open("/start","input[name=email]");
      await toggle("password","password",mobile);
      const email = "setup-browser-" + Date.now() + "@example.test";
      await fill('input[name=email]',email);
      await click('form button[type=submit]',mobile);
      await until('location.pathname === "/onboarding" && !!document.querySelector(".role-option input") && document.querySelector(".role-option input").getBoundingClientRect().height>0');
      await delay(500);
      for(const category of ["Artist","Gamer","Developer","Content Creator","Other"]){
        await click('.role-option:has(input[value="'+category+'"])',mobile);
        assert.equal(await read('document.querySelector("input[name=role]:checked").value'),category);
      }
      const role=mobile?"Content Creator":"Gamer";
      const category='.role-option:has(input[value="'+role+'"])';
      await click(category,mobile);
      await read('scrollTo({top:0,behavior:"instant"})');
      await saveShot(mobile?"mobile-onboarding-category":"desktop-onboarding-category");
      await click('.form-actions button[type=submit]',mobile);
      await until('document.querySelector("#step-title")?.textContent === "Make it yours"');
      await fill('input[placeholder="Your name"]',mobile?"Browser Mobile "+Date.now():"Browser Desktop "+Date.now());
      await fill('textarea',"Verified onboarding profile.");
      const {root} = await send("DOM.getDocument");
      const {nodeId} = await send("DOM.querySelector",{nodeId:root.nodeId,selector:'.upload-button input'});
      await send("DOM.setFileInputFiles",{nodeId,files:[path.resolve("public/images/mika.webp")]});
      await until('document.querySelector(".image-field img")?.src.startsWith("data:image/")');
      await click('.form-actions button[type=button]',mobile);
      await until('document.querySelector("#step-title")?.textContent === "What do you do?"');
      assert.equal(await read('document.querySelector("input[name=role]:checked")?.value'),role);
      await click('.form-actions button[type=submit]',mobile);
      await until('document.querySelector("textarea")?.value === "Verified onboarding profile."');
      await click('.form-actions button[type=submit]',mobile);
      await until('document.querySelector("#step-title")?.textContent === "Add your links"');
      await open("/onboarding","h1");
      await until('document.querySelector("#step-title")?.textContent === "Add your links"');
      await click('.suggested-links button',mobile);
      await until('!!document.querySelector("input[aria-label=\\"Link 1 URL\\"]")');
      await fill('input[aria-label="Link 1 URL"]',mobile?"youtube.com":"twitch.tv");
      await click('.form-actions button[type=submit]',mobile);
      await until('location.pathname === "/studio" && document.querySelector(".studio-edit-head h1")?.textContent.includes("Browser")');
      assert.equal(await read('document.querySelector(".studio-avatar")?.src.startsWith("data:image/")'),true);
      assert((await read('document.querySelector("input[aria-label=\\"Link 1 URL\\"]")?.value')).includes(mobile?"youtube.com":"twitch.tv"));
      if(mobile) {
        await jsClick('.studio-mobile-toggle button:nth-child(2)');
        await until('!!document.querySelector(".studio-shell[data-mobile-view=preview]")');
        await saveShot("mobile-studio-preview");
      } else {
        await saveShot("desktop-studio");
      }
      await open("/signin",'input[name=email]');
      await toggle("password","password",mobile);
      await fill('input[name=email]',email);
      await fill('input[name=password]',"a-wrong-password");
      await click('form button[type=submit]',mobile);
      await until('document.querySelector("[role=alert]")?.textContent.includes("password")');
      await fill('input[name=email]',email);
      await fill('input[name=password]',"PanePassword-987!");
      await click('form button[type=submit]',mobile);
      await until('location.pathname === "/studio" && document.querySelector(".studio-edit-head h1")?.textContent.includes("Browser")');
      await open("/reset-password/new",'input[name=confirmPassword]');
      await toggle("password","new password",mobile);
      await toggle("confirmPassword","confirm new password",mobile);
      if(!mobile){
        await read('document.querySelector("button[aria-label=\\"Show confirm new password\\"]").focus()');
        await send("Input.dispatchKeyEvent",{type:"keyDown",key:" ",code:"Space",windowsVirtualKeyCode:32});
        await send("Input.dispatchKeyEvent",{type:"keyUp",key:" ",code:"Space",windowsVirtualKeyCode:32});
        await until('document.querySelector("input[name=confirmPassword]").type === "text"');
      }
      await fill('input[name=confirmPassword]',"different-password");
      await click('form button[type=submit]',mobile);
      await until('document.querySelector("[role=alert]")?.textContent.includes("match")');
      console.log("PASS:",mobile?"mobile touch":"desktop", "theme/reveal, all categories, signup/signin validation, onboarding/back/reload/upload/link/Studio, password toggle and reset validation");
    }
  } finally { socket.close(); }
}
const timer = setTimeout(() => { console.error("Browser verification timed out"); spawnSync("taskkill", ["/PID", String(browser.pid), "/T", "/F"], { windowsHide: true }); process.exit(1); }, 50000);
verify().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => {
  clearTimeout(timer);
  if (browser.pid) spawnSync("taskkill", ["/PID", String(browser.pid), "/T", "/F"], { windowsHide: true });
});
