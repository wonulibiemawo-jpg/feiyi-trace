import {computed} from 'vue'
import stills from 'virtual:film-stills'
import {demo} from './demoStore'
import {films} from './films'
import {courses,works} from './pankou'
import {mediaUrl,chapterTime} from './media'

export const teaching=computed(()=>{
  const {content,media=[]}=demo.value
  const byId=new Map(media.map(m=>[m.id,m]))
  return films.flatMap(f=>{
    const c=(content?.courses||courses).find(c=>c.film===f.id)
    if(!c)return []
    const video=byId.get('video-'+c.id)
    if(!video&&!__LOCAL_FILMS__.includes(f.id))return []
    const photo=byId.get('photo-'+f.id)
    const work=(content?.works||works).find(w=>w.id===f.id)
    return [{...f,name:work?.name||f.name,caption:c.intro,supplies:c.supplies,
      credit:video?.credit||'本站家庭实拍',videoUrl:mediaUrl(video||{file:f.id+'.mp4'}),duration:video?.duration||f.duration,
      cover:photo?mediaUrl(photo):stills[f.id+'.jpg'],
      steps:c.steps.map((s,i)=>{
        const image=byId.get('step-'+c.id+'-'+i)
        return [chapterTime(s.time,video?.duration||f.duration),s.title,s.body,s.tip,image?mediaUrl(image):s.frame===null?'':stills[f.id+'-'+(s.frame??i)+'.jpg'],s.practice!==false]
      })}]
  })
})
