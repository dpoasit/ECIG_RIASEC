import pathlib, json, csv, hashlib
base=pathlib.Path(__file__).parent
full=base/'evidence'/'full'
manifest=json.loads((full/'manifest.json').read_text(encoding='utf8'))
def rows(f):
    assert f.read_bytes().startswith(b'\xef\xbb\xbf')
    with f.open(encoding='utf-8-sig',newline='') as stream:
        data=list(csv.reader(stream))
    assert all(len(r)==len(data[0]) and r[0]=='SYNTHETIC' for r in data[1:])
    return data
for f in (base/'headers').rglob('*.csv'):
    assert rows(f)[0]==rows(full/f.relative_to(base/'headers'))[0]
for item in manifest['files']:
    f=full/item['name']
    assert hashlib.sha256(f.read_bytes()).hexdigest()==item['sha256']
    if f.suffix=='.csv':assert len(rows(f))-1==item['rows']
def table(name):return rows(next(full.rglob(name+'.csv')))[1:]
assert len(table('分配导出'))==len(table('正式场次'))==20
assert set(r[1] for r in table('分配导出'))==set(r[1] for r in table('正式场次'))
assert len(table('体验评价'))==4
assert sum(r[2]=="'=虚构，\"比较\"\n第二行,中文" for r in table('原文工作表'))==4
assert len(set(r[3] for r in table('反思索引')))==len(table('反思索引'))
assert len(table('量表反应'))==23*30
assert all(len(r)==10 and not any(r[3:9]) for r in table('六维计分'))
for code in '甲乙':
    data=rows(base/'evidence'/'blind'/code/'盲评.csv')
    assert data[0]==['来源','文本号','正文'] and len(data)==len(table('原文工作表'))+1
print('PASS CSV, BOM, SHA256, IDs, formula escaping, multiline, blind columns',manifest['build'])


