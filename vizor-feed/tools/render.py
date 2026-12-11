"""VIZOR FEED 本地导出：按你的文案逐帧渲染，导出 ProRes 4444 透明 MOV（Premiere / After Effects / 剪映专业版 / 达芬奇都能读）。
用法：python tools/render.py [--place "SHANGHAI // BUND"] [--target "CORE NODE"] [--sub "AGENT LOCATION"] [--card "VIZOR // GLASS CORE"]
                             [--tag "ID 0726"] [--you "YOU"] [--feed "INCOMING FEED"] [--end "END OF TRANSMISSION"] [--png]"""
import argparse, base64, pathlib, shutil, subprocess, tempfile, urllib.parse
ROOT = pathlib.Path(__file__).resolve().parent.parent
KEYS = ('feed', 'place', 'target', 'sub', 'card', 'tag', 'you', 'end')
ap = argparse.ArgumentParser()
ap.add_argument('--page', choices=['feed', 'scan'], default='feed', help='feed = 左侧信息屏，scan = 右侧主机扫描屏')
ap.add_argument('--set', action='append', default=[], metavar='键=值', help='改任意文字，例如 --set hostSub=VIZOR-HOST --set cpu="RYZEN 5 9600X"')
for k in KEYS: ap.add_argument('--' + k)
ap.add_argument('--png', action='store_true', help='同时保留 PNG 序列帧')
ap.add_argument('--fps', type=int, default=30)
a = ap.parse_args()
from playwright.sync_api import sync_playwright
import imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe()
out = ROOT / 'export'; out.mkdir(exist_ok=True)
tmp = pathlib.Path(tempfile.mkdtemp(prefix='vizorfeed_'))
q = {k: getattr(a, k) for k in KEYS if getattr(a, k)}
for kv in a.set:
    k, _, v = kv.partition('='); q[k.strip()] = v
PROG = 'VizorScan' if a.page == 'scan' else 'VizorFeed'; TAG = 'VIZOR-SCAN' if a.page == 'scan' else 'VIZOR-FEED'
url = (ROOT / ('vizor-%s.html' % a.page)).as_uri() + '?export=1&' + urllib.parse.urlencode(q)
with sync_playwright() as p:
    br = p.chromium.launch(); pg = br.new_page(viewport={'width': 1920, 'height': 1080})
    pg.goto(url); pg.wait_for_timeout(1000)
    n = int(pg.evaluate(PROG + '.DUR') * a.fps)
    for mode in ('tilt', 'flat'):
        d0 = tmp / mode; d0.mkdir()
        for i in range(n):
            d = pg.evaluate("FEED_AT(%f,'%s')" % (i / a.fps, mode))
            (d0 / ('%04d.png' % i)).write_bytes(base64.b64decode(d.split(',')[1]))
            if i % 60 == 0: print('%s 渲染 %d / %d' % ('透视' if mode == 'tilt' else '正面', i, n), flush=True)
    br.close()
for mode, name in (('tilt', '透视'), ('flat', '正面')):
    dst = out / ('%s_%s_透明.mov' % (TAG, name))
    subprocess.run([FF, '-v', 'error', '-y', '-framerate', str(a.fps), '-i', str(tmp / mode / '%04d.png'), '-c:v', 'prores_ks', '-profile:v', '4',
                    '-pix_fmt', 'yuva444p10le', '-qscale:v', '9', '-vendor', 'apl0', str(dst)], check=True)
    print('导出', dst)
    if a.png: shutil.copytree(tmp / mode, out / ('%s_PNG序列_%s' % (TAG, name)), dirs_exist_ok=True)
shutil.rmtree(tmp, ignore_errors=True)
print('完成，文件在 export 文件夹。')
