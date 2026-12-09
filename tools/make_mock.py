import random

random.seed(4)
P = [f"img/p{i}.jpg" for i in range(7)]
season = ["Любовне зілля для коханого", "Переродився гобліном, є питання?", "Переродження у аристократа з магією",
          "Пощадіть мене Великий Пане (3 сезон)", "Військові хроніки Ромелії", "Я зустрічаюся з темною заклиначкою"]
stories = [
    ("Моє переродження в меч / Переродження мечем (2 сезон)", 6, "04", "гру", 34, "10 з 12 (24 хв.)", "Бойовик, Ісекай, Пригоди, Фентезі"),
    ("Сасакі та Пі (2 сезон)", 0, "04", "гру", 12, "9 з 12 (24 хв.)", "Комедія, Фентезі, Повсякдення"),
    ("Любовне зілля для коханого", 1, "03", "гру", 21, "8 з 12 (24 хв.)", "Романтика, Фентезі"),
    ("Переродився гобліном, є питання?", 2, "03", "гру", 47, "9 з 12 (23 хв.)", "Ісекай, Комедія, Пригоди"),
    ("Переродження у аристократа з магією", 3, "02", "гру", 8, "8 з 12 (24 хв.)", "Ісекай, Фентезі, Магія"),
    ("Пощадіть мене Великий Пане (3 сезон)", 4, "02", "гру", 63, "9 з 13 (24 хв.)", "Бойовик, Драма, Історичний"),
    ("Військові хроніки Ромелії", 5, "01", "гру", 19, "7 з 12 (24 хв.)", "Військовий, Драма, Фентезі"),
    ("Я зустрічаюся з темною заклиначкою", 0, "30", "лис", 27, "9 з 12 (24 хв.)", "Комедія, Романтика, Фентезі"),
]
stories += [(t, (p + 3) % 7, d, "лис", c // 2 + 3, e, k) for t, p, d, m, c, e, k in stories[:4]]
stories = stories[:12]
DAYS = ["04"] * 5 + ["03"] * 4 + ["02"] * 3
stories = [(t, p, DAYS[i], "гру", c, e, k) for i, (t, p, d, m, c, e, k) in enumerate(stories)]
desc = ("Звичайний хлопець після нещасного випадку прокидається в чужому світі та має розібратися, як тут вижити. "
        "Нові друзі, старі вороги і купа проблем, які доведеться вирішувати самотужки. Тим часом королівство накриває "
        "тінь давньої загрози, а герой поступово розуміє, що опинився тут зовсім не випадково.")

def story(i, s):
    t, p, d, m, c, eps, cats = s
    slug = f"/{3100 + i}-anime-{i}.html"
    cat_links = ", ".join(f'<a href="/anime/{k.lower()}/">{k}</a>' for k in cats.split(", "))
    return f"""
<div class="story">
  <div class="story_t"><a href="{slug}">{t}</a></div>
  <div class="story_date"><b>{d}</b><br><span>{m}</span></div>
  <table class="story_c" width="100%"><tr>
    <td width="150" valign="top"><a href="{slug}"><img src="{P[p]}" width="145"></a></td>
    <td valign="top" class="info">
      <div class="add"><a href="/page/2/">Додано 9 СУБ 9 ОЗВ (Рідний Голос) / 9 СУБ 9 ОЗВ (Glass Moon)</a></div>
      <div><b>Рік виходу аніме:</b> <a href="/xfsearch/year/2026/">2026</a></div>
      <div><b>Серій:</b> {eps}</div>
      <div><b>Категорія:</b> {cat_links}</div>
      <div><b>Переклад:</b> Lea, Andr, Furunze</div>
      <div><b>Ролі озвучували:</b> AliceinhunterInd, Lea, MadMax, Akula, RazyRx, Reymon</div>
      <div class="opis"><b>Опис:</b> {desc}</div>
    </td>
    <td width="50" valign="top"><div class="kom">{c}<br>ком.</div><div class="ds">D+S</div></td>
  </tr></table>
</div>"""

side_list = lambda items: "<ul>" + "".join(f'<li><a href="/{i}.html"><img src="img/n{1 + i % 2}.jpg" width="60" align="left" hspace="6">{x}</a><br><small>сьогодні, 12:4{i}</small></li>' for i, x in enumerate(items)) + "</ul>"
genres = ["Бойовик", "Драма", "Ісекай", "Комедія", "Магія", "Меха", "Містика", "Пригоди", "Романтика", "Спорт", "Фентезі", "Шкільний", "Повсякдення", "Жахи", "Історичний"]

html = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>AniTube - аніме онлайн українською</title>
<style>
body {{ width:1012px; margin:0 auto; zoom:.82; font: 12px Tahoma, Arial; background:#cdeef0 repeating-linear-gradient(45deg,#bfe6ea 0 10px,#d8f2f4 10px 20px); color:#333; }}
#wrapper {{ width:1012px; margin:0 auto; background:#fff; }}
.header {{ height:74px; background:#5d6b78; color:#fff; position:relative; }}
.header .logo {{ position:absolute; left:60px; top:18px; font: italic bold 32px Arial; color:#fff; }}
.header .login {{ position:absolute; right:30px; top:20px; }}
.header .login a {{ color:#ffd84a; margin-left:16px; font-style:italic; font-weight:bold; }}
.banner img {{ width:1012px; display:block; }}
.menu {{ list-style:none; margin:0; padding:10px 18px; background:#f3f3f3; }}
.menu li {{ display:inline-block; margin-right:22px; }} .menu a {{ color:#8aa; font: italic bold 13px Arial; text-transform:uppercase; }}
.tabs a {{ background:#8fb0c8; color:#fff; padding:4px; font-size:9px; }}
.tabs .drop {{ display:none; }}
.search {{ background:#8ab4e8; padding:10px; }}
.block {{ border:1px solid #ddd; margin:8px; padding:8px; }}
.block .title {{ color:#888; font: italic bold 13px Arial; text-transform:uppercase; border-bottom:1px solid #eee; padding-bottom:6px; }}
.block .title span {{ color:#6aba3a; }}
.items .item {{ display:inline-block; width:150px; margin:4px; text-align:center; vertical-align:top; }}
.items .item img {{ width:146px; height:200px; object-fit:cover; }}
.items .item a.t {{ display:block; background:#8fb0c8; color:#fff; padding:3px; }}
.cols {{ display:flex; }} .cols .main {{ width:490px; }} .cols .side {{ width:500px; }}
.story {{ border:1px solid #ddd; margin:6px 0; position:relative; }}
.story_t a {{ display:block; background:#8ab4e8; color:#fff; padding:5px 10px; }}
.story_date {{ position:absolute; left:-32px; top:40px; background:#f5c542; color:#fff; padding:4px; text-align:center; }}
.kom {{ background:#8fb0c8; color:#fff; text-align:center; padding:4px; }} .ds {{ background:#b48ce8; color:#fff; text-align:center; margin-top:4px; }}
.info div {{ border-bottom:1px dotted #ddd; padding:2px 0; }} .info a {{ color:#3a8fd0; }}
.opis {{ height:40px; overflow:hidden; }}
.navigation {{ text-align:center; padding:10px; }} .navigation a, .navigation span {{ padding:3px 7px; border:1px solid #ccc; }}
.side ul {{ list-style:none; padding:0; }} .side li {{ overflow:hidden; padding:4px 0; border-bottom:1px solid #eee; }}
header {{ height:86px; position:relative; overflow:hidden; background:#5d6b78; }} nav {{ float:left; width:100%; }} section {{ padding:20px; margin:10px; }} aside {{ float:right; width:240px; }} article {{ border:1px solid #ccc; margin:5px; }} footer {{ background:#5d6b78; height:40px; }}
.chat-msg:hover {{ background:#fff; color:#222; }}
.footer {{ background:#5d6b78; color:#fff; padding:20px; text-align:center; }}
</style></head><body>
<div id="wrapper">
  <div class="header">
    <div class="icons"><a href="/" title="На головну">Home</a> <a href="/random/" title="Випадкове аніме">Random</a> <a href="/index.php?do=feedback">Feedback</a></div>
    <a class="logo" href="/" title="Дивіться аніме та читайте манґу онлайн українською!">AniTube.in.Ua</a>
    <div class="login"><a href="#" onclick="document.getElementById('lost').style.display='block';return false">Відновити<br>пароль</a>
      <a href="#" onclick="return false">Реєстрація<br>на сайті</a>
      <a href="#" id="loginlink" onclick="document.getElementById('loginbox').style.display='block';return false">Авторизація<br>на сайті</a></div>
    <div id="loginbox" style="display:none"><form method="post"><input name="login_name" placeholder="Логін"><input type="password" name="login_password" placeholder="Пароль"><button>Увійти</button></form></div>
  </div>
  <div class="banner"><img src="img/banner.jpg"></div>
  <ul class="menu"><li><a href="/">Головна</a></li><li><a href="/anime/">Аніме</a></li><li><a href="/manga/">Манґа</a></li><li><a href="/news/">NEWS</a></li><li><a href="/articles/">Статті</a></li><li><a href="/friends.html">Друзі</a></li>
    <li class="tabs"><a href="#">Аніме за жанром</a><div class="drop">{" ".join(f'<a href="/anime/g{i}/">{g}</a>' for i, g in enumerate(genres))}</div></li></ul>
  <div class="search"><form><input name="story" size="80"> <button>ЗНАЙТИ</button></form><small>Наприклад, Богиня з косичками</small></div>
  <div class="block"><div class="title">Найкраще <span>аніме осіннього сезону</span> онлайн за місяць</div>
    <div class="items">{"".join(f'<div class="item"><a href="/{900 + i}-s.html"><img src="{P[i]}"></a><a class="t" href="/{900 + i}-s.html">{t}</a></div>' for i, t in enumerate(season))}</div>
  </div>
  <div class="cols">
    <div class="main"><div class="block"><div class="title">Новинки <span>аніме онлайн</span></div><a href="/lastnews/">Аніме за 24 години</a>
      <div id="dle-content">{"".join(story(i, s) for i, s in enumerate(stories))}
        <div class="navigation"><span>1</span> <a href="/page/2/">2</a> <a href="/page/3/">3</a> <a href="/page/4/">4</a> ... <a href="/page/187/">187</a> <a href="/page/2/">Наступна</a></div>
      </div></div></div>
    <div class="side">
      <div class="block"><div class="title">Аніме за жанром</div>{" ".join(f'<a href="/anime/g{i}/">{g}</a>' for i, g in enumerate(genres))}</div>
      <div class="block"><div class="title">Нова манґа</div>{side_list(["Клинок, що розсікає демонів — том 4", "Магічна битва — розділ 211", "Людина-бензопила — розділ 98", "Ванпанчмен — розділ 170"])}</div>
      <div class="block"><div class="title">Обговорення аніме</div>{side_list(["Lea: дякую за озвучку, чекаємо далі!", "Reymon: серія топ, музика 🔥", "Akula: коли наступна?", "Quasar: другий сезон краще першого"])}</div>
      <div class="block"><div class="title">Субтитровані новинки</div><ul>{"".join(f'<li><a href="/s{i}.html">{t}</a></li>' for i,t in enumerate(["Монолог травниці (3 сезон)","Вибухова мрія! МайҐо!!!!!","Герб демонів","Весілля світлячків","Ендро","І те, і се","Наше","Нестерпні прибульці","Наруто: Урагані хроніки"]))}</ul></div>
      <div class="title" style="margin:8px">АНІМЕШНІ НОВИНИ</div>{"".join(f'<div class="news-item" style="overflow:hidden;margin:6px 0"><img src="img/n{1+i%2}.jpg" width="70" style="float:left;margin-right:8px"><div style="background:#7cc34a;color:#fff;padding:4px"><a href="/news{i}.html" style="color:#fff">{t}</a></div><div style="background:#7fb6e6;color:#fff;text-align:center"><b>{d}</b> <span>{m}</span></div><p style="font-size:11px">{x}</p></div>' for i,(t,d,m,x) in enumerate([("Хімерні пригоди ДжоДжо: Перегони Сталева куля","20","бер","Нова частина пригод виходить навесні, команда вже працює над озвучкою."),("Зима 2025 від команди Tenshi Studio","17","гру","Привіт, янголята! Хочемо представити вам перший трейлер нашої студії на зимовий сезон."),("ЗИМА 2025 від команди BeySub Studio","15","гру","Юбель Блатт та інші тайтли, які ми плануємо взяти на сезон.")]))}
      <div class="block"><div class="title">AMV Under! Where?</div><div style="position:relative"><iframe width="560" height="315" style="background:#333"></iframe><div style="position:absolute;right:-60px;top:60px;width:110px;height:110px;border-radius:50%;background:#fff;box-shadow:0 0 0 8px #ddd"></div></div></div>
      <div class="block"><div class="slider"><ul style="width:9999px">{"".join(f'<li style="float:left;width:150px"><a href="/manga/{i}.html"><img src="img/p{i}.jpg" width="120"></a><div class="t" style="background:#8fb0c8;color:#fff">{t}</div></li>' for i,t in enumerate(["Як харчуватися життям","Клинок, що розсікає демонів","Магічна битва"]))}</ul></div></div>
      <div class="title" style="margin:8px">НОВІ КОЛЕКЦІЇ</div>
      <div class="block">{"".join(f'<div class="col-item" style="text-align:center;margin:8px"><a href="/collections/{i}.html"><img src="img/n{1+i%2}.jpg" width="80"></a><span class="t" style="display:block;background:#8fb0c8;color:#fff">{t}</span><span class="cnt" style="background:#f55;color:#fff"><b>{n}</b><br>АНІМЕ</span></div>' for i,(t,n) in enumerate([("Східні легенди",45),("Аніме про лікарів",21),("Аніме про роботів",201),("Аніме про вампірів",111)]))}</div>
      <div class="block"><div class="title">Кавайний чатик</div><div class="chat-box" style="height:260px;overflow:auto">{"".join(f'<div class="chat-msg" style="position:relative;padding-left:50px;margin:8px"><img src="img/n{1+i%2}.jpg" style="position:absolute;left:0;top:0;width:44px;height:120px"><span style="float:right">{t}</span><b>{u}</b><div class="quote" style="border:1px solid #ccc">Цитата: <a href="/user/x/">Not Otaky</a></div>{m}</div>' for i,(u,t,m) in enumerate([("Cole","17:31","привіт, дякую за пораду, додам у список"),("Not Otaky","07:46","нема за що 🙂"),("MJK_8","07:50","а хто дивився Нечисть?")]))}</div><div>Щоб залишати повідомлення необхідно - зареєструватися</div></div>
      <div class="block"><div class="title">AMV Inside Me</div><div class="amv-player"><a href="/amv/1.html"><img src="/templates/at/images/refresh.png"></a><a href="/amv/1.html">Inside Me</a></div></div>
      <div class="block video-block"><div class="video-grid" style="display:grid;grid-template-columns:repeat(2,200px)">{"".join(f'<div class="yt-item"><a href="https://www.youtube.com/watch?v={i}"><img src="img/p{i}.jpg" width="200"></a><span class="dur">{d}</span><a href="https://www.youtube.com/watch?v={i}" class="yt-t">{t}</a><div class="ch">{c}</div><div class="dt">{dt}</div></div>' for i,(t,d,c,dt) in enumerate([("[UKR COVER] THE GHOST IN THE SHELL OP - GO GHOST Українською","2:49","merresirin","19.11.2026"),("Чому ми дивимось аніме, яке НЕ подобається?!","12:15","Fosa","12.11.2026"),("Spooky Scary Skeletons | Ukr cover","2:16","Hordi","29.10.2026"),("Хтива ніч! Хенна читає реп!","0:40","Хентайукр","20.10.2026")]))}</div></div>
      <div class="block"><div class="title">ТОП ТИЖНЯ</div>{side_list(["Монолог травниці (3 сезон)", "Чорна конюшина (2 сезон)", "Весілля світлячків"])}</div>
      <div class="block"><div class="title">Нові статті</div>{side_list(["Зима 2025 від команди Tenshi Studio", "Аніме-календарик: що дивитися взимку", "Як ми озвучуємо: закулісся"])}</div>
    </div>
  </div>
  <div class="footer">Інформація про сайт · Аніме календарик · Дякуємо, що дивитеся аніме УКРАЇНСЬКОЮ!</div>
</div><script>document.addEventListener("DOMContentLoaded",()=>{{window.__pluginWidth=document.querySelector(".side").offsetWidth;}});</script></body></html>"""

open(__import__("pathlib").Path(__file__).resolve().parent.parent / "tests/mock/index.html", "w").write(html)
print("ok")
