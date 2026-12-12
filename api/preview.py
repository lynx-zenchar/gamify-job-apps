import json, re, socket, ipaddress, time
from urllib.parse import urlsplit,urljoin
import urllib3
from bs4 import BeautifulSoup

def parse(html):
    soup = BeautifulSoup(html,'html.parser')
    def walk(obj):
        if isinstance(obj,list):
            for item in obj:
                yield from walk(item)
        elif isinstance(obj,dict):
            if 'JobPosting' in str(obj.get('@type','')):
                yield obj
            yield from walk(obj.get('@graph'))
    for script in soup.select('script[type="application/ld+json"]'):
        try:
            data = next(walk(json.loads(script.get_text())))
        except (StopIteration,ValueError):
            continue
        org = data.get('hiringOrganization') or {}
        loc = data.get('jobLocation') or {}
        if isinstance(loc,list):
            loc = loc[0]
        address = loc.get('address',{}) if isinstance(loc,dict) else {}
        if isinstance(address,dict):
            address = ', '.join(str(address[k]) for k in ('addressLocality','addressRegion') if address.get(k))
        return dict(company=str(org.get('name','') if isinstance(org,dict) else org)[:300],
                    title=str(data.get('title',''))[:400],location=str(address),
                    workplace='Remote' if data.get('jobLocationType')=='TELECOMMUTE' else '',
                    description=BeautifulSoup(str(data.get('description','')),'html.parser').get_text(' ',strip=True)[:50000],
                    message='Job posting metadata • Review extracted fields.')
    meta = soup.select_one('meta[property="og:title"]')
    title = meta.get('content','') if meta else soup.title.get_text(strip=True) if soup.title else ''
    parts = re.split(r' at | [|–-] ',title,maxsplit=1)
    if not title or re.search('captcha|access denied|just a moment|sign in',title,re.I):
        return {'message':'Page unavailable. Add details manually.'}
    return dict(title=parts[0][:400], company=parts[1][:300] if len(parts)>1 else '',
                message='Inferred from page title • Check these suggestions.')

def preview(url):
    # Pin each connection to a validated public IP, preserving TLS hostname verification.
    deadline = time.monotonic()+8
    for _ in range(4):
        u = urlsplit(str(url))
        if u.scheme not in ('http','https') or not u.hostname or u.username or u.password or u.port not in (None,80,443):
            break
        port = u.port or (443 if u.scheme=='https' else 80)
        ips = [ipaddress.ip_address(v[4][0]) for v in socket.getaddrinfo(u.hostname,port,type=socket.SOCK_STREAM)]
        if not ips or any(not ip.is_global or ip.is_multicast or ip.is_reserved for ip in ips):
            break
        ip = str(ips[0])
        pool = (urllib3.HTTPSConnectionPool(ip,port,server_hostname=u.hostname,assert_hostname=u.hostname)
                if u.scheme=='https' else urllib3.HTTPConnectionPool(ip,port))
        with pool:
            left = deadline-time.monotonic()
            if left<=0:
                break
            r = pool.urlopen('GET',(u.path or '/')+('?' + u.query if u.query else ''),
                headers={'Host':u.netloc,'Accept-Encoding':'identity','User-Agent':'JobventureQuest/1.0'},
                timeout=urllib3.Timeout(total=left),redirect=False,retries=False,preload_content=False)
            try:
                if r.status in (301,302,303,307,308) and r.headers.get('Location'):
                    url = urljoin(str(url),r.headers['Location'])
                    continue
                if r.status in (404,410):
                    return {'message':'Posting missing. Mark unavailable if confirmed.'}
                if r.status!=200 or 'html' not in r.headers.get('Content-Type','') or r.headers.get('Content-Encoding','identity')!='identity':
                    break
                body = r.read(2000001,decode_content=False)
                if len(body)<=2000000:
                    return parse(body)
            finally:
                r.close()
    return {'message':'Could not verify this page. Enter details manually.'}
