/* Paper Atelier — book cover art directions (review candidates, PA-*-COVER-REFINEMENT-01 series).
   Each design is an independent composition drawn as one SVG over the whole spread (back · spine · front, mm units),
   with text laid out by the existing cover engine (title fitting, spine, back cover, ISBN/barcode zone).
   All graphics are original vector drawings. No photo except the library-approved landscape (pa-photo-f11c67db34). */
(function(root){'use strict';
const PH='assets/library/illustration/pa-photo-f11c67db34-4c7a06ad.webp';
/* photo: non-destructive correction applied at render time (original file untouched); values kept mild (no HDR look) */
const PHOTO_FIX='brightness(1.04) contrast(1.07) saturate(1.12)';
const GROUP={'kc-a':'Abstract Literary','kc-b':'Bauhaus Geometry','kc-c':'Modern Color Block','ep-a':'Fine Art Photography','ep-b':'Editorial Photography','ep-c':'Panorama Landscape',
 'mf-a':'Bauhaus Geometry','mf-b':'Playful Illustration','mf-c':'Bold Typography','bt-a':'Swiss Typography','bt-b':'Conceptual Graphic','bt-c':'Bold Typography','em-a':'Swiss Typography','em-b':'Negative Space','em-c':'Contemporary Minimal',
 'at-r1':'Academic Geometry','at-r2':'Academic Geometry','at-s2':'Biblical Theology Series','at-s3':'Academic Geometry','mc-a':'Contemporary Christian','mc-b':'Contemporary Christian','mc-c':'Sacred Minimal',
 'sp-a':'Quiet Spirituality','sp-b':'Quiet Spirituality','sp-c':'Sacred Minimal','ph-a':'Premium Classic','ph-b':'Botanical Heritage','ph-c':'Premium Classic',
 'si-a':'Bible Educational Series','si-b':'Bible Educational Series','si-c':'Bible Educational Series','si-d':'Bible Educational Series'};
const REC=['kc-c','ep-b','mf-c','bt-c','em-c','at-r2','mc-b','sp-c','ph-b','si-b'];
/* growth room for long titles (fractions of the trim height), measured against each design's graphics and text lines */
const MINMM={"kc-a": 8, "kc-b": 8, "kc-c": 8, "ep-a": 8, "ep-c": 8, "mf-a": 9, "mf-b": 8, "mf-c": 12, "bt-a": 11, "bt-b": 9, "bt-c": 12, "em-a": 9, "em-b": 8, "em-c": 11, "at-r1": 8, "at-r2": 8, "at-s2": 8, "at-s3": 8, "mc-a": 8, "mc-b": 9, "mc-c": 8, "sp-a": 8, "sp-b": 8, "sp-c": 8, "ph-a": 8, "ph-b": 8, "ph-c": 10, "si-a": 11, "si-b": 10, "si-c": 10, "si-d": 10};
const GROW={'kc-a':{up:.06},'kc-b':{up:.05},'kc-c':{up:.05,down:.06},'ep-a':{up:.03},'ep-b':{down:.03},'ep-c':{up:.05},'mf-a':{up:.03},'mf-b':{up:.1},'mf-c':{down:.02},
 'bt-a':{up:.03,down:.06},'bt-b':{down:.01},'bt-c':{down:.04},'em-a':{up:.04},'em-b':{down:.03},'em-c':{down:.03},'at-r1':{up:.015},'at-r2':{up:.015},'at-s2':{up:.015},'at-s3':{up:.015},
 'mc-a':{up:.06},'mc-b':{up:.04},'mc-c':{up:.09},'sp-a':{up:.05},'sp-b':{up:.04},'sp-c':{up:.1,down:.03},'ph-a':{up:.01},'ph-b':{up:.03},'ph-c':{down:.03},
 'si-a':{up:.03},'si-b':{down:.03},'si-c':{up:.07},'si-d':{up:.07}};
/* Korean names shown next to the English style names */
const KO={'Abstract Literary':'추상 문학','Bauhaus Poetry':'바우하우스 시','Reflective Modern':'반영의 수평선','Fine Art Photography':'예술 사진','Contemporary Nature':'현대 자연','Immersive Landscape':'전면 풍경',
 'Bauhaus Modern':'바우하우스 모던','Contemporary Literary':'현대 문학','Editorial Pop':'에디토리얼 팝','Swiss Bold':'스위스 볼드','Question Mark':'물음표','Swiss Architectural':'스위스 건축','Negative Space Art':'여백 조형','Editorial Minimal':'에디토리얼 미니멀',
 'Light & Faith':'빛과 믿음','Everyday Gospel':'일상의 복음','Sacred Minimal':'거룩한 여백','Sacred Dawn':'거룩한 새벽','Contemplative Art':'관상 예술','Silent Poetry':'침묵의 시','Heritage Library':'헤리티지 서재','Botanical Luxury':'보태니컬 럭셔리','Modern Classic':'모던 클래식',
 'Modern Academic Series':'모던 학술 시리즈','Biblical Visual System':'성경 시각 체계','Swiss Educational':'스위스 교육','Colorful Canonical Series':'정경 컬러 시리즈'};
const GKO={'Abstract Literary':'추상 문학','Bauhaus Geometry':'바우하우스 기하','Modern Color Block':'모던 색면','Fine Art Photography':'예술 사진','Editorial Photography':'에디토리얼 사진','Panorama Landscape':'파노라마 풍경','Playful Illustration':'경쾌한 일러스트','Bold Typography':'대담한 타이포','Swiss Typography':'스위스 타이포','Conceptual Graphic':'개념 그래픽','Negative Space':'여백 조형','Contemporary Minimal':'현대 미니멀',
 'Academic Geometry':'학술 기하','Biblical Theology Series':'성경신학 시리즈','Contemporary Christian':'현대 기독교','Sacred Minimal':'거룩한 여백','Quiet Spirituality':'고요한 영성','Premium Classic':'프리미엄 클래식','Botanical Heritage':'보태니컬 헤리티지','Bible Educational Series':'성경개관 교육 시리즈'};
const ko=n=>{const m=/^([A-Z0-9]+) · (.+)$/.exec(n);if(!m)return n;return KO[m[2]]?n+' ('+KO[m[2]]+')':n};
const P=(o)=>Object.assign({style:'art',listed:true},o,{name:ko(o.name),group:GROUP[o.id],groupKo:GKO[GROUP[o.id]]||'',recommended:REC.includes(o.id),titleGrow:GROW[o.id]||{}},o.titleSpec?{titleSpec:{...o.titleSpec,minMm:MINMM[o.id]}}:{});
const designs=[
/* ---------- PUB-KC-01 『물 위의 정류장』 — Abstract literary ---------- */
P({id:'kc-a',collection:'korean-contemporary',variantOf:'kc-field',variant:'A',name:'A · Abstract Literary',art:'kcA',bg:'#F5F2E9',ink:'#191919',accent:'#F05228',spineBg:'#2854C5',spineInk:'#F5F2E9',
 titleSpec:{x:.1,y:.69,w:.8,h:.13,max:.095},titleOpt:{maxLines:3,lh:1.28},back:{top:.2,tagF:1.25,tagLh:1.45},mood:'물 위의 색면과 반영 · 명조'}),
P({id:'kc-b',collection:'korean-contemporary',variantOf:'kc-field',variant:'B',name:'B · Bauhaus Poetry',art:'kcB',bg:'#F5F2E9',ink:'#191919',accent:'#F05228',spineBg:'#191919',spineInk:'#F5F2E9',
 titleSpec:{x:.1,y:.1,w:.72,h:.2,max:.097},titleOpt:{maxLines:3,lh:1.22},back:{top:.12,tagF:1.2},mood:'원과 사분원 · 시적 분할'}),
P({id:'kc-c',collection:'korean-contemporary',variantOf:'kc-field',variant:'C',name:'C · Reflective Modern',art:'kcC',bg:'#193B87',ink:'#F5F2E9',accent:'#F05228',spineBg:'#193B87',spineInk:'#FFFFFF',spineWeight:600,spineScale:1.1,backInk:'#FFFFFF',
 titleSpec:{x:.1,y:.66,w:.8,h:.13,max:.095},titleOpt:{maxLines:3,lh:1.28},back:{top:.58,tagF:1.35,tagWeight:600,pubInk:'#FFFFFF'},mood:'수평선 · 해와 물의 반영'}),
/* ---------- PUB-EP-01 『바람이 머무는 자리』 — photography ---------- */
P({id:'ep-a',collection:'emotional-photography',variantOf:'ep-frame',variant:'A',name:'A · Fine Art Photography',art:'epA',bg:'#FAF7EE',ink:'#262420',accent:'#758B43',spineBg:'#FAF7EE',spineInk:'#262420',photo:PH,
 titleSpec:{x:.14,y:.6,w:.74,h:.14,max:.085},titleOpt:{maxLines:3,lh:1.3},back:{top:.14,tagF:1.2},mood:'도록형 여백 · 작은 사진'}),
P({id:'ep-b',collection:'emotional-photography',variantOf:'ep-frame',variant:'B',name:'B · Contemporary Nature',art:'epB',bg:'#FAF7EE',ink:'#FAF7EE',accent:'#D6AE55',spineBg:'#4F6A35',spineInk:'#FAF7EE',photo:PH,backInk:'#262420',
 titleSpec:{x:.66,y:.08,w:.27,h:.5,max:.1,vertical:false},titleOpt:{maxLines:6,lh:1.22},back:{top:.12,tagF:1.15},mood:'비대칭 사진 · 들판 색면'}),
P({id:'ep-c',collection:'emotional-photography',variantOf:'ep-frame',variant:'C',name:'C · Immersive Landscape',art:'epC',bg:'#6E7A52',ink:'#FFFFFF',accent:'#FFFFFF',spineBg:'transparent',spineInk:'#FFFFFF',photo:PH,backInk:'#FFFFFF',
 titleSpec:{x:.1,y:.1,w:.8,h:.17,max:.1},titleOpt:{maxLines:3,lh:1.25},back:{top:.1,tagF:1.25,pubInk:'#FFFFFF',tagCss:{textShadow:'0 0 3mm rgba(0,0,0,.25)'}},mood:'전개도 전체 풍경 · 사진 위 제목'}),
/* ---------- PUB-MF-01 『노란 잠수함의 여름』 ---------- */
P({id:'mf-a',collection:'modern-fiction',variantOf:'mf-shapes',variant:'A',name:'A · Bauhaus Modern',art:'mfA',bg:'#F2C94C',ink:'#1B1B1B',accent:'#D9452B',spineBg:'#1F4E8C',spineInk:'#F2C94C',
 titleSpec:{x:.09,y:.07,w:.62,h:.22,max:.11,maxMm:15},titleOpt:{maxLines:3,lh:1.12},back:{top:.14,tagF:1.2},mood:'관측창 · 리벳 · 반쪽 태양'}),
P({id:'mf-b',collection:'modern-fiction',variantOf:'mf-shapes',variant:'B',name:'B · Contemporary Literary',art:'mfB',bg:'#F6F1E4',ink:'#1B1B1B',accent:'#D9452B',spineBg:'#F2C94C',spineInk:'#1B1B1B',
 titleSpec:{x:.12,y:.62,w:.76,h:.13,max:.085},titleOpt:{maxLines:3,lh:1.3},back:{top:.14,tagF:1.2},mood:'작은 노란 잠수함 · 수평선'}),
P({id:'mf-c',collection:'modern-fiction',variantOf:'mf-shapes',variant:'C',name:'C · Editorial Pop',art:'mfC',bg:'#F2C94C',ink:'#1B1B1B',accent:'#D9452B',spineBg:'#1B1B1B',spineInk:'#F2C94C',
 titleSpec:{x:.08,y:.07,w:.84,h:.44,max:.19,maxMm:26},titleOpt:{maxLines:3,lh:1.04},back:{top:.14,tagF:1.25,pubInk:'#F2C94C'},mood:'초대형 제목 · 물결 · 기포'}),
/* ---------- PUB-BT-01 『질문하는 기술』 ---------- */
P({id:'bt-a',collection:'bold-typography',variantOf:'bt-giant',variant:'A',name:'A · Swiss Bold',art:'btA',bg:'#EF3028',ink:'#FFFFFF',accent:'#151515',spineBg:'#EF3028',spineInk:'#FFFFFF',spineFont:'sans',spineWeight:800,backInk:'#FFFFFF',
 titleSpec:{x:.08,y:.27,w:.84,h:.36,max:.17,maxMm:26},titleOpt:{maxLines:3,lh:1.06},back:{top:.12,tagF:1.6,tagLh:1.25,tagWeight:800,tagCss:{fontFamily:"'Noto Sans KR',sans-serif"},pubInk:'#FFFFFF'},mood:'모듈 그리드 · 일곱 칸'}),
P({id:'bt-b',collection:'bold-typography',variantOf:'bt-giant',variant:'B',name:'B · Question Mark',art:'btB',bg:'#EF3028',ink:'#151515',accent:'#FFFFFF',spineBg:'#151515',spineInk:'#FFFFFF',spineFont:'sans',spineWeight:800,backInk:'#FFFFFF',
 titleSpec:{x:.08,y:.62,w:.56,h:.24,max:.13,maxMm:19},titleOpt:{maxLines:3,lh:1.12},back:{top:.12,tagF:1.6,tagLh:1.25,tagWeight:800,tagCss:{fontFamily:"'Noto Sans KR',sans-serif"},pubInk:'#FFFFFF'},mood:'초대형 물음표 · 일곱 점'}),
P({id:'bt-c',collection:'bold-typography',variantOf:'bt-giant',variant:'C',name:'C · Editorial Pop',art:'btC',bg:'#FFD83D',ink:'#151515',accent:'#EF3028',spineBg:'#EF3028',spineInk:'#FFFFFF',spineFont:'sans',spineWeight:800,
 titleSpec:{x:.07,y:.06,w:.86,h:.46,max:.2,maxMm:30},titleOpt:{maxLines:3,lh:1.02},back:{top:.12,tagF:1.6,tagLh:1.25,tagWeight:800,tagCss:{fontFamily:"'Noto Sans KR',sans-serif"}},mood:'노랑·빨강 색면 · 확장 곡선'}),
/* ---------- PUB-EM-01 『여백의 문법』 (Swiss minimal brief) ---------- */
P({id:'em-a',collection:'editorial-minimal',variantOf:'em-grid',variant:'A',name:'A · Swiss Architectural',art:'emA',bg:'#FFFFFF',ink:'#141414',accent:'#1746C7',spineBg:'#1746C7',spineInk:'#FFFFFF',spineFont:'sans',spineWeight:700,
 titleSpec:{x:.08,y:.08,w:.6,h:.22,max:.12,maxMm:16},titleOpt:{maxLines:3,lh:1.12},back:{top:.12,tagF:1.45,tagLh:1.3,tagWeight:700,tagCss:{fontFamily:"'Noto Sans KR',sans-serif"}},mood:'모듈러 비례 · 열린 사각형'}),
P({id:'em-b',collection:'editorial-minimal',variantOf:'em-grid',variant:'B',name:'B · Negative Space Art',art:'emB',bg:'#0057FF',ink:'#141414',accent:'#FFFFFF',spineBg:'#0057FF',spineInk:'#FFFFFF',spineFont:'sans',spineWeight:700,backInk:'#FFFFFF',
 titleSpec:{x:.2,y:.34,w:.58,h:.16,max:.11,maxMm:15},titleOpt:{maxLines:3,lh:1.16},back:{top:.14,tagF:1.45,tagLh:1.3,tagWeight:700,tagCss:{fontFamily:"'Noto Sans KR',sans-serif"},pubInk:'#FFFFFF'},mood:'비움이 그래픽이 된다'}),
P({id:'em-c',collection:'editorial-minimal',variantOf:'em-grid',variant:'C',name:'C · Editorial Minimal',art:'emC',bg:'#FAF9F6',ink:'#141414',accent:'#0057FF',spineBg:'#FAF9F6',spineInk:'#141414',spineFont:'sans',spineWeight:700,
 titleSpec:{x:.07,y:.06,w:.86,h:.4,max:.2,maxMm:28},titleOpt:{maxLines:3,lh:1.06},back:{top:.12,tagF:1.45,tagLh:1.3,tagWeight:700,tagCss:{fontFamily:"'Noto Sans KR',sans-serif"}},mood:'대형 한글 · 숨은 그리드'}),
/* ---------- PUB-AT-01 『언약과 공동체』 — refinement + series system ---------- */
P({id:'at-r1',collection:'academic-theology',variantOf:'at-pattern',variant:'R1',name:'정밀 개선안',art:'atR',pattern:'diamond',bg:'#FBF8F2',ink:'#1C1C1C',accent:'#C8372D',field:'#1C1C1C',spineBg:'#1C1C1C',spineInk:'#FBF8F2',spineFont:'sans',spineWeight:700,spineScale:1.1,
 titleSpec:{x:.1,y:.545,w:.8,h:.2,max:.092,maxMm:14},titleOpt:{maxLines:3,lh:1.22},back:{top:.14,tagF:1.3,tagLh:1.4},mood:'원본 유지 · 위계 정리'}),
P({id:'at-r2',collection:'academic-theology',variantOf:'at-pattern',variant:'R2',name:'정밀 개선안 · 뒤표지 패턴',art:'atR',backPattern:true,pattern:'diamond',bg:'#FBF8F2',ink:'#1C1C1C',accent:'#C8372D',field:'#1C1C1C',spineBg:'#1C1C1C',spineInk:'#FBF8F2',spineFont:'sans',spineWeight:700,spineScale:1.1,
 titleSpec:{x:.1,y:.545,w:.8,h:.2,max:.092,maxMm:14},titleOpt:{maxLines:3,lh:1.22},back:{top:.24,tagF:1.3,tagLh:1.4},mood:'뒤표지 위쪽 띠에 패턴'}),
P({id:'at-s2',collection:'academic-theology',variantOf:'at-pattern',variant:'S2',name:'시리즈 예시 · 성경신학(셰브론)',art:'atR',pattern:'chevron',bg:'#F7F8FB',ink:'#14213D',accent:'#2454D6',field:'#14213D',spineBg:'#14213D',spineInk:'#F7F8FB',spineFont:'sans',spineWeight:700,spineScale:1.1,
 titleSpec:{x:.1,y:.545,w:.8,h:.2,max:.092,maxMm:14},titleOpt:{maxLines:3,lh:1.22},back:{top:.14,tagF:1.3,tagLh:1.4},mood:'주제별 패턴 · 블루'}),
P({id:'at-s3',collection:'academic-theology',variantOf:'at-pattern',variant:'S3',name:'시리즈 예시 · 기독교 윤리(계단 삼각)',art:'atR',pattern:'steps',bg:'#F8F7F1',ink:'#16302A',accent:'#0E8A6A',field:'#16302A',spineBg:'#16302A',spineInk:'#F8F7F1',spineFont:'sans',spineWeight:700,spineScale:1.1,
 titleSpec:{x:.1,y:.545,w:.8,h:.2,max:.092,maxMm:14},titleOpt:{maxLines:3,lh:1.22},back:{top:.14,tagF:1.3,tagLh:1.4},mood:'주제별 패턴 · 그린'}),
/* ---------- PUB-MC-01 『오늘을 사는 믿음』 ---------- */
P({id:'mc-a',collection:'modern-christian',variantOf:'mc-symbol',variant:'A',name:'A · Light & Faith',art:'mcA',emph:'믿음',bg:'#8CCDF5',ink:'#102C4C',accent:'#FFD447',spineBg:'#8CCDF5',spineInk:'#102C4C',spineFont:'sans',spineWeight:700,
 titleSpec:{x:.09,y:.62,w:.82,h:.17,max:.12,maxMm:17},titleOpt:{maxLines:3,lh:1.16},back:{top:.14,tagF:1.4,tagLh:1.35,tagWeight:700,tagCss:{fontFamily:"'Noto Sans KR',sans-serif"},pubInk:'#102C4C'},mood:'빛으로 형성되는 십자가'}),
P({id:'mc-b',collection:'modern-christian',variantOf:'mc-symbol',variant:'B',name:'B · Everyday Gospel',art:'mcB',emph:'믿음',bg:'#FFFFFF',ink:'#102C4C',accent:'#1677FF',spineBg:'#1677FF',spineInk:'#FFFFFF',spineFont:'sans',spineWeight:700,
 titleSpec:{x:.08,y:.08,w:.84,h:.18,max:.13,maxMm:18},titleOpt:{maxLines:3,lh:1.12},back:{top:.14,tagF:1.4,tagLh:1.35,tagWeight:700,tagCss:{fontFamily:"'Noto Sans KR',sans-serif"}},mood:'일곱 날의 띠 · 월요일 · 여백 십자'}),
P({id:'mc-c',collection:'modern-christian',variantOf:'mc-symbol',variant:'C',name:'C · Sacred Minimal',art:'mcC',emph:'믿음',bg:'#FCFBF7',ink:'#102C4C',accent:'#8CCDF5',spineBg:'#FCFBF7',spineInk:'#102C4C',
 titleSpec:{x:.1,y:.66,w:.62,h:.15,max:.09,maxMm:13},titleOpt:{maxLines:3,lh:1.3},back:{top:.14,tagF:1.3,tagLh:1.45,pubInk:'#102C4C'},mood:'네거티브 스페이스 십자가'}),
/* ---------- PUB-SP-01 『고요 속의 기도』 ---------- */
P({id:'sp-a',collection:'spiritual-contemplation',variantOf:'sp-light',variant:'A',name:'A · Sacred Dawn',art:'spA',emph:'기도',bg:'#91C8F0',ink:'#263C65',accent:'#EAB44C',spineBg:'#263C65',spineInk:'#FFFCF3',spineWeight:600,spineScale:1.08,
 titleSpec:{x:.12,y:.1,w:.76,h:.16,max:.1,maxMm:14},titleOpt:{maxLines:3,lh:1.3},back:{top:.12,tagF:1.3,tagLh:1.45},mood:'새벽 해 · 수면의 빛길'}),
P({id:'sp-b',collection:'spiritual-contemplation',variantOf:'sp-light',variant:'B',name:'B · Contemplative Art',art:'spB',emph:'기도',bg:'#FFFCF3',ink:'#263C65',accent:'#EAB44C',spineBg:'#C9C5ED',spineInk:'#263C65',spineWeight:600,spineScale:1.08,
 titleSpec:{x:.12,y:.64,w:.76,h:.14,max:.095,maxMm:13},titleOpt:{maxLines:3,lh:1.3},back:{top:.14,tagF:1.3,tagLh:1.45},mood:'반투명 색면 · 파문 · 아홉 빛'}),
P({id:'sp-c',collection:'spiritual-contemplation',variantOf:'sp-light',variant:'C',name:'C · Silent Poetry',art:'spC',emph:'기도',bg:'#FFFCF3',ink:'#263C65',accent:'#397BC5',spineBg:'#FFFCF3',spineInk:'#263C65',spineWeight:600,spineScale:1.08,
 titleSpec:{x:.12,y:.42,w:.76,h:.16,max:.105,maxMm:14},titleOpt:{maxLines:3,lh:1.3},back:{top:.16,tagF:1.3,tagLh:1.5},mood:'여백으로 형성되는 십자가 · 명조'}),
/* ---------- PUB-PH-01 『숲길의 노래』 — heritage botanical ---------- */
P({id:'ph-a',collection:'premium-hardcover',variantOf:'ph-cloth',variant:'A',name:'A · Heritage Library',art:'phA',bg:'#234D3B',ink:'#FFF4D8',accent:'#E5CB91',field:'#FFF4D8',fieldInk:'#17382B',spineBg:'#234D3B',spineInk:'#E5CB91',backInk:'#FFF4D8',
 titleSpec:{x:.22,y:.33,w:.56,h:.14,max:.11,maxMm:15},titleOpt:{maxLines:3,lh:1.25},back:{top:.16,tagF:1.3,tagLh:1.45,tagInk:'#E5CB91',pubInk:'#E5CB91'},mood:'녹색 천 · 아치 라벨 · 금색 가지'}),
P({id:'ph-b',collection:'premium-hardcover',variantOf:'ph-cloth',variant:'B',name:'B · Botanical Luxury',art:'phB',bg:'#125C40',ink:'#F0D79C',accent:'#E5CB91',spineBg:'#17382B',spineInk:'#E5CB91',backInk:'#FFF4D8',
 titleSpec:{x:.12,y:.66,w:.76,h:.12,max:.1,maxMm:14},titleOpt:{maxLines:3,lh:1.25},back:{top:.16,tagF:1.3,tagLh:1.45,tagInk:'#E5CB91',pubInk:'#E5CB91'},mood:'시냇가의 나무 · 금색 선화'}),
P({id:'ph-c',collection:'premium-hardcover',variantOf:'ph-cloth',variant:'C',name:'C · Modern Classic',art:'phC',bg:'#FFF4D8',ink:'#17382B',accent:'#386B48',spineBg:'#386B48',spineInk:'#FFF4D8',
 titleSpec:{x:.1,y:.1,w:.8,h:.28,max:.15,maxMm:20},titleOpt:{maxLines:3,lh:1.15},back:{top:.14,tagF:1.3,tagLh:1.45,pubInk:'#FFF4D8'},mood:'아이보리 · 대형 명조 · 나이테'}),
/* ---------- PUB-SI-01 『오경 — 처음 만나는 성경 1』 ---------- */
P({id:'si-a',collection:'series-identity',variantOf:'si-number',variant:'A',name:'A · Modern Academic Series',art:'siA',bg:'#FFFFFF',ink:'#141414',accent:'#009C89',spineBg:'#009C89',spineInk:'#FFFFFF',spineFont:'sans',spineWeight:700,
 titleSpec:{x:.2,y:.4,w:.74,h:.22,max:.2,maxMm:26},titleOpt:{maxLines:3,lh:1.08},back:{top:.14,tagF:1.3,tagLh:1.4,tagWeight:700,tagCss:{fontFamily:"'Noto Sans KR',sans-serif"}},mood:'제목 우선 · 작은 번호'}),
P({id:'si-b',collection:'series-identity',variantOf:'si-number',variant:'B',name:'B · Biblical Visual System',art:'siB',bg:'#FFFFFF',ink:'#141414',accent:'#009C89',spineBg:'#141414',spineInk:'#FFFFFF',spineFont:'sans',spineWeight:700,
 titleSpec:{x:.06,y:.66,w:.86,h:.18,max:.17,maxMm:22},titleOpt:{maxLines:3,lh:1.1},back:{top:.14,tagF:1.3,tagLh:1.4,tagWeight:700,tagCss:{fontFamily:"'Noto Sans KR',sans-serif"}},mood:'오경 다섯 권의 조형'}),
P({id:'si-c',collection:'series-identity',variantOf:'si-number',variant:'C',name:'C · Swiss Educational',art:'siC',bg:'#F4F5F2',ink:'#141414',accent:'#2454D6',spineBg:'#2454D6',spineInk:'#FFFFFF',spineFont:'sans',spineWeight:700,
 titleSpec:{x:.1667,y:.46,w:.78,h:.18,max:.17,maxMm:22},titleOpt:{maxLines:3,lh:1.08},back:{top:.14,tagF:1.3,tagLh:1.4,tagWeight:700,tagCss:{fontFamily:"'Noto Sans KR',sans-serif"}},mood:'모듈러 그리드 · 정보 구조'}),
P({id:'si-d',collection:'series-identity',variantOf:'si-number',variant:'D',name:'D · Colorful Canonical Series',art:'siD',bg:'#009C89',ink:'#FFFFFF',accent:'#FFFFFF',spineBg:'#009C89',spineInk:'#FFFFFF',spineFont:'sans',spineWeight:700,backInk:'#FFFFFF',
 titleSpec:{x:.1,y:.63,w:.8,h:.16,max:.17,maxMm:22},titleOpt:{maxLines:3,lh:1.1},back:{top:.14,tagF:1.35,tagLh:1.4,tagWeight:700,tagCss:{fontFamily:"'Noto Sans KR',sans-serif"},pubInk:'#FFFFFF'},mood:'권별 색과 상징 · 책장 정체성'})
];
/* ---------------- helpers ---------------- */
const f2=n=>+(+n).toFixed(2);
let ART_SEQ=0;
function svgLayer(c,body){const {g,box,add}=c;if(c.d.hideArt)return null;{const u='-a'+(++ART_SEQ);body=body.replace(/\bid="([^"]+)"/g,(m,id)=>'id="'+id+u+'"').replace(/url\(#([^)]+)\)/g,(m,id)=>'url(#'+id+u+')')}const rc=c.d.recolor||{};for(const k of Object.keys(rc))if(/^#[0-9a-f]{6}$/i.test(k)&&/^#[0-9a-f]{6}$/i.test(rc[k]))body=body.split(k).join(rc[k]).split(k.toLowerCase()).join(rc[k]);const b=box(0,0,g.width,g.height,{pointerEvents:'none'},'bc-el bc-art');
 b.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.width} ${g.height}" width="100%" height="100%" preserveAspectRatio="none" style="display:block">${body}</svg>`;add(b);return b}
/* title with an emphasised word (e.g. '믿음', '기도'): same box and size as the fitted title */
function richTitle(c,css={},emph,emphCss={}){const {F,T,sp,ft,box,mm,serif}=c;if(c.d.titleFont==='serif')css={...css,fontFamily:serif};else if(c.d.titleFont==='sans')css={...css,fontFamily:c.sans};const b=box(F+sp.X,T+sp.Y,sp.Wm,sp.Hm,{fontFamily:serif,fontSize:mm(ft.size),lineHeight:(c.d.titleOpt&&c.d.titleOpt.lh)||1.3,fontWeight:600,wordBreak:'keep-all',whiteSpace:'pre-line',display:'flex',flexDirection:'column',justifyContent:'center',...css},'bc-el bc-title');
 const D=b.ownerDocument;for(const line of String(ft.text).split('\n')){const L=D.createElement('div');if(emph&&line.includes(emph)){const [a,...r]=line.split(emph);L.append(a);const s=D.createElement('span');s.textContent=emph;Object.assign(s.style,emphCss);L.append(s,r.join(emph))}else L.textContent=line;b.append(L)}
 c.add(b);return b}
const label=(c,x,y,w,text,css={})=>text?c.add(c.box(x,y,w,6,{fontFamily:c.sans,fontSize:c.mm(2.7),letterSpacing:'.2em',...css},'bc-el bc-label',text)):null;
const ring=(cx,cy,r,col,sw)=>`<circle cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(r)}" fill="none" stroke="${col}" stroke-width="${sw}"/>`;
const circ=(cx,cy,r,col,op=1)=>`<circle cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(r)}" fill="${col}"${op<1?` fill-opacity="${op}"`:''}/>`;
const rect=(x,y,w,h,col,op=1,extra='')=>`<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" fill="${col}"${op<1?` fill-opacity="${op}"`:''} ${extra}/>`;
const line=(x1,y1,x2,y2,col,sw,extra='')=>`<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="${col}" stroke-width="${sw}" ${extra}/>`;
/* botanical sprig: a curved stem with paired leaves, drawn as gold line art */
function sprig(x,y,len,ang,col,sw,leaves=7,leafL=6,seed=1){let s='';const a=ang*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a),nx=-dy,ny=dx;const bend=len*.12;
 const ptAt=t=>[x+dx*len*t+nx*bend*Math.sin(Math.PI*t),y+dy*len*t+ny*bend*Math.sin(Math.PI*t)];
 const [ex,ey]=ptAt(1),[mx,my]=ptAt(.5);s+=`<path d="M${f2(x)} ${f2(y)} Q${f2(mx+nx*bend)} ${f2(my+ny*bend)} ${f2(ex)} ${f2(ey)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`;
 for(let i=1;i<=leaves;i++){const t=i/(leaves+1),[px,py]=ptAt(t),L=leafL*(1-.45*t);for(const side of [1,-1]){const la=a+side*(0.9-.25*t)+(seed*.07*side);const lx=px+Math.cos(la)*L,ly=py+Math.sin(la)*L;const cx1=px+Math.cos(la-side*.45)*L*.55,cy1=py+Math.sin(la-side*.45)*L*.55,cx2=px+Math.cos(la+side*.45)*L*.55,cy2=py+Math.sin(la+side*.45)*L*.55;
  s+=`<path d="M${f2(px)} ${f2(py)} Q${f2(cx1)} ${f2(cy1)} ${f2(lx)} ${f2(ly)} Q${f2(cx2)} ${f2(cy2)} ${f2(px)} ${f2(py)}Z" fill="none" stroke="${col}" stroke-width="${sw*.8}"/>`;
  s+=`<line x1="${f2(px)}" y1="${f2(py)}" x2="${f2(px+(lx-px)*.8)}" y2="${f2(py+(ly-py)*.8)}" stroke="${col}" stroke-width="${sw*.45}"/>`}}
 s+=`<path d="M${f2(ex)} ${f2(ey)} q${f2(dx*leafL*.7)} ${f2(dy*leafL*.7)} ${f2(dx*leafL*.2+nx*1)} ${f2(dy*leafL*.2+ny*1)}" fill="none" stroke="${col}" stroke-width="${sw*.8}"/>`;return s}
/* geometric pattern tiles for the academic series (theme-selectable) */
function pattern(kind,x,y,w,h,c1,c2,c3,cell){let s=`<clipPath id="pc${kind}${f2(x)}"><rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}"/></clipPath><g clip-path="url(#pc${kind}${f2(x)})">`+rect(x,y,w,h,c3);
 const nx=Math.ceil(w/cell)+1,ny=Math.ceil(h/cell)+1;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const X=x+i*cell,Y=y+j*cell,m=cell/2;
  if(kind==='diamond'){const col=(i+j)%2?c1:c2;s+=`<path d="M${f2(X+m)} ${f2(Y)} L${f2(X+cell)} ${f2(Y+m)} L${f2(X+m)} ${f2(Y+cell)} L${f2(X)} ${f2(Y+m)}Z" fill="${col}"/>`}
  else if(kind==='chevron'){const col=j%2?c1:c2;s+=`<path d="M${f2(X)} ${f2(Y+m)} L${f2(X+m)} ${f2(Y)} L${f2(X+cell)} ${f2(Y+m)} L${f2(X+cell)} ${f2(Y+cell)} L${f2(X+m)} ${f2(Y+m)} L${f2(X)} ${f2(Y+cell)}Z" fill="${col}"/>`}
  else if(kind==='steps'){const col=(i+j)%3===0?c1:(i+j)%3===1?c2:c3;s+=`<path d="M${f2(X)} ${f2(Y+cell)} L${f2(X+cell)} ${f2(Y)} L${f2(X+cell)} ${f2(Y+cell)}Z" fill="${col}"/>`}}
 return s+'</g>'}
/* simple question mark built from arcs, stem and a dot (x,y = top-left of its box, s = box height) */
function qmark(x,y,s,col,sw){const r=s*.24,cx=x+r+sw/2,cy=y+r+sw/2;return `<path d="M${f2(cx-r)} ${f2(cy)} A${f2(r)} ${f2(r)} 0 1 1 ${f2(cx+r*.55)} ${f2(cy+r*.85)} Q${f2(cx)} ${f2(cy+r*1.15)} ${f2(cx)} ${f2(cy+r*1.75)} L${f2(cx)} ${f2(y+s*.72)}" fill="none" stroke="${col}" stroke-width="${f2(sw)}" stroke-linecap="butt"/>`+circ(cx,y+s*.9,sw*.62,col)}
/* ---------------- art directions ---------------- */
const ART={
kcA(c){const {F,B,T,W,H,g,d}=c,bl=g.bleed,wl=T+H*.5;let s='';
 // cobalt field from the back panel across the spine to the front, cut by a waterline; below it the deep-blue reflection, offset
 s+=rect(B+W*.92,0,(F+W*.82)-(B+W*.92),wl,'#2854C5');s+=rect(F+W*.82,0,W*.18+bl,wl-H*.06,'#2854C5');
 s+=rect(B+W*.95,wl+H*.012,(F+W*.74)-(B+W*.95),H*.11,'#193B87');
 // vermilion sun on the waterline and its broken reflection
 const cx=F+W*.3,r=W*.13;s+=`<clipPath id="kcAup"><rect x="0" y="0" width="${g.width}" height="${f2(wl)}"/></clipPath>`+`<g clip-path="url(#kcAup)">${circ(cx,wl,r,'#F05228')}</g>`;
 [[.02,1],[.05,.78],[.075,.56],[.096,.36]].forEach(([dy,k],i)=>{s+=rect(cx-r*k,wl+H*dy,2*r*k,H*.011,'#F05228',1-i*.12)});
 svgLayer(c,s);richTitle(c,{fontWeight:600,letterSpacing:'-.01em',textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',color:'#191919'});
 label(c,F+W*.1,T+H*.845,W*.4,c.sub,{color:'#191919',letterSpacing:'.32em'});c.add(c.authEl(F+W*.1,T+H*.89,W*.5,{color:'#191919',fontWeight:600}),c.pubEl(F+W*.55,T+H*.9,W*.35,{textAlign:'right',color:'#2854C5'}))},
kcB(c){const {F,B,T,W,H,g}=c,bl=g.bleed;let s='';
 const R=W*.6;s+=`<path d="M${f2(F-0.01)} ${f2(T+H+bl)} L${f2(F)} ${f2(T+H-R)} A${f2(R)} ${f2(R)} 0 0 1 ${f2(F+R)} ${f2(T+H+bl)}Z" fill="#2854C5"/>`;
 s+=circ(F+W*.62,T+H*.5,W*.17,'#F05228');s+=rect(F+W*.86,T+H*.08,W*.012,H*.62,'#191919');s+=rect(F+W*.52,T+H*.7,W*.48+bl,H*.006,'#191919');
 s+=circ(B+W*.82,T+H*.08,W*.04,'#F05228');
 svgLayer(c,s);richTitle(c,{fontWeight:700,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.02em'});
 label(c,F+W*.1,T+H*.31,W*.5,c.sub,{color:'#191919',letterSpacing:'.28em',fontSize:c.mm(3.3),fontWeight:600});c.add(c.authEl(F+W*.6,T+H*.79,W*.34,{color:'#191919',fontWeight:700,fontSize:c.mm(Math.min(4.4,W*.033))}),c.pubEl(F+W*.6,T+H*.86,W*.34,{color:'#C9391A',fontWeight:600}))},
kcC(c){const {F,B,T,W,H,g}=c,bl=g.bleed,hz=T+H*.48;let s='';
 s+=rect(0,0,g.width,hz,'#2854C5');s+=rect(0,hz,g.width,g.height-hz,'#193B87');s+=line(0,hz,g.width,hz,'#F5F2E9',.35);
 const cx=F+W*.8,r=W*.09;s+=`<clipPath id="kcCsky"><rect x="0" y="0" width="${g.width}" height="${f2(hz)}"/></clipPath><g clip-path="url(#kcCsky)">${circ(cx,hz-r*.2,r,'#F05228')}</g>`;
 for(let i=0;i<5;i++){const k=1-i*.16,y=hz+H*.022+i*H*.022;s+=rect(cx-r*k,y,2*r*k,H*.008,'#F05228',.95-i*.1)}
 s+=line(B+W*.12,hz-H*.12,B+W*.88,hz-H*.12,'#F5F2E9',.25,'stroke-opacity=".5"');
 svgLayer(c,s);richTitle(c,{fontWeight:600,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',color:'#F5F2E9'});
 label(c,F+W*.1,T+H*.1,W*.5,c.sub,{color:'#F5F2E9',letterSpacing:'.32em'});c.add(c.authEl(F+W*.1,T+H*.88,W*.5,{color:'#F5F2E9',fontWeight:600}),c.pubEl(F+W*.55,T+H*.885,W*.35,{textAlign:'right',color:'#F5F2E9'}))},
epA(c){const {F,B,T,W,H,g,d,box,add,mm,sans}=c;
 add(box(F+W*.14,T+H*.11,W*.62,H*.4,{backgroundImage:`url("${d.photo}")`,backgroundSize:'cover',backgroundPosition:'38% 55%',filter:PHOTO_FIX},'bc-el bc-photo'));
 add(box(B+W*.12,T+H*.62,W*.3,H*.2,{backgroundImage:`url("${d.photo}")`,backgroundSize:'260%',backgroundPosition:'92% 40%',filter:PHOTO_FIX},'bc-el bc-photo'));
 label(c,F+W*.14,T+H*.53,W*.62,'PLATE 1 · 강과 들판',{color:'#3f3b33',fontSize:mm(2.7),letterSpacing:'.14em',fontWeight:600});
 richTitle(c,{fontWeight:500,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'.01em',color:'#262420'});
 add(c.subEl(F+W*.14,T+H*.75,W*.72,H*.06,{color:'#3a372f',fontSize:mm(Math.min(3.7,W*.028))}),c.authEl(F+W*.14,T+H*.86,W*.5,{color:'#262420',fontWeight:600}),c.pubEl(F+W*.14,T+H*.91,W*.5,{color:'#55682C',fontWeight:600}))},
epB(c){const {F,B,T,W,H,g,d,box,add,mm}=c,bl=g.bleed;
 add(box(F,0,W*.6,g.height,{backgroundImage:`url("${d.photo}")`,backgroundSize:'cover',backgroundPosition:'30% 60%',filter:PHOTO_FIX},'bc-el bc-photo'));
 add(box(F+W*.6,0,W*.4+bl,g.height,{background:'#4F6A35'},'bc-el'));add(box(F+W*.6,T+H*.62,W*.4+bl,H*.006,{background:'#D6AE55'},'bc-el'));
 add(box(B+W*.12,T+H*.66,W*.76,H*.14,{backgroundImage:`url("${d.photo}")`,backgroundSize:'cover',backgroundPosition:'70% 45%',filter:PHOTO_FIX},'bc-el bc-photo'));
 richTitle(c,{fontWeight:600,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',color:'#FAF7EE'});
 add(c.subEl(F+W*.65,T+H*.65,W*.31,H*.16,{color:'#FAF7EE',fontSize:mm(Math.min(3.6,W*.027)),lineHeight:1.45}),c.authEl(F+W*.65,T+H*.85,W*.31,{color:'#FAF7EE',fontWeight:700,fontSize:mm(Math.min(4.2,W*.032))}),c.pubEl(F+W*.65,T+H*.91,W*.31,{color:'#E6C474',fontWeight:600,fontSize:mm(Math.min(3.4,W*.026))}))},
epC(c){const {F,B,T,W,H,g,d,box,add,mm}=c;
 add(box(0,0,g.width,g.height,{backgroundImage:`url("${d.photo}")`,backgroundSize:'cover',backgroundPosition:'50% 62%',filter:PHOTO_FIX},'bc-el bc-photo bc-photo-spread'));
 add(box(0,0,g.width,g.height*.42,{background:'linear-gradient(180deg,rgba(18,30,22,.58),rgba(18,30,22,.25) 60%,rgba(18,30,22,0))'},'bc-el'));
 add(box(0,g.height*.72,g.width,g.height*.28,{background:'linear-gradient(0deg,rgba(18,26,14,.62),rgba(18,26,14,0))'},'bc-el'));
 richTitle(c,{fontWeight:500,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',color:'#FFFFFF',textShadow:'0 .3mm 2.5mm rgba(0,0,0,.35)'});
 add(c.subEl(F+W*.1,T+H*.29,W*.8,H*.06,{color:'#FFFFFF',fontSize:mm(Math.min(3.5,W*.026)),fontWeight:600,textShadow:'0 .2mm 1.5mm rgba(0,0,0,.4)'}),c.authEl(F+W*.1,T+H*.89,W*.5,{color:'#FFFFFF',fontWeight:700}),c.pubEl(F+W*.55,T+H*.895,W*.35,{textAlign:'right',color:'#FFFFFF'}))},
mfA(c){const {F,B,T,W,H,g}=c,bl=g.bleed;let s='';
 const cx=F+W*.56,cy=T+H*.58,R=W*.36;s+=circ(cx,cy,R,'#1F4E8C')+circ(cx,cy,R*.74,'#7FB3D9');
 for(let i=0;i<10;i++){const a=i/10*Math.PI*2;s+=circ(cx+Math.cos(a)*R*.87,cy+Math.sin(a)*R*.87,R*.035,'#F2C94C')}
 for(let i=0;i<4;i++){const y=cy+R*(.1+i*.14);s+=`<path d="M${f2(cx-R*.7)} ${f2(y)} q${f2(R*.17)} ${f2(-R*.07)} ${f2(R*.35)} 0 t${f2(R*.35)} 0 t${f2(R*.35)} 0 t${f2(R*.35)} 0" fill="none" stroke="#1F4E8C" stroke-width=".5" stroke-opacity="${.9-i*.15}"/>`}
 s+=`<rect x="${f2(cx-R*.34)}" y="${f2(cy-R*.22)}" width="${f2(R*.56)}" height="${f2(R*.2)}" rx="${f2(R*.1)}" fill="#F2C94C"/>`+rect(cx-R*.08,cy-R*.34,R*.12,R*.13,'#F2C94C')+line(cx-R*.02,cy-R*.34,cx-R*.02,cy-R*.46,'#F2C94C',.7)+line(cx-R*.02,cy-R*.46,cx+R*.06,cy-R*.46,'#F2C94C',.7)+circ(cx-R*.18,cy-R*.12,R*.035,'#1F4E8C')+circ(cx-R*.04,cy-R*.12,R*.035,'#1F4E8C')+circ(cx+R*.1,cy-R*.12,R*.035,'#1F4E8C');
 s+=`<path d="M${f2(F+W*.78)} ${f2(-bl)} A${f2(W*.22+bl)} ${f2(W*.22+bl)} 0 0 0 ${f2(F+W+bl)} ${f2(W*.22)}L${f2(F+W+bl)} ${f2(-bl)}Z" fill="#D9452B"/>`;
 s+=rect(B,T+H*.74,W*1+c.g.spine+W*.3,H*.012,'#1F4E8C')+circ(B+W*.78,T+H*.6,W*.08,'#D9452B');
 svgLayer(c,s);richTitle(c,{fontFamily:c.sans,fontWeight:900,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.035em'});
 label(c,F+W*.09,T+H*.31,W*.4,c.sub,{color:'#1B1B1B',letterSpacing:'.3em'});c.add(c.authEl(F+W*.09,T+H*.88,W*.4,{color:'#1B1B1B',fontWeight:700}),c.pubEl(F+W*.55,T+H*.88,W*.36,{textAlign:'right',color:'#1B1B1B'}))},
mfB(c){const {F,B,T,W,H,g}=c;let s='';const hz=T+H*.45;
 s+=rect(0,hz,g.width,g.height-hz,'#E4EEF4');s+=line(0,hz,g.width,hz,'#1F4E8C',.4);
 const x=F+W*.36,y=hz-W*.02,L=W*.3,h=L*.3;s+=`<rect x="${f2(x)}" y="${f2(y)}" width="${f2(L)}" height="${f2(h)}" rx="${f2(h/2)}" fill="#F2C94C"/>`+rect(x+L*.42,y-h*.5,L*.18,h*.55,'#F2C94C')+line(x+L*.51,y-h*.5,x+L*.51,y-h*1.15,'#1B1B1B',.45)+line(x+L*.51,y-h*1.15,x+L*.62,y-h*1.15,'#1B1B1B',.45)+circ(x+L*.25,y+h*.5,h*.14,'#1F4E8C')+circ(x+L*.5,y+h*.5,h*.14,'#1F4E8C')+circ(x+L*.75,y+h*.5,h*.14,'#1F4E8C');
 for(let i=0;i<5;i++)s+=ring(x+L*(1.05+i*.05),y-h*(.4+i*.55),h*(.1+i*.03),'#1F4E8C',.3);
 s+=circ(F+W*.8,T+H*.13,W*.05,'#D9452B');s+=line(B+W*.12,hz,B+W*.4,hz,'#D9452B',.8);
 svgLayer(c,s);richTitle(c,{fontWeight:600,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start'});
 label(c,F+W*.12,T+H*.77,W*.5,c.sub,{color:'#1B1B1B',letterSpacing:'.3em'});c.add(c.authEl(F+W*.12,T+H*.88,W*.4,{color:'#1B1B1B',fontWeight:600}),c.pubEl(F+W*.55,T+H*.885,W*.33,{textAlign:'right',color:'#1F4E8C'}))},
mfC(c){const {F,B,T,W,H,g}=c,bl=g.bleed;let s='';const wy=T+H*.7;
 s+=`<path d="M0 ${f2(wy)} ${Array.from({length:Math.ceil(g.width/12)+1},(_,i)=>`Q${f2(i*12+6)} ${f2(wy-3)} ${f2(i*12+12)} ${f2(wy)}`).join(' ')} L${g.width} ${g.height} L0 ${g.height}Z" fill="#1F4E8C"/>`;
 [[.86,.76,2.4],[.9,.66,1.6],[.83,.58,1],[.93,.56,1.3],[.88,.5,.7]].forEach(([x,y,r])=>{s+=ring(F+W*x,T+H*y,r,'#1F4E8C',.45)});
 [[.15,.8,3],[.3,.86,1.8],[.45,.79,1.2],[.6,.9,2.2]].forEach(([x,y,r])=>{s+=ring(F+W*x,T+H*y,r,'#F2C94C',.5)});
 s+=circ(F+W*.82,T+H*.6,W*.05,'#D9452B');
 svgLayer(c,s);richTitle(c,{fontFamily:c.sans,fontWeight:900,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.045em'},'여름',{color:'#D9452B'});
 label(c,F+W*.08,T+H*.54,W*.5,c.sub,{color:'#1B1B1B',letterSpacing:'.3em'});c.add(c.authEl(F+W*.08,T+H*.875,W*.44,{color:'#FFD95A',fontWeight:800,fontSize:c.mm(Math.min(4.4,W*.033))}),c.pubEl(F+W*.55,T+H*.88,W*.37,{textAlign:'right',color:'#FFD95A',fontWeight:700}))},
btA(c){const {F,B,T,W,H,g}=c;let s='';for(let i=1;i<4;i++)s+=line(F+W*i/4,T+H*.04,F+W*i/4,T+H*.96,'#FFFFFF',.2,'stroke-opacity=".14"');for(let j=1;j<6;j++)s+=line(F+W*.04,T+H*j/6,F+W*.96,T+H*j/6,'#FFFFFF',.2,'stroke-opacity=".14"');
 for(let i=0;i<7;i++)s+=rect(F+W*.08+i*W*.07,T+H*.72,W*.05,W*.05,i===0?'#FFFFFF':'#151515');
 s+=line(B+W*.12,T+H*.09,B+W*.88,T+H*.09,'#FFFFFF',.6);
 svgLayer(c,s);richTitle(c,{fontFamily:c.sans,fontWeight:900,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.04em',color:'#FFFFFF'});
 label(c,F+W*.08,T+H*.2,W*.6,'7 QUESTIONS',{color:'#151515',fontWeight:700,letterSpacing:'.24em'});c.add(c.subEl(F+W*.08,T+H*.79,W*.6,H*.06,{fontFamily:c.sans,color:'#FFFFFF',fontWeight:500}),c.authEl(F+W*.08,T+H*.89,W*.4,{color:'#151515',fontWeight:800}),c.pubEl(F+W*.55,T+H*.89,W*.37,{textAlign:'right',color:'#FFFFFF'}))},
btB(c){const {F,B,T,W,H,g}=c;let s='';const qh=H*.78;s+=qmark(F+W*.3,T+H*.02,qh,'#FFFFFF',W*.11);
 const pts=[[.12,.2],[.2,.12],[.32,.09],[.6,.06],[.5,.16],[.4,.24],[.25,.3]];pts.forEach(([x,y],i)=>{s+=circ(F+W*x,T+H*y,i===3?2.2:1.3,'#151515')});
 s+=`<path d="M${f2(F+W*.12)} ${f2(T+H*.2)} C${f2(F+W*.18)} ${f2(T+H*.08)} ${f2(F+W*.5)} ${f2(T+H*.02)} ${f2(F+W*.6)} ${f2(T+H*.06)}" fill="none" stroke="#151515" stroke-width=".3"/>`;
 s+=qmark(B+W*.72,T+H*.66,H*.24,'#FFFFFF',W*.035);
 svgLayer(c,s);richTitle(c,{fontFamily:c.sans,fontWeight:900,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-end',letterSpacing:'-.03em',color:'#151515'});
 c.add(c.subEl(F+W*.08,T+H*.55,W*.5,H*.06,{fontFamily:c.sans,color:'#FFFFFF',fontWeight:600,fontSize:c.mm(Math.min(3,W*.022))}),c.authEl(F+W*.08,T+H*.88,W*.4,{color:'#151515',fontWeight:800}),c.pubEl(F+W*.55,T+H*.885,W*.37,{textAlign:'right',color:'#FFFFFF'}))},
btC(c){const {F,B,T,W,H,g}=c,bl=g.bleed;let s='';const sy=T+H*.58;s+=rect(0,sy,g.width,g.height-sy,'#EF3028');
 let p=`M${f2(F+W*.08)} ${f2(T+H*.92)}`;for(let i=0;i<7;i++){const x=F+W*(.08+i*.13),y=T+H*(.9-i*i*.005);s+=circ(x,y,1+i*.35,'#FFD83D')}
 s+=`<path d="M${f2(F+W*.08)} ${f2(T+H*.9)} C${f2(F+W*.4)} ${f2(T+H*.9)} ${f2(F+W*.7)} ${f2(T+H*.84)} ${f2(F+W*.95)} ${f2(T+H*.66)}" fill="none" stroke="#FFD83D" stroke-width=".4"/>`;
 svgLayer(c,s);richTitle(c,{fontFamily:c.sans,fontWeight:900,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.05em',color:'#151515'},'질문',{color:'#EF3028'});
 c.add(c.subEl(F+W*.08,T+H*.62,W*.84,H*.08,{fontFamily:c.sans,color:'#FFFFFF',fontWeight:700,fontSize:c.mm(Math.min(4,W*.03))}),c.authEl(F+W*.08,T+H*.72,W*.5,{color:'#FFFFFF',fontWeight:800}),c.pubEl(F+W*.08,T+H*.77,W*.5,{color:'#FFD83D'}))},
emA(c){const {F,B,T,W,H,g}=c,bl=g.bleed;let s='';const u=W/6;
 s+=rect(F+u*3,T+H*.55,u*3+bl,H*.45+bl,'#1746C7');s+=`<path d="M${f2(F+u*1)} ${f2(T+H*.4)} h${f2(u*3)} v${f2(H*.3)} h${f2(-u*3)}" fill="none" stroke="#141414" stroke-width="1.1"/>`;
 s+=rect(F+u*3,T+H*.55,u,H*.15,'#FFFFFF');s+=rect(B+W*.12,T+H*.66,W*.18,W*.18,'#1746C7');
 svgLayer(c,s);richTitle(c,{fontFamily:c.sans,fontWeight:800,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.03em'});
 c.add(c.subEl(F+W*.08,T+H*.31,W*.6,H*.06,{fontFamily:c.sans,color:'#555',fontSize:c.mm(Math.min(3,W*.022))}));
 const I=c.I;if(I.series)label(c,F+u*3+3,T+H*.75,u*2.5,I.series+(I.volume?' · '+String(I.volume).padStart(2,'0'):''),{color:'#FFFFFF',fontWeight:700,letterSpacing:'.12em'});
 c.add(c.authEl(F+W*.08,T+H*.88,u*2.6,{color:'#141414',fontWeight:700}),c.pubEl(F+u*3+3,T+H*.9,u*2.6,{color:'#FFFFFF'}))},
emB(c){const {F,B,T,W,H,g}=c,bl=g.bleed;let s='';
 s+=`<path d="M${f2(F+W*.14)} ${f2(T+H*.3)} H${f2(F+W*.86)} V${f2(T+H*.62)} H${f2(F+W*.42)} V${f2(T+H*.54)} H${f2(F+W*.78)} V${f2(T+H*.38)} H${f2(F+W*.14)}Z" fill="#FFFFFF"/>`;
 s+=rect(F+W*.14,T+H*.3,W*.64,H*.32,'#FFFFFF');s+=rect(F+W*.42,T+H*.54,W*.36,H*.08,'#0057FF');
 s+=rect(B+W*.12,T+H*.62,W*.76,H*.22,'#FFFFFF')+rect(B+W*.12+W*.2,T+H*.62+H*.06,W*.56,H*.1,'#0057FF');
 svgLayer(c,s);richTitle(c,{fontFamily:c.sans,fontWeight:800,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.02em',color:'#141414'});
 c.add(c.subEl(F+W*.2,T+H*.66,W*.66,H*.06,{fontFamily:c.sans,color:'#FFFFFF',fontSize:c.mm(Math.min(3,W*.022))}),c.authEl(F+W*.14,T+H*.88,W*.4,{color:'#FFFFFF',fontWeight:700}),c.pubEl(F+W*.55,T+H*.885,W*.31,{textAlign:'right',color:'#FFFFFF'}))},
emC(c){const {F,B,T,W,H,g}=c;let s='';s+=rect(F+W*.07,T+H*.78,W*.28,H*.1,'#0057FF')+line(F+W*.07,T+H*.5,F+W*.93,T+H*.5,'#141414',.35);
 s+=rect(B+W*.12,T+H*.74,W*.08,W*.08,'#0057FF');
 svgLayer(c,s);richTitle(c,{fontFamily:c.sans,fontWeight:800,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.05em'});
 c.add(c.subEl(F+W*.07,T+H*.53,W*.6,H*.08,{fontFamily:c.sans,color:'#333',fontSize:c.mm(Math.min(3.4,W*.026))}),c.authEl(F+W*.45,T+H*.8,W*.48,{textAlign:'right',color:'#141414',fontWeight:700}),c.pubEl(F+W*.45,T+H*.86,W*.48,{textAlign:'right',color:'#141414'}))},
atR(c){const {F,B,T,W,H,g,d,I}=c,bl=g.bleed;let s='';const ph=H*.46;
 const pc=W*(d.patternCell||.16),p3=d.patternGround||'#FFFFFF',p1=d.patternA||d.accent,p2=d.patternB||d.field;s+=pattern(d.pattern,F,-bl,W+bl,ph+bl,p1,p2,p3,pc);
 if(d.backPattern)s+=pattern(d.pattern,-bl+0,-bl,W+bl,H*.12+bl,p1,p2,p3,pc/2);
 s+=rect(F+W*.1,T+H*.795,W*.8,.35,d.ink);
 svgLayer(c,s);label(c,F+W*.1,T+H*.495,W*.8,(I.series||'THEOLOGY')+(I.volume?'   '+I.volume:''),{color:d.accent,fontWeight:700,letterSpacing:'.2em',fontSize:c.mm(Math.min(3.3,W*.025))});
 richTitle(c,{fontWeight:700,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',color:d.ink,letterSpacing:'-.01em'});
 c.add(c.subEl(F+W*.1,T+H*.752,W*.8,H*.04,{fontSize:c.mm(Math.min(3.4,W*.026)),color:'#3a3a3a'}),c.authEl(F+W*.1,T+H*.83,W*.55,{color:d.ink,fontWeight:700,fontSize:c.mm(Math.min(4,W*.029))}),c.pubEl(F+W*.6,T+H*.835,W*.3,{textAlign:'right',color:d.ink,letterSpacing:'.12em'}))},
mcA(c){const {F,B,T,W,H,g}=c;let s='';const cx=F+W*.62,cy=T+H*.3;
 [1,.6].forEach((k,i)=>{s+=circ(cx,cy,W*.4*k,'#FFFFFF',.16+i*.1)});
 s+=rect(cx-W*.035,T+H*.03,W*.07,H*.52,'#FFD447',.85)+rect(cx-W*.24,cy-H*.035-H*.04,W*.48,W*.07,'#FFD447',.85)+rect(cx-W*.035,cy-H*.075,W*.07,W*.07,'#FFFFFF');
 s+=rect(B+W*.12,T+H*.62,W*.76,.4,'#102C4C');
 svgLayer(c,s);richTitle(c,{fontFamily:c.sans,fontWeight:800,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.03em',color:'#102C4C'},c.d.emph,{background:'linear-gradient(transparent 64%, #FFD447 64%, #FFD447 92%, transparent 92%)'});
 c.add(c.subEl(F+W*.09,T+H*.8,W*.82,H*.05,{fontFamily:c.sans,color:'#102C4C',fontWeight:500}),c.authEl(F+W*.09,T+H*.89,W*.5,{color:'#102C4C',fontWeight:700}),c.pubEl(F+W*.55,T+H*.895,W*.36,{textAlign:'right',color:'#102C4C'}))},
mcB(c){const {F,B,T,W,H,g}=c,bl=g.bleed;let s='';const cols=['#8CCDF5','#B9E1F8','#1677FF','#8CCDF5','#D5ECFA','#FFD447','#8CCDF5'];const y0=T+H*.32,hh=H*.075;
 cols.forEach((col,i)=>{s+=rect(F-0.01,y0+i*(hh+H*.008),W*(i===0?.96:.7+((i*37)%30)/100)+bl,hh,col)});
 s+=rect(F+W*.55,y0-H*.01,W*.055,7*(hh+H*.008)+H*.01,'#FFFFFF')+rect(F,y0+2*(hh+H*.008)-H*.004,W+bl,H*.016,'#FFFFFF');
 for(let i=0;i<7;i++)s+=rect(B+W*.12+i*W*.11,T+H*.86,W*.09,H*.012,cols[i]);
 svgLayer(c,s);richTitle(c,{fontFamily:c.sans,fontWeight:900,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.04em',color:'#102C4C'},c.d.emph,{color:'#1677FF'});
 label(c,F+W*.08,y0+5*(hh+H*.008)+H*.018,W*.4,'MONDAY',{color:'#102C4C',fontWeight:700,letterSpacing:'.3em',fontSize:c.mm(2.3)});
 c.add(c.subEl(F+W*.08,T+H*.272,W*.84,H*.045,{fontFamily:c.sans,color:'#102C4C',fontWeight:500}),c.authEl(F+W*.08,T+H*.9,W*.5,{color:'#102C4C',fontWeight:700}),c.pubEl(F+W*.55,T+H*.905,W*.37,{textAlign:'right',color:'#1677FF'}))},
mcC(c){const {F,B,T,W,H,g}=c,bl=g.bleed;let s='';const x=F+W*.34,y=T+H*.1,S=W*.66+bl;
 s+=rect(x,y,S,H*.46,'#8CCDF5');const cw=W*.05,cx=x+W*.26,cy=y+H*.17;s+=rect(cx-cw/2,y+H*.05,cw,H*.33,'#FCFBF7')+rect(cx-W*.14,cy-cw/2,W*.28,cw,'#FCFBF7');
 s+=rect(B+W*.12,T+H*.62,W*.2,.4,'#102C4C');
 svgLayer(c,s);richTitle(c,{fontWeight:600,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',color:'#102C4C'},c.d.emph,{color:'#1677FF'});
 c.add(c.subEl(F+W*.1,T+H*.81,W*.6,H*.05,{color:'#3b5674',fontSize:c.mm(Math.min(3.1,W*.023))}),c.authEl(F+W*.1,T+H*.89,W*.5,{color:'#102C4C',fontWeight:600}),c.pubEl(F+W*.55,T+H*.895,W*.35,{textAlign:'right',color:'#102C4C'}))},
spA(c){const {F,B,T,W,H,g}=c;let s='';const hz=T+H*.58;
 s+=rect(0,hz-H*.07,g.width,H*.07,'#FFD5B5')+rect(0,hz,g.width,g.height-hz,'#397BC5');
 const cx=F+W*.5,r=W*.11;s+=`<clipPath id="spAsky"><rect x="0" y="0" width="${g.width}" height="${f2(hz)}"/></clipPath><g clip-path="url(#spAsky)">${circ(cx,hz,r,'#EAB44C')}</g>`;
 for(let i=0;i<9;i++){const k=1-i*.09;s+=rect(cx-r*.7*k,hz+H*.02+i*H*.03,1.4*r*k,H*.007,'#FFD5B5',.9-i*.07)}
 svgLayer(c,s);richTitle(c,{fontWeight:500,textAlign:'center',alignItems:'center',letterSpacing:'.03em',color:'#263C65'},c.d.emph,{fontWeight:700});
 c.add(c.subEl(F+W*.12,T+H*.27,W*.76,H*.05,{textAlign:'center',color:'#263C65',fontSize:c.mm(Math.min(3.1,W*.023))}),c.authEl(F+W*.12,T+H*.87,W*.76,{textAlign:'center',color:'#FFFCF3',fontWeight:600}),c.pubEl(F+W*.12,T+H*.92,W*.76,{textAlign:'center',color:'#FFD5B5'}))},
spB(c){const {F,B,T,W,H,g}=c;let s='';
 s+=rect(F+W*.18,T+H*.1,W*.42,H*.36,'#91C8F0',.6)+rect(F+W*.38,T+H*.18,W*.4,H*.34,'#C9C5ED',.55)+rect(F+W*.3,T+H*.34,W*.36,H*.18,'#FFD5B5',.6);
 for(let i=0;i<9;i++)s+=circ(F+W*.5,T+H*(.06+i*.035),.55+i*.06,'#EAB44C');
 for(let i=1;i<=3;i++)s+=`<ellipse cx="${f2(F+W*.5)}" cy="${f2(T+H*.57)}" rx="${f2(W*.08*i)}" ry="${f2(W*.018*i)}" fill="none" stroke="#91C8F0" stroke-width=".3" stroke-opacity="${1-i*.18}"/>`;
 s+=rect(B+W*.12,T+H*.66,W*.3,H*.16,'#C9C5ED',.7)+rect(B+W*.22,T+H*.7,W*.3,H*.14,'#91C8F0',.6);
 svgLayer(c,s);richTitle(c,{fontWeight:500,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'.02em',color:'#263C65'},c.d.emph,{fontWeight:700,color:'#397BC5'});
 c.add(c.subEl(F+W*.12,T+H*.79,W*.76,H*.05,{color:'#2c3b5e',fontSize:c.mm(Math.min(3.4,W*.025))}),c.authEl(F+W*.12,T+H*.88,W*.5,{color:'#263C65',fontWeight:600}),c.pubEl(F+W*.55,T+H*.885,W*.33,{textAlign:'right',color:'#B88A2C'}))},
spC(c){const {F,B,T,W,H,g}=c;let s='';const cx=F+W*.5,y=T+H*.18,q=W*.07,gap=W*.012;
 s+=rect(cx-gap/2-q,y,q,q,'#91C8F0')+rect(cx+gap/2,y,q,q,'#91C8F0')+rect(cx-gap/2-q,y+q+gap,q,q*1.6,'#91C8F0')+rect(cx+gap/2,y+q+gap,q,q*1.6,'#91C8F0');
 s+=line(F+W*.44,T+H*.62,F+W*.56,T+H*.62,'#397BC5',.3)+rect(B+W*.12,T+H*.7,W*.06,W*.06,'#91C8F0');
 svgLayer(c,s);richTitle(c,{fontWeight:500,textAlign:'center',alignItems:'center',letterSpacing:'.04em',color:'#263C65'},c.d.emph,{fontWeight:700,color:'#397BC5'});
 c.add(c.subEl(F+W*.12,T+H*.65,W*.76,H*.05,{textAlign:'center',color:'#2c3b5e',fontSize:c.mm(Math.min(3.4,W*.025))}),c.authEl(F+W*.12,T+H*.86,W*.76,{textAlign:'center',color:'#263C65',fontWeight:600}),c.pubEl(F+W*.12,T+H*.91,W*.76,{textAlign:'center',color:'#397BC5'}))},
phA(c){const {F,B,T,W,H,g,box,add,mm,sans}=c;const cloth='repeating-linear-gradient(45deg, rgba(255,255,255,.035) 0 .4mm, transparent .4mm .9mm), repeating-linear-gradient(-45deg, rgba(0,0,0,.07) 0 .4mm, transparent .4mm .9mm)';
 add(box(0,0,g.width,g.height,{backgroundImage:cloth},'bc-el'));let s='';const lx=F+W*.2,lw=W*.6,ly=T+H*.2,lh=H*.38;
 s+=`<path d="M${f2(lx)} ${f2(ly+lw/2)} A${f2(lw/2)} ${f2(lw/2)} 0 0 1 ${f2(lx+lw)} ${f2(ly+lw/2)} V${f2(ly+lh)} H${f2(lx)}Z" fill="#FFF4D8"/>`;
 s+=`<path d="M${f2(lx+1.6)} ${f2(ly+lw/2)} A${f2(lw/2-1.6)} ${f2(lw/2-1.6)} 0 0 1 ${f2(lx+lw-1.6)} ${f2(ly+lw/2)} V${f2(ly+lh-1.6)} H${f2(lx+1.6)}Z" fill="none" stroke="#C6A15B" stroke-width=".35"/>`;
 s+=sprig(F+W*.5,ly+H*.11,W*.14,200,'#C6A15B',.32,5,4.2,1)+sprig(F+W*.5,ly+H*.11,W*.14,-20,'#C6A15B',.32,5,4.2,2);
 s+=sprig(F+W*.28,T+H*.85,W*.44,0,'#E5CB91',.3,9,4,3);
 for(const y of [T+12,T+H-12])s+=line(c.g.spineX+1.5,y,c.g.spineX+c.g.spine-1.5,y,'#E5CB91',.3);
 s+=sprig(B+W*.3,T+H*.1,W*.4,0,'#E5CB91',.28,7,3.6,4);
 svgLayer(c,s);richTitle(c,{fontWeight:600,textAlign:'center',alignItems:'center',color:'#17382B',letterSpacing:'.02em'});
 c.add(c.subEl(F+W*.24,T+H*.48,W*.52,H*.05,{textAlign:'center',color:'#2d4a3c',fontSize:mm(Math.min(2.9,W*.021))}));
 c.add(box(F+W*.4,T+H*.635,W*.2,5,{border:'0.3mm solid #E5CB91',color:'#E5CB91',fontFamily:sans,fontSize:mm(2.3),letterSpacing:'.3em',display:'flex',alignItems:'center',justifyContent:'center'},'bc-el bc-edition',c.I.edition||''));
 c.add(c.authEl(F+W*.1,T+H*.71,W*.8,{textAlign:'center',color:'#FFF4D8',fontSize:mm(Math.min(4,W*.03))}),c.pubEl(F+W*.1,T+H*.92,W*.8,{textAlign:'center',color:'#E5CB91'}))},
phB(c){const {F,B,T,W,H,g,mm}=c;let s='';const tx=F+W*.5,ty=T+H*.56;
 s+=`<path d="M${f2(tx)} ${f2(ty)} C${f2(tx-1)} ${f2(ty-H*.12)} ${f2(tx+1.5)} ${f2(ty-H*.2)} ${f2(tx)} ${f2(ty-H*.3)}" fill="none" stroke="#E5CB91" stroke-width=".6"/>`;
 [[-150,.2,.2],[-30,.2,.22],[-165,.29,.17],[-15,.29,.17],[-130,.37,.14],[-50,.37,.13],[-95,.44,.1]].forEach(([a,t,l],i)=>{s+=sprig(tx,ty-H*t*.68,W*l*1.25,a,'#E5CB91',.3,6,3.4,i)});
 for(let i=0;i<5;i++)s+=`<path d="M${f2(F+W*.12)} ${f2(ty+H*.02+i*H*.012)} q${f2(W*.19)} ${f2(-H*.006)} ${f2(W*.38)} 0 t${f2(W*.38)} 0" fill="none" stroke="#E5CB91" stroke-width=".25" stroke-opacity="${.9-i*.13}"/>`;
 s+=circ(F+W*.78,T+H*.12,W*.04,'none')+ring(F+W*.78,T+H*.12,W*.04,'#E5CB91',.3);
 s+=sprig(B+W*.2,T+H*.86,W*.6,0,'#E5CB91',.28,9,3.6,7);
 svgLayer(c,s);richTitle(c,{fontWeight:600,textAlign:'center',alignItems:'center',color:'#E5CB91',letterSpacing:'.03em'});
 c.add(c.subEl(F+W*.12,T+H*.785,W*.76,H*.05,{textAlign:'center',color:'#FFF4D8',fontSize:mm(Math.min(3,W*.022))}),c.authEl(F+W*.12,T+H*.85,W*.76,{textAlign:'center',color:'#FFF4D8'}),c.pubEl(F+W*.12,T+H*.92,W*.76,{textAlign:'center',color:'#E5CB91'}))},
phC(c){const {F,B,T,W,H,g,mm}=c,bl=g.bleed;let s='';s+=rect(F,T+H*.62,W+bl,H*.38+bl,'#386B48');
 for(let i=1;i<=7;i++)s+=`<ellipse cx="${f2(F+W+bl)}" cy="${f2(T+H*.62)}" rx="${f2(W*.06*i)}" ry="${f2(W*.05*i)}" fill="none" stroke="#386B48" stroke-width=".25" stroke-opacity="${.55-i*.05}"/>`;
 s+=sprig(F+W*.12,T+H*.74,W*.56,-8,'#E5CB91',.32,8,4,5);s+=rect(B-bl,T+H*.62,W+bl,H*.38+bl,'#386B48');
 svgLayer(c,s);richTitle(c,{fontWeight:700,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',color:'#17382B',letterSpacing:'-.01em'});
 c.add(c.subEl(F+W*.1,T+H*.42,W*.8,H*.05,{color:'#386B48',fontSize:mm(Math.min(3.4,W*.026))}),c.authEl(F+W*.1,T+H*.5,W*.6,{color:'#17382B',fontWeight:600}),c.pubEl(F+W*.1,T+H*.9,W*.8,{color:'#FFF4D8'}),c.I.edition?c.box(F+W*.68,T+H*.5,W*.22,5,{fontFamily:c.sans,fontSize:mm(2.4),letterSpacing:'.28em',color:'#386B48',textAlign:'right'},'bc-el bc-edition',c.I.edition):null)},
siA(c){const {F,B,T,W,H,g,I,d,mm,sans}=c,bl=g.bleed;let s='';const sw=W*.14;
 /* vertical colour band at the fold, continued as a thin band on the back (colour link front↔back) */
 s+=rect(F-0.01,-bl,sw,g.height+bl,d.accent)+rect(B+W-W*.035,-bl,W*.035+0.01,g.height+bl,d.accent)+rect(B+W*.12,T+H*.86,W*.2,1.2,d.accent);
 svgLayer(c,s);label(c,F+W*.2,T+H*.08,W*.72,I.series||'',{color:'#141414',fontWeight:800,letterSpacing:'.1em',fontSize:mm(Math.min(3.6,W*.027))});
 c.add(c.box(F+W*.2,T+H*.12,W*.5,H*.24,{fontFamily:sans,fontWeight:800,fontSize:mm(W*.3),lineHeight:1,letterSpacing:'-.05em',color:d.accent},'bc-el bc-volume',String(I.volume||'').slice(0,3)));
 richTitle(c,{fontFamily:sans,fontWeight:900,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.04em'});
 c.add(c.subEl(F+W*.2,T+H*.635,W*.72,H*.06,{fontFamily:sans,color:'#2b2b2b',fontWeight:600,fontSize:mm(Math.min(3.8,W*.029))}),c.authEl(F+W*.2,T+H*.88,W*.4,{color:'#141414',fontWeight:700}),c.pubEl(F+W*.6,T+H*.885,W*.32,{textAlign:'right',color:'#141414'}))},
siB(c){const {F,B,T,W,H,g,I,d,mm,sans}=c,bl=g.bleed;let s='';const y=T+H*.12,h=H*.46,x0=F+W*.06,gap=W*.012,w=(W*.88-gap*4)/5,sw=.55,wh='#FFFFFF';
 const books=d.books||[['창세기','#009C89'],['출애굽기','#2454D6'],['레위기','#E9A800'],['민수기','#F47B20'],['신명기','#7546C9']];
 books.forEach(([n,col],i)=>{const x=x0+i*(w+gap),cx=x+w/2,cy=y+h*.38,r=w*.3;s+=rect(x,y,w,h,col);
  /* one symbol per book, same scale (r) and stroke (sw) */
  if(i===0)s+=ring(cx,cy,r,wh,sw)+circ(cx,cy,r*.38,wh)+`<path d="M${f2(cx)} ${f2(cy-r*.38)} q${f2(r*.35)} ${f2(-r*.5)} ${f2(r*.1)} ${f2(-r*.95)}" fill="none" stroke="${wh}" stroke-width="${sw}"/>`;
  else if(i===1)s+=rect(cx-r,cy-r,r*.82,2*r,wh)+rect(cx+r*.18,cy-r,r*.82,2*r,wh);
  else if(i===2)s+=`<rect x="${f2(cx-r)}" y="${f2(cy-r*.7)}" width="${f2(2*r)}" height="${f2(1.4*r)}" fill="none" stroke="${wh}" stroke-width="${sw}"/>`+rect(cx+r*.2,cy-r*.45,r*.6,r*.9,wh)+`<rect x="${f2(cx-r*.75)}" y="${f2(cy-r*.2)}" width="${f2(r*.4)}" height="${f2(r*.4)}" fill="none" stroke="${wh}" stroke-width="${sw}"/>`;
  else if(i===3){s+=`<path d="M${f2(cx-r)} ${f2(cy+r)} C${f2(cx+r*1.2)} ${f2(cy+r*.6)} ${f2(cx-r*1.2)} ${f2(cy-r*.4)} ${f2(cx+r)} ${f2(cy-r)}" fill="none" stroke="${wh}" stroke-width="${sw}" stroke-dasharray="1.2 1"/>`;[[-1,1],[.05,.2],[1,-1]].forEach(([a,b2])=>{s+=circ(cx+a*r,cy+b2*r,r*.16,wh)})}
  else s+=`<path d="M${f2(cx-r)} ${f2(cy+r)} V${f2(cy-r*.55)} a${f2(r*.47)} ${f2(r*.47)} 0 0 1 ${f2(r*.94)} 0 V${f2(cy+r)}Z M${f2(cx+r*.06)} ${f2(cy+r)} V${f2(cy-r*.55)} a${f2(r*.47)} ${f2(r*.47)} 0 0 1 ${f2(r*.94)} 0 V${f2(cy+r)}Z" fill="${wh}"/>`;
  s+=`<text x="${f2(cx)}" y="${f2(y+h-3)}" font-family="Noto Sans KR,sans-serif" font-size="${f2(Math.min(3,w*.17))}" font-weight="800" fill="${wh}" text-anchor="middle">${n}</text>`;
  /* back and spine: the same five colours as a band (link between the three panels) */
  s+=rect(B+W*.12+i*(W*.76/5),T+H*.84,W*.76/5-0.6,2.2,col)+rect(g.spineX,T+H*.38+i*H*.024,g.spine,H*.024,col)});
 svgLayer(c,s);label(c,F+W*.06,T+H*.06,W*.7,(I.series||'')+(I.volume?'  ·  '+I.volume:''),{color:'#141414',fontWeight:800,letterSpacing:'.1em',fontSize:mm(Math.min(3.4,W*.026))});
 richTitle(c,{fontFamily:sans,fontWeight:900,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.04em'});
 c.add(c.subEl(F+W*.06,T+H*.6,W*.86,H*.05,{fontFamily:sans,color:'#2b2b2b',fontWeight:600,fontSize:mm(Math.min(3.6,W*.027))}),c.authEl(F+W*.06,T+H*.88,W*.4,{color:'#141414',fontWeight:700}),c.pubEl(F+W*.6,T+H*.885,W*.34,{textAlign:'right',color:'#141414'}))},
siC(c){const {F,B,T,W,H,g,I,d,mm,sans,box,add}=c;let s='';const u=W/6,v=H/8,gl='stroke-opacity=".13"';
 for(let i=1;i<6;i++)s+=line(F+u*i,T+v,F+u*i,T+H-v,'#141414',.15,gl);for(let j=1;j<8;j++)s+=line(F+u*.5,T+v*j,F+W-u*.5,T+v*j,'#141414',.15,gl);
 s+=rect(F+u,T+v,u*2,v*2,d.accent)+rect(F+u*3,T+v*2,u,v,'#FFC83D')+rect(F+u*4,T+v*6,u,v,d.accent);
 /* the same module on the back */
 s+=rect(B+u,T+v*6,u,v,d.accent)+rect(B+u*2,T+v*6,u*.5,v*.5,'#FFC83D');
 svgLayer(c,s);add(box(F+u+2.5,T+v+2.5,u*2-5,v*2-5,{fontFamily:sans,fontWeight:800,fontSize:mm(v*1.4),lineHeight:1,color:'#FFFFFF',letterSpacing:'-.04em'},'bc-el bc-volume',String(I.volume||'').slice(0,3)));
 label(c,F+u*3+2.5,T+v+2.5,u*2.4,I.series||'',{color:'#141414',fontWeight:800,letterSpacing:'.08em',fontSize:mm(Math.min(3,W*.023))});
 richTitle(c,{fontFamily:sans,fontWeight:900,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.04em'});
 c.add(c.subEl(F+u,T+v*5.25,u*4,v*.7,{fontFamily:sans,color:'#2b2b2b',fontWeight:600,fontSize:mm(Math.min(3.4,W*.026))}),c.authEl(F+u,T+v*6+2.5,u*2.8,{color:'#141414',fontWeight:700}),c.pubEl(F+u,T+v*7-6,u*2.8,{color:'#141414'}))},
siD(c){const {F,B,T,W,H,g,I,d,mm,sans,box,add}=c;let s='';const cx=F+W*.5,cy=T+H*.34,R=W*.3,wh='#FFFFFF',k=(((parseInt(I.volume,10)||1)-1)%5+5)%5;
 /* five sectors = five parts of the series; the current volume's sector is filled, the others outlined */
 for(let i=0;i<5;i++){const a0=-Math.PI/2+i*2*Math.PI/5+.05,a1=a0+2*Math.PI/5-.1,ri=R*.42;const P=(a,r)=>[cx+Math.cos(a)*r,cy+Math.sin(a)*r];const [x0,y0]=P(a0,R),[x1,y1]=P(a1,R),[x2,y2]=P(a1,ri),[x3,y3]=P(a0,ri);
  s+=`<path d="M${f2(x0)} ${f2(y0)} A${f2(R)} ${f2(R)} 0 0 1 ${f2(x1)} ${f2(y1)} L${f2(x2)} ${f2(y2)} A${f2(ri)} ${f2(ri)} 0 0 0 ${f2(x3)} ${f2(y3)}Z" fill="${i===k?wh:'none'}" fill-opacity="${i===k?1:0}" stroke="${wh}" stroke-width=".55"/>`}
 s+=circ(cx,cy,R*.26,wh,.9);
 s+=rect(B+W*.12,T+H*.84,W*.3,1.4,wh,.85);
 svgLayer(c,s);add(box(F+W*.08,T+H*.05,W*.13,W*.13,{border:'0.5mm solid #FFFFFF',borderRadius:'50%',fontFamily:sans,fontWeight:800,fontSize:mm(W*.065),display:'flex',alignItems:'center',justifyContent:'center',color:'#FFFFFF'},'bc-el bc-volume',String(I.volume||'').slice(0,3)));
 label(c,F+W*.25,T+H*.075,W*.67,I.series||'',{color:'#FFFFFF',fontWeight:800,letterSpacing:'.1em',fontSize:mm(Math.min(3.4,W*.026))});
 richTitle(c,{fontFamily:sans,fontWeight:900,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.04em',color:'#FFFFFF'});
 c.add(c.subEl(F+W*.1,T+H*.8,W*.8,H*.05,{fontFamily:sans,color:'#FFFFFF',fontWeight:600,fontSize:mm(Math.min(3.6,W*.027))}),c.authEl(F+W*.1,T+H*.885,W*.4,{color:'#FFFFFF',fontWeight:700}),c.pubEl(F+W*.6,T+H*.89,W*.32,{textAlign:'right',color:'#FFFFFF'}))}
};
function render(key,ctx){const f=ART[key];if(f)f(ctx)}
const api={designs,render,ART,PHOTO_FIX,GKO,sprig,pattern,qmark};
if(typeof module==='object'&&module.exports)module.exports=api;else root.NBCoverArt=api;
})(typeof globalThis!=='undefined'?globalThis:this);
