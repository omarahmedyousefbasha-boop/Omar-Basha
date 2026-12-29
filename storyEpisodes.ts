import { LiveEventSpeaker } from './types';

export type StoryPose = 1 | 2 | 3 | 4 | 5 | 6;

export interface StoryEpisodeBeat {
  character: LiveEventSpeaker;
  pose: StoryPose;
  speakerAr: string;
  poseTitleAr: string;
  dialogueAr: string;
}

export interface MatchStoryEpisode {
  id: string;
  stageId: string;
  matchNumber: number;
  titleAr: string;
  subtitleAr: string;
  summaryAr: string;
  tacticalNoteAr: string;
  beats: StoryEpisodeBeat[];
}

// 6 poses per character matching the Arabic character sheet
export const CHARACTER_POSE_TITLES: Record<
  LiveEventSpeaker,
  Record<StoryPose, string>
> = {
  omar: {
    1: 'الجري بالكرة',
    2: 'التحكم والمراوغة',
    3: 'تسديدة قوية',
    4: 'تمريرة عرضية',
    5: 'استلام الكرة',
    6: 'الاحتفال بالهدف',
  },
  ziad: {
    1: 'الجري بالكرة',
    2: 'الاستعداد للتسديد',
    3: 'تسديدة قوية',
    4: 'تمريرة بينية',
    5: 'استلام بالصدر',
    6: 'الاحتفال بالهدف',
  },
  yahya: {
    1: 'استقبال الكرة',
    2: 'مراوغة بالكرة',
    3: 'تمريرة دقيقة',
    4: 'قطع الكرة',
    5: 'جري سريع',
    6: 'توجيه الزملاء',
  },
  marwan: {
    1: 'توجيه وإشارة',
    2: 'الشرح على اللوحة',
    3: 'تشجيع وتحفيز',
    4: 'إطلاق الصفارة',
    5: 'مراقبة ومتابعة',
    6: 'التوجيه الفردي',
  },
  salah: {
    1: 'وضعية الاستعداد',
    2: 'تصدٍ أرضي',
    3: 'تصدٍ طائر',
    4: 'التقاط كرة عالية',
    5: 'توجيه الدفاع',
    6: 'رمي الكرة باليد',
  },
};

export function pickRandomPose(rng: () => number = Math.random): StoryPose {
  const roll = Math.min(5, Math.max(0, Math.floor(rng() * 6)));
  return (roll + 1) as StoryPose;
}

export function getPoseTitle(
  character: LiveEventSpeaker,
  pose: StoryPose,
): string {
  return CHARACTER_POSE_TITLES[character][pose];
}

const STAGE_EPISODE_ARCS: Record<
  string,
  {
    clubAr: string;
    leadAr: string;
    arcHighlights: string[];
  }
> = {
  'zamalek-street': {
    clubAr: 'اختبارات الزمالك · ميت عقبة',
    leadAr: 'بداية الحلم من أسفلت الحارة قدام عيون الكابتن محمد مروان',
    arcHighlights: [
      'أول نزول على الملعب الحقيقي: الكابتن مروان بيراقب كل لمسة، ولما توصل عند منطقة الجزاء شوت بدون خوف!',
    ],
  },
  zamalek: {
    clubAr: 'الزمالك · الدوري المصري (10 مباريات)',
    leadAr: 'تصعيدك للفريق الأول في القلعة البيضاء',
    arcHighlights: [
      'أول ظهور رسمي بالقميص الأبيض — الجماهير عايزة لمسة جريئة.',
      'صلاح بيوجّه الدفاع من الخلف وبيطلب منك تبدأ المرتدة بسرعة.',
      'زياد بيفتحلك مساحة على الطرف.. اطلب منه الباص بـ M أو البينية بـ V.',
      'تكتيك الكابتن مروان على اللوحة: اكسر التكتل بمهارة الريمبو فليك.',
      'نص الموسم: المنافسة على الصدارة اشتعلت وضغط الجماهير عالي.',
      'ماتش تكتيكي مقفول — جرب R2 أو التمويه قدام الحارس.',
      'يحيى بيقاتل في نص الملعب ويقطع الكرة عشان ترجعلك الهجمة.',
      'العين الأوروبية بدأت تراقب أرقامك في ميت عقبة.',
      'قبل الأخيرة: فوز واحد كمان ويقرب حلم الاحتراف الأوروبي.',
      'الختام التاريخي في الدوري المصري قبل رحلة سيلتك!',
    ],
  },
  celtic: {
    clubAr: 'سيلتك · الدوري الأسكتلندي (10 مباريات)',
    leadAr: 'تحت الأمطار الغزيرة في ملعب سيلتك بارك',
    arcHighlights: [
      'أول لمسة على العشب المبتل في جلاسكو — الكرة بتجري أسرع!',
      'الكابتن مروان بيفكرك: استغل المطر وشوت باور شوت من بره المنطقة.',
      'ديربي ناري ضد رينجرز — الجماهير بتهز المدرجات.',
      'تغطية عكسية ومشاركة مع زياد في هجمة سريعة من الجناح.',
      'الحارس صلاح بيتألق في تصدّي طائر ويبعتلك الكرة لقدام.',
      'تدريب خاص على مهارة الإلاستيكو لتخطي المدافعين العمالقة.',
      'مباراة الكأس تحت الضغط البدني — اللياقة هي كلمة السر.',
      'تقارير من إيطاليا وصلت لإدارة سيلتك عن مستواك.',
      'خطوة قبل الأخيرة في أسكتلندا — ثباتك قدام المرمى حاسم.',
      'صافرة التتويج في سيلتك بارك والطيارة رايحة ميلانو!',
    ],
  },
  milan: {
    clubAr: 'إيه سي ميلان · سان سيرو (10 مباريات)',
    leadAr: 'مدرسة التكتيك الإيطالية باللونين الأحمر والأسود',
    arcHighlights: [
      'دخول غرفة ملابس سان سيرو التاريخية لأول مرة.',
      'الدفاع الإيطالي صعب — الكابتن مروان بيشرح لك ازاي تسحب المدافع وتعدي.',
      'ديربي الغضب: تمريرة صاروخية بين الخطوط تفتح الجول.',
      'لما الحارس يطلع عليك في المنطقة استخدم اللوب فوق راسه!',
      'تناغم رهيب بين عمر وزياد ويحيى في الثلث الهجومي.',
      'ضغط المدافع الثاني على حامل الكرة بيقلب الماتش لصالحكم.',
      'أسبوع أوروبي حافل والأهداف بتتوالى في سان سيرو.',
      'مواجهة حاسمة أمام دفاع متكتل — تغيير المسار هو الحل.',
      'كشافة الليغا الإسبانية وصلوا المدرجات لمتابعتك.',
      'وداعية الأبطال في ميلانو والانتقال للدوري الإسباني!',
    ],
  },
  valencia: {
    clubAr: 'فالنسيا · ميستايا (10 مباريات)',
    leadAr: 'اختبار الليغا القوي قبل القمة الكبرى',
    arcHighlights: [
      'جماهير ميستايا بتستقبلك بصيحات الخفافيش.',
      'سرعة إيقاع الليغا محتاجة تمريرات سريعة بينك وبين يحيى.',
      'تألق عمر بالـ R2 في المقص البعيد يشعل المدرجات.',
      'الكابتن مروان: ركّز لما توصل منطقة الجزاء.. ثانية تردد بتضيع الفرصة!',
      'صراع الصدارة في إسبانيا وهدف قاتل في الدقائق الأخيرة.',
      'مواجهة صعبة مع حارس الخصم — التمويه يفتح الزاوية الفاضية.',
      'إشادة الصحافة الإسبانية بأسلوب لعبك الشوارعي الحديث.',
      'إدارة برشلونة تفتح خط المفاوضات الرسمي مع وكيلك.',
      'بروفة أخيرة في ميستايا: أظهر كل مهاراتك.',
      'نهاية موسم فالنسيا.. وتوقيع عقد العمر مع برشلونة!',
    ],
  },
  barcelona: {
    clubAr: 'برشلونة · كامب نو (10 مباريات)',
    leadAr: 'القميص رقم 10 في قلب كتالونيا وبوابة العالم المفتوح',
    arcHighlights: [
      'أول نزول لأرضية كامب نو: من حواري ميت عقبة لأضواء أوروبا!',
      'أسلوب التيكي تاكا مع زياد ويحيى بيخلي الكرة ما توقفش.',
      'إبداع بالإلاستيكو والباور شوت قدام 99 ألف مشجع.',
      'تصديات تاريخية من صلاح تحافظ على نظافة الشباك في الكلاسيكو المصغر.',
      'الكابتن مروان فخور بيك وبيشرحلك التمركز القاتل على اللوحة.',
      'نصف الموسم الكتالوني وأنت هداف البطولة الأول.',
      'ليلة أبطال تحت الكشافات — لوب فوق الحارس يسكت الجميع.',
      'المدافعون بيحاولوا يوقفوك بأي طريقة لكن سرعتك تحسمها.',
      'مباراة ما قبل الحسم.. العالم المفتوح كله مستني بطل كامب نو.',
      'تتويج كامب نو الكامل! كل أندية إنجلترا وإسبانيا وفرنسا ومصر بقت تحت أمرك!',
    ],
  },
};

function createSpeakerBeat(
  character: LiveEventSpeaker,
  speakerAr: string,
  dialogueAr: string,
  rng: () => number,
): StoryEpisodeBeat {
  const pose = pickRandomPose(rng);
  return {
    character,
    pose,
    speakerAr,
    poseTitleAr: getPoseTitle(character, pose),
    dialogueAr,
  };
}

export function getMatchEpisode(
  stageId: string,
  matchNumber: number,
  playerName = 'عمر',
  rng: () => number = Math.random,
): MatchStoryEpisode {
  const arc = STAGE_EPISODE_ARCS[stageId] ?? STAGE_EPISODE_ARCS.zamalek;
  const clampedMatch = Math.max(
    1,
    Math.min(arc.arcHighlights.length, matchNumber),
  );
  const highlight = arc.arcHighlights[clampedMatch - 1] ?? arc.leadAr;

  const beats: StoryEpisodeBeat[] = [
    createSpeakerBeat(
      'marwan',
      'المدرب محمد مروان',
      `يا ${playerName}، دي المباراة رقم ${clampedMatch} في ${arc.clubAr}. ${highlight} ولما توصل عند منطقة الجزاء شوت فوراً!`,
      rng,
    ),
    createSpeakerBeat(
      'salah',
      'الحارس صلاح',
      `أنا وراكم في المرمى يا شباب في ماتش ${clampedMatch}، هاجموا بثقة ولو المهاجم انفرد اسحب البينية لتحت عشان أطلع أقفل الزاوية!`,
      rng,
    ),
    createSpeakerBeat(
      'omar',
      playerName === 'أحمد المصري' ? 'اللاعب عمر' : `اللاعب ${playerName}`,
      `مركز جداً يا كابتن مروان.. هتشوف المراوغة والـ R2 والريمبو فليك في شباك الخصم في مباراة ${clampedMatch}!`,
      rng,
    ),
    createSpeakerBeat(
      'yahya',
      'اللاعب يحيى',
      `أنا هقطع الكورة في نص الملعب وأعملك تغطية دفاعية، وأول ما تطلب الكورة بالباص أو البينية هتلاقيها في رجلك.`,
      rng,
    ),
    createSpeakerBeat(
      'ziad',
      'اللاعب زياد',
      `فاتح لك الجناح طول الماتش! العب لي الكرة بينية أو اعرض لي وأنا هجهز لك المساحة قدام المرمى.`,
      rng,
    ),
  ];

  return {
    id: `${stageId}-m${clampedMatch}`,
    stageId,
    matchNumber: clampedMatch,
    titleAr: `${arc.clubAr} — قصة المباراة ${clampedMatch}`,
    subtitleAr: arc.leadAr,
    summaryAr: highlight,
    tacticalNoteAr:
      'نصيحة الكابتن مروان: لما توصل عند منطقة الجزاء شوت، وحرك الأسهم حول الأزرار لتنفيذ المهارات والتسديدات الخاصة.',
    beats,
  };
}

export function getStageAllEpisodes(
  stageId: string,
  matchesRequired: number,
  playerName = 'عمر',
  rng: () => number = Math.random,
): MatchStoryEpisode[] {
  const count = Math.max(1, matchesRequired);
  return Array.from({ length: count }, (_, idx) =>
    getMatchEpisode(stageId, idx + 1, playerName, rng),
  );
}
