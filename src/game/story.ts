import { getSeasonBiome } from './data';
import type { Lang } from './types';
import { chapterOutro } from './chapterTales';

export interface StoryBeat {
  speaker: 'princess' | 'hero' | 'boss';
  nameTr: string;
  nameEn: string;
  textTr: string;
  textEn: string;
}

export interface ChapterStory {
  intro: StoryBeat[]; // Exactly 4 interactive beats: 0=Hero greets, 1=Princess replies, 2=Boss swoops in & grabs Princess!, 3=Boss drags Princess away + Hero vows rescue!
  bossWarn: StoryBeat;
  victory: StoryBeat;
}

const CHAPTER_STORIES: Record<number, ChapterStory> = {
  1: {
    intro: [
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Prenses Alana! Sonunda uzun maceramdan döndüm!',
        textEn: 'Princess Alana! I have finally returned from my adventure!',
      },
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'Hoş geldin kahraman! Ama dikkatli ol... Yeşil Orman’da gölgeler kıpırdıyor!',
        textEn: 'Welcome back, hero! Be careful... dark shadows stir in the woods!',
      },
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'AAAH! İmdat! Karanlık Golem beni yakaladı! Kurtar beni!!',
        textEn: 'AAAH! Help! The Dark Golem grabbed me! Save me!!',
      },
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Onu bırak canavar! Ormanı yarıp seni kurtarmaya geliyorum Prenses!',
        textEn: 'Let her go, beast! I will fight through the woods and save you!',
      },
    ],
    bossWarn: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Dikkat et! Ormanın dev koruyucusu önüne çıktı!',
      textEn: 'Watch out! The giant guardian of the woods is right ahead!',
    },
    victory: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Beni kurtardın! Ama Buzul Vadi’de dondurucu bir fırtına uyandı...',
      textEn: 'You saved me! Yet a freezing storm awakens in Frostpeak Pass...',
    },
  },
  2: {
    intro: [
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'Buzul Vadi donmuş... Buzul Kralı tüm nehirleri ve yolları buza çevirdi!',
        textEn: 'Frostpeak Pass is frozen solid... the Frost King froze the rivers!',
      },
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Sıkı tutun Prenses, kar fırtınasının içinden birlikte geçeceğiz.',
        textEn: 'Hold tight, Princess, we push straight through the blizzard.',
      },
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'İmdat! Buz fırtınasının içinden canavar çıktı, beni götürüyor!',
        textEn: 'Help! A monster emerged from the blizzard and seized me!',
      },
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Buzları parçalayıp arkandan geliyorum Prenses!',
        textEn: 'I will shatter the ice and come right after you, Princess!',
      },
    ],
    bossWarn: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Hava buz kesti! Buzul Kralı’nın öfkesine hazır ol!',
      textEn: 'The air freezes solid! Brace for the Frost King’s wrath!',
    },
    victory: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Buzlar eridi! Ama Cehennem Çukuru’ndan lavlar ve alevler yükseliyor...',
      textEn: 'The ice thaws! Yet lava and flames rise from Inferno Abyss...',
    },
  },
  3: {
    intro: [
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'Cehennem Çukuru’na ulaştık... Yer altından lavlar fışkırıyor, Alev Lordu burada!',
        textEn: 'We reached Inferno Abyss... molten lava erupts below, the Inferno Lord awaits!',
      },
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Yanımdan ayrılma Prenses Alana. Alevlerin içinden de geçeceğiz.',
        textEn: 'Stay close, Princess Alana. We will march straight through the fire.',
      },
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'İmdat!! Alev Lordu’nun muhafızı beni lav kapısına çekiyor!',
        textEn: 'Help!! The Inferno guardian is dragging me toward the lava gate!',
      },
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Dayan Alana! Cehennem Çukuru’nu söndürüp seni kurtaracağım!',
        textEn: 'Hold on, Alana! I will extinguish this abyss and save you!',
      },
    ],
    bossWarn: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Lavlar kabarıyor! Cehennem’in efendisi Alev Lordu önüne çıktı!',
      textEn: 'The lava surges! The Inferno Lord rises before you!',
    },
    victory: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Alevler dindi! Rünlü kapı açıldı — Karanlık Zindan’a dikkatle ilerle.',
      textEn: 'The flames die down! The runic gate opens — tread carefully in Shadow Crypt.',
    },
  },
  4: {
    intro: [
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'Bu rünlü kapı Karanlık Zindan’a açılıyor... Kemik Lordu burada saklanıyor!',
        textEn: 'This runic gate leads into Shadow Crypt... the Bone Overlord hides here!',
      },
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Korkma Prenses. Gölgelerin kalbine birlikte gireceğiz.',
        textEn: 'Fear not, Princess. We face the heart of darkness together.',
      },
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'HAYIR! Gölge Lordu kapıdan fırladı! İmdat!!',
        textEn: 'NO! The Shadow Lord leaped from the gate! Help!!',
      },
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Geri adım yok! Zindanı yerle bir edip seni geri alacağım!',
        textEn: 'No turning back! I will tear through this crypt and free you!',
      },
    ],
    bossWarn: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Gölgeler birleşiyor! Zindanın Efendisi ortaya çıktı!',
      textEn: 'The shadows converge! The Crypt Overlord has appeared!',
    },
    victory: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Zindan temizlendi! Artık önümüzde sadece Ejderha Zirvesi kaldı.',
      textEn: 'The crypt is cleared! Only Dragon Spire remains ahead of us.',
    },
  },
  5: {
    intro: [
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'İşte Ejderha Zirvesi... Kızıl Ejder krallığın tacını burada saklıyor!',
        textEn: 'Dragon Spire at last... the Crimson Wyrm guards our crown here!',
      },
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Bu son savaş Prenses. Krallığı bugün özgürlüğüne kavuşturacağım.',
        textEn: 'This is the final fight, Princess. Today the Kingdom is freed.',
      },
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'İMDAT! Gölge ejder muhafızı beni zirveye çekiyor!!',
        textEn: 'HELP! The shadow wyrm guardian is dragging me up the spire!!',
      },
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Kupa Krallığı’nın kaderi burada yazılacak. Geliyorum Prenses!',
        textEn: 'Cup Kingdom’s destiny is written here. I am coming, Princess!',
      },
    ],
    bossWarn: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Gökyüzü alev aldı! Kızıl Ejder inişe geçiyor!',
      textEn: 'The skies ignite! The Crimson Wyrm descends!',
    },
    victory: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Kupa Krallığı özgür! Ama sisli ormanlardan yeni bir uluma yükseliyor...',
      textEn: 'Cup Kingdom is free! But a new howl rises from the misty woods...',
    },
  },
  6: {
    intro: [
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'Sisli Orman... Ejder düşünce burada uyuyan Sis Canavarı uyandı!',
        textEn: 'Mistwood Hollow... the dragon’s fall awoke the Mist Behemoth sleeping here!',
      },
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Sis ne kadar yoğun olursa olsun, yolumu bulurum Prenses.',
        textEn: 'No mist is thick enough to hide the path from me, Princess.',
      },
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'İMDAT! Sis kurtları beni ormanın derinliklerine sürüklüyor!!',
        textEn: 'HELP! The mist wolves are dragging me deep into the woods!!',
      },
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Kurtların izini süreceğim. Dayan Prenses!',
        textEn: 'I will track the wolves down. Hold on, Princess!',
      },
    ],
    bossWarn: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Ağaçlar titriyor! Sis Canavarı geliyor!',
      textEn: 'The trees are trembling! The Mist Behemoth is coming!',
    },
    victory: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Sis dağıldı! Ama kıyıda batık gemilerden ışıklar yanıp sönüyor...',
      textEn: 'The mist is gone! But lights flicker from sunken ships on the shore...',
    },
  },
  7: {
    intro: [
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'Batık Deniz... Cevuto krallığın son hazinesini dibe çekmiş!',
        textEn: 'The Sunken Sea... Cevuto dragged the kingdom’s last treasure to the deep!',
      },
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Denizin dibine de insem o hazineyi geri getireceğim.',
        textEn: 'Even if I have to dive to the sea floor, I will bring it back.',
      },
      {
        speaker: 'princess',
        nameTr: 'Prenses Alana',
        nameEn: 'Princess Alana',
        textTr: 'İMDAT! Balık adamlar beni batık gemiye kapattı!!',
        textEn: 'HELP! The merfolk locked me inside the sunken ship!!',
      },
      {
        speaker: 'hero',
        nameTr: 'Gölge Avcı',
        nameEn: 'Blind Huntress',
        textTr: 'Bu son yolculuk. Seni ve hazineyi kurtaracağım!',
        textEn: 'This is the last voyage. I will save you and the treasure!',
      },
    ],
    bossWarn: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Su kaynıyor! Cevuto yüzeye çıkıyor!',
      textEn: 'The water is boiling! Cevuto is surfacing!',
    },
    victory: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: 'Hazine kurtuldu! Ama... ufukta kum fırtınası var. Bir kervan beni yine kaçırıyor!',
      textEn: 'The treasure is saved! But... a sandstorm on the horizon. A caravan is taking me again!',
    },
  },
  8: {
    intro: [
      { speaker: 'princess', nameTr: 'Prenses Alana', nameEn: 'Princess Alana', textTr: 'Kavurucu Çöl... Altın Sfenks beni piramidine götürüyor!', textEn: 'The Scorching Desert... the Golden Sphinx is taking me to its pyramid!' },
      { speaker: 'hero', nameTr: 'Kahraman', nameEn: 'Hero', textTr: 'Kum, akrep, sıcak... Hiçbiri beni durduramaz.', textEn: 'Sand, scorpions, heat... none of it can stop me.' },
      { speaker: 'princess', nameTr: 'Prenses Alana', nameEn: 'Princess Alana', textTr: 'Suyunu yanına al! Bu yol çok uzun!', textEn: 'Bring water! This road is very long!' },
    ],
    bossWarn: { speaker: 'princess', nameTr: 'Prenses Alana', nameEn: 'Princess Alana', textTr: 'Kumlar yükseliyor! Altın Sfenks uyandı!', textEn: 'The sands are rising! The Golden Sphinx has awoken!' },
    victory: { speaker: 'princess', nameTr: 'Prenses Alana', nameEn: 'Princess Alana', textTr: 'Sfenks taşa döndü! Kupa Krallığı sonsuza dek özgür! Sen gerçek bir efsanesin!', textEn: 'The Sphinx turned to stone! Cup Kingdom is free forever! You are a true legend!' },
  },
};

export function getChapterStory(chapter: number): ChapterStory {
  const { season } = getSeasonBiome(chapter);
  const base = CHAPTER_STORIES[season] ?? CHAPTER_STORIES[1];
  const isSeasonFinal = chapter % 15 === 0;
  if (isSeasonFinal) return base;

  // On intermediate chapters (1..14 of each season), the enemy escapes at the last second with Princess Alana!
  return {
    ...base,
    victory: {
      speaker: 'princess',
      nameTr: 'Prenses Alana',
      nameEn: 'Princess Alana',
      textTr: chapterOutro(chapter, 'tr'),
      textEn: chapterOutro(chapter, 'en'),
    },
  };
}

export function getPortraitUrl(speaker: 'princess' | 'hero' | 'boss'): string {
  return speaker === 'princess' ? './assets/portrait-princess.jpg' : './assets/portrait-hero.jpg';
}

export function formatStorySpeaker(beat: StoryBeat, heroNameTr: string, heroNameEn: string, lang: Lang): string {
  if (beat.speaker === 'princess' || beat.speaker === 'boss') {
    return lang === 'tr' ? beat.nameTr : beat.nameEn;
  }
  return lang === 'tr' ? heroNameTr : heroNameEn;
}
