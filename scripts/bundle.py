#!/usr/bin/env python3
"""Bundle modular src/ files + painted assets.json into a single self-contained HTML build."""
import os, re, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_JSON = os.path.join(ROOT, 'assets', 'assets.json')
ART_DIR = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/4489518f-a6fb-443f-b275-bee8df0addb6'

MODULE_ORDER = [
    'src/data/gameData.js',
    'src/core/state.js',
    'src/audio/sound.js',
    'src/gacha/gacha.js',
    'src/gacha/cutscene.js',
    'src/battle/engine.js',
    'src/ui/app.js',
]

def strip_esm(code: str) -> str:
    # Remove import statements (single or multi-line)
    code = re.sub(r'^\s*import\s+[\s\S]*?from\s+[\'"][^\'"]+[\'"];?\s*$', '', code, flags=re.M)
    # Remove leading 'export ' keyword
    code = re.sub(r'^\s*export\s+(?=(const|let|var|function|class)\b)', '', code, flags=re.M)
    return code.strip()

def build():
    css = open(os.path.join(ROOT, 'src/ui/styles.css')).read()
    html = open(os.path.join(ROOT, 'index.html')).read()
    assets_str = open(ASSETS_JSON).read().strip()

    parts = ['(() => {', "'use strict';"]
    for rel in MODULE_ORDER:
        src = open(os.path.join(ROOT, rel)).read()
        parts.append(f'// === {rel} ===')
        parts.append(strip_esm(src))
    parts.append(f'const __ASSETS__ = {assets_str};')
    parts.append('bootApp(__ASSETS__);')
    parts.append('})();')
    bundle_js = '\n\n'.join(parts)

    os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
    out_html = html.replace('/*__INLINE_CSS__*/', css).replace('/*__INLINE_JS__*/', bundle_js)
    dist_html = os.path.join(ROOT, 'dist', 'index.html')
    open(dist_html, 'w').write(out_html)
    if os.path.isdir(ART_DIR):
        open(os.path.join(ART_DIR, 'capsule_clash.html'), 'w').write(out_html)
    print(f'BUNDLED_OK: {len(out_html)/1024:.1f} KB -> {dist_html}')

if __name__ == '__main__':
    build()
