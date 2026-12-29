import type { LucideIcon } from 'lucide-react'

export interface PhotoItem {
  id: string
  src: string
  title: string
  category: string
  description?: string
}

export interface ServiceItem {
  id: string
  title: string
  description: string
  icon: LucideIcon
}

export interface PriceItem {
  title: string
  price: string
}

export interface PriceCategory {
  id: string
  title: string
  items: PriceItem[]
  note?: string
}

export interface AtelierConfig {
  name: string
  tagline: string
  masterName: string
  city: string
  address: string
  fullAddress: string
  entrance: string
  gisUrl: string
  yandexMapsUrl: string
  phoneDisplay: string
  phoneRaw: string
  vkUrl: string
  vkGroupName: string
  schedule: string
}
