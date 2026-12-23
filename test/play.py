import json,re,os
from playwright.sync_api import sync_playwright
MOCK='''window.Native={load:()=>localStorage.g||"",save:s=>{localStorage.g=s},speak:t=>{window.said=t},installVoice(){},stopListening(){},cancelListening(){},
account:()=>JSON.stringify({connected:!!localStorage.on,email:"josh@example.com"}),signOut(){localStorage.on=""},
signIn(){localStorage.on="1";setTimeout(()=>onNative("signedIn",{ok:true}),50)},
models(){setTimeout(()=>onNative("models",{list:[{slug:"gpt-x-sol",name:"Sol"},{slug:"gpt-x-luna",name:"Luna"}]}),30)},
listen(){setTimeout(()=>{onNative("earOpen",{});setTimeout(()=>{onNative("earClosed",{});onNative("heard",{results:window.nextHeard||["???"]})},30)},20)},
chat(id,m,ins,inp){window.lastChat={m,ins,inp:JSON.parse(inp)};let n=JSON.parse(inp).length;setTimeout(()=>onNative("chat",window.failChat?{id,message:"Busy",connected:true}:{id,text:JSON.stringify({ja:"こんにちは。 おちゃは いかがですか。",romaji:"konnichiwa. ocha wa ikaga desu ka.",en:"Hello. Would you like some tea?",fix:n>1?{ja:"おちゃを ください。",romaji:"ocha o kudasai",why:"Use を before ください."}:null,suggest:{ja:"はい、ありがとう。",romaji:"hai, arigatou",en:"Yes, thank you."},quest_done:n>1})}),50)}};'''
errs=[]
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.getenv('CHROMIUM')); c=b.new_context(viewport=dict(width=390,height=800),device_scale_factor=1.5); c.add_init_script(MOCK)
  # Speed up only the pause after grading a quiz answer.
  c.add_init_script('''const schedule=window.setTimeout.bind(window);
    window.setTimeout=(fn,ms,...args)=>schedule(fn,[650,700,1700].includes(ms)?30:ms,...args);''')
  g=c.new_page(); g.set_default_timeout(5000); g.on('pageerror',lambda e:errs.append(str(e))); g.goto('file://'+__import__('os').path.abspath('assets/index.html'))
  shot=lambda n:g.screenshot(path=f'{os.environ["SHOTS"]}/{n}.png') if os.getenv('SHOTS') else None
  def fits(n):
    w=g.evaluate('document.documentElement.scrollWidth'); 
    if w>390: errs.append(f'overflow {n} {w}')
  words=g.evaluate('WORDS'); lessons=g.evaluate('LESSONS'); assert len(words)==100 and len(lessons)==20
  print('dup',len({w['ja'] for w in words}))
  # every word matches own spellings & romaji; collisions
  print('selfmatch',g.evaluate('WORDS.filter(w=>![w.ja,w.ro,...w.alt].every(x=>matches(x,w))).map(w=>w.ja+w.alt)'))
  print('cross',g.evaluate('WORDS.flatMap(a=>WORDS.filter(b=>a!==b&&[a.ja,a.ro,a.alt[0]].some(x=>matches(x,b))).map(b=>a.ja+">"+b.ja))'))
  shot('1intro'); g.click('#go')
  def do_lesson(n,speak):
    g.click('#n')
    for k in range(5):
      if n==0 and k==0: g.wait_for_timeout(100);shot('2word');fits('word')
      if speak:
        g.evaluate('w=>{nextHeard=[w]}',words[n*5+k]['alt'][0]); g.click('#mic'); g.wait_for_function("document.querySelector('#note').textContent.includes('understood')")
      g.click('#n')
    while g.locator('.opt').count():
      s=g.evaluate('said'); en=next(w['en'] for w in words[n*5:n*5+5] if w['ja']==s)
      if n==0: shot('3quiz')
      g.click(f'.opt:text-is("{en}")'); g.wait_for_function("!document.querySelector('.opt:disabled')")
    if n==0: shot('4phrase')
    g.evaluate('w=>{nextHeard=[w]}',lessons[n]['p'][3][0]); g.click('#mic'); g.wait_for_function("document.querySelector('#note').textContent.includes('spell holds')"); g.click('#n')
  def fight(miss=0):
    t=0
    while True:
      if g.locator('#v').count(): return
      if g.locator('.opt').count():
        s=g.evaluate('said'); en=next(w['en'] for w in words if w['ja']==s); g.click(f'.opt:text-is("{en}")')
      elif g.locator('#f').count():
        en=g.inner_text('h1'); w=next(w for w in words if w['en']==en)
        if t==0 and miss is not None: shot('5battle');fits('battle')
        if miss: miss-=1; g.click('#give'); shot('6lose')
        elif t%2: g.fill('#t',w['ro']); g.press('#t','Enter')
        else: g.evaluate('w=>{nextHeard=[w]}',w['ja']); g.click('#mic')
        g.wait_for_selector('#n')
      g.click('#n'); t+=1
  do_lesson(0,True); shot('4b'); g.click('#f'); fight(1); shot('7end')
  if g.locator('#a').count(): g.click('#a'); fight(None)
  g.click('#v'); shot('8village'); fits('village'); print('lit0',g.evaluate('lit(0)'),g.evaluate('canLearn(1)'))
  for n in range(1,len(lessons)):
    g.click('#elder'); g.click(f'#l{n}'); do_lesson(n,False)
    g.click('#f'); 
    while True:
      fight(None)
      if g.locator('#a').count(): g.click('#a')
      else: break
    g.click('#v')
  print('all lit',g.evaluate('LESSONS.every((_,i)=>lit(i))'),g.evaluate('S.xp'),g.evaluate('rank()'),g.inner_text('#cta')); shot('9full')
  assert g.evaluate('LESSONS.every((_,i)=>lit(i))')
  # practice does not move schedule
  before=g.evaluate('JSON.stringify(S.words)'); g.click('#fight'); fight(1); assert before==g.evaluate('JSON.stringify(S.words)'); g.click('#v')
  g.click('#ruins'); shot('10ruins'); 
  for h in range(g.evaluate('KANA_ROWS.length')):
    g.click(f'#h{h}'); 
    if h in(0,12): shot(f'11hall{h}'); fits('hall')
    g.click('#n')
    while g.locator('.opt').count():
      q=g.evaluate('''()=>{const s=document.querySelector('.glyph.huge');const all=KANA_ROWS.flatMap(h=>h.k);if(s)return all.find(k=>k[0]===s.textContent)[1];return all.find(k=>k[0]===document.querySelector('.cloth[data-say]').dataset.say)[1]}''')
      assert g.locator(f'.opt[data-r="{q}"]').count()==1 and g.locator('.opt').count()==4,(h,q)
      if h==0: shot('12trial')
      g.click(f'.opt[data-r="{q}"]'); g.wait_for_function("!document.querySelector('.opt:disabled')")
    g.click('#n')
  print('halls',g.evaluate('Object.keys(S.halls).length'),'needs romaji',g.evaluate('WORDS.filter(w=>needsRomaji(w.ja)).map(w=>w.ja)'))
  assert g.evaluate('goBack()'); g.click('#codex'); shot('13codex'); g.evaluate('goBack()')
  g.click('#hana'); shot('14hana'); fits('hana'); g.click('#c'); g.click('#c'); g.wait_for_selector('#m'); g.wait_for_timeout(200); shot('15settings'); print('model',g.evaluate('S.model'))
  g.evaluate('goBack()'); g.click('#hana'); g.click('#qstall'); g.wait_for_selector('.her'); g.evaluate('nextHeard=["お茶をお願いします"]'); g.click('#mic'); g.wait_for_function("document.querySelectorAll('.her').length==2")
  g.click('#help'); g.locator('[data-reveal]').last.click(); shot('16chat'); fits('chat'); print('quest',g.evaluate('S.quests'))
  g.evaluate('failChat=true'); g.fill('#t','hai'); g.press('#t','Enter'); g.wait_for_selector('text=Try again'); g.evaluate('failChat=false'); g.click('text=Try again'); g.wait_for_function("document.querySelectorAll('.her').length==3")
  print('roles',g.evaluate('lastChat.inp.map(x=>x.role[0]).join("")'))
  g.reload(); print('reloaded xp',g.evaluate('S.xp')); print('ERRS',errs)
  assert not errs, errs
