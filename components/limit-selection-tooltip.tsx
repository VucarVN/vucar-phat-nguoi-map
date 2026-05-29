"use client"

import { useEffect, useState } from "react"
import { X, Info } from "lucide-react"

export function LimitSelectionTooltip() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    // Check if user has seen the tooltip before
    const hasSeenTooltip = localStorage.getItem("hasSeenLimitTooltip")

    if (!hasSeenTooltip) {
      // Show tooltip after 1.5 seconds
      const timer = setTimeout(() => {
        setIsVisible(true)
      }, 1500)

      return () => clearTimeout(timer)
    }
  }, [])

  const handleClose = () => {
    setIsVisible(false)
    localStorage.setItem("hasSeenLimitTooltip", "true")
  }

  if (!isVisible) return null

  return (
    <div className="absolute top-10 right-0 z-[10002] animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white rounded-lg shadow-2xl p-4 w-[280px] border border-gray-700">
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute -top-2 -right-2 bg-white text-gray-900 rounded-full p-1 hover:bg-gray-100 transition-colors shadow-lg"
          aria-label="Đóng"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Content */}
        <div className="flex items-start gap-3">
          <div className="bg-blue-500 rounded-full p-2 shrink-0">
            <Info className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-sm mb-1">Chọn số điểm vi phạm</h3>
            <p className="text-xs text-gray-300 leading-relaxed">
              Bạn có thể điều chỉnh số lượng điểm vi phạm hiển thị trên bản đồ (50, 100, 200 hoặc 500 điểm) để xem nhiều
              hơn hoặc ít hơn.
            </p>
          </div>
        </div>

        {/* Arrow pointing up to the select */}
        <div className="absolute -top-2 right-8 w-4 h-4 bg-gradient-to-br from-gray-900 via-gray-800 to-black transform rotate-45 border-l border-t border-gray-700"></div>
      </div>
    </div>
  )
}
