"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { City } from "@/lib/types"

interface CityFilterProps {
  citiesList: City[]
  selectedCity: string
  onCityChange: (cityId: string) => void
}

export function CityFilter({ citiesList, selectedCity, onCityChange }: CityFilterProps) {
  return (
    <div className="w-full px-4 py-3 bg-background border-b border-border">
      <Select value={selectedCity} onValueChange={onCityChange}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Chọn thành phố" />
        </SelectTrigger>
        <SelectContent className="z-[9999]">
          {citiesList.map((city) => (
            <SelectItem key={city.id} value={city.id}>
              {city.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
