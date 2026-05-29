"use client"

import { useEffect, useRef, useState } from "react"
import type { Hotspot } from "@/lib/types"
import { Loader2 } from "lucide-react"
import { trackMapLoaded, trackHotspotPinClicked, trackSurpriseGiftMarkerClicked } from "@/lib/mixpanel"
import { trackBillboardClicked, trackBillboardCTAClicked } from "@/lib/billboard-tracking"
import { FunnyMarkerDialog } from "./funny-marker-dialog"
import { BillboardCheckDialog } from "./billboard-check-dialog"
import { SurpriseGiftDialog } from "./surprise-gift-dialog"

const isDev = process.env.NODE_ENV === "development"
const debugLog = (...args: any[]) => {
  if (isDev) {
    console.log(...args)
  }
}
const debugError = (...args: any[]) => {
  if (isDev) {
    console.error(...args)
  }
}

interface MapViewProps {
  hotspotsList: Hotspot[]
  isMapLoading: boolean
  onPinClick: (hotspot: Hotspot) => void
  selectedHotspot?: Hotspot | null
  onViewPenalties: (hotspot: Hotspot) => void
  selectedCity: string
  onCityChange: (city: string) => void
}

const CITY_BOUNDS = {
  hcm: {
    north: 10.9,
    south: 10.6,
    east: 10.69,
    west: 10.65,
  },
  hanoi: {
    north: 21.1,
    south: 20.9,
    east: 105.9,
    west: 105.7,
  },
}

const MIN_DISTANCE = 0.06 // degrees - increased from 0.01 to account for larger banner size (0.0675)

function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  return Math.sqrt(Math.pow(lat2 - lat1, 2) + Math.pow(lng2 - lng1, 2))
}

function isTooCloseToHotspots(lat: number, lng: number, hotspots: Hotspot[]): boolean {
  return hotspots.some((hotspot) => {
    const distance = calculateDistance(lat, lng, hotspot.lat, hotspot.lng)
    return distance < MIN_DISTANCE
  })
}

function doesBillboardOverlapHotspots(
  billboardLat: number,
  billboardLng: number,
  billboardWidth: number,
  billboardHeight: number,
  hotspots: Hotspot[],
): boolean {
  // Calculate billboard bounds
  const minLat = billboardLat - billboardHeight / 2
  const maxLat = billboardLat + billboardHeight / 2
  const minLng = billboardLng - billboardWidth / 2
  const maxLng = billboardLng + billboardWidth / 2

  // Check if any hotspot falls within the billboard bounds
  return hotspots.some((hotspot) => {
    return hotspot.lat >= minLat && hotspot.lat <= maxLat && hotspot.lng >= minLng && hotspot.lng <= maxLng
  })
}

function getRandomPosition(cityBounds: typeof CITY_BOUNDS.hcm, hotspots: Hotspot[], maxAttempts = 100) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const lat = cityBounds.south + Math.random() * (cityBounds.north - cityBounds.south)
    const lng = cityBounds.west + Math.random() * (cityBounds.east - cityBounds.west)

    if (!isTooCloseToHotspots(lat, lng, hotspots)) {
      return { lat, lng }
    }
  }

  // If we couldn't find a good position after max attempts, return a random one anyway
  const lat = cityBounds.south + Math.random() * (cityBounds.north - cityBounds.south)
  const lng = cityBounds.west + Math.random() * (cityBounds.east - cityBounds.west)
  return { lat, lng }
}

export function MapView({
  hotspotsList,
  isMapLoading,
  onPinClick,
  selectedHotspot,
  onViewPenalties,
  selectedCity,
  onCityChange,
}: MapViewProps) {
  const mapRef = useRef<any>(null)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const markersRef = useRef<Map<number, any>>(new Map())
  const funnyMarkersRef = useRef<any[]>([])
  const dongNaiOverlayRef = useRef<any>(null)
  const hcmBillboardsRef = useRef<any[]>([])
  const hanoiBillboardsRef = useRef<any[]>([])
  const vucarHeroBannersRef = useRef<any[]>([])
  const electricCarBillboard1Ref = useRef<any[]>([]) // Changed to array for multiple positions
  const electricCarBillboard2Ref = useRef<any[]>([]) // Changed to array for multiple positions
  const surpriseGiftMarkerRef = useRef<any>(null)
  const [isLeafletLoaded, setIsLeafletLoaded] = useState(false)
  const [isMapVisible, setIsMapVisible] = useState(false)
  const initialBoundsSetRef = useRef(false)
  const mapLoadStartTimeRef = useRef<number>(Date.now())
  const previousZoomRef = useRef<number>(12)
  const [funnyDialogOpen, setFunnyDialogOpen] = useState(false)
  const [billboardCheckDialogOpen, setBillboardCheckDialogOpen] = useState(false)
  const [clickedBillboardLocation, setClickedBillboardLocation] = useState<string>("Unknown")
  const [surpriseGiftDialogOpen, setSurpriseGiftDialogOpen] = useState(false)
  const tileLoadCountRef = useRef<number>(0)
  const tileErrorCountRef = useRef<number>(0)
  const tileLayerRef = useRef<any>(null)

  useEffect(() => {
    const styles = `
      .marker-ripple {
        animation-delay: 0s;
      }
      .marker-ripple-delay {
        animation-delay: 1s;
      }
      @keyframes ripple {
        0% {
          transform: translate(-50%, -50%) scale(1);
          opacity: 0.7;
        }
        100% {
          transform: translate(-50%, -50%) scale(2.5);
          opacity: 0;
        }
      }
      @keyframes ripple-delay {
        0% {
          transform: translate(-50%, -50%) scale(1);
          opacity: 0.7;
        }
        100% {
          transform: translate(-50%, -50%) scale(2.5);
          opacity: 0;
        }
      }
      /* Updated shadow effects and removed hover for Vucar hero banners, added stroke */
      .vucar-hero-banner {
        filter: drop-shadow(0 10px 20px rgba(0, 0, 0, 0.4)) drop-shadow(0 6px 10px rgba(0, 0, 0, 0.3));
        border: 2px solid #0298F1;
        box-sizing: border-box;
      }
    `

    const styleSheet = document.createElement("style")
    styleSheet.type = "text/css"
    styleSheet.innerText = styles
    document.head.appendChild(styleSheet)

    return () => {
      if (document.head.contains(styleSheet)) {
        document.head.removeChild(styleSheet)
      }
    }
  }, [])

  useEffect(() => {
    if ((window as any).L) {
      debugLog("[v0] Leaflet already loaded")
      setIsLeafletLoaded(true)
      return
    }

    debugLog("[v0] Loading Leaflet dynamically...")

    const link = document.createElement("link")
    link.rel = "stylesheet"
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
    link.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
    link.crossOrigin = ""
    document.head.appendChild(link)

    const script = document.createElement("script")
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
    script.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="
    script.crossOrigin = ""
    script.async = true
    script.onload = () => {
      debugLog("[v0] Leaflet loaded successfully")
      setIsLeafletLoaded(true)
    }
    script.onerror = (error) => {
      debugError("[v0] Failed to load Leaflet:", error)
    }
    document.head.appendChild(script)

    return () => {
      if (document.head.contains(script)) document.head.removeChild(script)
      if (document.head.contains(link)) document.head.removeChild(link)
    }
  }, [])

  useEffect(() => {
    if (!mapContainerRef.current) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !isMapVisible) {
            console.log("[v0] Map container is now visible - initializing map to save API calls")
            setIsMapVisible(true)
          }
        })
      },
      {
        threshold: 0.1, // Trigger when 10% of the map is visible
        rootMargin: "50px", // Start loading slightly before it comes into view
      },
    )

    observer.observe(mapContainerRef.current)

    return () => {
      observer.disconnect()
    }
  }, [isMapVisible])

  useEffect(() => {
    if (!mapRef.current || !isLeafletLoaded || !selectedCity) return

    const L = (window as any).L

    debugLog("[v0] City changed to:", selectedCity)

    // Get city center coordinates
    const cityCenters = {
      hcm: { lat: 10.7758, lng: 106.7024, zoom: 11 },
      hanoi: { lat: 21.0285, lng: 105.8542, zoom: 11 },
      danang: { lat: 16.0544, lng: 108.2022, zoom: 11 },
      cantho: { lat: 10.0452, lng: 105.7469, zoom: 11 },
    }

    const cityCenter = cityCenters[selectedCity as keyof typeof cityCenters]

    if (cityCenter) {
      // Fly to the new city
      mapRef.current.flyTo([cityCenter.lat, cityCenter.lng], cityCenter.zoom, {
        duration: 1.5,
        easeLinearity: 0.25,
      })

      // Reset the initial bounds flag so markers can fit bounds again
      initialBoundsSetRef.current = false

      debugLog("[v0] Flying to city:", selectedCity, "at coordinates:", cityCenter)
    }
  }, [selectedCity, isLeafletLoaded])

  useEffect(() => {
    if (!isLeafletLoaded || !mapContainerRef.current || mapRef.current || !isMapVisible) return

    debugLog("[v0] Initializing Leaflet map...")

    const apiKey = process.env.NEXT_PUBLIC_VIETMAP_API_KEY
    if (!apiKey) {
      debugError("[v0] NEXT_PUBLIC_VIETMAP_API_KEY is not set!")
      return
    }

    const L = (window as any).L

    try {
      const map = L.map(mapContainerRef.current, {
        center: [10.7758, 106.7024],
        zoom: 11,
        maxBounds: L.latLngBounds(
          L.latLng(8.0, 102.0), // Southwest corner of Vietnam
          L.latLng(24.0, 110.0), // Northeast corner of Vietnam
        ),
        maxBoundsViscosity: 1.0, // Prevent dragging outside bounds
      })

      const tileLayer = L.tileLayer(`https://maps.vietmap.vn/maps/tiles/tm/{z}/{x}/{y}.png?apikey=${apiKey}`, {
        attribution: '&copy; <a href="https://vietmap.vn">VietMap</a>',
        minZoom: 11,
        maxZoom: 13,
        keepBuffer: 1,
        updateWhenIdle: true,
        updateInterval: 300,
      })

      tileLayer.on("tileloadstart", (e: any) => {
        tileLoadCountRef.current++
        console.log(`[v0] VietMap API Call #${tileLoadCountRef.current} - Loading tile at coords:`, e.coords)
      })

      tileLayer.on("tileload", (e: any) => {
        console.log(`[v0] VietMap API Call Success - Tile loaded at coords:`, e.coords)
      })

      tileLayer.on("tileerror", (e: any) => {
        tileErrorCountRef.current++
        console.error(
          `[v0] VietMap API Call Error #${tileErrorCountRef.current} - Failed to load tile at coords:`,
          e.coords,
        )
      })

      tileLayer.addTo(map)
      tileLayerRef.current = tileLayer

      console.log(
        "[v0] VietMap TileLayer initialized with optimizations - Standard resolution, zoom 11-13, reduced buffer",
      )
      debugLog("[v0] Leaflet map initialized successfully!")
      mapRef.current = map

      map.on("moveend", () => {
        console.log(
          `[v0] VietMap API Call Summary - Total tiles loaded: ${tileLoadCountRef.current}, Errors: ${tileErrorCountRef.current}`,
        )
      })

      map.on("zoomend", () => {
        const currentZoom = map.getZoom()
        console.log(`[v0] Map zoom changed to level ${currentZoom} - New tiles will be loaded from VietMap API`)
      })

      const loadTime = Date.now() - mapLoadStartTimeRef.current
      trackMapLoaded(loadTime, {
        initial_zoom_level: 11,
        initial_center_lat: 10.7758,
        initial_center_lng: 106.7024,
      })
    } catch (error) {
      debugError("[v0] Error initializing map:", error)
    }

    return () => {
      if (mapRef.current) {
        console.log(
          `[v0] VietMap API Call Final Summary - Total tiles loaded: ${tileLoadCountRef.current}, Total errors: ${tileErrorCountRef.current}`,
        )
        mapRef.current.remove()
        mapRef.current = null
        tileLayerRef.current = null
      }
    }
  }, [isLeafletLoaded, isMapVisible])

  useEffect(() => {
    if (!mapRef.current || !isLeafletLoaded) return

    const L = (window as any).L

    // Clear existing funny markers
    funnyMarkersRef.current.forEach((marker) => marker.remove())
    funnyMarkersRef.current = []

    const duckImages = [
      "/images/duck-animated.gif",
      "/images/duck-static.png",
      "/images/duck-car.png",
      "/images/duck-traffic-light.png",
    ]
    const cities = ["hcm", "hanoi"] as const

    cities.forEach((city) => {
      const count = Math.floor(Math.random() * 3) + 3 // 3-5 markers
      for (let i = 0; i < count; i++) {
        const position = getRandomPosition(CITY_BOUNDS[city], hotspotsList)
        const imageUrl = duckImages[Math.floor(Math.random() * duckImages.length)]

        const isNewDuck = imageUrl === "/images/duck-car.png" || imageUrl === "/images/duck-traffic-light.png"
        const iconSize = isNewDuck ? 160 : 48
        const iconAnchor = iconSize / 2
        const popupAnchor = -iconAnchor

        const duckIcon = L.icon({
          iconUrl: imageUrl,
          iconSize: [iconSize, iconSize],
          iconAnchor: [iconAnchor, iconAnchor],
          popupAnchor: [0, popupAnchor],
        })

        const marker = L.marker([position.lat, position.lng], {
          icon: duckIcon,
          zIndexOffset: 1000, // Ensure ducks appear above hotspot markers
        }).addTo(mapRef.current)

        marker.on("click", () => {
          debugLog("[v0] Funny duck marker clicked!")
          setFunnyDialogOpen(true)
        })

        funnyMarkersRef.current.push(marker)
      }
    })

    debugLog("[v0] Added", funnyMarkersRef.current.length, "funny duck markers with collision detection")
  }, [isLeafletLoaded, hotspotsList])

  useEffect(() => {
    if (!mapRef.current || !selectedHotspot || !isLeafletLoaded) return

    debugLog("[v0] Flying to selected hotspot:", selectedHotspot.name)

    mapRef.current.flyTo([selectedHotspot.lat, selectedHotspot.lng], 13, {
      duration: 1.5,
      easeLinearity: 0.25,
    })
  }, [selectedHotspot, isLeafletLoaded])

  useEffect(() => {
    if (!mapRef.current || !isLeafletLoaded) return

    const L = (window as any).L

    // Clear existing markers
    console.log("[v0] Clearing", markersRef.current.size, "existing markers")
    markersRef.current.forEach((marker) => marker.remove())
    markersRef.current.clear()

    if (hotspotsList.length === 0) {
      console.log("[v0] No hotspots to render for city:", selectedCity)
      return
    }

    console.log("[v0] Rendering markers for city:", selectedCity, "- Hotspots count:", hotspotsList.length)

    hotspotsList.forEach((hotspot) => {
      const customIcon = L.divIcon({
        className: "custom-marker",
        html: `
          <div style="
            position: relative;
            display: inline-flex;
            cursor: pointer;
            transform: scale(1);
            transition: transform 0.2s ease;
          ">
            <div class="marker-ripple" style="
              border: 4px solid #ef4444; 
              position: absolute; 
              top: 50%; 
              left: 50%; 
              width: 100%; 
              height: 100%; 
              min-width: 60px;
              min-height: 40px;
              border-radius: 24px; 
              transform: translate(-50%, -50%);
              animation: ripple 3s infinite;
            "></div>
            <div class="marker-ripple-delay" style="
              border: 2px solid #ef4444; 
              position: absolute; 
              top: 50%; 
              left: 50%; 
              width: 100%; 
              height: 100%; 
              min-width: 60px;
              min-height: 40px;
              border-radius: 24px; 
              transform: translate(-50%, -50%);
              animation: ripple-delay 4s infinite;
            "></div>
            <div class="marker-content" style="
              position: relative;
              background-color: #ffffff;
              border: 2px solid #e5e7eb;
              border-radius: 20px;
              padding: 2px 10px 4px 4px;
              display: flex;
              align-items: center;
              gap: 6px;
              box-shadow: 0 2px 8px rgba(0,0,0,0.15);
              filter: drop-shadow(0 4px 6px rgba(0,0,0,0.3));
            ">
              <div style="
                width: 28px;
                height: 28px;
                display: flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
              ">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0 Z" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                  <circle cx="12" cy="10" r="3" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span style="
                color: #ef4444;
                font-weight: 700;
                font-size: 13px;
                line-height: 1;
                white-space: nowrap;
              ">${hotspot.penalty_count}</span>
            </div>
          </div>
        `,
        iconSize: [100, 50],
        iconAnchor: [50, 25],
      })

      const marker = L.marker([hotspot.lat, hotspot.lng], { icon: customIcon }).addTo(mapRef.current)

      const popupContent = `
        <div style="min-width: 200px; font-family: system-ui, -apple-system, sans-serif;">
          <h3 style="font-weight: 600; font-size: 14px; margin: 0 0 8px 0; color: #1f2937;">${hotspot.name}</h3>
          <p style="font-size: 12px; color: #6b7280; margin: 0 0 4px 0;">${hotspot.address}</p>
          <p style="font-size: 12px; color: #6b7280; margin: 0 0 12px 0;">
            <strong>Số vi phạm:</strong> ${hotspot.penalty_count}
          </p>
          ${
            hotspot.penalty_count > 0
              ? `<button 
                  id="view-penalties-${hotspot.id}" 
                  style="
                    width: 100%;
                    background-color: #3b82f6;
                    color: white;
                    border: none;
                    border-radius: 6px;
                    padding: 8px 12px;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: background-color 0.2s;
                  "
                  onmouseover="this.style.backgroundColor='#2563eb'"
                  onmouseout="this.style.backgroundColor='#3b82f6'"
                >
                  Xem danh sách bị phạt
                </button>`
              : ""
          }
        </div>
      `

      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e)

        debugLog("[v0] Pin clicked:", hotspot.name)
        trackHotspotPinClicked(hotspot)
        onPinClick(hotspot)

        const popup = L.popup({
          maxWidth: 300,
          className: "custom-popup",
        })
          .setLatLng([hotspot.lat, hotspot.lng])
          .setContent(popupContent)
          .openOn(mapRef.current)

        setTimeout(() => {
          const button = document.getElementById(`view-penalties-${hotspot.id}`)
          if (button) {
            button.addEventListener("click", (e) => {
              e.stopPropagation()
              onViewPenalties(hotspot)
            })
          }
        }, 100)
      })

      markersRef.current.set(hotspot.id, marker)
    })

    console.log("[v0] Created", markersRef.current.size, "markers for city:", selectedCity)

    if (hotspotsList.length > 0 && !initialBoundsSetRef.current) {
      const bounds = L.latLngBounds(hotspotsList.map((h) => [h.lat, h.lng]))
      mapRef.current.fitBounds(bounds, {
        padding: [50, 50],
        maxZoom: 13,
      })
      initialBoundsSetRef.current = true
      console.log("[v0] Fitted bounds to", hotspotsList.length, "hotspots for city:", selectedCity)
    }
  }, [hotspotsList, onPinClick, isLeafletLoaded, onViewPenalties, selectedCity])

  useEffect(() => {
    if (!mapRef.current) return

    setTimeout(() => {
      mapRef.current?.invalidateSize()
    }, 300)
  }, [selectedHotspot])

  useEffect(() => {
    if (!mapRef.current || !isLeafletLoaded) return

    const L = (window as any).L

    // Clear existing Vucar hero banners
    vucarHeroBannersRef.current.forEach((banner) => banner.remove())
    vucarHeroBannersRef.current = []

    const cities = ["hcm", "hanoi"] as const

    cities.forEach((city) => {
      const count = 2 // 2 banners per city
      for (let i = 0; i < count; i++) {
        const position = getRandomPosition(CITY_BOUNDS[city], hotspotsList)

        // Banner size - 1:1 ratio (square)
        const bannerSize = 0.0675 // degrees (both width and height for 1:1 ratio)

        const imageBounds: [[number, number], [number, number]] = [
          [position.lat - bannerSize / 2, position.lng - bannerSize / 2], // Southwest corner
          [position.lat + bannerSize / 2, position.lng + bannerSize / 2], // Northeast corner
        ]

        // Create ImageOverlay for Vucar hero banner
        const bannerOverlay = L.imageOverlay("/images/hero.png", imageBounds, {
          opacity: 1,
          interactive: true,
          className: "vucar-hero-banner",
        }).addTo(mapRef.current)

        bannerOverlay.on("click", () => {
          debugLog("[v0] Vucar hero banner clicked in", city)

          const mapZoom = mapRef.current?.getZoom()
          const mapCenter = mapRef.current?.getCenter()

          trackBillboardClicked({
            billboard_type: "vucar-hero",
            location: city === "hcm" ? "Ho Chi Minh City" : "Hanoi",
            map_zoom: mapZoom,
            map_center_lat: mapCenter?.lat,
            map_center_lng: mapCenter?.lng,
          })

          // Open vucar.vn in new tab
          window.open("https://vucar.vn", "_blank")
        })

        vucarHeroBannersRef.current.push(bannerOverlay)
      }
    })

    debugLog("[v0] Added", vucarHeroBannersRef.current.length, "Vucar hero banners with collision detection")

    // Cleanup on unmount
    return () => {
      vucarHeroBannersRef.current.forEach((banner) => banner.remove())
      vucarHeroBannersRef.current = []
    }
  }, [isLeafletLoaded, hotspotsList])

  useEffect(() => {
    if (!mapRef.current || !isLeafletLoaded) return

    const L = (window as any).L

    // Remove existing surprise gift marker if it exists
    if (surpriseGiftMarkerRef.current) {
      surpriseGiftMarkerRef.current.remove()
    }

    // Coordinates for 39 Le Hien Mai
    const giftLat = 10.776759
    const giftLng = 106.753642

    // Create a custom gift icon
    const giftIcon = L.divIcon({
      className: "surprise-gift-marker",
      html: `
        <div style="
          position: relative;
          display: inline-flex;
          cursor: pointer;
          transform: scale(1);
          transition: transform 0.2s ease;
        ">
          <div style="
            position: absolute;
            top: 50%;
            left: 50%;
            width: 60px;
            height: 60px;
            background: radial-gradient(circle, rgba(255, 215, 0, 0.3) 0%, rgba(255, 215, 0, 0) 70%);
            border-radius: 50%;
            transform: translate(-50%, -50%);
            animation: pulse 2s infinite;
          "></div>
          <div style="
            position: relative;
            background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
            border: 3px solid #fff;
            border-radius: 50%;
            width: 48px;
            height: 48px;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 12px rgba(255, 215, 0, 0.5), 0 0 0 4px rgba(255, 215, 0, 0.2);
            font-size: 24px;
          ">
            🎁
          </div>
        </div>
      `,
      iconSize: [48, 48],
      iconAnchor: [24, 24],
    })

    // Create the marker
    const giftMarker = L.marker([giftLat, giftLng], {
      icon: giftIcon,
      zIndexOffset: 2000, // Ensure it appears above other markers
    }).addTo(mapRef.current)

    // Add click handler
    giftMarker.on("click", () => {
      debugLog("[v0] Surprise gift marker clicked at 39 Le Hien Mai!")
      trackSurpriseGiftMarkerClicked("map_marker")
      setSurpriseGiftDialogOpen(true)
    })

    surpriseGiftMarkerRef.current = giftMarker

    debugLog("[v0] Added surprise gift marker at 39 Le Hien Mai")

    // Cleanup on unmount
    return () => {
      if (surpriseGiftMarkerRef.current) {
        surpriseGiftMarkerRef.current.remove()
        surpriseGiftMarkerRef.current = null
      }
    }
  }, [isLeafletLoaded])

  useEffect(() => {
    if (!mapRef.current || !isLeafletLoaded) return

    const L = (window as any).L

    // Remove existing Dong Nai overlay if it exists
    if (dongNaiOverlayRef.current) {
      dongNaiOverlayRef.current.remove()
    }

    // Dong Nai coordinates (near Bien Hoa city center)
    const dongNaiLat = 10.95
    const dongNaiLng = 106.85

    const billboardWidth = 0.03 // degrees (longitude)
    const billboardHeight = 0.03 * 1.18 // degrees (latitude) - 1.18x taller than width

    if (doesBillboardOverlapHotspots(dongNaiLat, dongNaiLng, billboardWidth, billboardHeight, hotspotsList)) {
      debugLog("[v0] Dong Nai billboard overlaps with hotspot, skipping creation")
      return
    }

    const imageBounds: [[number, number], [number, number]] = [
      [dongNaiLat - billboardHeight / 2, dongNaiLng - billboardWidth / 2], // Southwest corner
      [dongNaiLat + billboardHeight / 2, dongNaiLng + billboardWidth / 2], // Northeast corner
    ]

    // Create ImageOverlay that scales with map zoom
    const imageOverlay = L.imageOverlay("/images/vucar-billboard.png", imageBounds, {
      opacity: 1,
      interactive: true,
      className: "billboard-overlay",
    }).addTo(mapRef.current)

    imageOverlay.on("click", () => {
      debugLog("[v0] Dong Nai billboard clicked!")

      const mapZoom = mapRef.current?.getZoom()
      const mapCenter = mapRef.current?.getCenter()
      trackBillboardClicked({
        billboard_type: "vucar-original",
        location: "Dong Nai",
        map_zoom: mapZoom,
        map_center_lat: mapCenter?.lat,
        map_center_lng: mapCenter?.lng,
      })

      // Create a popup at the center of the billboard
      const popup = L.popup({
        maxWidth: 250,
        className: "custom-popup",
      })
        .setLatLng([dongNaiLat, dongNaiLng])
        .setContent(
          `
        <div style="min-width: 200px; font-family: system-ui, -apple-system, sans-serif; text-align: center;">
          <h3 style="font-weight: 600; font-size: 14px; margin: 0 0 8px 0; color: #1f2937;">Dong Nai</h3>
          <p style="font-size: 12px; color: #6b7280; margin: 0 0 8px 0;">
            Xe bạn bị phạt nguội quá nhiều?<br/>Cat lo ngay qua VUCAR! 🚗
          </p>
          <p style="font-size: 11px; color: #9ca3af; margin: 0 0 12px 0;">
            📍 Khu vực Bien Hoa, Dong Nai
          </p>
          <button 
            id="vucar-button" 
            style="
              width: 100%;
              background-color: #3b82f6;
              color: white;
              border: none;
              border-radius: 6px;
              padding: 8px 12px;
              font-size: 13px;
              font-weight: 500;
              cursor: pointer;
              transition: background-color 0.2s;
            "
            onmouseover="this.style.backgroundColor='#2563eb'"
            onmouseout="this.style.backgroundColor='#3b82f6'"
          >
            Ban xe qua Vucar
          </button>
        </div>
      `,
        )
        .openOn(mapRef.current)

      setTimeout(() => {
        const vucarButton = document.getElementById("vucar-button")
        if (vucarButton) {
          vucarButton.addEventListener("click", (e) => {
            e.stopPropagation()
            debugLog("[v0] Vucar button clicked, opening vucar.vn")
            trackBillboardCTAClicked({
              billboard_type: "vucar-original",
              cta_text: "Ban xe qua Vucar",
              destination: "vucar.vn",
            })
            window.open("https://vucar.vn", "_blank")
          })
        }
      }, 100)
    })

    dongNaiOverlayRef.current = imageOverlay

    debugLog("[v0] Added Dong Nai billboard as ImageOverlay at coordinates:", dongNaiLat, dongNaiLng)

    // Cleanup on unmount
    return () => {
      if (dongNaiOverlayRef.current) {
        dongNaiOverlayRef.current.remove()
        dongNaiOverlayRef.current = null
      }
    }
  }, [isLeafletLoaded, hotspotsList])

  useEffect(() => {
    if (!mapRef.current || !isLeafletLoaded) return

    const L = (window as any).L

    // Clear existing HCM billboards
    hcmBillboardsRef.current.forEach((billboard) => billboard.remove())
    hcmBillboardsRef.current = []

    const hcmDistricts = [
      { name: "Quận 1", lat: 10.7769, lng: 106.7009 },
      { name: "Quận 7", lat: 10.7329, lng: 106.7219 },
      { name: "Bình Thạnh", lat: 10.8029, lng: 106.7109 },
      { name: "Tân Bình", lat: 10.8029, lng: 106.6519 },
      { name: "Thủ Đức", lat: 10.8529, lng: 106.7619 },
      { name: "Gò Vấp", lat: 10.8379, lng: 106.6669 },
      { name: "Quận 3", lat: 10.7829, lng: 106.6919 },
      { name: "Quận 5", lat: 10.7559, lng: 106.6669 },
      { name: "Phú Nhuận", lat: 10.7979, lng: 106.6819 },
      { name: "Quận 10", lat: 10.7729, lng: 106.6719 },
    ]

    const billboardImages = ["/images/billboard-top3.png", "/images/billboard-check.png"]

    const billboardWidth = 0.03
    const billboardHeight = 0.03 * 1.18

    hcmDistricts.forEach((district, index) => {
      const randomOffsetLat = (Math.random() - 0.5) * 0.03
      const randomOffsetLng = (Math.random() - 0.5) * 0.03

      const billboardLat = district.lat + randomOffsetLat
      const billboardLng = district.lng + randomOffsetLng

      if (doesBillboardOverlapHotspots(billboardLat, billboardLng, billboardWidth, billboardHeight, hotspotsList)) {
        debugLog("[v0] Billboard in", district.name, "overlaps with hotspot, skipping creation")
        return
      }

      const billboardImage = billboardImages[index % 2]
      const isBillboardCheck = billboardImage === "/images/billboard-check.png"
      const isBillboardTop3 = billboardImage === "/images/billboard-top3.png"

      const imageBounds: [[number, number], [number, number]] = [
        [billboardLat - billboardHeight / 2, billboardLng - billboardWidth / 2],
        [billboardLat + billboardHeight / 2, billboardLng + billboardWidth / 2],
      ]

      const imageOverlay = L.imageOverlay(billboardImage, imageBounds, {
        opacity: 1,
        interactive: true,
        className: "billboard-overlay",
      }).addTo(mapRef.current)

      imageOverlay.on("click", () => {
        debugLog("[v0] HCM billboard clicked in", district.name, "- Type:", billboardImage)

        const mapZoom = mapRef.current?.getZoom()
        const mapCenter = mapRef.current?.getCenter()

        if (isBillboardCheck) {
          trackBillboardClicked({
            billboard_type: "check-fines",
            location: district.name,
            map_zoom: mapZoom,
            map_center_lat: mapCenter?.lat,
            map_center_lng: mapCenter?.lng,
          })
          setClickedBillboardLocation(district.name)
          setBillboardCheckDialogOpen(true)
        } else if (isBillboardTop3) {
          trackBillboardClicked({
            billboard_type: "top3-places",
            location: district.name,
            map_zoom: mapZoom,
            map_center_lat: mapCenter?.lat,
            map_center_lng: mapCenter?.lng,
          })
          window.open("https://vucar.vn", "_blank")
        }
      })

      hcmBillboardsRef.current.push(imageOverlay)
    })

    debugLog("[v0] Added", hcmBillboardsRef.current.length, "billboards across HCM districts")

    // Cleanup on unmount
    return () => {
      hcmBillboardsRef.current.forEach((billboard) => billboard.remove())
      hcmBillboardsRef.current = []
    }
  }, [isLeafletLoaded, hotspotsList])

  useEffect(() => {
    if (!mapRef.current || !isLeafletLoaded) return

    const L = (window as any).L

    // Clear existing Hanoi billboards
    hanoiBillboardsRef.current.forEach((billboard) => billboard.remove())
    hanoiBillboardsRef.current = []

    const hanoiDistricts = [
      { name: "Ba Đình", lat: 21.0333, lng: 105.8189 },
      { name: "Hoàn Kiếm", lat: 21.0285, lng: 105.8542 },
      { name: "Cầu Giấy", lat: 21.0333, lng: 105.7942 },
      { name: "Đống Đa", lat: 21.0167, lng: 105.8267 },
      { name: "Thanh Xuân", lat: 20.9967, lng: 105.8067 },
      { name: "Tây Hồ", lat: 21.0583, lng: 105.8242 },
      { name: "Hai Bà Trưng", lat: 21.0067, lng: 105.8467 },
      { name: "Long Biên", lat: 21.0467, lng: 105.8867 },
      { name: "Nam Từ Liêm", lat: 21.0167, lng: 105.7567 },
      { name: "Bắc Từ Liêm", lat: 21.0667, lng: 105.7667 },
    ]

    const billboardImages = ["/images/billboard-top3.png", "/images/billboard-check.png"]

    const billboardWidth = 0.03
    const billboardHeight = 0.03 * 1.18

    hanoiDistricts.forEach((district, index) => {
      const randomOffsetLat = (Math.random() - 0.5) * 0.03
      const randomOffsetLng = (Math.random() - 0.5) * 0.03

      const billboardLat = district.lat + randomOffsetLat
      const billboardLng = district.lng + randomOffsetLng

      if (doesBillboardOverlapHotspots(billboardLat, billboardLng, billboardWidth, billboardHeight, hotspotsList)) {
        debugLog("[v0] Billboard in", district.name, "overlaps with hotspot, skipping creation")
        return
      }

      const billboardImage = billboardImages[index % 2]
      const isBillboardCheck = billboardImage === "/images/billboard-check.png"
      const isBillboardTop3 = billboardImage === "/images/billboard-top3.png"

      const imageBounds: [[number, number], [number, number]] = [
        [billboardLat - billboardHeight / 2, billboardLng - billboardWidth / 2],
        [billboardLat + billboardHeight / 2, billboardLng + billboardWidth / 2],
      ]

      const imageOverlay = L.imageOverlay(billboardImage, imageBounds, {
        opacity: 1,
        interactive: true,
        className: "billboard-overlay",
      }).addTo(mapRef.current)

      imageOverlay.on("click", () => {
        debugLog("[v0] Hanoi billboard clicked in", district.name, "- Type:", billboardImage)

        const mapZoom = mapRef.current?.getZoom()
        const mapCenter = mapRef.current?.getCenter()

        if (isBillboardCheck) {
          trackBillboardClicked({
            billboard_type: "check-fines",
            location: `Hanoi - ${district.name}`,
            map_zoom: mapZoom,
            map_center_lat: mapCenter?.lat,
            map_center_lng: mapCenter?.lng,
          })
          setClickedBillboardLocation(`Hanoi - ${district.name}`)
          setBillboardCheckDialogOpen(true)
        } else if (isBillboardTop3) {
          trackBillboardClicked({
            billboard_type: "top3-places",
            location: `Hanoi - ${district.name}`,
            map_zoom: mapZoom,
            map_center_lat: mapCenter?.lat,
            map_center_lng: mapCenter?.lng,
          })
          window.open("https://vucar.vn", "_blank")
        }
      })

      hanoiBillboardsRef.current.push(imageOverlay)
    })

    debugLog("[v0] Added", hanoiBillboardsRef.current.length, "billboards across Hanoi districts")

    // Cleanup on unmount
    return () => {
      hanoiBillboardsRef.current.forEach((billboard) => billboard.remove())
      hanoiBillboardsRef.current = []
    }
  }, [isLeafletLoaded, hotspotsList])

  useEffect(() => {
    if (!mapRef.current || !isLeafletLoaded) return

    const L = (window as any).L

    // Clear existing billboards
    electricCarBillboard1Ref.current.forEach((billboard) => billboard.remove())
    electricCarBillboard1Ref.current = []

    const billboard1Positions = [
      { lat: 10.7858, lng: 106.6958, name: "HCM - Tân Bình" },
      { lat: 10.8029, lng: 106.7109, name: "HCM - Bình Thạnh" },
      { lat: 10.7329, lng: 106.7219, name: "HCM - Quận 7" },
      { lat: 10.8379, lng: 106.6669, name: "HCM - Gò Vấp" },
      { lat: 10.7979, lng: 106.6819, name: "HCM - Phú Nhuận" },
      { lat: 10.7769, lng: 106.7009, name: "HCM - Quận 1" },
      { lat: 10.7629, lng: 106.6819, name: "HCM - Quận 11" },
      { lat: 10.7429, lng: 106.6519, name: "HCM - Quận 6" },
      { lat: 10.7229, lng: 106.7419, name: "HCM - Nhà Bè" },
      { lat: 10.8179, lng: 106.6419, name: "HCM - Tân Phú" },
      { lat: 10.7879, lng: 106.7309, name: "HCM - Quận 2" },
      { lat: 10.8679, lng: 106.8019, name: "HCM - Thủ Đức (North)" },
      { lat: 10.8429, lng: 106.7819, name: "HCM - Thủ Đức (Center)" },
      { lat: 10.7129, lng: 106.6919, name: "HCM - Quận 8" },
      { lat: 10.7679, lng: 106.6369, name: "HCM - Bình Tân" },
      { lat: 10.8829, lng: 106.7119, name: "HCM - Bình Thạnh (North)" },
    ]

    const billboardWidth = 0.03
    const billboardHeight = 0.03 * 1.18

    billboard1Positions.forEach((position) => {
      if (doesBillboardOverlapHotspots(position.lat, position.lng, billboardWidth, billboardHeight, hotspotsList)) {
        debugLog("[v0] Electric car conversion billboard 1 at", position.name, "overlaps with hotspot, skipping")
        return
      }

      const imageBounds: [[number, number], [number, number]] = [
        [position.lat - billboardHeight / 2, position.lng - billboardWidth / 2],
        [position.lat + billboardHeight / 2, position.lng + billboardWidth / 2],
      ]

      const imageOverlay = L.imageOverlay("/images/Mockup12-removebg-preview.png", imageBounds, {
        opacity: 1,
        interactive: true,
        className: "billboard-overlay",
      }).addTo(mapRef.current)

      imageOverlay.on("click", () => {
        debugLog("[v0] Electric car conversion billboard 1 clicked at", position.name)

        const mapZoom = mapRef.current?.getZoom()
        const mapCenter = mapRef.current?.getCenter()

        trackBillboardClicked({
          billboard_type: "electric-car-conversion-mockup12",
          location: position.name,
          map_zoom: mapZoom,
          map_center_lat: mapCenter?.lat,
          map_center_lng: mapCenter?.lng,
        })

        window.open("https://vucar.vn/ban-xe-xang-len-xe-dien", "_blank")
      })

      electricCarBillboard1Ref.current.push(imageOverlay)
    })

    debugLog("[v0] Added", electricCarBillboard1Ref.current.length, "Mockup12 billboards around HCM")

    return () => {
      electricCarBillboard1Ref.current.forEach((billboard) => billboard.remove())
      electricCarBillboard1Ref.current = []
    }
  }, [isLeafletLoaded, hotspotsList])

  useEffect(() => {
    if (!mapRef.current || !isLeafletLoaded) return

    const L = (window as any).L

    // Clear existing billboards
    electricCarBillboard2Ref.current.forEach((billboard) => billboard.remove())
    electricCarBillboard2Ref.current = []

    const billboard2Positions = [
      { lat: 10.7658, lng: 106.7158, name: "HCM - Quận 2" },
      { lat: 10.8529, lng: 106.7619, name: "HCM - Thủ Đức" },
      { lat: 10.7829, lng: 106.6919, name: "HCM - Quận 3" },
      { lat: 10.7559, lng: 106.6669, name: "HCM - Quận 5" },
      { lat: 10.7729, lng: 106.6719, name: "HCM - Quận 10" },
      { lat: 10.8129, lng: 106.6919, name: "HCM - Quận 11" },
      { lat: 10.7929, lng: 106.7209, name: "HCM - Bình Thạnh (Center)" },
      { lat: 10.8279, lng: 106.6269, name: "HCM - Tân Bình (West)" },
      { lat: 10.7479, lng: 106.7019, name: "HCM - Quận 4" },
      { lat: 10.8579, lng: 106.6869, name: "HCM - Gò Vấp (North)" },
      { lat: 10.7079, lng: 106.7119, name: "HCM - Quận 7 (South)" },
      { lat: 10.7979, lng: 106.6569, name: "HCM - Tân Phú (East)" },
      { lat: 10.8729, lng: 106.7419, name: "HCM - Thủ Đức (West)" },
      { lat: 10.7379, lng: 106.6819, name: "HCM - Quận 6 (Center)" },
      { lat: 10.8079, lng: 106.7409, name: "HCM - Phú Nhuận (East)" },
      { lat: 10.7179, lng: 106.6619, name: "HCM - Bình Chánh" },
    ]

    const billboardWidth = 0.03
    const billboardHeight = 0.03 * 1.18

    billboard2Positions.forEach((position) => {
      if (doesBillboardOverlapHotspots(position.lat, position.lng, billboardWidth, billboardHeight, hotspotsList)) {
        debugLog("[v0] Electric car conversion billboard 2 at", position.name, "overlaps with hotspot, skipping")
        return
      }

      const imageBounds: [[number, number], [number, number]] = [
        [position.lat - billboardHeight / 2, position.lng - billboardWidth / 2],
        [position.lat + billboardHeight / 2, position.lng + billboardWidth / 2],
      ]

      const imageOverlay = L.imageOverlay("/images/Mockup23-removebg-preview.png", imageBounds, {
        opacity: 1,
        interactive: true,
        className: "billboard-overlay",
      }).addTo(mapRef.current)

      imageOverlay.on("click", () => {
        debugLog("[v0] Electric car conversion billboard 2 clicked at", position.name)

        const mapZoom = mapRef.current?.getZoom()
        const mapCenter = mapRef.current?.getCenter()

        trackBillboardClicked({
          billboard_type: "electric-car-conversion-mockup23",
          location: position.name,
          map_zoom: mapZoom,
          map_center_lat: mapCenter?.lat,
          map_center_lng: mapCenter?.lng,
        })

        window.open("https://vucar.vn/ban-xe-xang-len-xe-dien", "_blank")
      })

      electricCarBillboard2Ref.current.push(imageOverlay)
    })

    debugLog("[v0] Added", electricCarBillboard2Ref.current.length, "Mockup23 billboards around HCM")

    return () => {
      electricCarBillboard2Ref.current.forEach((billboard) => billboard.remove())
      electricCarBillboard2Ref.current = []
    }
  }, [isLeafletLoaded, hotspotsList])

  return (
    <div className="relative w-full h-full">
      <div ref={mapContainerRef} className="map-container w-full h-full" />

      {(!isMapVisible || isMapLoading || !isLeafletLoaded) && (
        <div className="map-loading-overlay">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-white" />
            <p className="text-white text-sm font-medium">
              {!isMapVisible
                ? "Đang chờ tải bản đồ..."
                : !isLeafletLoaded
                  ? "Đang tải bản đồ..."
                  : "Đang tải dữ liệu..."}
            </p>
          </div>
        </div>
      )}

      <button
        onClick={() => {
          debugLog("[v0] Surprise gift FAB clicked!")
          trackSurpriseGiftMarkerClicked("floating_button")
          setSurpriseGiftDialogOpen(true)
        }}
        className="absolute bottom-6 right-6 z-[1000] group"
        style={{
          background: "linear-gradient(135deg, #FFD700 0%, #FFA500 100%)",
          border: "3px solid #fff",
          borderRadius: "50%",
          width: "64px",
          height: "64px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 4px 12px rgba(255, 215, 0, 0.5), 0 0 0 4px rgba(255, 215, 0, 0.2)",
          cursor: "pointer",
          transition: "transform 0.2s ease, box-shadow 0.2s ease",
          animation: "gentle-bounce 2s infinite",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = "scale(1.1)"
          e.currentTarget.style.boxShadow = "0 6px 16px rgba(255, 215, 0, 0.6), 0 0 0 6px rgba(255, 215, 0, 0.3)"
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = "scale(1)"
          e.currentTarget.style.boxShadow = "0 4px 12px rgba(255, 215, 0, 0.5), 0 0 0 4px rgba(255, 215, 0, 0.2)"
        }}
        aria-label="Mở danh sách quà tặng"
      >
        <span style={{ fontSize: "32px", lineHeight: 1 }}>🎁</span>
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: "100%",
            height: "100%",
            background: "radial-gradient(circle, rgba(255, 215, 0, 0.4) 0%, rgba(255, 215, 0, 0) 70%)",
            borderRadius: "50%",
            transform: "translate(-50%, -50%)",
            animation: "pulse-glow 2s infinite",
            pointerEvents: "none",
          }}
        />
      </button>

      <FunnyMarkerDialog open={funnyDialogOpen} onOpenChange={setFunnyDialogOpen} />
      <BillboardCheckDialog
        open={billboardCheckDialogOpen}
        onOpenChange={setBillboardCheckDialogOpen}
        location={clickedBillboardLocation}
      />
      <SurpriseGiftDialog open={surpriseGiftDialogOpen} onOpenChange={setSurpriseGiftDialogOpen} />

      <style jsx>{`
        @keyframes gentle-bounce {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-8px);
          }
        }
        @keyframes pulse-glow {
          0%, 100% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
          50% {
            opacity: 0.5;
            transform: translate(-50%, -50%) scale(1.3);
          }
        }
      `}</style>
    </div>
  )
}
