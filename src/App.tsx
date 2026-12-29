import { lazy, Suspense, useEffect, useState } from 'react'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { CollectionShowBanner } from './components/CollectionShowBanner'
import { Services } from './components/Services'
import { PriceList } from './components/PriceList'
import { Gallery } from './components/Gallery'
import { Advantages } from './components/Advantages'
import { Contacts } from './components/Contacts'
import { Footer } from './components/Footer'
import { MobileStickyBar } from './components/MobileStickyBar'
import { SHOW_CATEGORY } from './data/atelierData'

const AdminPanel = lazy(() => import('./components/AdminPanel'))
const isAdmin = () => location.hash === '#admin' || new URLSearchParams(location.search).get('admin') === '1'

export default function App() {
  const [admin, setAdmin] = useState(isAdmin)
  const [category, setCategory] = useState('repair')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  useEffect(() => {
    const change = () => setAdmin(isAdmin())
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [])
  function closeAdmin(gallery = false) {
    const url = new URL(location.href)
    url.searchParams.delete('admin')
    if (url.hash === '#admin') url.hash = ''
    if (gallery) url.hash = 'gallery'
    history.replaceState(null, '', url)
    setAdmin(false)
    if (gallery) {
      setFilter('')
      requestAnimationFrame(() => document.getElementById('gallery')?.scrollIntoView())
    }
  }
  return <div className="site">
    <Header/>
    <main>
      <Hero/>
      <CollectionShowBanner onShow={() => setFilter(SHOW_CATEGORY)}/>
      <Services select={id => {setQuery(''); setCategory(id)}}/>
      <PriceList category={category} query={query}
        select={id => { setQuery(''); setCategory(id) }}
        search={value => { setQuery(value); setCategory(value.trim() ? '' : 'repair') }}/>
      <Gallery filter={filter} select={setFilter}/>
      <Advantages/>
      <Contacts/>
    </main>
    <Footer open={() => setAdmin(true)}/>
    {admin && <Suspense fallback={null}><AdminPanel close={closeAdmin}/></Suspense>}
    <MobileStickyBar/>
  </div>
}
