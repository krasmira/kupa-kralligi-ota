/**
 * Per-chapter story: every chapter gets its own place name, a short hero/princess exchange at
 * the start, a boss taunt + hero comeback before the mid-boss and the chapter boss, and an outro
 * that points at the next place. Season-opening cutscenes live in story.ts.
 */
import type { HeroId, Lang } from './types';
import type { StoryBeat } from './story';

type Pair = [tr: string, en: string];

/** 15 places per season, in chapter order. */
const PLACES: Record<number, Pair[]> = {
  1: [
    ['Orman Kapısı', 'Forest Gate'], ['Mantar Çayırı', 'Mushroom Meadow'], ['Yaşlı Meşe', 'Elder Oak'],
    ['Ateşböceği Deresi', 'Firefly Creek'], ['Oduncu Kampı', 'Woodcutter Camp'], ['Sarmaşık Köprü', 'Ivy Bridge'],
    ['Avcı Kulesi', 'Hunter’s Tower'], ['Kayıp Değirmen', 'Lost Mill'], ['Yaban Arısı Kovanı', 'Hornet Hive'],
    ['Kara Bataklık', 'Black Bog'], ['Kurt İni', 'Wolf Den'], ['Taş Çember', 'Stone Circle'],
    ['Yıkık Kale', 'Ruined Keep'], ['Gölge Patika', 'Shadow Trail'], ['Golem Vadisi', 'Golem Hollow'],
  ],
  2: [
    ['Karlı Geçit', 'Snowy Pass'], ['Buz Şelalesi', 'Ice Falls'], ['Kızak Yolu', 'Sled Road'],
    ['Donmuş Göl', 'Frozen Lake'], ['Çoban Kulübesi', 'Herder’s Hut'], ['Kristal Mağara', 'Crystal Cave'],
    ['Tipi Tepesi', 'Blizzard Hill'], ['Ak Kurt Sırtı', 'White Wolf Ridge'], ['Buz Köprüsü', 'Ice Bridge'],
    ['Kar Kalesi', 'Snow Fort'], ['Ayaz Ormanı', 'Frostwood'], ['Sessiz Manastır', 'Silent Monastery'],
    ['Çığ Yamacı', 'Avalanche Slope'], ['Buzul Tahtı', 'Glacier Throne'], ['Ayaz Zirvesi', 'Frost Summit'],
  ],
  3: [
    ['Kükürt Kapısı', 'Sulfur Gate'], ['Kor Tarlası', 'Ember Fields'], ['Lav Nehri', 'Lava River'],
    ['Kömür Ocağı', 'Coal Pit'], ['Kemik Köprü', 'Bone Bridge'], ['İblis Pazarı', 'Imp Bazaar'],
    ['Kızgın Demirhane', 'Molten Forge'], ['Duman Bacası', 'Smoke Stack'], ['Alev Kuyusu', 'Flame Well'],
    ['Kül Çölü', 'Ash Desert'], ['Zincir Hapishanesi', 'Chain Prison'], ['Volkan Ağzı', 'Volcano Maw'],
    ['Kızıl Taht', 'Crimson Throne'], ['Ateş Kapısı', 'Fire Gate'], ['Cehennem Kalbi', 'Heart of Hell'],
  ],
  4: [
    ['Paslı Kapı', 'Rusty Gate'], ['Fare Tünelleri', 'Rat Tunnels'], ['Zindan Mutfağı', 'Dungeon Kitchen'],
    ['İşkence Odası', 'Torture Room'], ['Hücre Bloğu', 'Cell Block'], ['Örümcek Yuvası', 'Spider Nest'],
    ['Mezar Odası', 'Crypt'], ['Kitap Mahzeni', 'Book Vault'], ['Su Kuyusu', 'Well Shaft'],
    ['Kemik Salonu', 'Bone Hall'], ['Gardiyan Odası', 'Warden’s Room'], ['Kara Şapel', 'Black Chapel'],
    ['Kilitli Kule', 'Locked Tower'], ['Gizli Geçit', 'Secret Passage'], ['Zindan Tahtı', 'Dungeon Throne'],
  ],
  5: [
    ['Kartal Yolu', 'Eagle Road'], ['Pullu Yamaç', 'Scaled Slope'], ['Yumurta Yuvası', 'Egg Nest'],
    ['Rüzgar Köprüsü', 'Wind Bridge'], ['Ejder Mezarlığı', 'Dragon Graveyard'], ['Hazine Mağarası', 'Hoard Cave'],
    ['Bulut Tapınağı', 'Cloud Temple'], ['Kanat Geçidi', 'Wing Pass'], ['Yanık Kule', 'Scorched Tower'],
    ['Altın Merdiven', 'Golden Stairs'], ['Ejder Kapısı', 'Dragon Gate'], ['Yıldırım Kayası', 'Thunder Rock'],
    ['Son Kamp', 'Last Camp'], ['Zirve Yolu', 'Summit Path'], ['Ejderha Tahtı', 'Dragon Throne'],
  ],
  6: [
    ['Sis Kıyısı', 'Mist Shore'], ['Fısıldayan Çalılar', 'Whispering Thicket'], ['Hayalet Köyü', 'Ghost Village'],
    ['Kırık Fener', 'Broken Lantern'], ['Örümcek Ağları', 'Spider Webs'], ['Cadı Kulübesi', 'Witch Hut'],
    ['Solgun Göl', 'Pale Lake'], ['Unutulmuş Mezarlık', 'Forgotten Graves'], ['Ayna Ağaçlar', 'Mirror Trees'],
    ['Kayıp Patika', 'Lost Path'], ['Sis Kulesi', 'Mist Tower'], ['Baykuş Tepesi', 'Owl Hill'],
    ['Gölge Pazar', 'Shadow Market'], ['Sisin Kalbi', 'Heart of the Mist'], ['Behemot Vadisi', 'Behemoth Vale'],
  ],
  7: [
    ['Tuzlu Rıhtım', 'Salt Docks'], ['Mercan Resifi', 'Coral Reef'], ['Batık Fener', 'Sunken Lighthouse'],
    ['Deniz Kabuğu Yolu', 'Seashell Road'], ['Korsan Enkazı', 'Pirate Wreck'], ['Yosun Ormanı', 'Kelp Forest'],
    ['Köpekbalığı Kanalı', 'Shark Channel'], ['İnci Sarayı', 'Pearl Palace'], ['Girdap', 'Whirlpool'],
    ['Ahtapot Mağarası', 'Octopus Cave'], ['Derin Hendek', 'Deep Trench'], ['Batık Şehir', 'Sunken City'],
    ['Hazine Odası', 'Treasure Hold'], ['Kraken Kapısı', 'Kraken Gate'], ['Cevuto’nun Tahtı', 'Cevuto’s Throne'],
  ],
  8: [
    ['Kervan Yolu', 'Caravan Road'], ['Sıcak Vaha', 'Hot Oasis'], ['Kum Fırtınası', 'Sandstorm'],
    ['Akrep Vadisi', 'Scorpion Valley'], ['Unutulmuş Tapınak', 'Forgotten Temple'], ['Serap Gölü', 'Mirage Lake'],
    ['Kemik Tepesi', 'Bone Ridge'], ['Kum Pazarı', 'Sand Bazaar'], ['Firavun Mezarı', 'Pharaoh’s Tomb'],
    ['Güneş Kapısı', 'Sun Gate'], ['Yıkık Sütunlar', 'Broken Pillars'], ['Altın Piramit', 'Golden Pyramid'],
    ['Sfenks Yolu', 'Sphinx Road'], ['Bilmece Salonu', 'Hall of Riddles'], ['Sfenksin Tahtı', 'Sphinx Throne'],
  ],
};

/** 5 acts per season (chapters 1-3, 4-6, 7-9, 10-12, 13-15): hero line, princess line, outro. */
interface Act {
  hero: Pair;
  princess: Pair;
  outro: Pair;
}

const ACTS: Record<number, Act[]> = {
  1: [
    { hero: ['Ayak izleri taze. Prenses bu yoldan geçmiş!', 'The tracks are fresh. The Princess came this way!'], princess: ['Buradayım! Golem’in adamları beni ormanın derinliklerine götürüyor!', 'Over here! The Golem’s goons are dragging me deeper into the woods!'], outro: ['Ormanın sesi değişti... Daha derine iniyoruz.', 'The forest sounds different... we are going deeper.'] },
    { hero: ['Bu ağaçlar beni izliyor gibi. Neyse, onları da yenerim.', 'These trees seem to be watching me. Fine, I’ll beat them too.'], princess: ['Domuz Reisi her yerde nöbetçi dikmiş, dikkat et!', 'The Boar Chieftain put guards everywhere, careful!'], outro: ['Nöbetçiler dağıldı. Prensesin sesi hâlâ uzakta.', 'The guards scattered. The Princess still sounds far away.'] },
    { hero: ['Bir harita buldum! Üstünde kocaman bir taş el çizilmiş.', 'Found a map! There’s a giant stone hand drawn on it.'], princess: ['O el Karanlık Golem’in! Beni ona götürüyorlar!', 'That hand belongs to the Dark Golem! They’re taking me to him!'], outro: ['Harita doğuyu gösteriyor. Yola devam.', 'The map points east. Onward.'] },
    { hero: ['Bataklık kokusu... Burnum bunu hiç unutmayacak.', 'Swamp smell... My nose will never forget this.'], princess: ['Biraz daha dayan kahraman, golemin ayak sesleri yakından geliyor!', 'Hold on, hero, the golem’s footsteps are close!'], outro: ['Toprak titriyor. Golem uyanıyor.', 'The ground shakes. The golem is waking.'] },
    { hero: ['Taşlar konuşuyor sanki. Golem çok yakında.', 'It’s like the stones are talking. The golem is near.'], princess: ['Onu gördüm! Gözleri kor gibi yanıyor!', 'I saw it! Its eyes glow like embers!'], outro: ['Golem’in gölgesi üstümüzde. Son adım.', 'The golem’s shadow is over us. One last step.'] },
  ],
  2: [
    { hero: ['Burası o kadar soğuk ki okum bile titriyor.', 'It’s so cold here even my weapon is shivering.'], princess: ['Buzul Kralı yolları dondurdu, ama sen geçersin!', 'The Frost King froze the roads, but you can make it!'], outro: ['Kar dindi... ama ayaz daha da sertleşti.', 'The snow stopped... but the frost bites harder.'] },
    { hero: ['Bir kurt uludu. Sanırım beni çağırıyor.', 'A wolf howled. I think it’s calling me.'], princess: ['O ses Ak Kurt’un! Sürüsü seni bekliyor!', 'That’s the White Wolf! Its pack is waiting for you!'], outro: ['Kurt izleri dağın yukarısına çıkıyor.', 'The wolf tracks climb up the mountain.'] },
    { hero: ['Buz köprüsü çatlıyor... Hızlı koşmam lazım!', 'The ice bridge is cracking... I need to run!'], princess: ['Aşağı bakma! Ben karşı taraftayım!', 'Don’t look down! I’m on the other side!'], outro: ['Köprü çöktü ama geçtik. Geri dönüş yok.', 'The bridge fell, but we made it. No going back.'] },
    { hero: ['Manastırın çanları kendiliğinden çalıyor.', 'The monastery bells are ringing by themselves.'], princess: ['Keşişler Buzul Kralı’na boyun eğdi, onlara güvenme!', 'The monks bowed to the Frost King, don’t trust them!'], outro: ['Çanlar sustu. Zirve görünüyor.', 'The bells fell silent. The summit is in sight.'] },
    { hero: ['Tahtın buz kokusu buraya kadar geliyor.', 'I can smell the frost of the throne from here.'], princess: ['Kral beni buz heykel yapmak istiyor! Acele et!', 'The King wants to turn me into an ice statue! Hurry!'], outro: ['Zirveye son birkaç adım kaldı.', 'Only a few steps to the summit.'] },
  ],
  3: [
    { hero: ['Sıcaktan çizmelerim eriyor!', 'My boots are melting from the heat!'], princess: ['Cehennem Çukuru’na hoş geldin... Keşke gelmeseydin!', 'Welcome to the Pit... I wish you hadn’t come!'], outro: ['Kükürt dumanı her yeri sardı.', 'Sulfur smoke covers everything.'] },
    { hero: ['İblisler pazar kurmuş, ruh satıyorlar. Ben almayayım.', 'The imps set up a market selling souls. I’ll pass.'], princess: ['Beni de satmaya çalıştılar! Kimse almadı, hah!', 'They tried to sell me too! Nobody bought, hah!'], outro: ['Pazar yandı. İblisler kaçıştı.', 'The market burned. The imps fled.'] },
    { hero: ['Demirhanede zincir dövüyorlar. Benim için mi?', 'They’re forging chains in the forge. For me?'], princess: ['O zincirler bana! Kır onları!', 'Those chains are for me! Break them!'], outro: ['Örsler soğudu. Volkan uğulduyor.', 'The anvils cooled. The volcano rumbles.'] },
    { hero: ['Kül çölünde bir şey kıpırdıyor...', 'Something moves in the ash desert...'], princess: ['Kül altından devler çıkıyor! Gözünü dört aç!', 'Giants rise from under the ash! Eyes open!'], outro: ['Kül fırtınası dindi. Taht yakın.', 'The ash storm settled. The throne is near.'] },
    { hero: ['Kızıl Taht’ın ısısı yüzümü yakıyor.', 'The heat of the Crimson Throne burns my face.'], princess: ['Efendileri uyanıyor! Bu son şansın!', 'Their master is waking! This is your last chance!'], outro: ['Ateş kapısı aralanıyor...', 'The fire gate is opening...'] },
  ],
  4: [
    { hero: ['Zindanın kapısı paslı ama kilidi yeni. İlginç.', 'The dungeon gate is rusty but the lock is new. Interesting.'], princess: ['Aşağıdayım! Fareler de benimle, biraz kalabalığız.', 'I’m down here! The rats are with me, it’s a bit crowded.'], outro: ['Tüneller daha da daralıyor.', 'The tunnels get narrower.'] },
    { hero: ['Mutfaktan güzel kokular geliyor... Hayır, odaklan!', 'Something smells good from the kitchen... No, focus!'], princess: ['O yemek tuzak! Gardiyanlar zehir katıyor!', 'That food is a trap! The guards poison it!'], outro: ['Aç kaldım ama hayattayım.', 'Still hungry, but alive.'] },
    { hero: ['Mezar odasında biri fısıldıyor.', 'Someone is whispering in the crypt.'], princess: ['Ölüler kalkıyor! Kemiklerine nişan al!', 'The dead are rising! Aim for the bones!'], outro: ['Mezarlar yeniden sessiz.', 'The graves are quiet again.'] },
    { hero: ['Gardiyanın anahtarlarını buldum. Hangisi doğru?', 'Found the warden’s keys. Which one is it?'], princess: ['Paslı olanı dene! Hep paslı olandır!', 'Try the rusty one! It’s always the rusty one!'], outro: ['Kilit açıldı. Kara Şapel’e yol çıktı.', 'The lock opened. A way to the Black Chapel.'] },
    { hero: ['Kuleye çıkan merdivenler bitmek bilmiyor.', 'The tower stairs never end.'], princess: ['Ben en tepedeyim! Zindan Lordu beni izliyor!', 'I’m at the very top! The Dungeon Lord is watching me!'], outro: ['Gizli geçidin rüzgarı yüzüme çarpıyor.', 'Wind from the secret passage hits my face.'] },
  ],
  5: [
    { hero: ['Gökyüzünde kanat sesleri. Ejderler gözcülük yapıyor.', 'Wings in the sky. Dragons are on patrol.'], princess: ['Beni zirveye taşıdılar! Yukarı bak!', 'They carried me to the summit! Look up!'], outro: ['Rüzgar sertleşiyor. Tırmanış zorlaşacak.', 'The wind is getting rough. The climb gets harder.'] },
    { hero: ['Dev bir yumurta... Dokunmasam iyi olur.', 'A giant egg... Better not touch it.'], princess: ['Dokunma! Annesi çok kızgın!', 'Don’t touch it! Its mother is very angry!'], outro: ['Yuvadan uzaklaştık. Yumurta sağlam, ben de.', 'We left the nest. The egg is fine, so am I.'] },
    { hero: ['Bulut tapınağında rahipler ejderlere dua ediyor.', 'In the cloud temple, priests pray to dragons.'], princess: ['Onlar beni kurban etmek istiyor! Yardım et!', 'They want to sacrifice me! Help!'], outro: ['Tapınak boşaldı. Yukarıda gök gürlüyor.', 'The temple is empty. Thunder rolls above.'] },
    { hero: ['Altın merdivenler... Her basamak bir servet!', 'Golden stairs... Every step is a fortune!'], princess: ['Altını bırak, beni al!', 'Forget the gold, get me!'], outro: ['Cebimde biraz altın kaldı. Ama prenses önce.', 'A little gold in my pocket. But the Princess first.'] },
    { hero: ['Zirve! Ejderhanın nefesi kayaları eritiyor.', 'The summit! The dragon’s breath melts the rocks.'], princess: ['Kanatlarının altındayım! Çok sıcak!', 'I’m under its wings! It’s so hot!'], outro: ['Ejderha tahtının gölgesi düştü üstümüze.', 'The shadow of the dragon throne falls on us.'] },
  ],
  6: [
    { hero: ['Sis o kadar yoğun ki elimi göremiyorum.', 'The mist is so thick I can’t see my hand.'], princess: ['Sesimi takip et! Buradayım!', 'Follow my voice! I’m here!'], outro: ['Sis biraz açıldı. Ama gözler hâlâ bizi izliyor.', 'The mist thinned. But eyes still watch us.'] },
    { hero: ['Köydeki herkes hayalet. Kimse selam vermiyor.', 'Everyone in this village is a ghost. Nobody says hi.'], princess: ['Onlar kötü değil, sadece lanetli! Cadıyı bul!', 'They’re not evil, just cursed! Find the witch!'], outro: ['Cadının kulübesi boş. Kazan hâlâ kaynıyor.', 'The witch’s hut is empty. The cauldron still boils.'] },
    { hero: ['Göle bakınca kendimi değil, başka birini görüyorum.', 'In the lake I see someone else, not me.'], princess: ['O senin gölgen! Sis onu çalmaya çalışıyor!', 'That’s your shadow! The mist is trying to steal it!'], outro: ['Gölgem yerinde. Şükür.', 'My shadow is back. Phew.'] },
    { hero: ['Bu patikadan üçüncü kez geçiyorum...', 'Third time I walk past this path...'], princess: ['Ağaçlar yer değiştiriyor! Baykuşa sor!', 'The trees move around! Ask the owl!'], outro: ['Baykuş yolu gösterdi. Sisin kalbi yakın.', 'The owl showed the way. The heart of the mist is near.'] },
    { hero: ['Yerde dev ayak izleri. Behemot burada.', 'Giant footprints on the ground. The Behemoth is here.'], princess: ['Sisi o yaratıyor! Onu yen, her şey aydınlansın!', 'It makes the mist! Beat it and everything clears!'], outro: ['Sisin içinden bir kükreme yükseliyor.', 'A roar rises from inside the mist.'] },
  ],
  7: [
    { hero: ['Deniz tuzu ve korsan kokusu. Tam bir macera!', 'Sea salt and pirate smell. A real adventure!'], princess: ['Cevuto beni batık gemiye kapattı! Su yükseliyor!', 'Cevuto locked me in a sunken ship! The water is rising!'], outro: ['Dalgalar sertleşti. Daha derine iniyoruz.', 'The waves got rough. We go deeper.'] },
    { hero: ['Korsan enkazında bir sandık var... Ama önce prenses.', 'There’s a chest in the pirate wreck... Princess first.'], princess: ['Sandığa dokunma, ahtapot bekçisi var!', 'Don’t touch the chest, an octopus guards it!'], outro: ['Ahtapot küstü. Sandık bizde kaldı.', 'The octopus sulked. We kept the chest.'] },
    { hero: ['İnci Sarayı ışıl ışıl. Burada yaşanır.', 'The Pearl Palace sparkles. I could live here.'], princess: ['Balık adamlar seni de hapsetmek istiyor!', 'The merfolk want to lock you up too!'], outro: ['Saray kapıları kapandı arkamızdan.', 'The palace gates shut behind us.'] },
    { hero: ['Girdap her şeyi çekiyor... Sıkı tutun!', 'The whirlpool pulls everything in... Hold on!'], princess: ['Hendeğin dibinde Cevuto bekliyor!', 'Cevuto waits at the bottom of the trench!'], outro: ['Girdaptan sağ çıktık. Batık şehir önümüzde.', 'We survived the whirlpool. The sunken city lies ahead.'] },
    { hero: ['Kraken kapısı açılıyor. Bu son yolculuk.', 'The kraken gate opens. This is the last voyage.'], princess: ['Hazine de ben de buradayız! Gel!', 'The treasure and I are both here! Come!'], outro: ['Deniz sustu. Cevuto’nun tahtı bizi bekliyor.', 'The sea went silent. Cevuto’s throne awaits.'] },
  ],
  8: [
    { hero: ['Kum her yere giriyor. Çizmelerim plaj oldu.', 'Sand gets everywhere. My boots are a beach now.'], princess: ['Bir kervan beni çöle kaçırdı! Güneşin battığı yöne gel!', 'A caravan dragged me into the desert! Come towards the sunset!'], outro: ['Kervan izleri kum tepelerinde kayboluyor.', 'The caravan tracks vanish over the dunes.'] },
    { hero: ['Vaha! Su! Ah... serapmış.', 'An oasis! Water! Oh... a mirage.'], princess: ['Serap büyücüleri gözünü kandırıyor, dikkat!', 'The mirage mages trick your eyes, careful!'], outro: ['Gerçek vahayı bulduk. Matara doldu.', 'We found the real oasis. Flask filled.'] },
    { hero: ['Tapınağın duvarında bir bilmece yazıyor.', 'There’s a riddle written on the temple wall.'], princess: ['Cevabı “kahraman”! Hep “kahraman”dır!', 'The answer is “hero”! It’s always “hero”!'], outro: ['Kapı açıldı. Mumyalar uyanıyor.', 'The door opened. The mummies are waking.'] },
    { hero: ['Firavun mezarı soğuk... çölde tek serin yer.', 'The pharaoh’s tomb is cold... the only cool place here.'], princess: ['Kum Titanı piramidin kapısını tutuyor!', 'The Sand Titan guards the pyramid gate!'], outro: ['Piramidin tepesi altın gibi parlıyor.', 'The pyramid’s tip shines like gold.'] },
    { hero: ['Dev bir aslan gövdesi, insan yüzü... Sfenks!', 'A giant lion body, a human face... the Sphinx!'], princess: ['Bilmecesini bilemezsen seni taşa çevirir! Vur onu!', 'Miss its riddle and it turns you to stone! Strike it!'], outro: ['Sfenksin gözleri açıldı. Son savaş.', 'The Sphinx opened its eyes. The final battle.'] },
  ],
};

/** Boss taunts — {b} = boss name, {p} = place. */
const TAUNTS: Pair[] = [
  ['{p} benim toprağım! Buradan sağ çıkamazsın!', '{p} is my land! You won’t leave alive!'],
  ['Prensesi mi arıyorsun? Önce beni geçmen lazım!', 'Looking for the Princess? You have to get past me first!'],
  ['Senin gibi nicelerini yedim, ufaklık!', 'I’ve eaten many like you, little one!'],
  ['Kupa Krallığı’nın kahramanı mı? Güldürme beni!', 'The hero of Cup Kingdom? Don’t make me laugh!'],
  ['Efendim seni bekliyor... parçalar hâlinde!', 'My master is waiting for you... in pieces!'],
  ['Bu kadar yolu bunun için mi geldin? Yazık.', 'You came all this way for this? Pity.'],
  ['Bir adım daha atarsan, son adımın olur!', 'One more step and it’ll be your last!'],
  ['Hah! Toplarınla mı savaşacaksın?', 'Hah! You’ll fight me with your balls?'],
];

/** Each hero's comeback line (2 per hero). */
const QUIPS: Record<HeroId, Pair[]> = {
  woodie: [['Gözüm görmüyor ama okum seni görüyor.', 'My eyes may be blind, but my arrows see you.'], ['Sessiz ol. Seni nefesinden bulurum.', 'Stay quiet. I’ll find you by your breath.']],
  barbarian: [['GÜÇ! KIR! EZ! ...Ne diyordun?', 'STRENGTH! SMASH! CRUSH! ...What were you saying?'], ['Baltam seni çok sevdi.', 'My axe really likes you.']],
  knight: [['Kalkanım hiç kırılmadı. Bugün de kırılmayacak.', 'My shield has never broken. Not today either.'], ['Onur için, krallık için!', 'For honor, for the kingdom!']],
  rogue: [['Arkana bak. Hayır, şaka. Önüne bak.', 'Look behind you. Kidding. Look ahead.'], ['Ben buradayım... ya da değilim.', 'I’m here... or am I?']],
  mage: [['Bu büyüyü dün öğrendim. Umarım işe yarar.', 'Learned this spell yesterday. Hope it works.'], ['Biraz serinlemeye ne dersin?', 'How about cooling down a little?']],
  heroine: [['Kızıl kılıcım susadı.', 'My crimson blade is thirsty.'], ['Prenses için bin canavar bile az.', 'A thousand beasts are nothing for the Princess.']],
  dark_knight: [['Karanlığı ben getirdim. Sen sadece kaybolacaksın.', 'I brought the darkness. You’ll just disappear in it.'], ['Gölgem bile senden güçlü.', 'Even my shadow is stronger than you.']],
  werewolf: [['Ay doğdu. Senin için kötü haber.', 'The moon is up. Bad news for you.'], ['Grrr... Bu dişler fırçalanmadı.', 'Grrr... These fangs aren’t brushed.']],
  reaper: [['Senin defterinde adın yazıyor.', 'Your name is already in my ledger.'], ['Acele etme. Sıran geldi zaten.', 'No rush. Your turn has already come.']],
  toad: [['Vrak! Bu salya senin için.', 'Croak! This slime is for you.'], ['Bataklıkta ben kralım, sen konuksun.', 'I’m king of the swamp, you’re just a guest.']],
  nightmare: [['Rüyanda gördüğün at benim.', 'The horse in your nightmares? That’s me.'], ['Nallarım alev alev. Kaç bakalım.', 'My hooves are on fire. Try running.']],
  dancer: [['Dans eder misin? Ben önden gidiyorum.', 'Care to dance? I’ll lead.'], ['Rüzgar benimle. Sen kiminlesin?', 'The wind is with me. Who’s with you?']],
  sorcerer: [['Lanet hazır. İmzanı atman yeter.', 'The curse is ready. Just sign here.'], ['Kitabımda senin için bir sayfa var.', 'There’s a page for you in my book.']],
  witch: [['Kazan kaynadı. İçine ne atsam?', 'The cauldron is boiling. What shall I throw in?'], ['Kurbağa olmak ister misin? Pek fena değil.', 'Want to be a frog? It’s not that bad.']],
};

function pick<T>(list: T[], n: number): T {
  return list[((n % list.length) + list.length) % list.length];
}

function txt(p: Pair, lang: Lang): string {
  return lang === 'tr' ? p[0] : p[1];
}

export function chapterPlace(chapter: number): Pair {
  const season = Math.min(8, Math.floor((chapter - 1) / 15) + 1);
  const sc = ((chapter - 1) % 15) + 1;
  return (PLACES[season] ?? PLACES[1])[sc - 1];
}

function actOf(chapter: number): Act {
  const season = Math.min(8, Math.floor((chapter - 1) / 15) + 1);
  const sc = ((chapter - 1) % 15) + 1;
  return (ACTS[season] ?? ACTS[1])[Math.min(4, Math.floor((sc - 1) / 3))];
}

function beat(speaker: StoryBeat['speaker'], tr: string, en: string, nameTr = '', nameEn = ''): StoryBeat {
  return { speaker, nameTr: nameTr || (speaker === 'princess' ? 'Prenses Alana' : ''), nameEn: nameEn || (speaker === 'princess' ? 'Princess Alana' : ''), textTr: tr, textEn: en };
}

/** Short exchange at the start of a (non season-opening) chapter. */
export function chapterOpening(chapter: number): StoryBeat[] {
  const place = chapterPlace(chapter);
  const act = actOf(chapter);
  return [
    beat('hero', `${place[0]}... ${act.hero[0]}`, `${place[1]}... ${act.hero[1]}`),
    beat('princess', act.princess[0], act.princess[1]),
  ];
}

/** Boss taunt + the hero's comeback, before the mid-boss (wave 5) and the chapter boss. */
export function bossBanter(chapter: number, wave: number, heroId: HeroId, bossNameTr: string, bossNameEn: string): StoryBeat[] {
  const place = chapterPlace(chapter);
  const t = pick(TAUNTS, chapter * 3 + wave);
  const q = pick(QUIPS[heroId] ?? QUIPS.woodie, chapter + wave);
  return [
    beat('boss', t[0].replace('{p}', place[0]), t[1].replace('{p}', place[1]), bossNameTr, bossNameEn),
    beat('hero', q[0], q[1]),
  ];
}

/** Outro after a non-final chapter: points at the next place. */
export function chapterOutro(chapter: number, lang: Lang): string {
  const act = actOf(chapter);
  const next = chapterPlace(chapter + 1);
  return lang === 'tr'
    ? `${act.outro[0]} Sıradaki durak: ${next[0]}.`
    : `${act.outro[1]} Next stop: ${next[1]}.`;
}

export { txt as tale };
