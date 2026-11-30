/**
 * Hero stories (Kahraman hikâyeleri) + short in-run memories that pop up during a chapter.
 * The thread that ties them together: Zefir, the Wind Mage, scattered families across the kingdom —
 * and later, broken by his own storm, he turned to the heroes' side (that's why he is playable as the Mor Büyücü).
 */
import type { HeroId } from './types';

export interface HeroLore {
  titleTr: string;
  titleEn: string;
  storyTr: string[];
  storyEn: string[];
  /** In-run memories (wave 3, wave 7) */
  memTr: [string, string];
  memEn: [string, string];
  /** Said when facing Zefir (chapter 27 boss) */
  vsZefirTr?: string;
  vsZefirEn?: string;
}

export const HERO_LORE: Record<HeroId, HeroLore> = {
  knight: {
    titleTr: 'Kolyedeki Resim', titleEn: 'The Picture in the Locket',
    storyTr: [
      'Şövalye Aren, boynunda gümüş bir kolye taşır. İçinde eşi Lina’nın ve küçük kızı Mira’nın resmi vardır.',
      'Bir gece Rüzgâr Büyücüsü Zefir köylerinin üstünden geçti. Kasırga evlerini söktü; Aren kılıcını çekti ama rüzgârı kesemedi. Uyandığında ailesi gitmişti.',
      'O günden beri her kapıyı, her mağarayı arıyor. Kolyeyi her açışında yemin ediyor: “Sizi bulacağım.”',
    ],
    storyEn: [
      'Sir Aren wears a silver locket holding a picture of his wife Lina and little daughter Mira.',
      'One night Zefir the Wind Mage swept over their village. The storm tore the houses apart; Aren drew his sword but could not cut the wind. When he woke, his family was gone.',
      'Since then he has searched every door and every cave. Each time he opens the locket he swears: “I will find you.”',
    ],
    memTr: ['Aren kolyesini açtı. Mira’nın gülüşü hâlâ orada…', 'Rüzgâr sertleşti. Aren dişlerini sıktı: “Bu sefer kaçmayacaksın Zefir.”'],
    memEn: ['Aren opened his locket. Mira’s smile is still there…', 'The wind grew sharp. Aren clenched his teeth: “Not this time, Zefir.”'],
    vsZefirTr: 'İşte o! Ailemi elimden alan rüzgâr! ZEFİR!', vsZefirEn: 'There he is! The wind that took my family! ZEFIR!',
  },
  sorcerer: {
    titleTr: 'Zefir’in Pişmanlığı', titleEn: 'Zefir’s Regret',
    storyTr: [
      'Zefir bir zamanlar sarayın rüzgâr büyücüsüydü. Daha fazla güç için yasak fırtına kitabını açtı ve fırtına onu ele geçirdi.',
      'Kasırgaları köyleri yuttu, aileleri dağıttı. Kendine geldiğinde elinde sadece mor bir küre ve dayanılmaz bir suçluluk kalmıştı.',
      'Şimdi Mor Büyücü adıyla kahramanların yanında savaşıyor. Dağıttığı her aileyi tek tek bulmadan durmayacak.',
    ],
    storyEn: [
      'Zefir was once the court’s wind mage. Hungry for power, he opened the forbidden storm tome — and the storm took him over.',
      'His hurricanes swallowed villages and scattered families. When he came to, all he held was a purple orb and unbearable guilt.',
      'Now, as the Purple Mage, he fights beside the heroes. He won’t rest until every family he scattered is found.',
    ],
    memTr: ['Küre titredi. Zefir fısıldadı: “Bir aile daha… onları bulacağım.”', 'Uzaktan bir kasırga sesi. Zefir yüzünü buruşturdu: o ses kendi sesiydi.'],
    memEn: ['The orb trembled. Zefir whispered: “One more family… I’ll find them.”', 'A distant howl of wind. Zefir winced: it sounded like his own voice.'],
    vsZefirTr: 'Bu… benim eski fırtınam! Gölgem hâlâ yaşıyor!', vsZefirEn: 'That… is my old storm! My shadow still lives!',
  },
  woodie: {
    titleTr: 'Ormanın Gözleri', titleEn: 'Eyes of the Forest',
    storyTr: ['Gölge Avcı gözlerini bir yemin uğruna bağladı: ormanı sesleriyle görecekti.', 'Fırtına ormanını yaktığında okları kuşları, ağaçları ve kardeşi gibi sevdiği tilkiyi kurtardı… ama köyünü kurtaramadı.', 'Şimdi her okunda bir dua var.'],
    storyEn: ['The Shadow Hunter bound his eyes by oath: he would see the forest by sound alone.', 'When the storm burned his woods, his arrows saved birds, trees and the fox he loved like a brother… but not his village.', 'Now every arrow carries a prayer.'],
    memTr: ['Rüzgârda yaprak hışırtısı… Avcı gülümsedi: orman hâlâ onunla konuşuyor.', 'Oklarından biri kırık. Kardeşinin oyduğu ok bu. Onu atmayacak.'],
    memEn: ['Leaves rustle in the wind… the Hunter smiles: the forest still talks to him.', 'One arrow is cracked — the one his brother carved. He won’t loose it.'],
  },
  barbarian: {
    titleTr: 'Kızıl Öfke', titleEn: 'Crimson Fury',
    storyTr: ['Dağ klanının son savaşçısı. Klanı karlı zirvelerde yaşardı, ta ki kasırga çadırlarını uçurana dek.', 'Kızıl gözleri o geceden kaldı. Baltasını taşıyan kolları hâlâ titrer; korkudan değil, öfkeden.', 'Bir gün dağa geri dönüp klanın ateşini yeniden yakacak.'],
    storyEn: ['The last warrior of the mountain clan, who lived on snowy peaks until the hurricane tore their tents away.', 'His red eyes are from that night. His arms still shake carrying the axe — not from fear, from fury.', 'One day he will return and light the clan fire again.'],
    memTr: ['Barbar karı avucuna aldı. “Zirvede de böyle yağardı…”', 'Baltasının sapında klanının işareti. Daha sıkı kavradı.'],
    memEn: ['The Barbarian scooped up snow. “It fell like this on the peak…”', 'His clan’s mark is carved on the axe handle. He grips it tighter.'],
  },
  rogue: {
    titleTr: 'Gölgedeki Fısıltı', titleEn: 'Whisper in the Shadows',
    storyTr: ['Shadeflit kimseye adını söylemez. Bir zamanlar sarayın casusuydu.', 'Zefir’in fırtına kitabını çaldığını gören tek kişiydi ve kimse ona inanmadı.', 'Şimdi gerçeği kanıtlamak için gölgelerden çıktı.'],
    storyEn: ['Shadeflit tells no one their name. Once, they spied for the palace.', 'They alone saw Zefir steal the storm tome — and nobody believed them.', 'Now they’ve stepped out of the shadows to prove the truth.'],
    memTr: ['Bir hançer parladı. Shadeflit: “Gölgeler yalan söylemez.”', 'Yerde bir mor tüy… Zefir buradan geçmiş.'],
    memEn: ['A dagger glints. Shadeflit: “Shadows don’t lie.”', 'A purple feather on the ground… Zefir passed this way.'],
  },
  mage: {
    titleTr: 'Kabak Kafa', titleEn: 'Pumpkin Head',
    storyTr: ['Hallokin bir hasat bayramında yanlış büyü yaptı ve kafası kabağa döndü.', 'Herkes güldü; sonra o kabak kafa köyü bir alev yağmurundan kurtardı.', 'Artık kimse gülmüyor. Herkes saygıyla “Hallokin Usta” diyor.'],
    storyEn: ['At a harvest feast Hallokin botched a spell and his head turned into a pumpkin.', 'Everyone laughed — until that pumpkin head saved the village from a rain of fire.', 'Nobody laughs now. They call him Master Hallokin.'],
    memTr: ['Kabağın içindeki mum titredi. Hallokin: “Sakin ol, sakin…”', 'Bir çocuk ona el salladı. Kabak kafa gülümsedi (galiba).'],
    memEn: ['The candle inside the pumpkin flickered. Hallokin: “Easy now…”', 'A child waved at him. The pumpkin smiled (probably).'],
  },
  heroine: {
    titleTr: 'Kızıl Avcı', titleEn: 'The Crimson Hunter',
    storyTr: ['Prenses Alana’nın çocukluk arkadaşı ve kılıç hocası.', 'Alana her kaçırıldığında ilk yola çıkan odur. Yorulmaz, vazgeçmez.', 'Sırrı: kılıcının kabzasında Alana’nın verdiği kırmızı kurdele.'],
    storyEn: ['Princess Alana’s childhood friend and sword teacher.', 'Every time Alana is taken, she’s the first on the road. Tireless, unyielding.', 'Her secret: the red ribbon Alana gave her, tied to her sword’s hilt.'],
    memTr: ['Kırmızı kurdele rüzgârda dalgalandı. “Geliyorum Alana.”', 'Alana’nın kahkahası aklına geldi. Adımları hızlandı.'],
    memEn: ['The red ribbon waves in the wind. “I’m coming, Alana.”', 'She remembers Alana’s laugh. Her steps quicken.'],
  },
  dark_knight: {
    titleTr: 'Kara Yemin', titleEn: 'The Black Oath',
    storyTr: ['Aren’in eski silah arkadaşı. Fırtına gecesi Aren’i kurtarmak için kara bir yemin etti.', 'Yemin onu güçlendirdi ama zırhını sonsuza dek karanlığa boyadı.', 'Aren’in ailesini bulmadan bu zırhı çıkarmayacak.'],
    storyEn: ['Aren’s old brother-in-arms. On the night of the storm he swore a dark oath to save Aren.', 'The oath made him strong — and stained his armor black forever.', 'He won’t take it off until Aren’s family is found.'],
    memTr: ['Kara Şövalye uzaklara baktı. “Aren… yalnız değilsin.”', 'Zırhındaki kırmızı çizgi parladı. Yemin hâlâ yanıyor.'],
    memEn: ['The Dark Knight looks far away. “Aren… you’re not alone.”', 'The red line on his armor glows. The oath still burns.'],
  },
  werewolf: {
    titleTr: 'Dolunay Laneti', titleEn: 'Full Moon Curse',
    storyTr: ['Bir zamanlar orman bekçisiydi. Lanetli bir dolunay gecesi kurda dönüştü.', 'Kendini ormana sürgün etti; ta ki kasırgadan kaçan çocukları sırtında taşıyana dek.', 'Köylüler artık ondan korkmuyor. Kapılarına et bırakıyorlar.'],
    storyEn: ['Once a forest warden, he turned into a wolf on a cursed full moon.', 'He exiled himself to the woods — until he carried children fleeing the storm on his back.', 'The villagers don’t fear him now. They leave meat at their doors for him.'],
    memTr: ['Gölge Kurt havaya burnunu kaldırdı. Tanıdık bir koku…', 'Uzaktan bir uluma. Kurt karşılık verdi.'],
    memEn: ['The Shadow Wolf sniffs the air. A familiar scent…', 'A distant howl. The wolf answers.'],
  },
  reaper: {
    titleTr: 'Erken Gelen Ölüm', titleEn: 'Death Came Early',
    storyTr: ['Ölüm Meleği, ruhları götürmek için gelir. Ama fırtına gecesi çok fazla ruh vakitsiz geldi.', 'Bu adaletsizliğe dayanamadı ve tırpanını kahramanların safına çevirdi.', 'Vakti gelmemiş kimseyi götürmeyecek.'],
    storyEn: ['The Reaper comes to collect souls. But on the night of the storm, too many came before their time.', 'Unable to bear the injustice, it turned its scythe to the heroes’ side.', 'It will take no one before their time.'],
    memTr: ['Ölüm Meleği bir kum saatine baktı. “Henüz değil.”', 'Bir ruh fısıldadı: “Teşekkürler…”'],
    memEn: ['The Reaper glances at an hourglass. “Not yet.”', 'A soul whispers: “Thank you…”'],
  },
  toad: {
    titleTr: 'Bataklık Prensi', titleEn: 'Prince of the Swamp',
    storyTr: ['Bir masala göre o lanetli bir prens. Ona göre ise sadece çok yakışıklı bir kurbağa.', 'Zehri, bataklığını kurutmaya gelen fırtına askerlerini kaçırttı.', 'Prensesi öpmek istemiyor; sadece bataklığına huzur istiyor.'],
    storyEn: ['A fairy tale says he’s a cursed prince. He says he’s simply a very handsome toad.', 'His poison drove off the storm soldiers who came to drain his swamp.', 'He doesn’t want to kiss the princess; he just wants peace in his swamp.'],
    memTr: ['Kurbağa dilini şaklattı. Bir sinek eksildi.', '“Vrak.” Bu, kurbağaca “hadi bitirelim şunu” demek.'],
    memEn: ['The Toad snaps its tongue. One fly fewer.', '“Croak.” Toad for “let’s finish this”.'],
  },
  nightmare: {
    titleTr: 'Kabusların Atı', titleEn: 'Steed of Nightmares',
    storyTr: ['Mavi alevden yelesi olan bu at, kötü rüyalardan doğdu.', 'Fırtına gecesi binlerce çocuğun kâbusundan beslendi… ve o kâbusları bitirmeye yemin etti.', 'Nal sesini duyan kötüler uykusunda titrer.'],
    storyEn: ['Born from bad dreams, this horse has a mane of blue fire.', 'On the night of the storm it fed on a thousand children’s nightmares… and vowed to end them.', 'Villains who hear its hooves shiver in their sleep.'],
    memTr: ['Mavi alev yele dalgalandı. Gece daha az karanlık.', 'Kabus Atı kişnedi. Bir yerde bir çocuk huzurla uyudu.'],
    memEn: ['The blue-flame mane ripples. The night feels less dark.', 'The Nightmare neighs. Somewhere, a child sleeps in peace.'],
  },
  dancer: {
    titleTr: 'Rüzgârın Öğrencisi', titleEn: 'The Wind’s Apprentice',
    storyTr: ['Rüzgar Dansçısı, Zefir’in tek öğrencisiydi. Ustası fırtınaya teslim olduğunda o kurdelelerini aldı ve kaçtı.', 'Rüzgârı yıkım için değil, dans için kullanmayı seçti.', 'Ustasını kurtarabileceğine hâlâ inanıyor.'],
    storyEn: ['The Wind Dancer was Zefir’s only apprentice. When her master gave in to the storm, she took her ribbons and fled.', 'She chose to use the wind for dance, not destruction.', 'She still believes her master can be saved.'],
    memTr: ['Kurdele havada süzüldü. “Usta… bunu sen öğretmiştin.”', 'Rüzgâr ılıklaştı. Dansçı gülümsedi.'],
    memEn: ['A ribbon glides through the air. “Master… you taught me this.”', 'The wind turns warm. The Dancer smiles.'],
    vsZefirTr: 'Usta! Bu sen değilsin! Uyan!', vsZefirEn: 'Master! This isn’t you! Wake up!',
  },
  witch: {
    titleTr: 'Mavi Tenli Cadı', titleEn: 'The Blue-Skinned Witch',
    storyTr: ['Ateş Cadısı buzul ülkesinde doğdu; teni bu yüzden mavi. Ama kalbi alev alev.', 'Donmuş köylerine sıcaklık getirmek için ateş büyüsünü öğrendi.', 'Soğuk kalpli kim varsa önce onu ısıtır… sonra yakar.'],
    storyEn: ['The Fire Witch was born in the glacier lands — hence her blue skin. But her heart blazes.', 'She learned fire magic to bring warmth to her frozen village.', 'Whoever is cold-hearted, she warms up first… then burns.'],
    memTr: ['Cadı avuçlarını açtı. Küçük bir alev dans etti.', 'Buzlu rüzgâr esti. Cadı güldü: “Üşüdün mü?”'],
    memEn: ['The Witch opens her palms. A small flame dances.', 'An icy wind blows. The Witch laughs: “Cold?”'],
  },
};
