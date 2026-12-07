"""Conservative unused-CSS purge. A selector is dropped only if it names a .class or #id that appears
nowhere (as a whole word) in any deployed HTML, any JS (site + Pages Functions), or data JSON, and no JS
string builds it from a prefix. Rules with every selector dropped are removed; empty @media blocks too.
usage: purge_css.py CORPUS_ROOT FUNCTIONS_DIR css1 [css2 ...]   (rewrites css files in place, prints report)"""
import sys,os,re,json
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"vendor"))  # vendored tinycss2 1.5.1 + webencodings (BSD): Cloudflare build image has neither
import tinycss2
root,fdir,files=sys.argv[1],sys.argv[2],sys.argv[3:]
corpus=''
for base in (root,fdir):
    for r,_,fs in os.walk(base):
        for f in fs:
            if f.endswith(('.html','.js','.mjs','.json','.svg')): corpus+=open(os.path.join(r,f),errors='ignore').read()+'\n'
words=set(re.findall(r'[A-Za-z_][\w-]*',corpus))
prefixes=set(re.findall(r"""['"`]([A-Za-z][\w-]*-)['"`]?\s*\+""",corpus))|set(re.findall(r"""['"`]\s*\+?\s*([A-Za-z][\w-]*-)\$\{""",corpus))
def sel_used(sel):
    toks=re.findall(r'[.#](-?[A-Za-z_][\w-]*)',re.sub(r'\[[^\]]*\]','',sel))
    for t in toks:
        if t in words: continue
        if any(t.startswith(p) for p in prefixes): continue
        return False
    return True
report={'dropped_selectors':0,'kept_selectors':0}
def process(rules):
    out=[]
    for r in rules:
        if r.type=='qualified-rule':
            pre=tinycss2.serialize(r.prelude); sels=split_top(pre)
            keep=[x for x in sels if sel_used(x.strip())]
            report['dropped_selectors']+=len(sels)-len(keep); report['kept_selectors']+=len(keep)
            if keep: out.append((pre if len(keep)==len(sels) else ','.join(keep))+'{'+tinycss2.serialize(r.content)+'}')
        elif r.type=='at-rule' and r.lower_at_keyword in ('media','supports','layer','container') and r.content is not None:
            inner=process(tinycss2.parse_rule_list(r.content,skip_whitespace=False,skip_comments=True))
            if ''.join(inner).strip(): out.append('@'+r.at_keyword+tinycss2.serialize(r.prelude)+'{'+''.join(inner)+'}')
        elif r.type=='at-rule': out.append(tinycss2.serialize([r]))
        elif r.type=='comment': pass
        else: out.append(tinycss2.serialize([r]))
    # collapse whitespace left behind by removed rules (keep single newlines)
    return out
def split_top(s):
    parts,depth,cur=[],0,''
    for ch in s:
        if ch in '([': depth+=1
        if ch in ')]': depth-=1
        if ch==',' and depth==0: parts.append(cur); cur=''
        else: cur+=ch
    parts.append(cur); return parts
def minify(css):
    css=re.sub(r'\s*\n\s*',' ',css)
    return css
for f in files:
    src=open(f).read(); before=len(src.encode())
    rules=tinycss2.parse_stylesheet(src,skip_whitespace=False,skip_comments=True)
    outcss=re.sub(r'\n[ \t]*\n+','\n',''.join(process(rules))).strip('\n')+('\n' if src.endswith('\n') else '')
    open(f,'w').write(outcss)
    print(json.dumps({'file':f,'bytes_before':before,'bytes_after':len(outcss.encode())}))
print(json.dumps(report))
