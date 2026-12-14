import {branchAnimals, wonderAnimalReferences} from './zodiacDisplay';
import {jadeDoorForChart} from './jadeDoor';
import {guiNetPositions} from './guiNet';
import {doorPalaceRelation, doorElements} from './doorPalaceRelation';
import {eyeEarReference, eyeEarTable} from './eyeEarReference';
import {startingTianyiProof} from './startingTianyi';
import {urgencyReading} from './urgencyReading';
import {starSymbolism} from './starSymbolism';
import {starSeason, seasonVerse} from './starSeason';
import {starPolarity, palaceTrigramPolarity} from './starPalacePolarity';
import {stemAddition} from './stemAddition';
import {ancientStars} from './ancientStars';
import {threeEscape, escapeSpecs} from './threeEscapes';
import {type CanvasDesign} from './canvasModel';
import {palaces} from './knowledge';
import {functionText} from './knowledgeBase/readerIndex';
import {formatTime} from './engine';
import {placeMonthGeneral, windowExplanation} from './monthGeneral';
import {extensionTemplates} from './extensionRings';
import {branchLocations, placeHeavenGenerals} from './extensionPlacement';
import {mountainCategoryColors} from './extensionLayout';
import {tombHits} from './threeWondersTomb';
import {hourTomb, lifeStarts} from './lifeStages';
import {fiveNotMeetProof} from './fiveNotMeet';
import {threeDeception, deceptionGods} from './threeDeceptions';
import {stemPolarityLabel, qimenHourGroup} from './stemClassifications';
import {threeWonderLocations} from './threeWonderLocations';
import {deityRelativePosition} from './deityPositions';
import {strikeHits} from './strikePunishment';
import {traditionalClass} from './traditionalClasses';

import type {CanvasMode, ChartPresentation} from './canvasPresentation';
import type {WordCard} from './CanvasWordCard';
interface GuideProps {
  presentation: ChartPresentation;
  appLearning: boolean;
  close: () => void;
  showStemAddition: boolean;
  setShowStemAddition: (show: boolean) => void;
  showZodiac: boolean;
  setShowZodiac: (show: boolean) => void;
  showStemTitles: boolean;
  setShowStemTitles: (show: boolean) => void;
  setWordCard: (card: WordCard) => void;
  canvasMode: CanvasMode;
  teachGeneral: string;
  setTeachGeneral: (name: string) => void;
  urgency: 'none' | 'urgent' | 'flexible';
  lifeReference: 'hour' | 'day' | 'manual';
  setLifeReference: (ref: 'hour' | 'day' | 'manual') => void;
  manualLifeStem: string;
  setManualLifeStem: (stem: string) => void;
  lifeStem: string;
  activeGeneral: string;
  design: CanvasDesign;
  lifeEnabled: boolean;
  toggleLife: () => void;
}
export default function CanvasLearningGuide({
  presentation,
  appLearning,
  close,
  showStemAddition,
  setShowStemAddition,
  showZodiac,
  setShowZodiac,
  showStemTitles,
  setShowStemTitles,
  setWordCard,
  canvasMode,
  teachGeneral,
  setTeachGeneral,
  urgency,
  lifeReference,
  setLifeReference,
  manualLifeStem,
  setManualLifeStem,
  lifeStem,
  activeGeneral,
  design,
  lifeEnabled,
  toggleLife
}: GuideProps) {
  const {chart, monthContext, alignment, hourStem, readingPlate, readingName} = presentation;
  const timeTomb = hourTomb(chart.pillars[3]);
  const urgencyProof = urgencyReading(chart);
  const startingProof = startingTianyiProof(chart);
  const eyeEarProof = eyeEarReference(chart.xun);
  return (
    <div
      className="canvas-bottom-guide"
      role={appLearning ? 'dialog' : undefined}
      aria-label={appLearning ? '学习资料' : undefined}
    >
      {appLearning && (
        <button className="app-learning-close" onClick={close}>
          返回罗盘 ×
        </button>
      )}
      <details className="bottom-glossary">
        <summary>名词作用与学习说明</summary>
        <div className="canvas-purpose-definitions">
          {[
            '九宫数序',
            '九宫循环',
            '十八局',
            '天盘星',
            '本位星',
            '值符星',
            '值使门',
            '旬首',
            '局数',
            '时干',
            '时支',
            '三奇',
            '六仪',
            '地盘',
            '天盘'
          ].map((name) => (
            <button
              key={name}
              onClick={(e) =>
                setWordCard({
                  name,
                  brief: functionText(name)!,
                  x: Math.min(e.clientX + 10, innerWidth - 330),
                  y: Math.min(e.clientY + 10, innerHeight - 440)
                })
              }
            >
              {name} · 作用
            </button>
          ))}
        </div>
      </details>
      <section className="canvas-xun-table" aria-label="六甲参考表">
        <div>
          <b>六甲旬首 → 六仪</b>
          <small>时间索引，不是方位圈 · 高亮当前参考旬</small>
        </div>
        <div className="six-xun-cards">
          {[
            ['甲子', '戊'],
            ['甲戌', '己'],
            ['甲申', '庚'],
            ['甲午', '辛'],
            ['甲辰', '壬'],
            ['甲寅', '癸']
          ].map(([xun, stem]) => (
            <button
              key={xun}
              className={chart.xun === xun ? 'current-xun' : ''}
              aria-pressed={chart.xun === xun}
              onClick={(e) =>
                setWordCard({
                  name: `${xun}遁${stem}`,
                  brief: `${xun}旬以${stem}为所遁六仪。选定局数后，找到地盘${stem}的宫位，由该宫本位星、门确定值符星与值使门。甲不额外占一个干盘格。`,
                  x: Math.min(e.clientX + 10, innerWidth - 280),
                  y: Math.min(e.clientY + 10, innerHeight - 200)
                })
              }
            >
              <span>{xun}</span>
              <b>遁{stem}</b>
            </button>
          ))}
        </div>
        <p>
          本参考旬：{chart.xun}遁{chart.xunStem} · 值符星 {chart.chiefStar} · 值使门 {chart.chiefDoor}。干圈按参考
          {chart.yang ? '阳遁' : '阴遁'}
          {chart.ju}局展示；不是永久本位干盘。
        </p>
      </section>
      <div className="canvas-class-legend">
        传统分类：吉／凶／中平，与五行配色分开。九星按所选《烟波钓叟歌》传本区分上吉、小吉、大凶、小凶，不表示本局已经判吉凶。开生休重点高亮。八神分类按余书、费书及所收《烟波钓叟歌》的明文；九天、九地另按本次主动或守待读取用途。
        <a href="https://zh.wikisource.org/zh-hant/煙波釣叟歌" target="_blank" rel="noreferrer">
          {' '}
          九星分类原文 ↗
        </a>
        <b>
          本旬 {chart.xun}遁{chart.xunStem} · 高亮{chart.xunStem}〔旬首仪〕
        </b>
      </div>
      <details className="host-guest-guide">
        <summary>？主客 · 行动角色与取用参考</summary>
        <p>
          此段传统主客以行动先后划分：客是先动、主动发起的一方；主是静守、等待后应的一方。先发起的一方为客，留守应对的一方为主。
        </p>
        <p>
          所选坐击语境的参考链：五阳时→重点读天盘三奇→客方取用参考〔先动〕；五阴时→重点读地盘三奇→主方取用参考〔后应〕。当前
          {hourStem}时为{qimenHourGroup(hourStem)}，对应{readingPlate === 'heaven' ? '客方' : '主方'}
          取用参考。本地问事默认按主动客方；设置开启主客确认后可改为守待。AI按具体问句判断，不随时干自动认定。
        </p>
        <p>
          结合三奇所在盘层、星与宫的生克、旺衰和具体干格，判断本宫利主还是利客。选择角色不改变排盘、三诈、刑墓、五不遇时等原判式，也不自动给移动方向。
        </p>
        <p>
          传统用途是布阵、进兵、据守的取用比较，现代可用于主动联系或静待回应的思路参照。角色设置仅用于当前页面，计划变动时可随时调整。
        </p>
        <a href="https://daizhige.org/易藏/术数/奇门法窍.html" target="_blank" rel="noreferrer">
          《奇门法窍》若见三奇在五阳及主客注 ↗
        </a>
      </details>
      <details className="calendar-deity-direction-guide">
        <summary>？节气顺时针与八神顺逆 · 不是同一件事</summary>
        <p>
          固定节气圈按一年时间顺序排列：冬至→小寒→大寒→……→夏至→小暑→大暑→……→冬至。因此阳遁期、阴遁期两个半年都沿同一顺时针时间序列推进，图上箭头即标示这一历法进程。
        </p>
        <p>
          八神圈才按本局阴阳遁排布：阳遁顺时针，阴遁逆时针。以前者的坎→艮→震→巽→离→坤→兑→乾为正向，阴遁从坎反向是坎→乾→兑→坤→离→巽→震→艮。“前”沿该局排神方向，“后”反向，值符算0。
        </p>
        <p>
          三奇六仪地盘还用九宫数字顺逆，不等同沿圆周走八宫；九星与八门有各自移位步骤，不能把“阳顺阴逆”理解为所有圈都整体顺转或逆转。固定圈不动，实时换盘时更新各项落点。
        </p>
      </details>
      <details className="search-alias-guide">
        <summary>？文字搜索 · 别名、异体与八神异本</summary>
        <p>
          支持部分文字、常用繁简字及已核别名：值使／直使、值符／直符、螣蛇／腾蛇、玄武／元武、勾陈／钩陈。只查当前图中显示的落点；未显示的词条不凭空生成位置。
        </p>
        <p>
          搜勾陈、朱雀时，实际十二天将文字命中优先；八神白虎、玄武另列《统宗》异本同位参考，结果注明原因与圈层。搜索会分别列出命中的天将和八神别称。词典同名条目按体系分别收录。
        </p>
        <p>尚无来源的叫法不自动合并，也不把任意近似字当成别名。若搜不到，可先用词典核对体系与别称，再切换实际圈层或模式。</p>
      </details>
      <details className="deity-guide">
        <summary>？八神值符、值符星与十二天将 · 前后怎么数</summary>
        <p>
          八神圈是神盘，值符〔八神〕为基准0，另外七神是螣蛇、太阴、六合、白虎、玄武、九地、九天。值符星是本旬领头九星，不是八神成员；十二天将是另一套十二支体系，同名太阴、六合不能拿来核这句口诀。
        </p>
        <p>
          当前{chart.yang ? '阳遁，顺时针' : '阴遁，逆时针'}
          沿外八宫排神为前，反向为后。顺时针宫序坎→艮→震→巽→离→坤→兑→乾；值符算0，不计中五，不按宫数1至9，也不按圈层内外或画面左右数。这与五阳／五阴时的读奇重点是两回事。
        </p>
        {chart.palaces
          .filter((p) => p.id !== 5)
          .map((p) => (
            <p key={p.id}>
              {p.deity === '值符' ? '值符〔八神〕' : p.deity} → {p.name}·{p.direction} →{' '}
              {deityRelativePosition(chart, p.id)?.label}
            </p>
          ))}
        <p>
          本位模式仅冻结参考神盘；教学、演示、实时随当前条件更新。圈内前2太阴、前3六合、后1九天、后2九地供核对，白虎玄武为本应用八神预设，不混传本朱雀勾陈异名。八神不统一补五行，传统分类标签不等于本宫吉凶。
        </p>
        <a href="https://daizhige.org/易藏/术数/奇门法窍.html" target="_blank" rel="noreferrer">
          直符前三六合位及八宫环布注 ↗
        </a>
      </details>
      <details className="three-wonder-plates-guide">
        <summary>？天盘三奇、地下奇与坐击的区别</summary>
        <p>
          天盘三奇（天上奇）是天盘层的乙丙丁，随本局星干转布而落宫；地下奇（地盘三奇）是地盘层的乙丙丁，在同局底盘中定位，换局才重布。两盘字相同，但盘层与位置须分别读取。
        </p>
        <p>
          所选《奇门法窍》坐击语境：五阳时优先读天盘三奇，五阴时优先读地盘三奇。当前{hourStem}时为{qimenHourGroup(hourStem)}
          ，用静态描边标出{readingName}
          所在圈，圈内乙丙丁加粗。这个阅读重点不是全局规则开关；三诈仍判天盘主干三奇，入墓等也不自动改盘层。
        </p>
        {(['heaven', 'earth'] as const).map((plate) => (
          <p key={plate} data-three-wonder-locations={plate}>
            {plate === 'heaven' ? '当前天盘三奇' : '当前地盘三奇'}：
            {threeWonderLocations(chart, plate)
              .map((x) => `${x.resident ? '寄' : ''}${x.stem}→${x.palace}·${x.direction}`)
              .join('；')}
            。{plate === 'earth' ? '中五也保留，不因外八宫圈未展示中心干而省略。' : '寄奇位置按当前寄宫预设单列。'}
          </p>
        ))}
        <p>
          坐吉击冲先选己方所居，再读对宫方向，不是从任意起点朝吉宫走。例如坐离九、击坎一，表示居南朝北。传统用途为用兵布阵的坐向法，尚未自动确认吉坐宫，不据读奇重点输出移动方向。
        </p>
        <p>所选取位条件、刑墓迫制等限制仍须分开核对。普通阴阳干、奇门阴阳时与阴阳遁三者不能互换。</p>
        <a href="https://daizhige.org/易藏/术数/奇门法窍.html" target="_blank" rel="noreferrer">
          《奇门法窍》天上奇／地下奇及坐击注 ↗
        </a>
      </details>
      <details className="stem-hour-classification-guide">
        <summary>？阴阳干与奇门阴阳时 · 两套分类</summary>
        <p>
          普通阳干：甲丙戊庚壬；普通阴干：乙丁己辛癸。图中天盘、地盘及二十四山天干标签使用这一分类；主干与寄干各按自己的字判断。
        </p>
        <p>
          此段奇门五阳时：甲乙丙丁戊时；五阴时：己庚辛壬癸时。当前原始时干{hourStem} → {stemPolarityLabel(hourStem)}／
          {qimenHourGroup(hourStem)}。例如乙是阴干但归五阳时，庚是阳干但归五阴时。
        </p>
        <p>
          五不遇时使用普通天干阴阳，十二长生顺逆也按普通天干阴阳。五阳、五阴按时干分组，甲时不换成旬首所遁六仪来分组。古文天上奇／地下奇的取用是传统坐击语境，本次仅加分类说明，未据此自动选择坐击方向。
        </p>
        <a href="https://daizhige.org/易藏/术数/奇门法窍.html" target="_blank" rel="noreferrer">
          《奇门法窍》甲乙丙丁戊阳时注 ↗
        </a>
      </details>
      <details className="five-not-meet-guide">
        <summary>？五不遇时 · 当前依据</summary>
        <p>
          日柱{chart.pillars[2]}，时柱{chart.pillars[3]}。{fiveNotMeetProof(chart.pillars[2][0], chart.pillars[3][0])}
        </p>
        <p>
          采用《遁甲演义》五不遇段：时干克日干，阳克阳、阴克阴。甲日庚时成立；甲日辛时虽金克木，但阴阳不同，本口径不命中。使用原始干，甲时不替换成所遁六仪。
        </p>
        <p>
          日柱沿用当前23:00／00:00换日设置。教学日干来自参考日期、时柱手选；本位模式冻结参考时间。它是时间条件，不对应某一宫，不与时干入墓或三奇入墓合并。
        </p>
        <a href="https://www.shidianguji.com/book/SK1616/chapter/1l9lopdno0i68" target="_blank" rel="noreferrer">
          《遁甲演义》五不遇原文 ↗
        </a>
      </details>
      <details className="life-controls">
        <summary>？四墓库、时干入墓与十二长生</summary>
        <p>
          辰→巽四东南、戌→乾六西北、丑→艮八东北、未→坤二西南。二十四山圈标固定墓库位，不把整宫当墓。时干入墓只比较参考时柱，不比较天盘落宫。
        </p>
        <label>
          <input
            type="checkbox"
            aria-label="显示十二长生圈"
            checked={lifeEnabled}
            disabled={!lifeEnabled && design.rings.length >= 24}
            onChange={toggleLife}
          />
          显示十二长生圈
        </label>
        <label>
          参考天干
          <select
            aria-label="十二长生参考对象"
            value={lifeReference}
            onChange={(e) => setLifeReference(e.target.value as 'hour' | 'day' | 'manual')}
          >
            <option value="hour">当前时干</option>
            <option value="day">当前日干</option>
            <option value="manual">手选天干</option>
          </select>
        </label>
        {lifeReference === 'manual' && (
          <select aria-label="十二长生手选天干" value={manualLifeStem} onChange={(e) => setManualLifeStem(e.target.value)}>
            {Object.keys(lifeStarts).map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        )}
        <p>
          当前参考{lifeStem}；{lifeStarts[lifeStem].forward ? '阳干顺排' : '阴干逆排'}，长生起{lifeStarts[lifeStem].branch}
          。固定十二支位不动，阶段按所选干变化；土随火（戊同丙、己同丁）。不赋统一五行或吉凶色。
        </p>
        <p>
          参考时柱{chart.pillars[3]}：{timeTomb.stem}墓于{timeTomb.tombBranch}，时支{timeTomb.branch}，
          {timeTomb.matched ? '时干入墓成立' : '未入墓'}
          。六十甲子中可命中：丙戌、丁丑、戊戌、己丑、壬辰、癸未；辛是阴干，不会组成辛辰时。
        </p>
        <p>
          本位模式沿用冻结参考盘；教学日干仍来自参考日期，时柱手选。关闭圈层不影响其他圈；参考对象设置保存在本机，导入圈层后按本机参考对象重新计算。
        </p>
        <p>
          三奇入墓保持独立口径：乙墓未；本圈十干十二长生乙墓戌，因此乙在未显示养。两者分别注明，不共用表。时干入墓、三奇入墓、星门入墓分属不同口径，互不替代。
        </p>
        <a href="https://www.shidianguji.com/book/HY1521/chapter/1knwemh3lrtpj" target="_blank" rel="noreferrer">
          《三命通会》卷二·十干阴阳生死 ↗
        </a>{' '}
        ·{' '}
        <a href="https://www.shidianguji.com/book/SK1616/chapter/1l9lopdno0utc" target="_blank" rel="noreferrer">
          《遁甲演义》时干入墓 ↗
        </a>
      </details>
      <div className="mountain-category-legend" aria-label="二十四山类别配色">
        {(['branch', 'stem', 'corner'] as const).map((kind) => (
          <span
            key={kind}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              marginRight: 18,
              color: mountainCategoryColors[kind].text
            }}
          >
            <i
              style={{
                display: 'inline-block',
                width: 12,
                height: 12,
                borderRadius: 3,
                background: mountainCategoryColors[kind].background,
                border: '1px solid currentColor'
              }}
            />
            {mountainCategoryColors[kind].label}
          </span>
        ))}
        山格底色与山名字色表示成员类别；五行只看独立角标，颜色不表示吉凶。
      </div>
      <div className="canvas-extension-note">
        扩展四圈：二十四方位是固定底图，每宫三格；动态圈仍各有十二项，只占地支位，其余留白。月将在本位模式显示原支；其他模式按月将加时作独立演示。本位模式的建除、十二天将为目录；教学、演示、实时模式显示当前落支、方位与所属宫。天三门、地四户、地私门徽标标出成员；月将计算属独立实验扩展。太冲〔月将〕与天冲〔九星〕分开。
      </div>
      <section className="extension-explainer">
        <h3>拓展区按二十四方位对齐八宫，和主体之间留有间隔</h3>
        <p>
          白话理解：“雨水后、春分前”指两个节气交接时刻之间的一段时间。这个时段先选登明为当值月将，随后再按所用时辰确定加临地支。
        </p>
        <p>
          ① 先选月将：
          {canvasMode === 'teach'
            ? `教学手选${activeGeneral}；不宣称来自真实日期。`
            : windowExplanation(Date.parse(chart.inputTime))}
        </p>
        <p>
          ② 再放位置：{canvasMode === 'base' ? '本位模式只显示原支，下述加时规则在其他模式演示：' : '当前加时：'}把
          {activeGeneral}对准固定地支圈的{chart.pillars[3][1]}，其余月将顺排。月将的原支和五行不变，实际落支会变。
        </p>
        {canvasMode === 'teach' && (
          <label>
            教学月将
            <select aria-label="教学月将" value={teachGeneral} onChange={(e) => setTeachGeneral(e.target.value)}>
              {extensionTemplates[1].cells.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        )}
        <p>
          建除名目暂不统一标五行；十二天将按所选本家五行标注，和八神同名者分开。本位模式按原表列名，实时模式显示本局落支；其他模式采用下列所选传本排布。
        </p>
        <details>
          <summary>？地四户、地私门排布依据与当前参数</summary>
          <p>
            采用《奇门法窍》卷六地四户、地私门段；贵人全表按《大六壬金铰剪》起天乙贵人法所列前阳后阴。不同传本可能不同，不混用。
          </p>
          <p>
            地四户：当前节令月建{chart.pillars[1][1]}，用时{chart.pillars[3][1]}
            。月建加时，在所加的时支起建，顺布建除，取除、定、危、开。月建原支是起算依据；加时后的建落时支，不能套用黄历值日。
          </p>
          <p>
            地私门：日干{chart.pillars[2][0]}，月将{activeGeneral}，用时{chart.pillars[3][1]}
            。辰至酉用旦贵，戌至卯用暮贵。先月将加时，再找贵人天盘原支所临地支；亥至辰顺布，巳至戌逆布。
          </p>
          <p>
            {(() => {
              const v = placeHeavenGenerals(activeGeneral, chart.pillars[3][1], chart.pillars[2][0]);
              return `${v.dawn ? '旦' : '暮'}贵原支${v.noble} → 地盘${v.landing} → ${v.forward ? '顺' : '逆'}布十二天将，取六合、太阴、太常。`;
            })()}
          </p>
          <p>
            教学日干和月建沿用冻结参考日期，时柱与月将可手选。实时参数随参考盘边界更新。本位模式不展示当前落点。原典用途为传统出入择方，此处呈现该口径的排布结果。数字转写本尚未逐字对勘刻本。
          </p>
          <a href="https://dclef.com/xuanxuedocs/奇门法窍/005卷六.html" target="_blank" rel="noreferrer">
            《奇门法窍》卷六 ↗
          </a>{' '}
          ·{' '}
          <a href="https://libokang.com/guji/liuren/大六壬金铰剪/" target="_blank" rel="noreferrer">
            贵人表来源 ↗
          </a>
        </details>
        <details className="three-deceptions-guide">
          <summary>？三诈 · 当前同宫依据</summary>
          <p>
            采用《奇门法窍》卷六：开、休、生任一吉门＋天盘乙、丙、丁任一三奇，同宫八神为太阴则真诈、六合则休诈、九地则重诈。不要求三个门或三个奇同时出现，十二天将同名神不参与。
          </p>
          {canvasMode === 'base' ? (
            <p>本位模式不作当前三诈判定。</p>
          ) : (
            Object.keys(deceptionGods).map((name) => (
              <section key={name}>
                <h4>
                  {name} · 八神{deceptionGods[name]}
                </h4>
                {chart.palaces
                  .filter((p) => p.id !== 5)
                  .map((p) => {
                    const v = threeDeception(p, name);
                    return (
                      <p key={p.id}>
                        {p.name}·{p.direction}：{p.currentDoor}〔{v.goodDoor ? '吉门有' : '吉门缺'}〕＋主干{p.heaven}〔
                        {v.mainWonder ? '三奇有' : '三奇缺'}〕＋八神{p.deity}〔
                        {v.deityMatches ? deceptionGods[name] + '有' : deceptionGods[name] + '缺'}〕→{' '}
                        {v.matched ? name + '条件成立' : '未命中'}。
                        {v.residentReference ? `寄${p.residentStem}构成寄奇参考组合，单列，不替代主干判式。` : ''}
                      </p>
                    );
                  })}
              </section>
            ))
          )}
          <p>
            原典真诈用于施恩、隐遁、筹谋，重诈用于求财、拜官、埋伏，休诈多见于祈祷；现代可借低调准备、协作思路理解（传统治疫等用途不作医疗建议）。三项主干判定均进入本局格局与证据列表，命中时仍并列门迫、击刑、入墓等限制。
          </p>
          <a href="https://dclef.com/xuanxuedocs/奇门法窍/005卷六.html" target="_blank" rel="noreferrer">
            《奇门法窍》三诈原文 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？加 · 天地盘配对与庚的作用</summary>
          <label className="geng-addition-toggle">
            <input type="checkbox" checked={showStemAddition} onChange={(e) => setShowStemAddition(e.target.checked)} />
            显示天地盘同宫配对
          </label>
          <p>
            “加”读作天盘某干加临同宫地盘某干。先读天盘，再读地盘：天庚↓地丙＝庚加丙（白入荧）；天丙↓地庚＝丙加庚（荧入白）。这是有顺序的上下盘关系：先读天盘干，再读地盘干，上下互换则干格随之改变。
          </p>
          <p>
            画布以静态虚线连接同宫天地盘，连线自动避开文字与标签实际边界；六甲、时干、刑墓、配对分别占用专用行。所有外宫都显示天地盘主干配对，庚字继续加粗并描线；标签明确写天干↓地干。天地盘圈可以调整内外顺序；标签中的天／地身份才是读法，不按内圈外圈猜上下盘。固定宫底图不变，庚的金属性不因移宫改变。下方“显示天地盘同宫配对”开关可以收起这一组辅助标记。本位模式仅显示冻结参考；其他模式按本局更新，不播放动画。
          </p>
          <p>
            庚同时是天干、属金的六仪、承载甲申之仪。在所选军事占验语境中，庚借太白谈兵敌、阻隔、对抗；不能在所有事项中都直接认定为敌人，也不能见庚就判整宫凶。歌诀的格与不通是传统取用语境，仍须核具体组合和刑墓迫制。
          </p>
          <p>
            例：天庚加地丙，配对读庚→丙；五行却是丙火克庚金。两种箭头含义不同。图中虚线只表示同宫配对；它也不是坐吉击冲的行动方向。寄干不覆盖主干，原时干甲也不能随意改成庚。
          </p>
          {canvasMode === 'base' ? (
            <p>当前为冻结参考配对，未据此判当前白入荧／荧入白。</p>
          ) : (
            chart.palaces
              .filter((p) => stemAddition(p))
              .map((p) => (
                <p key={p.id}>
                  {p.name}·{p.direction}：{stemAddition(p)!.label}。
                  {p.residentStem ? '寄干' + p.residentStem + '单列，不替代主干。' : ''}
                </p>
              ))
          )}
          <a href="https://ctext.org/wiki.pl?chapter=600483&amp;if=gb&amp;remap=gb" target="_blank" rel="noreferrer">
            《奇门法窍》卷六庚丙相加取用 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？格、悖、伏、飞 · 干格体系与本局依据</summary>
          <p>
            先读天盘主干↓同宫地盘干，再读格名。格名行可同时命中多个判式；点击配对查看全部依据、四柱身份和释义。未命中只指已接入规则，不是整宫无凶格。
          </p>
          <table>
            <thead>
              <tr>
                <th>层次</th>
                <th>条件</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>直接干对</td>
                <td>
                  天庚地癸＝大格；天庚地己＝刑格；天庚地壬＝上格（烟波口径，《法窍》另称小格）。其余已核干对按现有规则并列。
                </td>
              </tr>
              <tr>
                <td>时间身份</td>
                <td>
                  天庚加地盘年／月／日／时原干＝岁／月／日／时格；天庚加地盘日干＝伏干；天盘日干加地庚＝飞干。日格和伏干可以同时显示，不计吉凶分数。天丙加这些身份干之一另判所选勃格，逐柱列证据。
                </td>
              </tr>
              <tr>
                <td>三奇</td>
                <td>天庚加地乙丙丁之一＝庚加三奇条件；不等于三奇齐聚或三奇得使。</td>
              </tr>
              <tr>
                <td>本局旬首配法</td>
                <td>
                  天乙伏宫／飞宫、伏逆／飞悖已按笔记的本时旬首六仪解释接入。不是八神值符，也不固定为戊；地盘旬首原在中五或仅见寄旬首时，详情具体说明缺少的寄宫步骤。
                </td>
              </tr>
            </tbody>
          </table>
          <p>
            格、阻与悖、乱属传统取用语境，“伏藏、飞显”“外患、内患”用以助记；伏不同于伏吟，上格不代表上吉，刑格不同于六仪击刑。
          </p>
          <p>
            甲不直接出现在干盘；四柱身份为甲的对应格保留未知，隐甲换算另核。教学模式年、月、日仍取参考日期，时柱手选；不可把时旬六仪用于替换所有柱的甲。寄干单列。
          </p>
          {canvasMode === 'base' ? (
            <p>本位为冻结参考，仅展示结构。</p>
          ) : (
            chart.palaces
              .filter((p) => p.id !== 5)
              .map((p) => (
                <details key={p.id}>
                  <summary>
                    {p.name}：{stemAddition(p)?.pairLabel}
                  </summary>
                  {p.results
                    .filter((r) => r.ruleId.startsWith('pair:') || r.ruleId.startsWith('role:'))
                    .map((r) => (
                      <p key={r.ruleId}>
                        {r.name}：{r.status === 'matched' ? '成立' : r.status === 'unknown' ? '条件尚不明确' : '未命中'}；
                        {r.conditions.map((c) => c.input + '，' + c.value + '，' + c.reason).join('；')}
                      </p>
                    ))}
                </details>
              ))
          )}
          <a href="https://daizhige.org/易藏/术数/奇门法窍.html" target="_blank" rel="noreferrer">
            所选《奇门法窍》卷六干格注 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？同五行九星 · 本位取象与不同作用</summary>
          <p>
            五行角标标出星的传统属性，不表示吉凶。天禽中五、天任艮八、天芮坤二同属土，生克规则相同；传统性质分别为上吉、小吉、大凶，现代象意也不能合并。同属木的冲辅、同属金的心柱也须分别读。
          </p>
          <table>
            <thead>
              <tr>
                <th>九星／五行</th>
                <th>本位与取象</th>
                <th>传统性质</th>
                <th>现代教学理解</th>
              </tr>
            </thead>
            <tbody>
              {starSymbolism.map((v) => (
                <tr key={v.name}>
                  <td>
                    {v.name}·{v.element}
                  </td>
                  <td>
                    {v.origin}：{v.image}
                  </td>
                  <td>{traditionalClass(v.name, 'star')?.label}</td>
                  <td>{v.modern}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            上表为现代用法举例，天芮病神、天心医者属古典占题取象。星性、吉凶、月令状态、当前落宫分别核，不增造中央土／山土／地土的生克算法。
          </p>
          <p>
            《奇门宝鉴御定》释星原句：“立春乃可以任其性矣，故八宫曰任。”“立秋而敛，故二宫曰芮，芮之为言内也。”“惟土则四时相依于木，有禽之象焉。故中五曰禽。”这些是该注本星名解释；统摄、坚持、缺陷等教学词不当作原句。
          </p>
          <a href="https://daizhige.org/易藏/术数/奇门宝鉴御定.html" target="_blank" rel="noreferrer">
            《宝鉴》释星对应注句 ↗
          </a>{' '}
          ·{' '}
          <a href="https://ctext.org/book-of-changes/shuo-gua/zh" target="_blank" rel="noreferrer">
            《说卦》本位卦象 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？节气月支五行与九星旺衰 · 当前依据</summary>
          <p>
            节气月柱{monthContext.pillar}，月支{monthContext.branch}属{monthContext.element}；{monthContext.startName}{' '}
            {monthContext.start}至{monthContext.endName} {monthContext.end}
            （北京时间，结束不含）。以十二个节换月，不以农历初一或十二月将换月。
            {canvasMode === 'teach'
              ? '教学月令来自参考日期，手选阴阳遁局数时柱不改变它。'
              : canvasMode === 'base'
                ? '本位位置加冻结参考日期，不当作当前星落宫。'
                : ''}
          </p>
          <p>
            所选九星口诀：{seasonVerse}
            。星自身五行为我：星生月旺、同类相、星克月休、月生星废、月克星囚。刻本与所锁维基文字有异文，此处明确选本，不把普通五行旺衰法套给九星。辰戌丑未按月支土，不混四季末十八日算法。
          </p>
          <table>
            <thead>
              <tr>
                <th>月支</th>
                <th>五行</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['寅卯', '木'],
                ['巳午', '火'],
                ['申酉', '金'],
                ['亥子', '水'],
                ['辰戌丑未', '土']
              ].map(([b, e]) => (
                <tr key={e}>
                  <td>{b}</td>
                  <td>{e}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table>
            <thead>
              <tr>
                <th>九星</th>
                <th>传统性质</th>
                <th>月令状态与依据</th>
              </tr>
            </thead>
            <tbody>
              {['天蓬', '天任', '天冲', '天辅', '天英', '天芮', '天柱', '天心', '天禽'].map((star) => {
                const v = starSeason(star, monthContext.branch)!;
                return (
                  <tr key={star}>
                    <td>
                      {star}·{v.element}·{starPolarity(star)}
                    </td>
                    <td>{traditionalClass(star, 'star')?.label}</td>
                    <td>
                      {v.state}：{v.relation}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p>
            断星阅读顺序：先事项，再星本性，再月令，再落宫及同宫支持限制。旺不等于吉，囚不等于没有作用，不据天芮旺衰判断病轻重。月令状态只用于九星，其他门干宫神须分别选法。
          </p>
          <details>
            <summary>九星全年对照 · 每星十二月支参考</summary>
            <p>
              各表按星自身五行计算，月支按节气月序寅至丑。当前月支标“本盘月令”；农历数字对应只能助记。不是吉凶评分，同五行九星的状态相同但具体象意和传统性质仍不同。
            </p>
            {['天蓬', '天任', '天冲', '天辅', '天英', '天芮', '天柱', '天心', '天禽'].map((star) => (
              <details key={star} data-star-year-reference={star}>
                <summary>
                  {star}·{starSeason(star, monthContext.branch)!.element} · 十二月支
                </summary>
                <table>
                  <thead>
                    <tr>
                      <th>节气月支</th>
                      <th>月五行</th>
                      <th>生克关系</th>
                      <th>九星状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...'寅卯辰巳午未申酉戌亥子丑'].map((b) => {
                      const v = starSeason(star, b)!;
                      return (
                        <tr key={b} data-reference-month={b}>
                          <td>
                            {b}月{b === monthContext.branch ? '〔本盘月令〕' : ''}
                          </td>
                          <td>{v.monthElement}</td>
                          <td>{v.relation}</td>
                          <td>{v.state}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </details>
            ))}
          </details>
          <a
            href="https://upload.wikimedia.org/wikipedia/commons/d/de/NLC416-12jh005336-45222_%E7%85%99%E6%B3%A2%E9%87%A3%E5%8F%9F%E6%AD%8C.pdf"
            target="_blank"
            rel="noreferrer"
          >
            《烟波钓叟歌》旺衰段刻本 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？正授、接气、超神 · 上元符头与交节参考</summary>
          <p>
            日序定义：上元符头与节气同日正授；符先节后超神；节先符后接气。上元符头取甲子、己卯、甲午、己酉。当前日符头
            {alignment.currentFuTou}·{alignment.currentYuan}是拆补另一步。
          </p>
          <p>
            已交节{alignment.term}，时刻{formatTime(alignment.termMs, 'Asia/Shanghai', true)}；交节日{alignment.termDay}·
            {alignment.termDayPillar}·{alignment.termYuan}。前上元{alignment.previousHead}·{alignment.previousHeadDay}，后上元
            {alignment.nextHead}·{alignment.nextHeadDay}。
          </p>
          <p>
            本页取{alignment.head}·{alignment.headDay}比较，
            {alignment.offsetDays === 0
              ? '同日'
              : alignment.offsetDays < 0
                ? '提前' + -alignment.offsetDays + '日'
                : '推后' + alignment.offsetDays + '日'}{' '}
            → {alignment.state}。明确口径：{alignment.basis}，按本盘{alignment.dayPolicy === '23' ? '23:00' : '00:00'}
            日界。符头日与交节同日，不要求交接恰为00:00。
          </p>
          <p>
            《奇门旨归》注有“符头先到，谓之超神”及“节气先到……符头未到……谓之接气”；《法窍》论超接置闰列甲子己卯甲午己酉为上元符头。所锁歌诀原句：“五日都来接一元，接气超神为准则。”具体算法不是仅凭这一诗句推出来。
          </p>
          <p>
            当前按交节日元序作拆补相关参考：上中元取本周期上元头，下元取下一上元头。传统连续超神置闰法的本节配属、闰奇触发和历年累计尚未接入，当前标签仅作拆补法对照参考。正授、超神、接气均为符头与交节先后的历法术语。
          </p>
          <p>
            {canvasMode === 'teach'
              ? '教学日期取参考公历日期，手选局数时柱不改变本比较。'
              : canvasMode === 'base'
                ? '本位是冻结日期参考。'
                : '按所选时间实际交节取参考。'}
            此功能不改变拆补局数与星门干盘，不自动启用置闰。
          </p>
          <a href="https://daizhige.org/易藏/术数/奇门法窍.html" target="_blank" rel="noreferrer">
            法窍论超接置闰对应说明 ↗
          </a>{' '}
          ·{' '}
          <a href="https://daizhige.org/易藏/术数/奇门旨归.html" target="_blank" rel="noreferrer">
            旨归符先节后、节先符后注 ↗
          </a>{' '}
          ·{' '}
          <a href="https://www.shidianguji.com/zh/book/SK1619/chapter/1l9lm1lgevsir" target="_blank" rel="noreferrer">
            协纪辨方书定例歌 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？生肖、六甲动物代称与干别称</summary>
          <label>
            <input type="checkbox" checked={showZodiac} onChange={(e) => setShowZodiac(e.target.checked)} />
            地支旁显示生肖
          </label>{' '}
          <label>
            <input type="checkbox" checked={showStemTitles} onChange={(e) => setShowStemTitles(e.target.checked)} />
            显示干的传统别称
          </label>
          <p>
            二十四山圈十二支齐全；生肖只附在地支格，八天干、四维不添加动物。固定支位与动物对应换盘不移，五行属于支；驿马／天马方是另种动态取用。
          </p>
          <table>
            <thead>
              <tr>
                <th>地支生肖</th>
                <th>固定方向与宫位</th>
              </tr>
            </thead>
            <tbody>
              {branchLocations.map((v) => (
                <tr key={v.branch}>
                  <td>
                    {v.branch}〔{branchAnimals[v.branch]}〕
                  </td>
                  <td>
                    {v.direction}·{v.palace}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>动物助记原句：“乙逢犬马丙鼠猴，六丁玉女骑龙虎。”犬、马、鼠、猴、龙、虎依次借指戌、午、子、申、辰、寅。</p>
          <table>
            <thead>
              <tr>
                <th>三奇</th>
                <th>动物助记</th>
                <th>六甲身份／可见遁仪</th>
              </tr>
            </thead>
            <tbody>
              {wonderAnimalReferences.map((v) => (
                <tr key={v.wonder}>
                  <td>{v.wonder}</td>
                  <td>{v.animals}</td>
                  <td>
                    {v.jia}／{v.instruments}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            此表辅助理解三奇得使的六甲助记。当前已按费书启用天乙地己或辛、天丙地戊或庚、天丁地壬或癸六组同宫配对；不要求特定八门，不以固定生肖格代替实际天地盘干。当前支生肖、四象、十二天将同名动物与干格分别注明体系。
          </p>
          <p>
            干别称可选小字：丁玉女、戊天门、己地户、庚天刑（亦有天狱）、辛天庭、壬天牢、癸天藏／华盖，各按注本段落读，不统一成八神或固定方位。默认收起以减少拥挤；主干、寄干分开。
          </p>
          <a href="https://www.dpm.org.cn/lemmas/245505.html" target="_blank" rel="noreferrer">
            故宫生肖对应表 ↗
          </a>{' '}
          ·{' '}
          <a href="https://daizhige.org/易藏/术数/奇门法窍.html" target="_blank" rel="noreferrer">
            动物助记与干别称原文 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？玉女守门 · 值使门与地盘丁</summary>
          <p>
            对应歌诀：“又有三奇游六仪，号为玉女守门扉。”所选法窍注：“直使加地丁为守门。”只判本旬值使门实际落到同宫地盘丁，不用天盘丁、丁时、寄丁或任意吉门替代。
          </p>
          {canvasMode === 'base' ? (
            <p>本位模式不判当前玉女守门；教学、演示、实时查看实际落点。</p>
          ) : (
            jadeDoorForChart(chart)
              .filter((v) => v.palace.currentDoor === chart.chiefDoor)
              .map((v) => (
                <p key={v.palace.id}>
                  值使{chart.chiefDoor} → {v.palace.name}·{v.palace.direction}，同宫地盘{v.palace.earth}：
                  {v.status === 'matched'
                    ? '玉女守门条件成立'
                    : v.status === 'unknown'
                      ? '地盘丁在中五，本条的寄宫取法尚未查明'
                      : '本口径未命中'}
                  。{v.conditions.map((c) => c.input + '：' + c.value + '；' + c.reason).join('。')}
                </p>
              ))
          )}
          <p>
            传统涉及和合、营建等取用，现代可借私下协商思路理解。门迫、干格、击刑、入墓等条件仍并列保留。地盘丁在中五时，本条的寄宫取法尚未查明。
          </p>
          <a href="https://daizhige.org/易藏/术数/奇门法窍.html" target="_blank" rel="noreferrer">
            直使加地丁对应注句 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？天网、六癸 · 所选判式与高低参考</summary>
          <p>
            所选《遁甲演义》注：“天网者，天上六癸所加之下是也。”检测外八宫的天盘主干癸，显示落宫与固定宫数；寄癸按当前寄宫预设单列参考，不当主干命中。地盘癸与八神各自另计，不代替天盘主干癸。
          </p>
          <p>
            歌诀：“天网四张无走路，一二网底有路踪（一作通）。”又有“三至四宫难回避，八九高张任西东”的传本。演义同段高低、可出入解释有差异；本页只记录落宫条件，不混成宫数越大越凶的评分，未据此判定现实可走／不可走。
          </p>
          <table>
            <thead>
              <tr>
                <th>固定宫数</th>
                <th>本页歌诀参考</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>一、二</td>
                <td>网低</td>
              </tr>
              <tr>
                <td>三、四</td>
                <td>演义注网低；歌诀仍称难回避，低不直接等于可走</td>
              </tr>
              <tr>
                <td>六、七</td>
                <td>演义注网高；具体取用待核</td>
              </tr>
              <tr>
                <td>原中五／寄宫</td>
                <td>原位与寄位取数待核，单列参考</td>
              </tr>
              <tr>
                <td>八、九</td>
                <td>高张；任西东等取用与其他注文分别核</td>
              </tr>
            </tbody>
          </table>
          {canvasMode === 'base' ? (
            <p>本位模式不判本局天网；天地盘是冻结参考，切换教学、演示、实时查看主癸或寄癸落点。</p>
          ) : (
            guiNetPositions(chart).map((v) => (
              <p key={v.palaceId}>
                {v.resident ? '寄癸参考' : '主癸条件成立'}：{v.name}·{v.direction}，宫数{v.palaceId} → {v.band}。
                {v.resident ? '原中五寄宫位置按实验预设，不能用坤二宫数替代所有原中五取用。' : ''}
              </p>
            ))
          )}
          <p>
            原时干{chart.pillars[3][0]}：
            {chart.pillars[3][0] === '癸'
              ? '六癸时身份，相关时间用语单列，不等于每宫都成立本天盘主癸判式'
              : '当前不是癸时；天盘主癸仍可存在，时柱与天盘落点不是同一条件'}
            。癸属水、承载甲寅；天藏、华盖、地耳等别称按具体段落读，不等于固定方位或癸永远凶。
          </p>
          <p>《奇门法窍》另有“直符旬首加地癸”的取法，此处尚未确定天乙与旬首的对应。</p>
          <a href="https://daizhige.org/易藏/术数/遁甲演义.html" target="_blank" rel="noreferrer">
            演义天网四张格对应注句 ↗
          </a>{' '}
          ·{' '}
          <a href="https://daizhige.org/易藏/术数/奇门法窍.html" target="_blank" rel="noreferrer">
            法窍另一判式及高低注 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？宫制其门、门制其宫与门迫 · 当前依据</summary>
          <p>
            先看克向：门克宫是本局门自身五行克固定宫；宫克门则反过来。所选法窍称门克宫为门迫，宫克门为宫迫；主画布直接写“门克宫·门迫”或“宫克门·宫迫”，不只显示一个易混的迫字。
          </p>
          <p>
            法窍对应原句：“宫制其门不为迫，门制其宫门迫凶。”同篇注释分别列：“宫迫者……此宫克门也。”“门迫者……此门克宫也。”所锁维基文本有不迫门／一作为迫等异文，名目差异不改变实际生克方向。主克客／客克主仅为传统主客类比，不代替本次实际行动角色。
          </p>
          <p>
            例：休门属水落离九火，水克火→门迫；开门属金落离九火，火克金→宫克门。门移宫不改变自身属性；截图第一表的生死门对调，本应用保持生门本位艮八、死门坤二，两者均土。
          </p>
          <table>
            <thead>
              <tr>
                <th>门</th>
                <th>自身五行</th>
                <th>本位</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(doorElements).map(([door, element]) => (
                <tr key={door}>
                  <td>{door}</td>
                  <td>{element}</td>
                  <td>{palaces.find((p) => p.door === door)?.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {canvasMode === 'base' ? (
            <p>本位模式不判本局门迫；切换教学、演示、实时查看当前门实际落宫。</p>
          ) : (
            chart.palaces
              .filter((p) => p.id !== 5)
              .map((p) => {
                const v = doorPalaceRelation(p);
                return (
                  <p key={p.id}>
                    {p.name}·{p.direction}：{p.currentDoor}自身{v.doorElement}／宫{v.palaceElement}→{v.label}。
                    {v.doorControls || v.palaceControls ? '克向条件成立。' : '未命中两种克向；不是整宫无其他限制。'}
                  </p>
                );
              })
          )}
          <p>
            生门、休门、开门本吉不免除门迫等限制；其他格局同时保留，仍需结合月令及所选取用。无克并不自动吉。本页暂未统一各家门宫旺衰判式。
          </p>
          <a href="https://daizhige.org/易藏/术数/奇门法窍.html" target="_blank" rel="noreferrer">
            门迫、宫迫具体注句 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？天目地耳、六甲推兮 · 三层用语与六旬参考</summary>
          <p>
            原句（所锁维基传本）：“天目为客地耳（一作‘为’）主，六甲推合（一作‘兮’）无差理。”所选《秘笈大全》天目地耳段引句有“地目主”等字样，正文仍称地耳；各本字样分别保留。
          </p>
          <table>
            <thead>
              <tr>
                <th>语境</th>
                <th>天目</th>
                <th>地耳</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>方位称谓</td>
                <td>卯</td>
                <td>酉</td>
              </tr>
              <tr>
                <td>三奇六仪别称</td>
                <td>六丁（三奇）</td>
                <td>六癸（六仪），又称华盖位</td>
              </tr>
              <tr>
                <td>六旬参考表</td>
                <td>庚干配支</td>
                <td>戊干配支</td>
              </tr>
            </tbody>
          </table>
          <p>三个层次不合并。目向外观察、耳静中辨听用以助记客／主取象，不同于八神或九星成员。</p>
          <p>
            当前参考时柱{chart.pillars[3]} → 时旬{chart.xun} →{' '}
            {eyeEarProof ? '天目' + eyeEarProof.eye + '、地耳' + eyeEarProof.ear : '表中缺输入'}
            。仅按时旬查所选表，不是已判天盘干落宫；若原占题要求日旬，须另选口径。
            {canvasMode === 'teach' ? '教学时柱手选。' : canvasMode === 'base' ? '本位模式为冻结参考。' : ''}
          </p>
          <table>
            <thead>
              <tr>
                <th>六甲旬</th>
                <th>天目</th>
                <th>地耳</th>
              </tr>
            </thead>
            <tbody>
              {eyeEarTable.map((r) => (
                <tr key={r.xun}>
                  <td>
                    {r.xun}旬{r.xun === chart.xun ? '〔当前时旬〕' : ''}
                  </td>
                  <td>{r.eye}</td>
                  <td>{r.ear}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            《秘笈大全》九胜法对应原文：“甲子旬天目在庚午，地耳在戊辰。”其后依次列五旬如上表。卯酉是固定称谓，六丁六癸是别称，六旬表是随旬变化的干支参考；不能混成一个可用方位。现阶段未绘制天目地耳动态落宫或背向路线，后续空间映射、日时旬取用仍待校核。
          </p>
          <a href="https://daizhige.org/易藏/术数/奇门遁甲秘笈大全.html" target="_blank" rel="noreferrer">
            天目地耳及九胜法对应原文 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？起宫天乙 · 本盘起点与运行步骤</summary>
          <p>
            所选法窍注：“天乙者，直符，即六甲之旬首，统领三奇六仪，加诸时干，到处为之起宫，不可溃乱于用也。”这里讲起宫及运行，不直接判吉凶，不把八神值符代替整个流程。
          </p>
          <ol>
            <li>
              参考时柱：{startingProof.timePillar}；所属旬首{startingProof.xun}。
            </li>
            <li>
              旬首所遁六仪：{startingProof.instrument}；地盘原位{startingProof.origin?.name || '缺输入'}。
            </li>
            <li>
              取本旬领头星门：值符星{startingProof.chiefStar}，值使门{startingProof.chiefDoor}。
              {startingProof.origin?.id === 5
                ? '原位为中五，本应用寄坤预设取坤二本位星门；不把中五原位抹掉。'
                : '取原位宫的本位星门。'}
            </li>
            <li>
              原时干{startingProof.timePillar[0]}，用于定位的干{startingProof.effectiveHourStem}；其地盘位置
              {startingProof.hourPalace?.name || '缺输入'}，
              {startingProof.hourPalace?.id === 5 ? '中五按预设寄位' : '实际定位宫'}
              {startingProof.hostedHourPalace?.name || '缺输入'}。甲时仅按本旬遁仪处理。
            </li>
            <li>
              值符星随时干：本参考盘{startingProof.chiefStar}落{startingProof.starLocation || '缺输入'}。不是八神值符的含义。
            </li>
            <li>
              值使门按旬内时序求宫，再转布外八门：{chart.trace[4]}；本参考盘落{startingProof.doorLocation || '缺输入'}。
            </li>
          </ol>
          <p>
            {canvasMode === 'base'
              ? '本位模式：以上为冻结参考盘的排盘证据，与本位星门目录分别看。'
              : canvasMode === 'teach'
                ? '教学：阴阳遁局数时柱手选，并非真实日期自动盘。'
                : '以上为本模式时刻的实验盘证据。'}
            流程已实现，但独立同预设校盘尚缺；飞伏宫、急从神等具体取用映射仍待核。
          </p>
          <p>
            所锁维基原句：“斗精为使最为贵，起官天乙用无遗。”法窍另作“十精为使用为贵，起宫天乙无须溃。”起官／起宫、斗精／十精的异文分别保留。
          </p>
          <a href="https://daizhige.org/易藏/术数/奇门法窍.html" target="_blank" rel="noreferrer">
            起宫对应注句 ↗
          </a>
        </details>
        <details className="tomb-guide" open={urgency !== 'none'} data-urgency-guide={urgency}>
          <summary>？急缓 · 事项阅读重点</summary>
          <p>对应原句：“急从神兮缓从门，三五反复天道亨。”急缓由本次事项决定，不由阴阳时、月令或格局自动指定。刷新恢复未选。</p>
          <p>
            {urgency === 'urgent'
              ? '急：先阅读所选注本的天乙／值符身份取用。身份映射仍待核，不能把任意八神当作从神；当前只提供已知值符星与八神值符的分开位置，不自动给行动方向。'
              : urgency === 'flexible'
                ? '缓：先看本局开休生与三奇及其支持限制，可研究候选时间；不因单见吉门就认定事情可行。'
                : '未选：正常展示各层，不自动替你判断急缓。'}
          </p>
          <p>
            参考值符星：{chart.chiefStar}；八神值符：{chart.palaces.find((p) => p.deity === '值符')?.name || '缺输入'}
            。这两项身份不同，不作为已核急从神算法。缓时可阅读的吉门：
            {chart.palaces
              .filter((p) => ['开门', '休门', '生门'].includes(p.currentDoor))
              .map((p) => p.currentDoor + '·' + p.name)
              .join('、')}
            （{canvasMode === 'base' ? '冻结参考' : '本局落点'}）。三五反复具体取法仍待核，未画成震三中五路径。
          </p>
          {urgency === 'urgent' && (
            <section data-urgent-reading>
              <h4>急 · 已知身份与待核项</h4>
              <p>
                值符星：{urgencyProof.chiefStar.name}，参考落宫{urgencyProof.chiefStar.palaces.join('、') || '未取到'}
                。八神值符：{urgencyProof.spiritChief.join('、') || '缺输入'}
                。两套身份分开列出，不以其中任一项擅自代替原注所称天乙。
              </p>
              <p>天乙／六戊从神的对应映射：待核。当前未判“可用方向”；急不是自动吉，也不取消刑墓迫制等限制。</p>
            </section>
          )}
          {urgency === 'flexible' && (
            <section data-flexible-reading>
              <h4>缓 · 三吉门同宫依据</h4>
              <p>
                {canvasMode === 'base'
                  ? '以下是冻结参考盘的实际数据，与图上的本位八门目录分开；切换教学、演示或实时查看相应本局。'
                  : '以下为本局三吉门的输入与已接入条件。'}{' '}
                不把未命中的规则概括成没有风险，完整旺衰与取用仍缺校核。
              </p>
              {urgencyProof.doors.map((d) => (
                <details key={d.palace} data-flexible-palace={d.palace}>
                  <summary>
                    {d.door} · {d.palace} · {d.direction}
                  </summary>
                  <p>
                    天盘主干{d.heaven}，地盘{d.earth}；主干三奇{d.mainWonder ? '有' : '未见'}。寄干{d.resident || '无'}
                    仅单列参考，不代替主干。
                  </p>
                  <p>已接入击刑／三奇入墓：{d.restrictions.length ? d.restrictions.join('、') : '本盘未见上述限制'}。</p>
                  <p>
                    并列命中条件：{d.conditions.length ? d.conditions.map((c) => c.name).join('、') : '暂无已接入条件命中'}
                    。不是支持分数，含不同性质的条件，必须逐项读。
                  </p>
                  {d.conditions.map((c) => (
                    <p key={c.name}>
                      {c.name}：{c.proof.map((p) => p.input + '＝' + p.value + '；' + p.reason).join('。')}
                    </p>
                  ))}
                  <p>事情可等时，可比较后续时段的门、奇和限制。</p>
                </details>
              ))}
            </section>
          )}
          <a href="https://zh.wikisource.org/w/index.php?title=煙波釣叟歌&amp;oldid=1336835" target="_blank" rel="noreferrer">
            急从神缓从门原句 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？阳星阴星与宫卦阴阳 · 独立分类</summary>
          <p>
            歌诀原句：“蓬任冲辅禽阳星，英芮柱心阴宿名。”阳星为天蓬、天任、天冲、天辅、天禽；阴星为天英、天芮、天柱、天心。星移宫仍保留自身分类。天蓬阳星却是大凶星，天心阴星却是上吉星；阴阳不是吉凶。
          </p>
          <p>
            当前宫位标签采用八卦的卦性口径：乾坎艮震为阳卦宫（六、一、八、三），坤巽离兑为阴卦宫（二、四、九、七）。中五无八卦，不强配宫卦阴阳；天禽仍按歌诀为阳星。固定宫卦不随星移动改变。
          </p>
          <p>
            截图把坤二、巽四标阳，与这里的八卦口径不同。其所称“宝鉴”的数字／时气宫分法尚未定位原文，未自动套用；不能从截图推导星性。五阳时／五阴时、阴阳遁、普通天干阴阳也各为不同分组。
          </p>
          {chart.palaces
            .filter((p) => p.id !== 5)
            .map((p) => (
              <p key={p.id}>
                {p.name}·{p.direction}：{palaceTrigramPolarity(p.id)}；{p.currentStar}·{starPolarity(p.currentStar) || '待核'}（
                {canvasMode === 'base' ? '本位参考' : '本局落点'}）。仅记录分类，不推吉凶或生克结论。
              </p>
            ))}
          <a href="https://zh.wikisource.org/w/index.php?title=煙波釣叟歌&amp;oldid=1336835" target="_blank" rel="noreferrer">
            歌诀阳星阴星原句 ↗
          </a>{' '}
          ·{' '}
          <a href="https://www.shidianguji.com/zh/book/SK0074/chapter/1lxf21jvss83t" target="_blank" rel="noreferrer">
            说卦父母六子卦性注 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？四象 · 固定方位，与八神不同体系</summary>
          <p>
            四象固定对应：东青龙木、南朱雀火、西白虎金、北玄武水。八方底图四正位显示成员，四隅留空；拖圈只改变内外次序，换盘不改变四象方位。网格表示固定底图，五行属于所选四象对应，颜色不表示吉凶。
          </p>
          <p>
            本局八神随值符起点与阴阳遁排布，白虎可落南方；十二天将另按其规则排。四象白虎、八神白虎、十二天将白虎同名但不合并。白虎猖狂等干格只借名称取象，不要求四象或八神白虎同宫。
          </p>
          <p>
            原句：《礼记·曲礼上》“前朱鸟而后玄武，左青龙而右白虎。”本图南上北下，东在左、西在右。四象标示固定方位的传统象征，不同于八神五行。
          </p>
          <a href="https://www.dpm.org.cn/collection/impres/232030.html" target="_blank" rel="noreferrer">
            故宫博物院 · 四象方位与五行 ↗
          </a>{' '}
          ·{' '}
          <a href="https://ctext.org/text.pl?if=gb&amp;node=9535&amp;show=parallel" target="_blank" rel="noreferrer">
            《礼记》对应原句 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？古代五星 · 太白荧惑与庚丙借象</summary>
          <p>
            图中干盘的庚旁标太白、丙旁标荧惑。歌诀借太白指庚、借荧惑指丙，盘上按庚、丙的落宫显示。固定方位、宫位与现有八宫样式不变。
          </p>
          <table>
            <thead>
              <tr>
                <th>古名</th>
                <th>现代天体</th>
                <th>传统五行</th>
                <th>辨析</th>
              </tr>
            </thead>
            <tbody>
              {ancientStars.map((star) => (
                <tr key={star.name}>
                  <td>
                    {star.name}
                    {star.name === '镇星' ? '（填星）' : ''}
                  </td>
                  <td>{star.planet}</td>
                  <td>{star.element}</td>
                  <td>{star.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            白入荧：天盘庚加地盘丙；荧入白：天盘丙加地盘庚。先看上下盘顺序，再核同宫。歌诀借金火谈传统占贼来去；本页只解释结构，不将它转换成现实进退指令。实际天象中的行星接近与奇门干格不能互相代替。
          </p>
          <p>
            五星是行星名，奇门九星、八神、二十八宿分别是其他名目体系。本页未接入行星历表，不绘制“实时星体方向”；传统五行对应属古代五星分类体系。
          </p>
          <a href="https://www.xao.cas.cn/xwdt/kxpj/202404/t20240426_7135733.html" target="_blank" rel="noreferrer">
            新疆天文台 · 古代五星对照 ↗
          </a>{' '}
          ·{' '}
          <a href="https://zh.wikisource.org/zh-hans/煙波釣叟歌" target="_blank" rel="noreferrer">
            《烟波钓叟歌》庚丙相加原文 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？三遁 · 当前同宫依据</summary>
          <p>
            天遁＝天盘丙＋生门＋地盘丁；地遁＝天盘乙＋开门＋地盘己；人遁＝天盘丁＋休门＋八神太阴。三个条件须在同一宫，上下盘不能交换。按天盘主干判，寄干不代替；五阴时的地盘阅读重点也不改变判式。
          </p>
          <p>
            “遁”在原典用于藏形遁迹、隐遁避让，也见于兴兵、出入、营建等取用。天、地、人是三遁的传统组合名与取象。现代可借低调准备、减少暴露、顺势掩护来理解。
          </p>
          {canvasMode === 'base' ? (
            <p>本位模式不判三遁；切换教学、演示或实时查看本局落宫。</p>
          ) : (
            escapeSpecs.map((spec) => {
              const proofs = chart.palaces.filter((p) => p.id !== 5).map((p) => ({p, v: threeEscape(p, spec.name)}));
              const hits = proofs.filter((x) => x.v.matched);
              return (
                <details key={spec.name}>
                  <summary>
                    {spec.name}：{hits.length ? hits.map((x) => x.p.name + '·' + x.p.direction).join('、') : '当前未命中'}
                  </summary>
                  {proofs.map(({p, v}) => (
                    <p key={p.id}>
                      {p.name}：
                      {v.conditions.map((c) => c.input + '（' + c.reason + '）' + (c.value === 'true' ? '✓' : '×')).join('；')}{' '}
                      → {v.complete ? (v.matched ? '条件成立' : '条件未齐') : '缺少本局条件，暂无法判断'}。
                    </p>
                  ))}
                </details>
              );
            })
          )}
          <p>
            例：同宫天盘丁、休门、八神太阴＝人遁，也满足真诈；若换生门仍可能是真诈，却不再是人遁。单独见生门或三奇不算三遁；不同宫的成员不能拼成一遁。成立只表示这一组条件齐全，还要并看击刑、入墓、门迫及所选取用规则。
          </p>
          <details>
            <summary>九遁延伸 · 风云龙虎神鬼（配法与检测范围）</summary>
            <p>
              九遁＝天地人三遁＋风、云、龙、虎、神、鬼六遁。本页先突出三遁，是学习层次安排，不表示其余六遁在所有流派都不重要。以下只列《奇门法窍》所选注本配法供阅读对照；三门指开、休、生之一。余书九遁47列式、费书九遁10个条件分支，以及本地法窍风云虎配法均已接入，并按来源分列。下表保留法窍基本配法；同名的其他作者配法可点击词条查看。
            </p>
            <table>
              <thead>
                <tr>
                  <th>名目</th>
                  <th>所选注本的同宫配法</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['风遁', '三门＋天盘辛＋地盘己'],
                  ['云遁', '三门＋天盘乙＋地盘辛'],
                  ['龙遁', '休门＋天盘乙，临坎宫'],
                  ['虎遁', '三门＋天盘辛，临艮宫'],
                  ['神遁', '生门＋天盘丙＋八神九天'],
                  ['鬼遁', '开门＋天盘乙＋八神九地']
                ].map(([name, recipe]) => (
                  <tr key={name}>
                    <td>{name}</td>
                    <td>{recipe}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              风云龙虎与神鬼皆为传统九遁的借象格名。异本有不同门、干、宫配法，不能混抄后组成“通用九遁”；不按名称追加五行或吉凶颜色。
            </p>
          </details>
          <a href="https://daizhige.org/易藏/术数/奇门法窍.html" target="_blank" rel="noreferrer">
            《奇门法窍》三遁与九遁注 ↗
          </a>{' '}
          ·{' '}
          <a href="https://zh.wikisource.org/zh/奇门宝鉴御定" target="_blank" rel="noreferrer">
            《御定奇门宝鉴》三遁释义 ↗
          </a>
        </details>
        <details className="tomb-guide">
          <summary>？三奇入墓 · 当前依据</summary>
          <p>
            按所选图示及《遁甲演义》引王璋表：乙临坤二（未）、丙临乾六（戌）、丁临艮八（丑）。检测天盘主干与单列寄干；一奇命中即可标该奇入墓，不要求三奇同时成立。
          </p>
          {canvasMode === 'base' ? (
            <p>本位模式不判当前入墓。</p>
          ) : tombHits(chart).length ? (
            tombHits(chart).map((h) => (
              <p key={h.stem}>
                {h.resident ? '寄干' : '主干'}
                {h.stem} → {h.name}·{h.direction} → 墓支{h.branch}，{h.stem}奇入墓。
              </p>
            ))
          ) : (
            <p>当前参考盘未命中所选三奇入墓条件。</p>
          )}
          <p>
            例：丙落乾六；乾宫含戌，所选口径丙墓于戌。入墓不是固定山名或五行改变。三奇入墓与时干入墓分别判；门星入墓仍未接入。不同传本对乙、丁的墓宫有差异，不混用。传统用途为用兵、出行等条件判断，不单凭入墓判整盘吉凶。
          </p>
          <a href="https://www.shidianguji.com/book/SK1616/chapter/1l9lopdno0utc" target="_blank" rel="noreferrer">
            《遁甲演义》三奇入墓原文 ↗
          </a>
        </details>
        <details className="strike-guide">
          <summary>？六仪击刑 · 当前依据</summary>
          <p>
            采用《御定奇门宝鉴》正文：戊震三、己坤二、庚艮八、辛离九、壬癸巽四。判天盘六仪（包括单列寄干）与固定宫内地支的刑关系；不判地盘干，不是五行相克，也不是反吟。
          </p>
          {canvasMode === 'base' ? (
            <p>本位模式不判当前击刑。</p>
          ) : strikeHits(chart).length ? (
            strikeHits(chart).map((h) => (
              <p key={h.stem}>
                {h.resident ? '寄干' : '主干'}
                {h.stem}遁{h.jia} → {h.name}·{h.direction} → {h.relation}，击刑条件成立。
              </p>
            ))
          ) : (
            <p>当前参考盘未命中所选六仪击刑条件。</p>
          )}
          <p>
            例：庚承载甲申，落艮八；艮含寅，申刑寅。寄干位置按本应用寄坤预设，不当作永久方位。原典用于传统用兵、出行等条件判断；不单凭击刑作整宫或整盘吉凶结论。异本有其他对应，未混用。
          </p>
          <a href="https://zh.wikisource.org/zh-hans/奇门宝鉴御定" target="_blank" rel="noreferrer">
            释六仪击刑原文 ↗
          </a>
        </details>
        <details className="return-relations-guide">
          <summary>？游三避五、反吟与伏吟</summary>
          <p>教学说明：猝然有难 → 天马（快速移动的传统象意）→ 不能乱跑 → 游三避五。三为生气，趋之；五为死气，避之。</p>
          <p>
            原典核对进度：《图书集成》卷707与《元灵经》给出甲己日丙寅（第三时）和戊辰（第五时）的时辰例；《御定奇门宝鉴》另列日游避、旬符游避。时序结果如何加临当前天地盘，尚缺完整可复算盘例。当前生气、死气落宫与方位：待核，未绘制。三、五不等同固定震三、中五，也不以生门、死门代替。
          </p>
          <p>伏吟：星或门回本位；反吟：星或门到本位对宫。星门分别判断，画布格内显示单宫命中。本位绘图不自动判伏吟。</p>
          {['星伏吟', '星反吟', '门伏吟', '门反吟'].map((name) => {
            const hits = chart.palaces.filter(
              (p) => p.id !== 5 && p.results.some((x) => x.name === name && x.status === 'matched')
            );
            return (
              <p key={name}>
                {name}：
                {canvasMode === 'base'
                  ? '本位模式不作当前判定'
                  : hits.length === 8
                    ? '外八宫全部成立'
                    : hits.length
                      ? `单宫命中${hits.length}/8：${hits.map((p) => p.name).join('、')}`
                      : '未命中'}
                。
                {canvasMode !== 'base' &&
                  hits
                    .map((p) => {
                      const h = p.results.find((x) => x.name === name && x.status === 'matched')!;
                      return p.name + '：' + h.conditions.map((c) => c.input).join('；');
                    })
                    .join('。')}
              </p>
            );
          })}
          <p>天禽寄宫单列，不纳入“九星全盘成立”的断言。以上为实验引擎的几何关系；原典对六甲时等另有传本条件，暂未统一实现。</p>
          <a href="https://zh.wikisource.org/zh-hans/奇门宝鉴御定" target="_blank" rel="noreferrer">
            反吟伏吟与游避异说原文 ↗
          </a>
        </details>
        <details>
          <summary>？天马方 · 当前推导</summary>
          <p>《奇门法窍》卷六天马方段：月将加占时，取太冲所临方。太冲是月将，不是九星天冲；它同时是天三门成员。</p>
          <p>
            {canvasMode === 'base'
              ? '本位模式只标身份；切换教学、演示或实时模式查看当前天马方。'
              : (() => {
                  const at = placeMonthGeneral(activeGeneral, chart.pillars[3][1]).indexOf('太冲');
                  const loc = branchLocations[at];
                  return `月将${activeGeneral}加${chart.pillars[3][1]}时 → 太冲落${loc.branch} → ${loc.direction} · ${loc.palace}，即本参考盘天马方。`;
                })()}
          </p>
          <p>传统用途为出行、避难择方；此处呈现该口径的排布结果。太冲自身属木，不随落宫改变，天马方不额外配五行。</p>
          <a href="https://dclef.com/xuanxuedocs/奇门法窍/005卷六.html" target="_blank" rel="noreferrer">
            天马方原文 ↗
          </a>
        </details>
        <p>
          固定圈和九宫大边框保持静止。圆盘年轮联动在整圈同角度移位时轻转；方盘宫位联动会带动信息格底色、纹理和主体沿外围八宫移动。文字移宫只移动主体与所属角标。十二长生反转、十二天将顺逆切换时，逐个名词沿本圈轨道到达新位置，避开圆心和中宫；真正新增或消失的成员、宫位条件事件仍在实际宫位淡入淡出。密集时减少独立标识动画。关闭换盘动画或系统减少动态效果后立即更新，不播放动画。没有常驻动效。
        </p>
        <div className="ring-state-legend">
          <span className="fixed-frame-key">
            <i aria-hidden="true" />
            固定：双线边框 · 方钉 · 网格
          </span>
          <span>动态：仅实际变化时过渡</span>
          <span>◇ 待排方：仅名目参考</span>
        </div>
      </section>
    </div>
  );
}
