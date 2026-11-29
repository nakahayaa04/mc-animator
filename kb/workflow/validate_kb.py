# Validate the KB: python -I workflow/validate_kb.py <path to MINECRAFT-ANIMATOR-KNOWLEDGE-BASE>
# Checks relative markdown links, KB path references in backticks, and very short .md files. Glob/external paths are reported as TICK and may be false positives.
import os,re,sys
R=sys.argv[1]; bad=[]; n=0; tick=0
TOPS=('documentation/','bugs/','workflow/','prompting/','reference/','assets/','examples/','../')
for dp,_,fs in os.walk(R):
    if 'REPOSITORY_SNAPSHOT' in dp or 'source' in dp.split(os.sep): continue
    for f in fs:
        if not f.endswith('.md'): continue
        p=os.path.join(dp,f); txt=open(p,encoding='utf-8').read()
        if len(txt.strip())<200: bad.append(('SHORT',p,len(txt)))
        for m in re.finditer(r'\]\(([^)#\s]+)\)',txt):
            u=m.group(1)
            if u.startswith('http'): continue
            n+=1
            if not os.path.exists(os.path.normpath(os.path.join(dp,u))): bad.append(('LINK',os.path.relpath(p,R),u))
        for m in re.finditer(r'`([^`\s]+\.(?:md|js|py|sh|png|jpg|json|html))`',txt):
            u=m.group(1)
            if not (u.startswith(TOPS) or re.match(r'^[A-Z_]+\.md$',u)): continue
            tick+=1
            a=os.path.normpath(os.path.join(dp,u)); b=os.path.normpath(os.path.join(R,u))
            if not (os.path.exists(a) or os.path.exists(b)): bad.append(('TICK',os.path.relpath(p,R),u))
print('links',n,'path-refs',tick,'problems',len(bad))
for b in bad: print(b)
