"""Builds the two hologram pages from one template:
   vizor-feed.html — left of the desk: the incoming feed (city, target, card)
   vizor-scan.html — right of the desk: the hardware scan of the PC
   Each carries the renderer(s), the preview page, the Bourgeois type and (feed) the card image in one file."""
import base64, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rd(*p): return open(os.path.join(ROOT, *p), encoding='utf-8').read()
def b64(p): return base64.b64encode(open(os.path.join(ROOT, p), 'rb').read()).decode('ascii')
def page(out, js_files, program, name, title, ry):
    s = rd('src', 'page.tpl.html')
    js = '\n'.join(rd('src', f) for f in js_files).replace('</script', '<\\/script')
    s = (s.replace('__FONT_MEDIUM__', b64('assets/fonts/Bourgeois-Medium.woff')).replace('__FONT_BOLD__', b64('assets/fonts/Bourgeois-Bold.woff'))
          .replace('__CARD_IMG__', 'data:image/jpeg;base64,' + b64('assets/card-core.jpg')).replace('__PROGRAM__', program)
          .replace('__NAME__', name).replace('__TITLE__', title).replace('__RY__', str(ry)).replace('__FEED_JS__', js))
    p = os.path.join(ROOT, out); open(p, 'w', encoding='utf-8').write(s)
    print(out, round(os.path.getsize(p) / 1024), 'KB')
def main():
    page('vizor-feed.html', ['feed.js'], 'VizorFeed', 'VIZOR FEED', 'VIZOR FEED · 左侧全息屏', 45)
    page('vizor-scan.html', ['feed.js', 'scan.js'], 'VizorScan', 'VIZOR SCAN', 'VIZOR SCAN · 右侧全息屏 · 主机扫描', -45)
if __name__ == '__main__': main()
