from playwright.sync_api import expect
from pathlib import Path
import csv


def run(p,narrow,snap,out):
    el = p.locator
    def click(q):
        el(q).click()
    def tally(n,m=24):
        expect(el('#tally')).to_have_text(f'{n} / {m}')
    def count(*values):
        assert el('.qty').all_text_contents()==list(map(str,values))
    def export():
        with p.expect_download() as d:
            click('#save')
        assert d.value.suggested_filename=='sortlight-count.csv'
        with d.value.path().open(encoding='utf8') as f:
            return list(csv.DictReader(f))
    def shot(name,fields=None):
        p.evaluate('scrollTo(0,0)')
        p.evaluate('document.fonts.ready')
        snap(name,fields or {'picture':'#photo','score':'#tally','review':'#review','limit':'#limit','export':'#save','open':'#open','clear':'#clear','reset':'#reset'})
    def enter(name,key):
        el('#color').fill(name)
        shot(key,{'teacher':'#teacher','field':'#color','submit':'#teach button','why':'#why'})
        el('#color').press('Enter')
    source = Path(__file__).resolve().parents[1]/'projects/sortlight/assets/story.png'
    expect(p).to_have_title('Sortlight · Bead inventory')
    expect(el('#source')).to_have_text('Generated example · 24 detected')
    tally(22)
    count(7,8,7)
    shot('home')
    first=export()
    assert len(first)==24 and [r['bead'] for r in first if r['status']=='review']==['20','23']
    assert 18<float(first[22]['distance'])<19
    assert first[22]['nearest']=='Tangerine' and first[22]['label']==''
    assert [r['bead'] for r in first if r['status']=='example']==['1','2','3']
    with p.expect_file_chooser() as fc:
        click('#open')
    fc.value.set_files(source)
    expect(el('#source')).to_have_text('Local photo · 24 detected')
    tally(0)
    shot('blank')
    click('#bead-1')
    expect(el('#teacher')).to_be_visible()
    shot('new',{'teacher':'#teacher','color':'#color','submit':'#teach button'})
    enter('Tangerine','label')
    tally(7)
    count(7)
    shot('orange')
    click('#bead-2')
    enter('Teal','labeltwo')
    tally(15)
    count(7,8)
    shot('teal')
    click('#bead-3')
    enter('Plum','labelthree')
    tally(22)
    count(7,8,7)
    shot('trio')
    assert export()==first
    click('#bead-23')
    expect(el('#why')).to_contain_text('Outside tolerance of 18')
    shot('close',{'teacher':'#teacher','why':'#why'})
    p.keyboard.press('Escape')
    el('#limit').focus()
    p.keyboard.press('ArrowRight')
    expect(el('#limit')).to_have_value('19')
    tally(23)
    count(8,8,7)
    shot('wide')
    updated=export()
    assert updated[22]['label']=='Tangerine' and updated[22]['status']=='predicted'
    el('#limit').press('ArrowLeft')
    tally(22)
    count(7,8,7)
    click('#review')
    expect(el('#beadTitle')).to_have_text('Bead 20')
    enter('Rose','rose')
    tally(23)
    shot('pink')
    click('#review')
    expect(el('#beadTitle')).to_have_text('Bead 23')
    enter('Gold','gold')
    tally(24)
    count(7,8,7,1,1)
    expect(el('#review')).to_be_disabled()
    shot('final')
    rows=export()
    assert len(rows)==24
    assert sum(r['status']=='predicted' for r in rows)==19
    assert rows[19]['label']=='Rose' and rows[22]['label']=='Gold'
    assert rows[1]['group_total']=='8'
    click('#bead-23')
    click('#forget')
    tally(23)
    click('#bead-23')
    click('#ignore')
    tally(23,23)
    assert export()[22]['status']=='ignored'
    click('#bead-23')
    click('#ignore')
    tally(23)
    click('#bead-23')
    el('#color').fill('=Formula')
    el('#color').press('Enter')
    expect(el('#error')).to_contain_text('Start with a letter or number')
    p.get_by_role('button',name='Teach Tangerine').click()
    count(8,8,7,1)
    expect(el('#groups small').first).to_have_text('2 examples')
    click('#clear')
    tally(0)
    expect(el('#clear')).to_be_disabled()
    click('#reset')
    expect(el('#source')).to_have_text('Generated example · 24 detected')
    assert export()==first
    el('#file').set_input_files({'name':'empty.png','mimeType':'image/png','buffer':b'not a picture'})
    expect(el('#warning')).to_contain_text('Could not read')
    tally(22)
    click('#help')
    expect(el('#guide')).to_be_visible()
    click('#guide button')
    expect(el('#guide')).to_be_hidden()
