"""PR 37 browser evidence. Uses actual assets and deterministic synthetic API data."""
import copy, csv, io, json, os, subprocess, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(os.environ.get('OPENFACE_REPO', Path.cwd())).resolve()
OUT=Path(__file__).parent
BASE='http://127.0.0.1:9090'
fixture=json.loads((OUT/'fixture.json').read_text())
checks=[]
def check(name,condition=True):
    assert condition,name
    checks.append(name)
def run(browser):
    ctx=browser.new_context(viewport={'width':1440,'height':990},timezone_id='UTC',accept_downloads=True)
    page=ctx.new_page(); page.set_default_timeout(5000)
    errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    # Real handler: no intercepted responses, no network seeding, empty temporary data directory.
    page.goto(BASE+'/')
    check('Root meta refresh is five seconds',page.locator('meta[http-equiv=refresh]').get_attribute('content')=='5')
    check('Root live pill retained','5s' in page.locator('.live-pill').inner_text())
    check('Root navigation and footer link to interactive dashboard',page.get_by_role('link',name='Interactive Dashboard').count()==2)
    check('Root remains zero JavaScript',page.locator('script').count()==0)
    check('Root preserves badge and telemetry endpoints',all(page.locator('a[href="'+p+'"]').count()==2 for p in ['/api/stats','/metrics','/badge.svg']))
    page.screenshot(path=OUT/'screenshots/root-status.png',full_page=True)
    page.get_by_role('link',name='Interactive Dashboard').first.click()
    page.wait_for_selector('.cards')
    check('Real embedded dashboard loads from metrics handler',page.locator('#heading').inner_text()=='Seeder overview')
    check('Interactive document has no meta refresh',page.locator('meta[http-equiv=refresh]').count()==0)
    for name in ['History','Files','Archives','Network','Impact','Badges']:
        page.locator('nav a',has_text=name).click()
        expect(page.locator("h1")).to_have_text(name)
    check('All seven tabs tolerate an empty real daemon')
    page.goto(BASE+'/badge.svg');check('Real impact badge renders',page.locator('svg').count()==1)
    page.goto(BASE+'/dashboard')
    page.wait_for_selector('.cards')
    page.screenshot(path=OUT/'screenshots/empty.png',full_page=True)
    # Intercept only JSON. HTML, JS, CSS and security headers remain the real Go handler.
    stats=copy.deepcopy(fixture['stats']);data=copy.deepcopy(fixture['data']);failed=False;requests=[]
    def route(r):
        nonlocal failed
        requests.append((r.request.method,r.request.url))
        if failed:r.fulfill(status=503,body='unavailable')
        else:r.fulfill(json=stats if r.request.url.endswith('/api/stats') else data)
    page.route('**/api/stats',route);page.route('**/api/dashboard',route)
    page.clock.install(time='2026-12-19T04:00:00Z');page.clock.pause_at('2026-12-19T04:00:01Z')
    page.reload();page.wait_for_selector('.cards')
    def tab(n):
        page.locator('nav a',has_text=n).click()
        expect(page.locator("h1")).to_have_text("Seeder overview" if n=="Overview" else n)
    def field(n,v):page.locator('[data-field="'+n+'"]').select_option(v)
    def action(n):return page.locator('[data-action="'+n+'"]')
    def poll():page.evaluate('poll()')
    def download(locator):
        with page.expect_download() as d:locator.click()
        return Path(d.value.path()).read_text()
    check('Overview uses API transfer counters','2.64 Mbps' in page.locator('.cards').inner_text())
    for n in [1,5,15]:action('range').filter(has_text=str(n)+'m').first.click();check('Bandwidth '+str(n)+' minute range',page.evaluate('minute')==n)
    before=len(requests);page.locator('#pause').click();page.clock.run_for(10000)
    check('Pause suppresses polling and preserves view',len(requests)==before and page.locator('#status').inner_text()=='Paused')
    page.locator('#pause').click();expect(page.locator('#status')).to_contain_text('Updated');check('Resume requests fresh data',len(requests)>before)
    before=len(requests);page.clock.run_for(5000);expect(page.locator('#status')).to_contain_text('Updated');check('Automatic polling runs every five seconds',len(requests)>=before+2)
    page.locator('#settings').click();page.locator('#units').select_option('MB/s');page.locator('#density').check();page.locator('#close').click()
    check('Speed unit conversion','0.33 MB/s' in page.locator('.cards').inner_text())
    check('Compact table preference',page.locator('body').evaluate('x=>x.classList.contains("compact")'))
    page.reload();page.wait_for_selector('.cards');check('Display preferences survive reload',page.evaluate('prefs.units==="MB/s" && prefs.compact'))
    page.locator('#layout').click();first=page.locator('[data-module]').first.get_attribute('data-module');action('down').first.click()
    check('Keyboard-accessible module reordering',page.locator('[data-module]').first.get_attribute('data-module')!=first)
    action('hide').first.click();check('Module hiding',page.evaluate('prefs.hidden.length')==1)
    action('show').first.click();check('Hidden module restoration',page.evaluate('prefs.hidden.length')==0)
    page.locator('#layout').click();page.locator('#settings').click();page.locator('#reset').click();check('Reset display preferences',page.evaluate('prefs.units==="Mbps" && !prefs.compact'))
    data['time']='2026-12-19T04:00:05Z';data['system'].update(cpu_usec=20850000,rios=2715,wios=1145);poll()
    tab('History')
    for chart in ['Area','Line','Bars','Heatmap','Histogram','Cumulative']:
        field('chart',chart);check('History chart '+chart,page.locator('#content').inner_text()!='')
    for metric in ['Daily uploads','Daily downloads','Upload rate','Download rate','Connections','RSS','Go heap','Goroutines','CPU %','Read IOPS','Write IOPS']:
        field('metric',metric);check('History metric '+metric,page.evaluate('f.metric')==metric)
    for days in ['7','14','30','90','365']:field('days',days);check('History window '+days,page.evaluate('f.days')==days)
    field('metric','Daily uploads');field('chart','Bars');csvtext=download(page.locator('[data-action=export][data-value=history]'));check('History CSV contains raw values',len(list(csv.reader(io.StringIO(csvtext))))>2)
    tab('Files');loaded=page.evaluate('files.length');check('File inventory matches fixture',loaded==sum(len(t['files']) for t in data['torrents']))
    field('status','Partial');partial=page.locator('[data-action=trace]').count();check('Partial filter excludes completed files',0<partial<loaded)
    field('format','safetensors');check('Combined filters',page.evaluate('exportsByName.Files.slice(1).every(r=>r[2]==="safetensors" && r[6]<100)'))
    action('clear').click();page.locator('[data-field=query]').fill('NO-SUCH-FILE');check('Search empty state','No matching records' in page.locator('#content').inner_text());action('clear').click()
    # Sorting twice reverses numeric ordering.
    size=page.locator('[data-action=sort][data-value="Files:3"]');size.click();check('Ascending numeric sort',page.evaluate('exportsByName.Files.slice(2).every((r,i)=>r[3]>=exportsByName.Files[i+1][3])'))
    size.click();check('Descending numeric sort',page.evaluate('exportsByName.Files.slice(2).every((r,i)=>r[3]<=exportsByName.Files[i+1][3])'))
    action('pivot').click();field('value','Files');check('Pivot file totals reconcile',page.evaluate('exportsByName.pivot.slice(1).reduce((n,r)=>n+r.at(-1),0)===files.length'))
    action('swap').click();check('Pivot axes swap',page.evaluate('f.row==="State" && f.column==="Extension"'))
    check('Pivot CSV export',len(download(page.locator('[data-action=export][data-value=pivot]')))>20);action('pivot').click()
    for i in range(7):action('trace').nth(i).click()
    check('Comparison capped at six files',page.evaluate('selection.size')==6)
    data['time']='2026-12-19T04:00:10Z';poll();check('Comparison records common sample window',page.evaluate('exportsByName.series.length')>=2)
    check('Series CSV export',len(download(page.locator('[data-action=export][data-value=series]')))>20)
    action('clearTrace').click();check('Clear comparison',page.evaluate('selection.size')==0)
    # Pagination, truncation and hostile display strings use synthetic input only.
    original=copy.deepcopy(data);data['torrents'][0]['files']=[{'path':f'data/file-{i:03d}.bin','size':100+i,'completed':i} for i in range(205)]
    data['torrents'][0]['files'][0]['path']='=SUM(1,2).bin';data['torrents'][0]['files'][1]['path']='<img src=x onerror="window.injected=1">.bin'
    data['truncated']=True;data['time']='2026-12-19T04:00:15Z';poll();tab('Overview');tab('Files')
    check('Inventory pagination limits DOM to 100 files',action('trace').count()==100)
    action('next').click();check('Next page',page.evaluate('offset')==100);action('prev').click();check('Previous page',page.evaluate('offset')==0)
    check('Truncation warning visible','capped at 5,000' in page.locator('#content').inner_text())
    check('HTML in file paths is escaped',page.evaluate('!window.injected') and page.locator('#content img').count()==0)
    exported=download(page.locator('[data-action=export][data-value=Files]'));rows=list(csv.reader(io.StringIO(exported)))
    check('CSV exports all loaded filtered rows, not just current page',len(rows)==page.evaluate('files.length')+1)
    check('CSV formula-like filename neutralized',any(r[0]=="'=SUM(1,2).bin" for r in rows[1:]))
    data.clear();data.update(original);poll()
    tab('Archives')
    for risk in ['Endangered','Rescued','Tier 0','Full','Slices','All']:
        field('risk',risk);check('Archive filter '+risk,page.evaluate('f.risk')==risk)
    tab('Network');check('Network torrent and tracker tables',page.locator('#content table').count()==2)
    tab('Impact');check('Impact includes preservation totals','Preservation' in page.locator('#content').inner_text())
    tab('Badges');check('Milestones displayed','Heavy Hauler' in page.locator('#content').inner_text())
    tab('Overview');before=page.locator('#content').inner_text();failed=True;poll()
    check('Failed requests retain last good display',page.locator('#content').inner_text()==before and page.locator('#status').inner_text().startswith('Stale'))
    page.screenshot(path=OUT/'screenshots/stale.png',full_page=True)
    failed=False;poll();check('Polling recovers after failure',page.locator('#status').inner_text().startswith('Updated'))
    for width in [390,768,1440]:
        page.set_viewport_size({'width':width,'height':844})
        for name in ['Overview','History','Files','Archives','Network','Impact','Badges']:
            tab(name);check(f'{name} layout at {width}px has no page overflow',page.evaluate('document.body.scrollWidth<=innerWidth'))
    check('All dashboard API requests are read-only GET',all(m=='GET' for m,u in requests))
    check('No browser JavaScript exceptions',not errors)
    ctx.close()

if __name__=='__main__':
    server=subprocess.Popen([str(OUT/'metrics-server')],stdout=(OUT/'browser-server.log').open('w'),stderr=subprocess.STDOUT)
    try:
        for _ in range(100):
            try: urllib.request.urlopen(BASE+'/api/stats',timeout=1);break
            except Exception:time.sleep(.1)
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_BIN'])
            try:run(browser)
            finally:browser.close()
    finally:
        server.terminate();server.wait(timeout=10)
        (OUT/'browser-report.json').write_text(json.dumps({'passed':len(checks),'checks':checks},indent=2))
    print(f'PASS: {len(checks)} browser checks')
