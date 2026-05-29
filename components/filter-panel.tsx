"use client"

import { useState } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Filter } from "lucide-react"
import type { City } from "@/lib/types"

interface FilterPanelProps {
  citiesList: City[]
  selectedCity: string
  onCityChange: (cityId: string) => void
  districts: string[]
  selectedDistrict: string
  onDistrictChange: (district: string) => void
}

export function FilterPanel({
  citiesList,
  selectedCity,
  onCityChange,
  districts,
  selectedDistrict,
  onDistrictChange,
}: FilterPanelProps) {
  const [open, setOpen] = useState(false)

  const FilterContent = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mx-4 my-4 md:mx-0 md:my-0">
      {/* City Filter */}
      <div className="space-y-2">
        <Label htmlFor="city-filter" className="text-sm font-medium">
          Thành phố
        </Label>
        <Select value={selectedCity} onValueChange={onCityChange}>
          <SelectTrigger id="city-filter" className="w-full">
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

      {/* District Filter */}
      <div className="space-y-2">
        <Label htmlFor="district-filter" className="text-sm font-medium">
          Quận/Huyện
        </Label>
        <Select value={selectedDistrict} onValueChange={onDistrictChange}>
          <SelectTrigger id="district-filter" className="w-full">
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
    </div>
  )

  return (
    <div className="w-full px-4 py-3 bg-background border-b border-border">
      <div className="md:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" className="w-full bg-transparent">
              <Filter className="mr-2 h-4 w-4" />
              Lọc
            </Button>
          </SheetTrigger>
          <SheetContent side="top" className="max-h-[80vh] overflow-y-auto z-[10000] h-auto" style={{ gap: "0px" }}>
            <SheetHeader>
              <SheetTitle>Bộ lọc</SheetTitle>
            </SheetHeader>
            <div>
              <FilterContent />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div className="hidden md:block">
        <FilterContent />
      </div>
    </div>
  )
}
