"use client"

import { useEffect, useState, useRef } from "react"
import { MapView } from "@/components/map-view"
import { DetailPanel } from "@/components/detail-panel"
import { PenaltyListDialog } from "@/components/penalty-list-dialog"
import { HeaderNav } from "@/components/header-nav"
import { CitySelectionDialog } from "@/components/city-selection-dialog"
import { BillboardCheckDialog } from "@/components/billboard-check-dialog"
import { ZaloNotificationDialog } from "@/components/zalo-notification-dialog"
import type { City, Hotspot } from "@/lib/types"
import { Loader2, AlertCircle, Car, FileSearch, Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  initMixpanel,
  startSession,
  endSession,
  trackPageView,
  trackFilterChanged,
  trackLimitChanged,
  trackHotspotCardClicked,
  trackHotspotDetailOpened,
  trackHotspotDetailClosed,
  trackSearchPerformed,
  trackNoResultsFound,
  trackError,
  trackVucarButtonClicked,
  trackBillboardCheckButtonClicked,
  trackZaloNotificationCTAClicked,
} from "@/lib/mixpanel"

export default function HomePage() {
  const [citiesList, setCitiesList] = useState<City[]>([])
  const [selectedCity, setSelectedCity] = useState<string>("hcm")
  const [hotspotsList, setHotspotsList] = useState<Hotspot[]>([])
  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isMapLoading, setIsMapLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [districts, setDistricts] = useState<string[]>([])
  const [selectedDistrict, setSelectedDistrict] = useState<string>("")

  const [selectedViolationType, setSelectedViolationType] = useState<string>("all")

  const [limit, setLimit] = useState<number>(50)

  const [penaltyDialogOpen, setPenaltyDialogOpen] = useState(false)
  const [penaltyDialogHotspot, setPenaltyDialogHotspot] = useState<Hotspot | null>(null)

  const [showCityDialog, setShowCityDialog] = useState(false)
  const [showBillboardCheckDialog, setShowBillboardCheckDialog] = useState(false)
  const [showZaloNotificationDialog, setShowZaloNotificationDialog] = useState(false)
  const [zaloDialogSource, setZaloDialogSource] = useState<string>("")

  const previousCityRef = useRef<string>(selectedCity)
  const previousDistrictRef = useRef<string>(selectedDistrict)
  const previousViolationTypeRef = useRef<string>(selectedViolationType)
  const previousLimitRef = useRef<number>(limit)
  const hotspotDetailOpenTimeRef = useRef<number | null>(null)
  const hotspotsViewedCountRef = useRef<number>(0)

  useEffect(() => {
    initMixpanel()
    startSession()
    trackPageView("Hotspot Map")

    // End session on unmount
    return () => {
      endSession()
    }
  }, [])

  useEffect(() => {
    const hasSelectedCity = localStorage.getItem("selectedCity")
    if (!hasSelectedCity) {
      setShowCityDialog(true)
    } else {
      // Load saved city preference
      const savedCity = localStorage.getItem("selectedCity")
      if (savedCity === "hanoi" || savedCity === "hcm") {
        setSelectedCity(savedCity)
      }
    }
  }, [])

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setIsLoading(true)
        setError(null)

        console.log("[v0] Fetching initial data...")
        const startTime = Date.now()

        const [citiesRes, hotspotsRes, districtsRes] = await Promise.all([
          fetch("/api/v1/penalty-hotspots/cities"),
          fetch(`/api/v1/penalty-hotspots?city=${selectedCity}&limit=${limit}`),
          fetch(`/api/v1/penalty-hotspots/districts?city=${selectedCity}`),
        ])

        if (!citiesRes.ok || !hotspotsRes.ok || !districtsRes.ok) {
          throw new Error("Không thể tải dữ liệu")
        }

        const cities = await citiesRes.json()
        const hotspots = await hotspotsRes.json()
        const districtsList = await districtsRes.json()

        const loadTime = Date.now() - startTime

        console.log(
          "[v0] Fetched cities:",
          cities.length,
          "hotspots:",
          hotspots.length,
          "districts:",
          districtsList.length,
        )

        setCitiesList(cities)
        setHotspotsList(hotspots)
        setDistricts(districtsList)

        trackSearchPerformed(
          {
            city: selectedCity,
            district: "",
            violationType: selectedViolationType,
            limit,
          },
          hotspots.length,
          loadTime,
        )
      } catch (err) {
        console.error("[v0] Error fetching initial data:", err)
        const errorMessage = err instanceof Error ? err.message : "Đã xảy ra lỗi"
        setError(errorMessage)

        trackError("fetch_error", errorMessage, "initial_load", "HomePage")
      } finally {
        setIsLoading(false)
      }
    }

    fetchInitialData()
  }, [])

  useEffect(() => {
    if (!isLoading) {
      fetchHotspots()
    }
  }, [selectedCity, selectedDistrict, selectedViolationType, limit])

  const fetchHotspots = async () => {
    try {
      setIsMapLoading(true)
      setSelectedHotspot(null)
      setError(null)

      console.log("[v0] Fetching hotspots with filters:", {
        city: selectedCity,
        district: selectedDistrict,
        violationType: selectedViolationType,
        limit,
      })

      const startTime = Date.now()

      const params = new URLSearchParams({
        city: selectedCity,
        limit: limit.toString(),
      })

      if (selectedDistrict) {
        params.append("district", selectedDistrict)
      }

      if (selectedViolationType && selectedViolationType !== "all") {
        params.append("violation_type", selectedViolationType)
      }

      const res = await fetch(`/api/v1/penalty-hotspots?${params}`)
      if (!res.ok) throw new Error("Không thể tải dữ liệu")

      const hotspots = await res.json()
      const loadTime = Date.now() - startTime

      console.log("[v0] Fetched hotspots:", hotspots.length)
      setHotspotsList(hotspots)

      trackSearchPerformed(
        {
          city: selectedCity,
          district: selectedDistrict,
          violationType: selectedViolationType,
          limit,
        },
        hotspots.length,
        loadTime,
      )

      if (hotspots.length === 0) {
        trackNoResultsFound({
          city: selectedCity,
          district: selectedDistrict,
          violationType: selectedViolationType,
          limit,
        })
      }
    } catch (err) {
      console.error("[v0] Error fetching hotspots:", err)
      const errorMessage = err instanceof Error ? err.message : "Đã xảy ra lỗi"
      setError(errorMessage)

      trackError("fetch_error", errorMessage, "fetch_hotspots", "HomePage")
    } finally {
      setIsMapLoading(false)
    }
  }

  const handleCitySelection = async (city: "hcm" | "hanoi") => {
    localStorage.setItem("selectedCity", city)
    setSelectedCity(city)
    setShowCityDialog(false)

    // Fetch districts and hotspots for the selected city immediately
    try {
      setIsMapLoading(true)
      console.log("[v0] Fetching data for selected city:", city)

      const [districtsRes, hotspotsRes] = await Promise.all([
        fetch(`/api/v1/penalty-hotspots/districts?city=${city}`),
        fetch(`/api/v1/penalty-hotspots?city=${city}&limit=${limit}`),
      ])

      if (districtsRes.ok) {
        const districtsList = await districtsRes.json()
        setDistricts(districtsList)
        console.log("[v0] Fetched districts for", city, ":", districtsList.length)
      }

      if (hotspotsRes.ok) {
        const hotspots = await hotspotsRes.json()
        setHotspotsList(hotspots)
        console.log("[v0] Fetched hotspots for", city, ":", hotspots.length)
      }
    } catch (err) {
      console.error("[v0] Error fetching data for selected city:", err)
      trackError("fetch_error", "Failed to fetch city data", "city_selection", "HomePage")
    } finally {
      setIsMapLoading(false)
    }
  }

  const handleCityChange = async (cityId: string) => {
    console.log("[v0] ===== CITY CHANGE STARTED =====")
    console.log("[v0] Changing from", selectedCity, "to", cityId)

    trackFilterChanged("City", cityId, previousCityRef.current, hotspotsList.length)
    previousCityRef.current = cityId

    localStorage.setItem("selectedCity", cityId)

    setHotspotsList([])
    setSelectedCity(cityId)
    setSelectedDistrict("")

    try {
      setIsMapLoading(true)
      console.log("[v0] Fetching data for city change:", cityId)

      const [districtsRes, hotspotsRes] = await Promise.all([
        fetch(`/api/v1/penalty-hotspots/districts?city=${cityId}`),
        fetch(`/api/v1/penalty-hotspots?city=${cityId}&limit=${limit}`),
      ])

      if (districtsRes.ok) {
        const districtsList = await districtsRes.json()
        setDistricts(districtsList)
        console.log("[v0] Fetched districts for", cityId, ":", districtsList.length)
      }

      if (hotspotsRes.ok) {
        const hotspots = await hotspotsRes.json()
        console.log("[v0] Fetched hotspots for", cityId, ":", hotspots.length)
        setTimeout(() => {
          setHotspotsList(hotspots)
          console.log("[v0] Updated hotspotsList state with", hotspots.length, "hotspots")
          console.log("[v0] ===== CITY CHANGE COMPLETED =====")
        }, 100)
      }
    } catch (err) {
      console.error("[v0] Error fetching data for city change:", err)
      trackError("fetch_error", "Failed to fetch city data", "city_change", "HomePage")
    } finally {
      setTimeout(() => {
        setIsMapLoading(false)
      }, 200)
    }
  }

  const handleDistrictChange = (district: string) => {
    trackFilterChanged("District", district, previousDistrictRef.current, hotspotsList.length)
    previousDistrictRef.current = district

    setSelectedDistrict(district)
  }

  const handleViolationTypeChange = (violationType: string) => {
    trackFilterChanged("ViolationType", violationType, previousViolationTypeRef.current, hotspotsList.length)
    previousViolationTypeRef.current = violationType

    setSelectedViolationType(violationType)
  }

  const handleLimitChange = (newLimit: number) => {
    trackLimitChanged(newLimit, previousLimitRef.current)
    previousLimitRef.current = newLimit

    setLimit(newLimit)
  }

  const handlePinClick = (hotspot: Hotspot) => {
    console.log("[v0] Pin clicked:", hotspot.name)

    trackHotspotDetailOpened(hotspot, "pin")
    hotspotDetailOpenTimeRef.current = Date.now()
    hotspotsViewedCountRef.current += 1

    setSelectedHotspot(hotspot)
  }

  const handleHotspotClick = (hotspot: Hotspot, positionInList: number) => {
    console.log("[v0] Hotspot clicked from panel:", hotspot.name)

    trackHotspotCardClicked(hotspot, positionInList, hotspotsList.length)
    trackHotspotDetailOpened(hotspot, "card")
    hotspotDetailOpenTimeRef.current = Date.now()
    hotspotsViewedCountRef.current += 1

    setSelectedHotspot(hotspot)
  }

  const handleViewPenalties = (hotspot: Hotspot) => {
    console.log("[v0] Opening penalty list for:", hotspot.name)
    setPenaltyDialogHotspot(hotspot)
    setPenaltyDialogOpen(true)
  }

  const handleClosePanel = () => {
    if (selectedHotspot && hotspotDetailOpenTimeRef.current) {
      const timeSpent = Math.floor((Date.now() - hotspotDetailOpenTimeRef.current) / 1000)
      trackHotspotDetailClosed(selectedHotspot, timeSpent)
      hotspotDetailOpenTimeRef.current = null
    }

    setSelectedHotspot(null)
  }

  const handleRetry = () => {
    window.location.reload()
  }

  // Initial loading state
  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-lg font-medium text-foreground">Đang tải dữ liệu...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background p-4">
        <div className="flex flex-col items-center gap-4 max-w-md text-center">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <h2 className="text-xl font-bold text-foreground">Đã xảy ra lỗi</h2>
          <p className="text-muted-foreground">{error}</p>
          <Button onClick={handleRetry} className="mt-2">
            Thử lại
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen w-full flex flex-col bg-background overflow-hidden">
      <CitySelectionDialog open={showCityDialog} onSelectCity={handleCitySelection} />

      {/* Header with combined filters */}
      <header className="shrink-0 z-10">
        <div className="px-4 py-3 border-b border-border bg-background">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 flex-nowrap">
                <h1 className="text-base md:text-lg font-bold text-[rgba(2,152,241,1)] whitespace-nowrap">
                  Bản đồ điểm nóng vi phạm
                </h1>
                <span className="text-xs md:text-sm text-muted-foreground whitespace-nowrap shrink-0">bởi</span>
                <a
                  href="https://vucar.vn"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackVucarButtonClicked("header_branding")}
                  className="flex items-center gap-1 hover:opacity-80 transition-opacity shrink-0"
                >
                  <img src="/images/vucar-logo.png" alt="Vucar" className="h-4 md:h-5 shrink-0" />
                </a>
              </div>
              <p className="text-xs text-muted-foreground">
                Dữ liệu có thể chưa đầy đủ hoặc chưa chính xác, vui lòng kiểm tra lại
              </p>
            </div>
            <HeaderNav hotspotsViewedCount={hotspotsViewedCountRef.current} />
          </div>
        </div>
      </header>

      <main className="flex-1 relative overflow-hidden flex flex-col md:flex-row">
        {/* Map - takes remaining space on mobile, flex-1 on desktop */}
        <div className="flex-1 relative min-h-0">
          <MapView
            hotspotsList={hotspotsList}
            isMapLoading={isMapLoading}
            onPinClick={handlePinClick}
            selectedHotspot={selectedHotspot}
            onViewPenalties={handleViewPenalties}
            selectedCity={selectedCity}
            onCityChange={handleCityChange}
          />

          <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2 md:flex-row md:gap-2">
            {/* Button 1: Nhận thông báo khi có lỗi phạt (miễn phí) */}
            <Button
              size="sm"
              onClick={() => {
                const source = "map_overlay"
                trackZaloNotificationCTAClicked("header_desktop")
                setZaloDialogSource(source)
                setShowZaloNotificationDialog(true)
              }}
              className="shrink-0 bg-gradient-to-r from-gray-900 via-gray-800 to-black hover:from-gray-800 hover:via-gray-700 hover:to-gray-900 text-white shadow-lg animate-button-pulse-glow"
            >
              <div className="relative">
                <Bell className="h-4 w-4 mr-2 animate-bell-ring" />
                <span className="absolute -top-1 -right-1 h-2 w-2 bg-red-500 rounded-full animate-pulse" />
              </div>
              <span className="md:hidden">Nhận thông báo</span>
              <span className="hidden md:inline">Nhận thông báo khi có lỗi phạt (miễn phí)</span>
            </Button>

            <div className="flex flex-row gap-2">
              {/* Button 2: Bán xe qua đấu giá */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  trackVucarButtonClicked("map_overlay")
                  window.open("https://vucar.vn", "_blank")
                }}
                className="shrink-0 bg-background/95 backdrop-blur-sm shadow-lg hover:bg-background w-auto px-2 md:px-3"
              >
                <Car className="h-4 w-4 mr-2" />
                <span>Thoát gồng</span>
              </Button>

              {/* Button 3: Kiểm tra phạt nguội */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  trackBillboardCheckButtonClicked("map_overlay")
                  setShowBillboardCheckDialog(true)
                }}
                className="shrink-0 bg-background/95 backdrop-blur-sm shadow-lg hover:bg-background w-auto px-2 md:px-3"
              >
                <FileSearch className="h-4 w-4 mr-2" />
                <span className="hidden md:inline">Kiểm tra phạt nguội</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Detail Panel - fixed height on mobile, sidebar on desktop */}
        <DetailPanel
          hotspots={hotspotsList}
          selectedHotspot={selectedHotspot}
          onHotspotClick={handleHotspotClick}
          onViewPenalties={handleViewPenalties}
          citiesList={citiesList}
          selectedCity={selectedCity}
          onCityChange={handleCityChange}
          districts={districts}
          selectedDistrict={selectedDistrict}
          onDistrictChange={handleDistrictChange}
          limit={limit}
          onLimitChange={handleLimitChange}
          selectedViolationType={selectedViolationType}
          onViolationTypeChange={handleViolationTypeChange}
        />
      </main>

      <PenaltyListDialog
        hotspotId={penaltyDialogHotspot?.id.toString() || null}
        hotspotName={penaltyDialogHotspot?.name || ""}
        open={penaltyDialogOpen}
        onOpenChange={setPenaltyDialogOpen}
        hotspot={penaltyDialogHotspot}
      />

      {/* Dialog components for billboard check and zalo notification */}
      <BillboardCheckDialog open={showBillboardCheckDialog} onOpenChange={setShowBillboardCheckDialog} />
      <ZaloNotificationDialog
        open={showZaloNotificationDialog}
        onOpenChange={setShowZaloNotificationDialog}
        triggeredSource={zaloDialogSource}
      />
    </div>
  )
}
