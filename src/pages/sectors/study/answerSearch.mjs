const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
export function searchAnswers(query,answers,phrases){
 const q=normalize(query)
 if(!q)return answers
 const words=q.split(' ').filter(w=>!['what','my','the','is','on','of','does','and','in','how','was','did'].includes(w))
 return answers.map(answer=>{
  const labels=phrases[answer.topic]??[]
  const title=normalize(answer.name)
  const body=normalize([title,...labels,answer.description].join(' '))
  const score=labels.some(s=>normalize(s)===q)?4:title.includes(q)?3:labels.some(s=>normalize(s).includes(q))?2:
    words.length&&words.every(w=>body.includes(w))?1:0
  return {answer,score}
 }).filter(row=>row.score).sort((a,b)=>b.score-a.score).map(row=>row.answer)
}
