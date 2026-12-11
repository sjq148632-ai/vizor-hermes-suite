import sys, base64, time, os, json, math
from playwright.sync_api import sync_playwright
out, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); FPS = 30; os.makedirs(out, exist_ok=True)
sys.path.insert(0, '/home/claude/strip'); from voice import env
with sync_playwright() as p:
    br = p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg = br.new_page(viewport={"width": 660, "height": 440}, device_scale_factor=1)
    pg.goto("file:///home/claude/strip/core-capture.html?debug"); pg.wait_for_timeout(1500)
    pg.evaluate("(()=>{const c=window.__vizorCore; c.DBG.noWall=true; c.DBG.noRain=true; c.handle({grade:'obsidian', hud:false, state:'idle'});})()")
    # replay the state history up to frame a (the core's look depends on everything before it)
    t0 = time.time()
    for i in range(0, b):
        t = i / FPS
        cmds = {}
        if abs(t - 0.3) < 0.5 / FPS: cmds['impulse'] = True
        if abs(t - 2.6) < 0.5 / FPS: cmds['state'] = 'speaking'
        e = env(t)
        if e > 0.02: cmds['tokenRate'] = round(min(1.0, e * 1.1), 3)
        grab = i >= a
        js = "(()=>{const c=window.__vizorCore; const m=%s; if(Object.keys(m).length) c.handle(m); __tick(1000/30); %s})()" % (json.dumps(cmds), "return document.getElementById('stage').toDataURL('image/png');" if grab else "return null;")
        d = pg.evaluate(js)
        if grab: open('%s/%04d.png' % (out, i), 'wb').write(base64.b64decode(d.split(',')[1]))
        if time.time() - t0 > 270: print('next', i + 1); break
    else: print('next', b)
    print(round(time.time() - t0), 's'); br.close()
