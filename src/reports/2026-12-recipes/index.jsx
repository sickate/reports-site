import React, { useEffect, useState } from 'react'
import { recipes } from './recipes.js'
import './recipes.css'

const categories = ['全部', ...new Set(recipes.map(r => r.group))]
const normalize = s => s.toLowerCase().replace(/\s/g,'')

async function compress(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 15*1024*1024) throw Error()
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
  const [key,setKey] = useState(()=>{ try { return window.sessionStorage.getItem('recipe-key') || '' } catch { return '' } })
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [loaded,setLoaded] = useState(false)
  const endpoint = '/api/recipe-photos/'+encodeURIComponent(name)
  async function request(method, suffix='', body) {
    const res = await fetch(endpoint+suffix, {
      method, body, headers:{Authorization:'Bearer '+key}, cache:'no-store', redirect:'error'
    })
    if(res.status===401) {
      try { sessionStorage.removeItem('recipe-key') } catch { /* session storage disabled */ }
      setKey('')
      throw Error('相册口令有误。')
    }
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
      try { sessionStorage.setItem('recipe-key',key) } catch { /* session storage disabled */ }
    } catch(e) { setError(e.message || '请检查网络或图片格式，刷新后重试。') }
    finally { setBusy(false) }
  }
  useEffect(()=>{
    if(key) sync()
  },[key])
  function lock() {
    try { sessionStorage.removeItem('recipe-key') } catch { /* session storage disabled */ }
    setKey('')
    setLoaded(false)
    setImages([])
    setError('')
  }
  return <section>
    <h3>成品照片</h3>
    {!key ? <form onSubmit={e=>{
      e.preventDefault()
      setKey(e.currentTarget.elements.album.value.trim())
    }}>
      <input type="password" aria-label="相册口令" name="album" placeholder="相册口令" required pattern="[a-f0-9]{48}" autoComplete="current-password"/>
      <button>打开相册</button>
      <small>用同一个口令在不同设备上查看和上传照片。</small>
    </form> : <>
      <button disabled={busy} onClick={()=>sync()}>刷新照片</button>
      <button disabled={busy} onClick={lock}>退出相册</button>
      <div className="rc-photos">{images.map(({src,id},i) => <figure key={id}>
        <img src={src} alt={name+' 成品 '+(i+1)}/>
        <button disabled={busy} onClick={() => window.confirm('从服务器删除这张照片？所有设备将同步删除。') && sync(()=>request('DELETE','/'+id))}>删除照片</button>
      </figure>)}</div>
      {loaded && <label>上传照片　<input disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>{
        const files = Array.from(e.target.files)
        e.target.value=''
        if(files.length+images.length>12) return setError('每道菜最多保存 12 张照片。')
        if(files.length) sync(async () => {
          for(const file of files) {
            const blob = await compress(file)
            await request('POST','',blob)
          }
        })
      }}/></label>}
      <small>{busy?'正在同步…':'每张最多 15 MB，支持 JPG、PNG、WebP。压缩后上传至服务器。'}</small>
    </>}
    {error && <p role="alert">{error}</p>}
  </section>
}

export default function Recipes() {
  const initial = recipes.find(r=>r.name===new URLSearchParams(typeof window==='undefined'?'':window.location.search).get('dish'))
  const [query,setQuery] = useState('')
  const [category,setCategory] = useState('全部')
  const [choice,setChoice] = useState(initial || recipes[0])
  const matches = recipes.filter(r => normalize([r.name,r.ingredients,r.group,...r.steps].join(' ')).includes(normalize(query)))
  const subset = group => matches.filter(r=>group==='全部'||r.group===group)
  const results = subset(category)
  const dish = results.includes(choice) ? choice : results[0]
  useEffect(()=>{
    const url = new URL(location.href)
    if(dish) url.searchParams.set('dish',dish.name)
    else url.searchParams.delete('dish')
    history.replaceState(history.state,'',url)
  },[dish])
  return <main className="cookbook">
    <header><span>厨房手记　/　{recipes.length} 份配方</span><h1>菜谱</h1>
      <input type="search" aria-label="搜索菜谱" placeholder="搜菜名、食材或做法" value={query} onChange={e=>setQuery(e.target.value)}/>
    </header>
    <div className="rc-tabs">{categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c} · {subset(c).length}</button>)}</div>
    {!dish ? <button onClick={()=>{setCategory('全部');setQuery('')}}>没有找到菜谱，重置筛选</button> :
    <div className="rc-grid">
      <nav aria-label="菜名索引" key={category+query}>{results.map(r=>
        <button key={r.name} aria-pressed={r===dish} onClick={()=>setChoice(r)}>{r.name}</button>)}</nav>
      <article>
        <span>{dish.group}</span><h2>{dish.name}</h2>
        <h3>用料</h3><p>{dish.ingredients}</p>
        <h3>做法</h3><ol>{dish.steps.map(step=><li key={step}>{step}</li>)}</ol>
        <Gallery key={dish.name} name={dish.name}/>
      </article>
    </div>}
  </main>
}
