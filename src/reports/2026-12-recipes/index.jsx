import React, { useEffect, useState } from 'react'
import { recipes } from './recipes.js'
import './recipes.css'

const categories = ['全部', ...new Set(recipes.map(r => r.group))]
const normalize = s => s.toLowerCase().replace(/\s/g,'')

async function compress(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 15*1024*1024) throw Error('请选择不超过 15 MB 的 JPG、PNG 或 WebP 图片。')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1,1600/Math.max(bitmap.width,bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1,Math.round(bitmap.width*scale))
  canvas.height = Math.max(1,Math.round(bitmap.height*scale))
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
  bitmap.close()
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('图片压缩失败')), 'image/jpeg',0.84))
}

function Gallery({name}) {
  const [images,setImages] = useState([])
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [loaded,setLoaded] = useState(false)
  const endpoint = '/api/recipe-photos/'+encodeURIComponent(name)
  async function request(method, suffix='', body) {
    const res = await fetch(endpoint+suffix, {
      method, body, headers:method==='DELETE'?{'X-Delete-Key':localStorage.getItem('photo:'+suffix)}:{}, cache:'no-store', redirect:'error'
    })
    if(res.status===409) throw Error('每道菜最多保存 12 张照片。')
    if(!res.ok || !res.headers.get('content-type')?.includes('application/json'))
      throw Error('照片服务暂不可用，请稍后重试。')
    return res.json()
  }
  async function sync(action) {
    setBusy(true)
    setError('')
    try {
      if(action) await action()
      const list = await request('GET')
      setImages(list)
      setLoaded(true)
    } catch(e) { setError(e.message || '请检查网络或图片格式，刷新后重试。') }
    finally { setBusy(false) }
  }
  useEffect(()=>{ sync() },[name])
  function owns(id) {
    try { return Boolean(localStorage.getItem('photo:/'+id)) } catch { return false }
  }
  return <section>
    <h3>成品照片</h3>
    <small>上传的照片将公开展示。只有上传时使用的浏览器可以删除，请勿上传隐私信息。</small>
    <button disabled={busy} onClick={()=>sync()}>刷新照片</button>
      <div className="rc-photos">{images.map(({src,id},i) => <figure key={id}>
        <img src={src} alt={name+' 成品 '+(i+1)}/>
        {owns(id) && <button disabled={busy} onClick={() => window.confirm('从服务器删除这张照片？所有设备将同步删除。') && sync(async()=>{ await request('DELETE','/'+id); localStorage.removeItem('photo:/'+id) })}>删除照片</button>}
      </figure>)}</div>
      {loaded && <label>上传照片　<input disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>{
        const files = Array.from(e.target.files)
        e.target.value=''
        if(files.length+images.length>12) return setError('每道菜最多保存 12 张照片。')
        if(files.length) sync(async () => {
          for(const file of files) {
            const blob = await compress(file)
            const {id, deleteKey} = await request('POST','',blob)
            localStorage.setItem('photo:/'+id,deleteKey)
          }
        })
      }}/></label>}
      <small>{busy?'正在同步…':'每张最多 15 MB，支持 JPG、PNG、WebP。压缩后上传至服务器。'}</small>
    {error && <p role="alert">{error}</p>}
  </section>
}

const cuisines = ['中餐','西餐','日料','印度风味','墨西哥风味','苏帮菜','粤菜','法餐','意餐']
const popular = ['猪肉','牛肉','鸡肉','鱼肉','蘑菇','番茄','鹰嘴豆','咖啡']
const allTags = [...new Set([...cuisines,...popular,...recipes.flatMap(r=>r.tags)])]

export default function Recipes() {
  const initial = recipes.find(r=>r.name===new URLSearchParams(typeof window==='undefined'?'':window.location.search).get('dish'))
  const [query,setQuery] = useState('')
  const [category,setCategory] = useState('全部')
  const [choice,setChoice] = useState(initial || recipes[0])
  const [tags,setTags] = useState(()=>new URLSearchParams(typeof window==='undefined'?'':window.location.search).getAll('tag').filter(t=>allTags.includes(t)))
  const [expanded,setExpanded] = useState(false)
  const terms = query.toLowerCase().split(/[\s#，,]+/).filter(Boolean)
  const matches = recipes.filter(r => {
    const text = normalize([r.name,r.ingredients,r.group,...r.steps,...r.tags].join(' '))
    return tags.every(t=>r.tags.includes(t)) && terms.every(t=>text.includes(t))
  })
  function toggle(t) {
    setTags(prev=>prev.includes(t)?prev.filter(v=>v!==t):[...prev,t])
  }
  function chip(t) {
    return <button key={t} aria-pressed={tags.includes(t)} onClick={()=>toggle(t)}>#{t}</button>
  }
  function reset() { setCategory('全部'); setQuery(''); setTags([]) }
  const subset = group => matches.filter(r=>group==='全部'||r.group===group)
  const results = subset(category)
  const dish = results.includes(choice) ? choice : results[0]
  useEffect(()=>{
    const url = new URL(location.href)
    if(dish) url.searchParams.set('dish',dish.name)
    else url.searchParams.delete('dish')
    url.searchParams.delete('tag')
    tags.forEach(t=>url.searchParams.append('tag',t))
    history.replaceState(history.state,'',url)
  },[dish,tags])
  return <main className="cookbook">
    <header><span>厨房手记　/　{recipes.length} 份配方</span><h1>菜谱</h1>
      <input type="search" aria-label="搜索菜谱" placeholder="搜菜名、食材、做法或 #标签" value={query} onChange={e=>setQuery(e.target.value)}/>
    </header>
    <div className="rc-tabs">{categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c} · {subset(c).length}</button>)}</div>
    <section className="rc-filters" aria-label="标签筛选">
      <div><strong>标签筛选</strong>　多选取交集 · {results.length} 份
        <button onClick={reset}>清空筛选</button></div>
      <div>菜系 {cuisines.map(chip)}</div>
      <div>食材等 {allTags.filter(t=>!cuisines.includes(t)&&(expanded||popular.includes(t)||tags.includes(t))).map(chip)}
        <button aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'收起':'更多标签'}</button>
      </div>
    </section>
    {!dish ? <button onClick={reset}>没有找到菜谱，重置筛选</button> :
    <div className="rc-grid">
      <nav aria-label="菜名索引" key={category+query+tags.join()}>{results.map(r=>
        <button key={r.name} aria-pressed={r===dish} onClick={()=>setChoice(r)}>{r.name}</button>)}</nav>
      <article>
        <span>{dish.group}</span><h2>{dish.name}</h2>
        <div className="rc-chips">{dish.tags.map(chip)}</div>
        <h3>用料</h3><p>{dish.ingredients}</p>
        <h3>做法</h3><ol>{dish.steps.map(step=><li key={step}>{step}</li>)}</ol>
        <Gallery key={dish.name} name={dish.name}/>
      </article>
    </div>}
  </main>
}
