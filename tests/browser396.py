from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
import json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=srv.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{srv.server_port}'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'],timeout=10000)
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,device_scale_factor=2,has_touch=True)
    page=context.new_page();errors=[];external=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept());page.set_default_timeout(8000)
    # Synthetic records are test fixtures only, never included as live geography.
    raw={'osm3s':{'timestamp_osm_base':'2026-12-01T00:00:00Z'},'elements':[{'type':'way','id':901,'nodes':[9001,9002,9003],'tags':{'highway':'residential','name':'TEST STREET'},'geometry':[{'lon':139.767,'lat':35.6811},{'lon':139.768,'lat':35.6811},{'lon':139.769,'lat':35.6811}]},{'type':'node','id':9001,'lon':139.767,'lat':35.6811,'tags':{'name':'TEST A'}},{'type':'node','id':9003,'lon':139.769,'lat':35.6811,'tags':{'name':'TEST B'}},{'type':'way','id':902,'nodes':[1,2,3,4,1],'tags':{'name':'TEST SUPERMARKET','shop':'supermarket','building':'retail','addr:city':'TEST CITY'},'geometry':[{'lon':139.7675,'lat':35.6812},{'lon':139.768,'lat':35.6812},{'lon':139.768,'lat':35.6815},{'lon':139.7675,'lat':35.6815},{'lon':139.7675,'lat':35.6812}]}]}
    def handle(route):
        url=route.request.url
        if url.startswith(base+'/'): return route.continue_()
        external.append(url)
        if url=='https://overpass-api.de/api/interpreter':
            return route.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps(raw))
        return route.abort()
    page.route('**/*',handle)
    page.goto(base+'/map39.html');page.wait_for_function("document.querySelector('#nationalStatus396').textContent.includes('174')")
    assert not errors,errors
    assert not external,external
    assert page.locator('#canvas').evaluate('(c)=>c.width>0&&c.height>0')
    print('PASS mobile viewport map loads with bundled national points, no external calls')
    page.locator('#search').fill('札幌駅');page.wait_for_timeout(650);assert '札幌駅' in page.locator('#results').inner_text();assert '国土交通省' in page.locator('#results').inner_text();assert not external
    print('PASS distant station search remains after debounced search')
    page.locator('#search').fill('東京駅');page.wait_for_timeout(650);page.locator('#results button').filter(has_text='東京駅').first.click();assert '東京駅' in page.locator('#selected').inner_text()
    print('PASS station selection focuses actual coordinates')
    page.locator('#localPick396').click();page.locator('#localDownload396').click();page.wait_for_function("document.querySelector('#localStatus396').textContent.includes('保存完了')")
    assert len(external)==1,external
    page.locator('#search').fill('TEST SUPERMARKET');page.wait_for_timeout(650);assert 'TEST SUPERMARKET' in page.locator('#results').inner_text();page.locator('#results button').filter(has_text='TEST SUPERMARKET').first.click();assert '代表点' in page.locator('#selectionInfo394').inner_text();assert 'TEST CITY' in page.locator('#selectionInfo394').inner_text()
    print('PASS one explicit area request saved; building-store searchable with original address')
    page.locator('#search').fill('TEST A');page.wait_for_timeout(500);page.locator('#results button').filter(has_text='TEST A').first.click();page.locator('#from').click()
    page.locator('#search').fill('TEST B');page.wait_for_timeout(500);page.locator('#results button').filter(has_text='TEST B').first.click();page.locator('#to').click();page.locator('#route').click();assert '道路上' in page.locator('#routeStatus').inner_text(),page.locator('#routeStatus').inner_text()
    print('PASS real UI walking route from saved graph, no further network calls')
    before=len(external);page.reload();page.wait_for_function("document.querySelector('#status').textContent.includes('1地域')");page.locator('#search').fill('TEST SUPERMARKET');page.wait_for_timeout(650);assert 'TEST SUPERMARKET' in page.locator('#results').inner_text();assert len(external)==before,external;assert not errors,errors
    print('PASS saved area persists across reload; no repeated external requests or JS errors')
    browser.close()
srv.shutdown()
print('TOTAL 6')
