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
    if (admin) window.scrollTo(0, 0)
    else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [admin])
  if (admin) return <Suspense fallback={<p className="wrap block-space">Открываем мастерскую…</p>}><AdminPanel/></Suspense>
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
    <Footer/>
    <MobileStickyBar/>
  </div>
}
