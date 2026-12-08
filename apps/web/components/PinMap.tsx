'use client'

// A small map where the customer drops a pin on their door. Uses Leaflet with
// OpenStreetMap tiles: no API key, no billing. Loaded only in the browser.
import { useEffect, useRef } from 'react'
import type { Map as LeafletMap, Marker } from 'leaflet'
import 'leaflet/dist/leaflet.css'

export interface Point {
  lat: number
  lng: number
}

const PIN_HTML = '<span class="pin-marker" aria-hidden="true"></span>'

export function PinMap({ center, pin, onPin }: {
  /** Where to look when there is no pin yet: the kitchen. */
  center: Point
  pin: Point | null
  onPin: (point: Point) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const map = useRef<LeafletMap | null>(null)
  const marker = useRef<Marker | null>(null)
  const latest = useRef({ onPin, pin })
  latest.current = { onPin, pin }

  useEffect(() => {
    let cancelled = false
    void import('leaflet').then((L) => {
      if (cancelled || !host.current || map.current) return
      const start = latest.current.pin ?? center
      const instance = L.map(host.current, { center: [start.lat, start.lng], zoom: latest.current.pin ? 17 : 12 })
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(instance)
      const icon = L.divIcon({ html: PIN_HTML, className: 'pin-icon', iconSize: [34, 44], iconAnchor: [17, 42] })
      const put = (point: Point) => {
        if (marker.current) marker.current.setLatLng([point.lat, point.lng])
        else {
          marker.current = L.marker([point.lat, point.lng], { icon, draggable: true, keyboard: true, title: 'Delivery pin' })
            .addTo(instance)
            .on('dragend', () => {
              const at = marker.current!.getLatLng()
              latest.current.onPin({ lat: at.lat, lng: at.lng })
            })
        }
      }
      instance.on('click', (e) => {
        put({ lat: e.latlng.lat, lng: e.latlng.lng })
        latest.current.onPin({ lat: e.latlng.lat, lng: e.latlng.lng })
      })
      if (latest.current.pin) put(latest.current.pin)
      map.current = instance
      // Fixes the tiles if the map was laid out while hidden.
      setTimeout(() => instance.invalidateSize(), 0)
    })
    return () => {
      cancelled = true
      map.current?.remove()
      map.current = null
      marker.current = null
    }
    // The map is built once; later pin changes are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A pin that came from outside (address search, current location) moves the marker and the view.
  useEffect(() => {
    const instance = map.current
    if (!instance || !pin) return
    import('leaflet').then((L) => {
      if (!map.current) return
      const at = L.latLng(pin.lat, pin.lng)
      if (marker.current) marker.current.setLatLng(at)
      else {
        const icon = L.divIcon({ html: PIN_HTML, className: 'pin-icon', iconSize: [34, 44], iconAnchor: [17, 42] })
        marker.current = L.marker(at, { icon, draggable: true, keyboard: true, title: 'Delivery pin' })
          .addTo(map.current)
          .on('dragend', () => {
            const spot = marker.current!.getLatLng()
            latest.current.onPin({ lat: spot.lat, lng: spot.lng })
          })
      }
      if (!map.current.getBounds().contains(at)) map.current.setView(at, Math.max(map.current.getZoom(), 16))
    })
  }, [pin?.lat, pin?.lng]) // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={host} className="pin-map" role="application" aria-label="Map. Tap or drag the pin to your door." />
}
