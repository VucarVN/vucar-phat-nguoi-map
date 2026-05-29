"use client"

import { useEffect, useState } from "react"
import { AlertCircle, X } from "lucide-react"
import { Button } from "@/components/ui/button"

export function MapOverloadNotification() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    // Check if the notification has been shown before
    const hasSeenNotification = localStorage.getItem("hasSeenMapOverloadNotification")

    if (!hasSeenNotification) {
      // Show notification after a brief delay
      setTimeout(() => {
        setIsVisible(true)
      }, 500)
    }
  }, [])

  const handleClose = () => {
    setIsVisible(false)
    localStorage.setItem("hasSeenMapOverloadNotification", "true")
  }

  if (!isVisible) return null

  return (
    <div className="fixed inset-0 z-[10003] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white rounded-xl shadow-2xl p-6 max-w-md mx-4 border border-gray-700 animate-in zoom-in-95 duration-300">
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 text-gray-400 hover:text-white transition-colors"
          aria-label="Đóng"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Icon */}
        <div className="flex justify-center mb-4">
          <div className="bg-yellow-500/20 p-3 rounded-full">
            <AlertCircle className="h-8 w-8 text-yellow-500" />
          </div>
        </div>

        {/* Content */}
        <div className="text-center space-y-3">
          <h3 className="text-lg font-bold">Thông báo</h3>
          <p className="text-sm text-gray-300 leading-relaxed">
            Bản đồ tạm thời không thể hiển thị do quá tải. Mong bạn thông cảm!
          </p>
        </div>

        {/* Action button */}
        <div className="mt-6">
          <Button
            onClick={handleClose}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium"
          >
            Đã hiểu
          </Button>
        </div>
      </div>
    </div>
  )
}
