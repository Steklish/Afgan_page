import { assetUrl } from './assets';

export interface MedalItem {
  id: string;
  title: string;
  subtitle: string;
  type: 'ussr_battle' | 'dra' | 'guard' | 'airborne' | 'anniversary';
  citation: string;
  year: string;
  authority: string;
  categoryLabel: string;
  contextNote: string;
  imageFile: string;
  modelFile: string;
  ribbonColors: string[];
  metalColor: string;
  /** Глубина 3D-искажения (смещения вершин) по карте высот. По умолчанию: 0.08 (рекомендуемо 0.02–0.15) */
  displacementScale?: number;
  /** Интенсивность рельефа карты нормалей (глубина теней и бликов). По умолчанию: 2.3 (рекомендуемо 0.8–4.0) */
  normalIntensity?: number;
}

export const MEDALS_DATA: MedalItem[] = [
  {
    id: 'otvaga',
    title: 'Медаль «За отвагу» (СССР)',
    subtitle: 'Высшая боевая солдатская награда',
    type: 'ussr_battle',
    year: '1985',
    authority: 'ПВС СССР',
    categoryLabel: 'Боевая награда',
    citation: 'Вручена за героизм в бою на Гардезской дороге (лето 1985 г.). Под огнем душманов Алексей Козлов спасал раненых из горящей колонны наливников, а затем вчетвером с товарищами держал круговую оборону на открытой трассе до прилета вертолетов огневой поддержки.',
    contextNote: 'Первые кадры того боя Алексей сделал прямо через прицел пулемёта из люка БТРа на свой ФЭД-2.',
    imageFile: assetUrl('./images/medals/otvaga.jpg'),
    modelFile: assetUrl('./models/medals/medal_otvaga.glb'),
    ribbonColors: ['#94a3b8', '#1e3a8a', '#94a3b8'],
    metalColor: '#e2e8f0',
    displacementScale: 0.08,
    normalIntensity: 2.3
  },
  {
    id: 'afghan_people',
    title: '«От благодарного афганского народа»',
    subtitle: 'Государственная медаль ДРА',
    type: 'dra',
    year: '1986',
    authority: 'ДРА',
    categoryLabel: 'Гос. награда',
    citation: 'Учреждена Демократической Республикой Афганистан. Вручалась советским воинам-интернационалистам за помощь населению кишлаков, доставку продовольствия и медикаментов, охрану перевалов и дорог.',
    contextNote: 'Учреждена 15 мая 1988 г. (с датой вывода) и вручалась бойцам ОКСВА вместе с удостоверением на двух языках.',
    imageFile: assetUrl('./images/medals/afghan_people.jpg'),
    modelFile: assetUrl('./models/medals/medal_afghan_people.glb'),
    ribbonColors: ['#047857', '#dc2626', '#000000'],
    metalColor: '#d97706',
    displacementScale: 0.08,
    normalIntensity: 2.3
  },
  {
    id: 'gvardia',
    title: 'Нагрудный знак «Гвардия»',
    subtitle: 'Знак гвардейской десантной доблести',
    type: 'guard',
    year: '1984',
    authority: 'МО СССР',
    categoryLabel: 'Гвардейский знак',
    citation: 'Знак принадлежности к прославленному 350-му гвардейскому парашютно-десантному Краснознаменному ордена Суворова полку («полтинник») 103-й Витебской гвардейской дивизии ВДВ.',
    contextNote: 'Носился на правой стороне груди как символ верности традициям гвардейцев-десантников ВДВ.',
    imageFile: assetUrl('./images/medals/gvardia.jpg'),
    modelFile: assetUrl('./models/medals/badge_gvardia.glb'),
    ribbonColors: ['#dc2626', '#ffffff'],
    metalColor: '#fbbf24',
    displacementScale: 0.08,
    normalIntensity: 2.3
  },
  {
    id: 'paratrooper',
    title: 'Знак «Парашютист-отличник»',
    subtitle: 'Квалификационный знак ВДВ',
    type: 'airborne',
    year: '1984',
    authority: 'Командование ВДВ',
    categoryLabel: 'Квалификация',
    citation: 'Вручен за освоение парашютного спорта до призыва в Гомеле и образцовые прыжки с парашютом в учебном центре ВДВ в Фергане с подвеской за количество прыжков.',
    contextNote: 'До призыва Алексей занимался в гомельском аэроклубе, а в Ферганской учебке подтвердил классность десантника.',
    imageFile: assetUrl('./images/medals/paratrooper.jpg'),
    modelFile: assetUrl('./models/medals/badge_paratrooper.glb'),
    ribbonColors: ['#0284c7', '#ffffff'],
    metalColor: '#cbd5e1',
    displacementScale: 0.08,
    normalIntensity: 2.3
  },
  {
    id: 'internationalist',
    title: 'Знак «Воину-интернационалисту»',
    subtitle: 'Президиум Верховного Совета СССР',
    type: 'ussr_battle',
    year: '1988',
    authority: 'ПВС СССР',
    categoryLabel: 'Гос. знак',
    citation: 'Вручен вместе с Грамотой Президиума Верховного Совета СССР всем военнослужащим Ограниченного контингента советских войск, честно и до конца выполнившим интернациональный долг.',
    contextNote: 'Учреждён Указом от 28 декабря 1988 г. в преддверии завершения вывода частей 40-й армии из ДРА.',
    imageFile: assetUrl('./images/medals/internationalist.jpg'),
    modelFile: assetUrl('./models/medals/badge_internationalist.glb'),
    ribbonColors: ['#dc2626', '#fbbf24'],
    metalColor: '#fbbf24',
    displacementScale: 0.08,
    normalIntensity: 2.3
  },
  {
    id: 'anniversary',
    title: 'Юбилейные медали вывода войск',
    subtitle: 'В память 10, 20, 25, 30 и 35-летия',
    type: 'anniversary',
    year: '1999–2024',
    authority: 'РБ и ветераны',
    categoryLabel: 'Юбилейные',
    citation: 'Комплект памятных медалей Республики Беларусь и ветеранских организаций воинов-интернационалистов. Символ нерушимого десантного братства и памяти о погибших однополчанах.',
    contextNote: 'Вручены Алексею Козлову в память о службе в 103-й Витебской гвардейской дивизии ВДВ и ветеранской работе.',
    imageFile: assetUrl('./images/medals/anniversary.jpg'),
    modelFile: assetUrl('./models/medals/medal_anniversary.glb'),
    ribbonColors: ['#16a34a', '#dc2626', '#f59e0b'],
    metalColor: '#f59e0b',
    displacementScale: 0.08,
    normalIntensity: 2.3
  },
  {
    id: '70_years_vs',
    title: '«70 лет Вооружённых Сил СССР»',
    subtitle: 'Юбилейная государственная медаль (1918–1988)',
    type: 'anniversary',
    year: '1988',
    authority: 'ПВС СССР',
    categoryLabel: 'Юбилейная медаль',
    citation: 'Учреждена Указом Президиума Верховного Совета СССР от 28 января 1988 года к 70-й годовщине Советской Армии и Военно-Морского Флота. Награждались военнослужащие кадра и ветераны боевых действий.',
    contextNote: 'Носилась на мундире воинов-интернационалистов рядом с боевыми наградами за службу в ОКСВА.',
    imageFile: assetUrl('./images/medals/70_years_vs.jpg'),
    modelFile: assetUrl('./models/medals/medal_anniversary.glb'),
    ribbonColors: ['#dc2626', '#16a34a', '#0284c7', '#f59e0b'],
    metalColor: '#d4af37',
    displacementScale: 0.08,
    normalIntensity: 2.3
  },
  {
    id: 'memory_20',
    title: '«Наша честь и наша память»',
    subtitle: 'К 20-летию вывода советских войск (1989–2009)',
    type: 'anniversary',
    year: '2009',
    authority: 'РБ / БСВВА',
    categoryLabel: 'Памятная медаль',
    citation: 'Памятная медаль Белорусского союза ветеранов войны в Афганистане с изображением монумента «Сынам Отечества, которые погибли за его пределами» на Острове Мужества и Скорби в Минске.',
    contextNote: 'Вручена ветеранам-десантникам Республики Беларусь в честь 20-й годовщины вывода 40-й армии.',
    imageFile: assetUrl('./images/medals/memory_20.jpg'),
    modelFile: assetUrl('./models/medals/medal_anniversary.glb'),
    ribbonColors: ['#dc2626', '#16a34a', '#ffffff'],
    metalColor: '#eab308',
    displacementScale: 0.08,
    normalIntensity: 2.3
  },
  {
    id: 'vdv_80',
    title: '«Воздушно-десантные войска — 80 лет»',
    subtitle: 'Юбилейная медаль ВДВ (1930–2010)',
    type: 'airborne',
    year: '2010',
    authority: 'Союз десантников',
    categoryLabel: 'Юбилей ВДВ',
    citation: 'Памятная медаль к 80-летию образования Воздушно-десантных войск СССР и стран СНГ. На аверсе — раскрытый купол парашюта, два самолёта и юбилейная дата.',
    contextNote: 'Символ верности десантному братству «Крылатой гвардии» и традициям 103-й гв. ВДД.',
    imageFile: assetUrl('./images/medals/vdv_80.jpg'),
    modelFile: assetUrl('./models/medals/badge_paratrooper.glb'),
    ribbonColors: ['#0284c7', '#16a34a', '#f59e0b'],
    metalColor: '#cbd5e1',
    displacementScale: 0.08,
    normalIntensity: 2.3
  },
  {
    id: 'veteran_103',
    title: 'Знак «Ветеран 103 гв. ВДД»',
    subtitle: 'Памятный знак 103-й Витебской гвардейской дивизии ВДВ',
    type: 'guard',
    year: '1990–2010-е',
    authority: 'Ветераны 103 ВДД',
    categoryLabel: 'Ветеранский знак',
    citation: 'Ветеранский нагрудный знак прославленной 103-й гвардейской воздушно-десантной ордена Ленина Краснознамённой ордена Кутузова дивизии с изображением боевой машины десанта БМД, гвардейского знамени и парашюта.',
    contextNote: 'Алексей Козлов проходил срочную службу в 350-м гвардейском парашютно-десантном полку 103-й гв. ВДД.',
    imageFile: assetUrl('./images/medals/veteran_103.jpg'),
    modelFile: assetUrl('./models/medals/badge_gvardia.glb'),
    ribbonColors: ['#dc2626', '#fbbf24'],
    metalColor: '#f59e0b',
    displacementScale: 0.09,
    normalIntensity: 2.5
  }
];
