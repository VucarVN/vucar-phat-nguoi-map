"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useState, useRef } from "react"
import {
  trackSurpriseGiftDialogOpened,
  trackGiftListViewed,
  trackGiftSelected,
  trackGiftClaimFormOpened,
  trackGiftClaimSubmitted,
  trackGiftClaimError,
  trackGiftDialogClosedWithContext,
  trackGiftDetailViewed,
  trackGiftBackButtonClicked,
  trackGiftValidationError,
  trackGiftPhoneInputStarted,
  trackGiftClaimSuccess,
} from "@/lib/mixpanel"
import { ChevronLeft, Loader2 } from "lucide-react"

interface SurpriseGiftDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface Gift {
  id: string
  name: string
  image: string
  address: string
  instructions: string
  ctaText: string
}

const GIFTS: Gift[] = [
  {
    id: "voucher-bh-tds-xemay-40",
    name: "Voucher giảm 40% bảo hiểm trách nhiệm dân sự xe máy",
    image: "/images/baohiemxe.png",
    address: "Áp dụng trên toàn quốc",
    instructions: "để lại thông tin số điện thoại để tư vấn viên liên hệ hỗ trợ",
    ctaText: "Nhận tư vấn",
  },
  {
    id: "voucher-bh-tds-oto-20",
    name: "Voucher giảm 20% bảo hiểm trách nhiệm dân sự xe ô tô",
    image: "/images/baohiemoto.png",
    address: "Áp dụng trên toàn quốc",
    instructions: "để lại thông tin số điện thoại để tư vấn viên liên hệ hỗ trợ",
    ctaText: "Nhận tư vấn",
  },
  {
    id: "voucher-bh-thanvo-oto-500k",
    name: "Voucher giảm 500K bảo hiểm thân vỏ xe ô tô",
    image: "/images/giam500k.jpg",
    address: "Áp dụng trên toàn quốc",
    instructions: "để lại thông tin số điện thoại để tư vấn viên liên hệ hỗ trợ",
    ctaText: "Nhận tư vấn",
  },
]

type ViewState = "list" | "detail" | "claim"

export function SurpriseGiftDialog({ open, onOpenChange }: SurpriseGiftDialogProps) {
  const dialogOpenTimeRef = useRef<number | null>(null)
  const claimFormOpenTimeRef = useRef<number | null>(null)
  const phoneInputStartedRef = useRef<boolean>(false)
  const [selectedGift, setSelectedGift] = useState<Gift | null>(null)
  const [viewState, setViewState] = useState<ViewState>("list")

  const [phoneNumber, setPhoneNumber] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle")
  const [errorMessage, setErrorMessage] = useState("")

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      trackSurpriseGiftDialogOpened()
      trackGiftListViewed()
      dialogOpenTimeRef.current = Date.now()
      setViewState("list")
      setSelectedGift(null)
      resetClaimForm()
    } else {
      if (dialogOpenTimeRef.current) {
        const timeSpent = Math.floor((Date.now() - dialogOpenTimeRef.current) / 1000)
        trackGiftDialogClosedWithContext(timeSpent, viewState, selectedGift?.id, submitStatus === "success")
        dialogOpenTimeRef.current = null
      }
      setViewState("list")
      setSelectedGift(null)
      resetClaimForm()
    }
    onOpenChange(newOpen)
  }

  const resetClaimForm = () => {
    setPhoneNumber("")
    setIsSubmitting(false)
    setSubmitStatus("idle")
    setErrorMessage("")
    phoneInputStartedRef.current = false
  }

  const handleGiftSelect = (gift: Gift) => {
    setSelectedGift(gift)
    setViewState("detail")
    trackGiftSelected(gift.id, gift.name)
    trackGiftDetailViewed(gift.id, gift.name)
  }

  const handleBack = () => {
    if (viewState === "claim") {
      trackGiftBackButtonClicked("claim", "detail", selectedGift?.id)
      setViewState("detail")
      resetClaimForm()
    } else if (viewState === "detail") {
      trackGiftBackButtonClicked("detail", "list", selectedGift?.id)
      setViewState("list")
      setSelectedGift(null)
    }
  }

  const handleClaimGift = () => {
    if (!selectedGift) return
    setViewState("claim")
    claimFormOpenTimeRef.current = Date.now()
    trackGiftClaimFormOpened(selectedGift.id, selectedGift.name)
  }

  const validatePhoneNumber = (phone: string): boolean => {
    const phoneRegex = /^0\d{9}$/
    return phoneRegex.test(phone)
  }

  const handleSubmitClaim = async () => {
    if (!selectedGift) return

    if (!validatePhoneNumber(phoneNumber)) {
      const errorMsg = "Số điện thoại không hợp lệ. Vui lòng nhập 10 chữ số bắt đầu bằng 0"
      setErrorMessage(errorMsg)
      trackGiftValidationError(selectedGift.id, errorMsg)
      trackGiftClaimError(selectedGift.id, "validation_error", "Invalid phone number format")
      return
    }

    setIsSubmitting(true)
    setErrorMessage("")

    try {
      const response = await fetch("/api/v1/gift-claims", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phoneNumber,
          giftId: selectedGift.id,
          giftName: selectedGift.name,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Đã có lỗi xảy ra")
      }

      const timeToComplete = claimFormOpenTimeRef.current
        ? Math.floor((Date.now() - claimFormOpenTimeRef.current) / 1000)
        : 0
      trackGiftClaimSubmitted(selectedGift.id, selectedGift.name, phoneNumber, timeToComplete)

      setSubmitStatus("success")
      trackGiftClaimSuccess(selectedGift.id, selectedGift.name)

      setTimeout(() => {
        handleOpenChange(false)
      }, 2000)
    } catch (error) {
      console.error("Gift claim error:", error)
      const errorMsg = error instanceof Error ? error.message : "Đã có lỗi xảy ra. Vui lòng thử lại sau."
      setErrorMessage(errorMsg)
      setSubmitStatus("error")
      trackGiftClaimError(selectedGift.id, "submission_error", errorMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const getDialogTitle = () => {
    if (viewState === "list") return "🎁 Danh sách quà tặng"
    if (viewState === "detail") return "🎁 Chi tiết quà tặng"
    return "📱 Nhận tư vấn"
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            {viewState !== "list" && (
              <Button variant="ghost" size="icon" onClick={handleBack} className="h-8 w-8 -ml-2">
                <ChevronLeft className="h-5 w-5" />
              </Button>
            )}
            <DialogTitle className="text-center flex-1 text-xl font-bold">{getDialogTitle()}</DialogTitle>
          </div>
        </DialogHeader>

        {viewState === "list" && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground text-center mb-4">
              Chọn một món quà để xem chi tiết và nhận ngay!
            </p>
            {GIFTS.map((gift) => (
              <button
                key={gift.id}
                onClick={() => handleGiftSelect(gift)}
                className="w-full p-4 rounded-lg border-2 border-border hover:border-primary hover:bg-accent transition-all duration-200 text-left group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                    <img
                      src={gift.image || "/placeholder.svg"}
                      alt={gift.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-2">
                      {gift.name}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">📍 {gift.address}</p>
                  </div>
                  <ChevronLeft className="h-5 w-5 text-muted-foreground group-hover:text-primary rotate-180 flex-shrink-0" />
                </div>
              </button>
            ))}
          </div>
        )}

        {viewState === "detail" && selectedGift && (
          <div className="space-y-4">
            <div className="flex items-center justify-center py-4">
              <img
                src={selectedGift.image || "/placeholder.svg"}
                alt={selectedGift.name}
                className="w-full h-48 object-contain"
              />
            </div>

            <div className="text-center">
              <h3 className="font-semibold text-lg text-foreground">{selectedGift.name}</h3>
            </div>

            <div className="bg-muted rounded-lg p-3">
              <p className="text-sm font-medium text-muted-foreground mb-1">📍 Địa điểm áp dụng:</p>
              <p className="text-sm text-foreground">{selectedGift.address}</p>
            </div>

            <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 border border-blue-200 dark:border-blue-800">
              <p className="text-sm text-foreground leading-relaxed">{selectedGift.instructions}</p>
            </div>

            <Button onClick={handleClaimGift} className="w-full">
              {selectedGift.ctaText}
            </Button>
          </div>
        )}

        {viewState === "claim" && selectedGift && (
          <div className="space-y-4">
            {submitStatus === "success" ? (
              <div className="text-center py-8 space-y-4">
                <div className="text-6xl">✅</div>
                <h3 className="font-semibold text-lg text-foreground">Đăng ký thành công!</h3>
                <p className="text-sm text-muted-foreground">
                  Tư vấn viên sẽ liên hệ với bạn trong thời gian sớm nhất.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-center py-4">
                  <img
                    src={selectedGift.image || "/placeholder.svg"}
                    alt={selectedGift.name}
                    className="w-32 h-32 object-contain"
                  />
                </div>

                <div className="text-center">
                  <h3 className="font-semibold text-base text-foreground">{selectedGift.name}</h3>
                </div>

                <div className="space-y-2">
                  <label htmlFor="phone" className="text-sm font-medium text-foreground">
                    Số điện thoại <span className="text-red-500">*</span>
                  </label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="Nhập số điện thoại (VD: 0901234567)"
                    value={phoneNumber}
                    onChange={(e) => {
                      if (!phoneInputStartedRef.current && e.target.value.length > 0) {
                        phoneInputStartedRef.current = true
                        trackGiftPhoneInputStarted(selectedGift.id, selectedGift.name)
                      }
                      setPhoneNumber(e.target.value)
                      setErrorMessage("")
                      setSubmitStatus("idle")
                    }}
                    disabled={isSubmitting}
                    className={errorMessage ? "border-red-500" : ""}
                    maxLength={10}
                  />
                  {errorMessage && <p className="text-sm text-red-500">{errorMessage}</p>}
                  <p className="text-xs text-muted-foreground">Tư vấn viên sẽ liên hệ với bạn qua số điện thoại này</p>
                </div>

                <Button onClick={handleSubmitClaim} disabled={isSubmitting || !phoneNumber} className="w-full">
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Đang xử lý...
                    </>
                  ) : (
                    "Xác nhận đăng ký"
                  )}
                </Button>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
