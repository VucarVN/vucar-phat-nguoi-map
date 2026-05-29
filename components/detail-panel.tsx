"use client"

import { useEffect, useRef, useState } from "react"
import { MapPin, AlertTriangle, Users, FileText, SlidersHorizontal } from "lucide-react"
import type { Hotspot, City } from "@/lib/types"
import { VIOLATION_TYPE_MAP } from "@/lib/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

interface DetailPanelProps {
  hotspots: Hotspot[]
  selectedHotspot: Hotspot | null
  onHotspotClick: (hotspot: Hotspot, positionInList: number) => void
  onViewPenalties?: (hotspot: Hotspot) => void
  citiesList: City[]
  selectedCity: string
  onCityChange: (cityId: string) => void
  districts: string[]
  selectedDistrict: string
  onDistrictChange: (district: string) => void
  limit: number
  onLimitChange: (limit: number) => void
  selectedViolationType: string
  onViolationTypeChange: (violationType: string) => void
}

const HOT_LEVEL_CONFIG = {
  1: { label: "Thấp", color: "bg-yellow-500" },
  2: { label: "Trung bình", color: "bg-orange-500" },
  3: { label: "Cao", color: "bg-red-500" },
}

export function DetailPanel({
  hotspots,
  selectedHotspot,
  onHotspotClick,
  onViewPenalties,
  citiesList,
  selectedCity,
  onCityChange,
  districts,
  selectedDistrict,
  onDistrictChange,
  limit,
  onLimitChange,
  selectedViolationType,
  onViolationTypeChange,
}: DetailPanelProps) {
  const hotspotRefs = useRef<Map<number, HTMLButtonElement>>(new Map())
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)

  useEffect(() => {
    if (selectedHotspot) {
      const element = hotspotRefs.current.get(selectedHotspot.id)
      if (element) {
        element.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        })
      }
    }
  }, [selectedHotspot])

  return (
    <div className="w-full md:w-80 bg-background border-t md:border-t-0 md:border-l border-border flex flex-col h-[30vh] md:h-full shrink-0">
      {/* Header */}
      <div className="p-4 border-b border-border shrink-0">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-foreground">{hotspots.length} điểm vi phạm</p>
          <div className="flex items-center gap-2 relative">
            <Select value={limit.toString()} onValueChange={(value) => onLimitChange(Number(value))}>
              <SelectTrigger className="w-24 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="z-[10001]">
                <SelectItem value="50">50 điểm</SelectItem>
                <SelectItem value="100">100 điểm</SelectItem>
                <SelectItem value="200">200 điểm</SelectItem>
                <SelectItem value="500">500 điểm</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="md:hidden mb-2">
          <Sheet open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" className="w-full h-9 text-sm bg-transparent">
                <SlidersHorizontal className="h-4 w-4 mr-2" />
                Bộ lọc
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="z-[10000]">
              <SheetHeader>
                <SheetTitle>Bộ lọc</SheetTitle>
              </SheetHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Thành phố</label>
                  <Select value={selectedCity} onValueChange={onCityChange}>
                    <SelectTrigger className="w-full h-10">
                      <SelectValue placeholder="Chọn thành phố" />
                    </SelectTrigger>
                    <SelectContent className="z-[10001]">
                      {citiesList.map((city) => (
                        <SelectItem key={city.id} value={city.id}>
                          {city.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Quận/Huyện</label>
                  <Select value={selectedDistrict} onValueChange={onDistrictChange}>
                    <SelectTrigger className="w-full h-10">
                      <SelectValue placeholder="Tất cả quận/huyện" />
                    </SelectTrigger>
                    <SelectContent className="z-[10001]">
                      <SelectItem value="all">Tất cả quận/huyện</SelectItem>
                      {districts.map((district) => (
                        <SelectItem key={district} value={district}>
                          {district}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Loại vi phạm</label>
                  <Select value={selectedViolationType} onValueChange={onViolationTypeChange}>
                    <SelectTrigger className="w-full h-10">
                      <SelectValue placeholder="Tất cả loại vi phạm" />
                    </SelectTrigger>
                    <SelectContent className="z-[10001]">
                      <SelectItem value="all">Tất cả loại vi phạm</SelectItem>
                      {Object.entries(VIOLATION_TYPE_MAP).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button className="w-full" onClick={() => setMobileFilterOpen(false)}>
                  Áp dụng
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <div className="hidden md:flex flex-wrap gap-2">
          <Select value={selectedCity} onValueChange={onCityChange}>
            <SelectTrigger className="flex-1 min-w-[120px] h-9 text-sm">
              <SelectValue placeholder="Chọn thành phố" />
            </SelectTrigger>
            <SelectContent className="z-[10001]">
              {citiesList.map((city) => (
                <SelectItem key={city.id} value={city.id}>
                  {city.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedDistrict} onValueChange={onDistrictChange}>
            <SelectTrigger className="flex-1 min-w-[120px] h-9 text-sm">
              <SelectValue placeholder="Tất cả quận/huyện" />
            </SelectTrigger>
            <SelectContent className="z-[10001]">
              <SelectItem value="all">Tất cả quận/huyện</SelectItem>
              {districts.map((district) => (
                <SelectItem key={district} value={district}>
                  {district}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedViolationType} onValueChange={onViolationTypeChange}>
            <SelectTrigger className="flex-1 min-w-[120px] h-9 text-sm">
              <SelectValue placeholder="Tất cả loại vi phạm" />
            </SelectTrigger>
            <SelectContent className="z-[10001]">
              <SelectItem value="all">Tất cả loại vi phạm</SelectItem>
              {Object.entries(VIOLATION_TYPE_MAP).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <ScrollArea className="flex-1 min-h-0">
        <div className="p-2 space-y-2 bg-gray-200">
          {hotspots.slice(0, limit).map((hotspot, index) => {
            const hotLevelConfig =
              HOT_LEVEL_CONFIG[hotspot.hot_level as keyof typeof HOT_LEVEL_CONFIG] || HOT_LEVEL_CONFIG[1]
            const isSelected = selectedHotspot?.id === hotspot.id

            return (
              <div
                key={hotspot.id}
                className={`w-full rounded-lg mb-2 transition-all ${
                  isSelected ? "bg-accent border-l-4 border-primary" : "bg-background border border-border"
                }`}
              >
                <button
                  ref={(el) => {
                    if (el) {
                      hotspotRefs.current.set(hotspot.id, el)
                    } else {
                      hotspotRefs.current.delete(hotspot.id)
                    }
                  }}
                  onClick={() => onHotspotClick(hotspot, index + 1)}
                  className="w-full text-left p-3 hover:bg-accent/50 rounded-t-lg transition-all"
                >
                  <h3 className="font-semibold text-foreground text-sm leading-tight mb-1">{hotspot.name}</h3>

                  <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="line-clamp-1">{hotspot.address}</span>
                  </div>

                  <div className="flex items-center gap-1 text-xs text-foreground mb-2 font-medium">
                    <Users className="h-3 w-3 shrink-0" />
                    <span>Số lượng bị phạt: {hotspot.penalty_count.toLocaleString("vi-VN")}</span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3 text-muted-foreground" />
                      <Badge className={`${hotLevelConfig.color} text-white border-0 text-xs px-1.5 py-0`}>
                        {hotLevelConfig.label}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">{hotspot.district}</span>
                  </div>

                  {hotspot.violation_types.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {hotspot.violation_types.slice(0, 2).map((type) => (
                        <Badge key={type} variant="secondary" className="text-xs px-1.5 py-0">
                          {VIOLATION_TYPE_MAP[type] || type}
                        </Badge>
                      ))}
                      {hotspot.violation_types.length > 2 && (
                        <Badge variant="secondary" className="text-xs px-1.5 py-0">
                          +{hotspot.violation_types.length - 2}
                        </Badge>
                      )}
                    </div>
                  )}
                </button>

                {hotspot.penalty_count > 0 && onViewPenalties && (
                  <div className="px-3 pb-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs bg-transparent"
                      onClick={(e) => {
                        e.stopPropagation()
                        onViewPenalties(hotspot)
                      }}
                    >
                      <FileText className="h-3 w-3 mr-1" />
                      Xem danh sách bị phạt
                    </Button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </ScrollArea>

      <div className="p-3 border-t border-border shrink-0 bg-muted/30">
        <p className="text-xs text-muted-foreground leading-relaxed">Nhấn vào điểm nóng để xem vị trí trên bản đồ</p>
      </div>
    </div>
  )
}
