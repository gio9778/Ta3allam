/* shop.js — shop catalog and buy / equip logic. Coins only, no real money, no ads. */
(function () {
  'use strict';

  var CATALOG = {
    outfit: [
      { id: 'none', name: 'بدون إضافة', price: 0, desc: 'الماسكوت كما هو.' },
      { id: 'hat', name: 'قبعة المستكشف', price: 250, desc: 'قبعة صحراوية للرحلات الطويلة.' },
      { id: 'headphones', name: 'سماعات المرح', price: 280, desc: 'سماعات زرقاء لسماع الألحان.' },
      { id: 'scarf', name: 'وشاح الدفء', price: 220, desc: 'وشاح أخضر دافئ.' },
      { id: 'glasses', name: 'نظارة العباقرة', price: 300, desc: 'نظارة لطيفة للتركيز.' },
      { id: 'cape', name: 'عباءة البطل', price: 400, desc: 'عباءة حمراء بأزرار ذهبية.' },
      { id: 'crown', name: 'تاج النجوم', price: 500, desc: 'تاج ذهبي لأبطال فقاعات تعلّم.' }
    ],
    bubble: [
      { id: 'default', name: 'ألوان الدروس', price: 0, desc: 'لكل مادة شكلها ولونها الخاص.' },
      { id: 'paper', name: 'فقاعات الورق', price: 150, desc: 'فقاعات بلون الورق.' },
      { id: 'glass', name: 'فقاعات زجاجية', price: 160, desc: 'زجاج شفاف يلمع.' },
      { id: 'candy', name: 'فقاعات حلوى', price: 180, desc: 'حلوى مخططة ملوّنة.' },
      { id: 'ocean', name: 'فقاعات المحيط', price: 200, desc: 'موج أزرق هادئ.' },
      { id: 'planet', name: 'فقاعات الكواكب', price: 220, desc: 'كواكب بحلقة.' },
      { id: 'crystal', name: 'فقاعات الكريستال', price: 260, desc: 'كريستال سماوي لامع.' }
    ],
    effect: [
      { id: 'splash', name: 'رذاذ الماء', price: 0, desc: 'قطرات ماء صغيرة تتناثر.' },
      { id: 'ink', name: 'حبر ملوّن', price: 110, desc: 'بقع حبر ناعمة.' },
      { id: 'confetti', name: 'قصاصات الاحتفال', price: 120, desc: 'قصاصات ورقية ملوّنة.' },
      { id: 'sparkle', name: 'بريق', price: 140, desc: 'بريق على شكل نجمة تعلّم.' },
      { id: 'stars', name: 'نجوم متطايرة', price: 160, desc: 'نجوم ذهبية تتناثر.' }
    ],
    sound: [
      { id: 'pop', name: 'صوت الفقاعة', price: 0, desc: 'فرقعة فقاعة لطيفة.' },
      { id: 'chime', name: 'صوت الجرس', price: 100, desc: 'جرس صغير عند كل فرقعة.' },
      { id: 'boing', name: 'صوت النطاط', price: 90, desc: 'نطّة مرحة.' }
    ],
    bg: [
      { id: 'default', name: 'شاطئ النهار', price: 0, desc: 'بحر وسماء صافية.' },
      { id: 'classroom', name: 'القسم', price: 200, desc: 'قسم مشرق وسبورة.' },
      { id: 'garden', name: 'الحديقة', price: 220, desc: 'حديقة خضراء وأشجار.' },
      { id: 'night', name: 'سماء الليل', price: 240, desc: 'ليل هادئ ونجوم.' },
      { id: 'desert', name: 'الصحراء', price: 260, desc: 'كثبان رملية ونخيل.' },
      { id: 'space', name: 'الفضاء', price: 320, desc: 'كواكب ونجوم بعيدة.' }
    ],
    title: [
      { id: 'default', name: 'مستكشف الفقاعات', price: 0, desc: 'لقب البداية.' },
      { id: 't-arabic', name: 'فارس الضاد', price: 220, desc: 'لقب لمحبي العربية.' },
      { id: 't-science', name: 'عالم صغير', price: 220, desc: 'لقب لمحبي العلوم.' },
      { id: 't-math', name: 'عبقري الأعداد', price: 240, desc: 'لقب لمحبي الرياضيات.' },
      { id: 't-social', name: 'رحّالة المغرب', price: 240, desc: 'لقب لمحبي الاجتماعيات.' },
      { id: 't-champ', name: 'بطل تعلّم', price: 400, desc: 'لقب الأبطال.' }
    ],
    frame: [
      { id: 'default', name: 'إطار السماء', price: 0, desc: 'إطار بسيط بلون الورق.' },
      { id: 'stars', name: 'إطار النجوم', price: 180, desc: 'إطار ليلي بنجوم.' },
      { id: 'garden', name: 'إطار الحديقة', price: 180, desc: 'إطار أخضر منعش.' },
      { id: 'ocean', name: 'إطار المحيط', price: 200, desc: 'إطار أزرق كالماء.' },
      { id: 'gold', name: 'إطار الذهب', price: 260, desc: 'إطار ذهبي للأبطال.' }
    ]
  };

  /* power-up packs (consumable) */
  var POWERS = [
    { id: 'hint', name: 'تلميح', icon: 'hint', price: 60, qty: 1, desc: 'يضيء فقاعة صحيحة.' },
    { id: 'freeze', name: 'تجميد', icon: 'freeze', price: 70, qty: 1, desc: 'يبطّئ الفقاعات 5 ثوان.' },
    { id: 'magnet', name: 'مغناطيس', icon: 'magnet', price: 70, qty: 1, desc: 'يجذب الفقاعات الصحيحة إلى الوسط.' },
    { id: 'shield', name: 'درع', icon: 'shield', price: 80, qty: 1, desc: 'يحميك من خطأ واحد.' },
    { id: 'bomb', name: 'قنبلة', icon: 'bomb', price: 90, qty: 1, desc: 'تفرقع الفقاعات الخاطئة بدون خسارة.' },
    { id: 'double', name: 'نقاط مضاعفة', icon: 'double', price: 90, qty: 1, desc: 'يضاعف النقاط 8 ثوان.' },
    { id: 'packStart', name: 'حزمة البداية', icon: 'gift', price: 180, pack: { freeze: 2, hint: 2 }, desc: 'تجميد ×2 + تلميح ×2.' },
    { id: 'packHero', name: 'حزمة البطل', icon: 'shield', price: 300, pack: { shield: 1, bomb: 1, double: 1, magnet: 1 }, desc: 'درع + قنبلة + نقاط مضاعفة + مغناطيس.' }
  ];
  var POWER_IDS = ['freeze', 'bomb', 'magnet', 'shield', 'double', 'hint'];
  var POWER_ICON = { freeze: 'freeze', bomb: 'bomb', magnet: 'magnet', shield: 'shield', double: 'double', hint: 'hint' };

  var TABS = [
    { id: 'outfit', name: 'الملابس' },
    { id: 'bubble', name: 'الفقاعات' },
    { id: 'effect', name: 'المؤثرات' },
    { id: 'sound', name: 'الأصوات' },
    { id: 'bg', name: 'الخلفيات' },
    { id: 'power', name: 'القوى' },
    { id: 'title', name: 'الألقاب' },
    { id: 'frame', name: 'الإطارات' }
  ];

  function list(cat) { return cat === 'power' ? POWERS : (CATALOG[cat] || []); }
  function find(cat, id) {
    var l = list(cat);
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  function owns(cat, id) {
    var S = window.BubbleState.data;
    return !!(S.owned[cat] && S.owned[cat].indexOf(id) !== -1);
  }
  function isEquipped(cat, id) {
    var S = window.BubbleState.data;
    return S.equip[cat] === id;
  }
  /* returns { ok, need?, equipped? } */
  function buy(cat, id) {
    var S = window.BubbleState.data;
    var item = find(cat, id);
    if (!item) return { ok: false, error: 'notfound' };
    if (cat === 'power') {
      if (S.coins < item.price) return { ok: false, need: item.price - S.coins };
      S.coins -= item.price;
      if (item.pack) Object.keys(item.pack).forEach(function (k) { S.powerups[k] = (S.powerups[k] || 0) + item.pack[k]; });
      else S.powerups[item.id] = (S.powerups[item.id] || 0) + (item.qty || 1);
      window.BubbleState.save();
      return { ok: true };
    }
    if (owns(cat, id)) return { ok: true, already: true };
    if (S.coins < item.price) return { ok: false, need: item.price - S.coins };
    S.coins -= item.price;
    S.owned[cat].push(id);
    window.BubbleState.save();
    return { ok: true };
  }
  function equip(cat, id) {
    var S = window.BubbleState.data;
    if (!owns(cat, id)) return false;
    S.equip[cat] = id;
    window.BubbleState.save();
    return true;
  }

  window.BubbleShop = {
    CATALOG: CATALOG, POWERS: POWERS, POWER_IDS: POWER_IDS, POWER_ICON: POWER_ICON, TABS: TABS,
    list: list, find: find, owns: owns, isEquipped: isEquipped, buy: buy, equip: equip
  };
})();
