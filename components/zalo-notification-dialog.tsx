"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Bell, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { validateVietnamesePhone, validateLicensePlate, formatLicensePlate } from "@/lib/validation"
import {
  trackZaloNotificationFormOpened,
  trackZaloNotificationFormClosed,
  trackZaloNotificationSubscribed,
  trackZaloNotificationError,
} from "@/lib/mixpanel"

interface ZaloNotificationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  triggeredSource?: string
}

export function ZaloNotificationDialog({ open, onOpenChange, triggeredSource }: ZaloNotificationDialogProps) {
  const [phoneNumber, setPhoneNumber] = useState("")
  const [licensePlate, setLicensePlate] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [phoneError, setPhoneError] = useState("")
  const [licensePlateError, setLicensePlateError] = useState("")
  const [formStartTime, setFormStartTime] = useState<number | null>(null)
  const { toast } = useToast()

  // Track form opened
  useEffect(() => {
    if (open) {
      setFormStartTime(Date.now())
      trackZaloNotificationFormOpened(triggeredSource)
    }
  }, [open, triggeredSource])

  // Validate phone number in real-time
  const handlePhoneChange = (value: string) => {
    setPhoneNumber(value)
    if (value && !validateVietnamesePhone(value)) {
      setPhoneError("Số điện thoại phải có 10 chữ số và bắt đầu bằng 0")
    } else {
      setPhoneError("")
    }
  }

  // Validate license plate in real-time
  const handleLicensePlateChange = (value: string) => {
    setLicensePlate(value)
    if (value && !validateLicensePlate(value)) {
      setLicensePlateError("Biển số xe không đúng định dạng (VD: 29A-12345)")
    } else {
      setLicensePlateError("")
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate all fields
    let hasError = false

    if (!phoneNumber) {
      setPhoneError("Vui lòng nhập số điện thoại")
      hasError = true
    } else if (!validateVietnamesePhone(phoneNumber)) {
      setPhoneError("Số điện thoại phải có 10 chữ số và bắt đầu bằng 0")
      hasError = true
    }

    if (!licensePlate) {
      setLicensePlateError("Vui lòng nhập biển số xe")
      hasError = true
    } else if (!validateLicensePlate(licensePlate)) {
      setLicensePlateError("Biển số xe không đúng định dạng (VD: 29A-12345)")
      hasError = true
    }

    if (hasError) {
      trackZaloNotificationError("validation_error", "Form validation failed")
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch("/api/v1/zalo-notifications/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phoneNumber,
          licensePlate: formatLicensePlate(licensePlate),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Đã có lỗi xảy ra")
      }

      // Calculate time to complete
      const timeToComplete = formStartTime ? Math.floor((Date.now() - formStartTime) / 1000) : 0

      // Track successful subscription
      trackZaloNotificationSubscribed(phoneNumber, formatLicensePlate(licensePlate), timeToComplete, triggeredSource)

      toast({
        title: "Đăng ký thành công!",
        description: "Bạn sẽ nhận được thông báo qua Zalo khi có lỗi phạt nguội mới cho xe của bạn.",
      })

      // Reset form and close dialog
      setPhoneNumber("")
      setLicensePlate("")
      setPhoneError("")
      setLicensePlateError("")
      onOpenChange(false)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Đã có lỗi xảy ra"
      trackZaloNotificationError("submission_error", errorMessage)

      toast({
        title: "Đăng ký thất bại",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    const timeSpent = formStartTime ? Math.floor((Date.now() - formStartTime) / 1000) : 0
    const completed = false // User closed without submitting

    trackZaloNotificationFormClosed(completed, timeSpent, !!phoneNumber, !!licensePlate)

    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Nhận thông báo qua Zalo
          </DialogTitle>
          <DialogDescription>
            Nhập thông tin để nhận thông báo ngay khi có lỗi phạt nguội mới cho xe của bạn.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {/* Phone Number Field */}
            <div className="grid gap-2">
              <Label htmlFor="phone">
                Số điện thoại <span className="text-destructive">*</span>
              </Label>
              <Input
                id="phone"
                type="tel"
                placeholder="0123456789"
                value={phoneNumber}
                onChange={(e) => handlePhoneChange(e.target.value)}
                maxLength={10}
                className={phoneError ? "border-destructive" : ""}
                disabled={isSubmitting}
              />
              {phoneError && <p className="text-sm text-destructive">{phoneError}</p>}
            </div>

            {/* License Plate Field */}
            <div className="grid gap-2">
              <Label htmlFor="licensePlate">
                Biển số xe <span className="text-destructive">*</span>
              </Label>
              <Input
                id="licensePlate"
                type="text"
                placeholder="29A-12345"
                value={licensePlate}
                onChange={(e) => handleLicensePlateChange(e.target.value)}
                className={licensePlateError ? "border-destructive" : ""}
                disabled={isSubmitting}
              />
              {licensePlateError && <p className="text-sm text-destructive">{licensePlateError}</p>}
            </div>

            {/* Privacy Note */}
            <div className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
              <p>
                Thông tin của bạn sẽ được bảo mật và chỉ dùng để gửi thông báo về lỗi phạt nguội liên quan đến biển số
                xe đã đăng ký.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang xử lý...
                </>
              ) : (
                "Đăng ký nhận thông báo"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
