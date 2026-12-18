import { films } from './films.js'
export const sources = {
  city: 'https://www.shanghai.gov.cn/nw23216/20200820/0001-23216_19050.html',
  culture: 'https://www.meet-in-shanghai.net/cn/intangible-cultural-heritage/chinese-clothing-buckle-making-skills-729885/',
}

export const categories = ['直角扣', '琵琶扣', '花扣', '钮头']

export const works = [
  { id: 'straight', name: '一字扣', category: '直角扣', art: 0, course: 'cord', feature: '横向轮廓简洁，扣头与扣环分置两侧。', use: '适合用于观察衣襟的基础开合结构。' },
  { id: 'corner', name: '直角扣结构示意', category: '直角扣', art: 1, course: 'cord', feature: '布条转折后形成清楚的边角。', use: '用于比较转角位置与衣襟边缘的关系。' },
  filmWork(2),
  { id: 'pipa-layer', name: '双层琵琶轮廓', category: '琵琶扣', art: 3, course: 'pipa', feature: '在外轮廓内再排一圈，便于观察相邻布条间距。', use: '用于练习较规整的内外两层盘形。' },
  { id: 'flower', name: '花瓣扣', category: '花扣', art: 4, course: 'flower', feature: '布条绕出连续的花瓣形。', use: '可作为衣襟的花形装饰。' },
  filmWork(5),
  { id: 'leaf', name: '叶片形盘扣', category: '花扣', art: 6, course: 'flower', feature: '布条由圆弧过渡到收尖的端部。', use: '用于练习衣襟装饰中的曲线与尖角。' },
  { id: 'cloud', name: '云纹造型练习', category: '花扣', art: 7, course: 'flower', feature: '数段弧线依次回卷，形成连贯的起伏。', use: '用于观察回卷线条的节奏与间距。' },
  { id: 'twin', name: '双环造型练习', category: '花扣', art: 8, course: 'flower', feature: '两个相连的环形形成简洁的重复轮廓。', use: '用于练习保持相邻弧线大小一致。' },
  { id: 'plum', name: '梅瓣造型练习', category: '花扣', art: 9, course: 'flower', feature: '围绕中心排出数个大小接近的花瓣。', use: '用于观察中心点与花瓣的位置关系。' },
]

function filmWork(art) {
  const {id,name,feature,use}=films.find(f=>f.art===art)
  return { id,name,feature,use,art,category:art===2?'琵琶扣':art===11?'钮头':'花扣',course:'film-'+id,film:true }
}
works.push(filmWork(10),filmWork(11))
works.push(
  {id:'diamond-loop',art:12,name:'双菱形转角练习',category:'直角扣',course:'cord',feature:'内外两道菱形共用一条中轴，左右接水平袢条。',use:'沿对襟中线摆放，比较四个转角的留量。'},
  {id:'pinwheel-loop',art:13,name:'风车四瓣练习',category:'花扣',course:'flower',feature:'四瓣朝同一方向回旋，每瓣的收口都回到中心。',use:'适合在素色衣襟上观察旋转方向与疏密。'},
  {id:'bow-loop',art:14,name:'四环结饰练习',category:'花扣',course:'flower',feature:'左右各分上下两环，中间以波形线相连。',use:'在横向襟边试排，检查两侧外缘是否齐平。'}
)
export const featured=films.map(f=>works[f.art])
export const catalog=[...featured,...works.filter(w=>!w.film)]
export const courses = [
  ...films.map(f=>({
    id:'film-'+f.id, film:f.id, art:f.art, name:f.name+'的盘法', intro:f.caption, supplies:f.supplies,
    steps:f.steps.map(([time,title,body,tip])=>({time,title,body,tip,art:f.art}))
  })),
  {
    id: 'cord', name: '布条准备与试扣', intro: '从认识扣头和扣环开始，做一次基础开合练习。',
    supplies: '练习布条、现成扣头、两块样布、针线、剪刀、尺、纸样', art: 0,
    steps: [
      { title: '准备练习布条', body: '用尺在练习布上标出等宽的长条，剪下后把两侧毛边向内折，试着缝成宽度均匀的布条。', tip: '先用废布试缝，检查折边是否包住毛边。', art: 0 },
      { title: '比对扣头与扣环', body: '用练习布条试出扣环，把已备好的扣头放在旁边比较，按实际大小调整环口。', tip: '用样布测试能否穿过环口，并检查扣合后是否容易滑出。', art: 8 },
      { title: '在样布上测试', body: '将扣头与扣环分别定位在两块样布边缘，临时缝住，再合拢并解开几次。', tip: '两侧位置应相互对齐，开合时留意布面是否起皱。', art: 1 },
    ],
  },
  {
    id: 'pipa', name: '琵琶轮廓练习', intro: '沿着窄口与宽腹的轮廓，练习均匀盘绕。',
    supplies: '练习布条、针线、纸样、定位用夹子', art: 2,
    steps: [
      { title: '在纸样上标出外形', body: '在纸上画出一端窄、另一端宽的轮廓。把窄口朝向衣襟中线，标出最宽处的两个点。', tip: '先检查两侧轮廓是否顺畅。', art: 2 },
      { title: '从外圈盘到内圈', body: '把布条沿外轮廓放好，再沿相邻的一圈往里绕，必要时用夹子临时定位。', tip: '转弯时放慢动作，让内外圈尽量保持均匀的间距。', art: 3 },
      { title: '从背面固定', body: '检查正面轮廓后，在相邻布条的接触处从背面点缝固定，再处理末端。', tip: '边固定边检查轮廓，避免拉线过紧使宽腹变形。', art: 3 },
    ],
  },
  {
    id: 'flower', name: '花瓣盘绕练习', intro: '用重复弧线练习控制花瓣大小和位置。',
    supplies: '练习布条、针线、纸样、定位用夹子', art: 4,
    steps: [
      { title: '标记中心与瓣尖', body: '在纸样上标出中心点和各瓣尖的位置，先确认花瓣间距。', tip: '中心点和瓣尖可作为摆放布条的参照。', art: 4 },
      { title: '逐瓣回绕', body: '将布条从中心附近引向瓣尖，顺着弧线折返，再绕下一瓣。', tip: '绕好一瓣就对照纸样检查，避免误差累积。', art: 9 },
      { title: '整理并固定造型', body: '检查花瓣的大小和排布，整理接触处，再从背面点缝固定。', tip: '先调整线条，再固定末端。', art: 9 },
    ],
  },
]

export { questions } from './quizSeed.js'

export const postTypes = ['作品分享', '制作求助']
export const postStatuses = { pending: '待审核', approved: '已通过', rejected: '已退回' }

export const seedPosts = [
  { id: 'first-knot', owner: 'sample', author: '练习档案', type: '作品分享', title: '第一次排出完整的琵琶轮廓', body: '我先沿纸样摆出外圈，再绕内圈。每绕一段就对着纸样看一下，最宽处比较容易跑偏。', images: [], status: 'approved', date: '示例帖子' },
  { id: 'flower-tips', owner: 'sample', author: '练习档案', type: '制作求助', title: '花瓣总是一边大一边小，可以怎么调整？', body: '我想练一对对称的花瓣，但绕到第二瓣时，第一瓣也会被布条扯歪。大家会在哪些地方先做临时定位？', images: [], status: 'approved', date: '示例帖子' },
]

export const seedEvents = [
  { id: 'open-studio', title: '一枚盘扣的起点', mode: '线下体验', location: '教学演示教室（模拟）', description: '认识扣头与扣环，练习准备布条与基础开合。', time: '2027-03-27T14:00', deadline: '2027-03-25T18:00', capacity: 12, status: 'open' },
  { id: 'pattern-online', title: '读懂盘扣的三种轮廓', mode: '线上分享', location: '线上演示会议（模拟）', description: '通过样式图比较直角扣、琵琶扣与花扣的轮廓。', time: '2027-04-10T15:00', deadline: '2027-04-08T18:00', capacity: 20, status: 'open' },
]
