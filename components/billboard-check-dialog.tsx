"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { trackBillboardDialogOpened, trackBillboardFormSubmitted } from "@/lib/billboard-tracking"

interface BillboardCheckDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  location?: string
}

export function BillboardCheckDialog({ open, onOpenChange, location = "Unknown" }: BillboardCheckDialogProps) {
  const [licensePlate, setLicensePlate] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    if (open) {
      trackBillboardDialogOpened({
        billboard_type: "check-fines",
        location,
        triggered_source: location,
      })
    }
  }, [open, location])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!licensePlate.trim() || !phoneNumber.trim()) {
      return
    }

    setIsSubmitting(true)

    trackBillboardFormSubmitted({
      billboard_type: "check-fines",
      license_plate: licensePlate.trim(),
      phone_number: phoneNumber.trim(),
    })

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000))

    console.log("Submitted:", { licensePlate, phoneNumber })

    setIsSubmitting(false)
    setSubmitted(true)

    // Reset form after 2 seconds and close dialog
    setTimeout(() => {
      setLicensePlate("")
      setPhoneNumber("")
      setSubmitted(false)
      onOpenChange(false)
    }, 2000)
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && !isSubmitting) {
      setLicensePlate("")
      setPhoneNumber("")
      setSubmitted(false)
    }
    onOpenChange(newOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Kiểm tra phạt nguội</DialogTitle>
          <DialogDescription>Nhập thông tin để nhận thông báo phạt nguội hằng tuần</DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="py-8 text-center">
            <div className="mb-4 text-4xl">✅</div>
            <p className="text-lg font-semibold text-foreground mb-2">Đăng ký thành công!</p>
            <p className="text-sm text-muted-foreground">
              Bạn sẽ nhận được thông báo phạt nguội hằng tuần qua số điện thoại đã đăng ký.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="license-plate">Biển số xe</Label>
              <Input
                id="license-plate"
                placeholder="VD: 51A-12345"
                value={licensePlate}
                onChange={(e) => setLicensePlate(e.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone-number">Số điện thoại</Label>
              <Input
                id="phone-number"
                type="tel"
                placeholder="VD: 0901234567"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                required
                disabled={isSubmitting}
              />
              <p className="text-xs text-muted-foreground">Nhận thông báo phạt nguội hằng tuần</p>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isSubmitting}
                className="flex-1"
              >
                Hủy
              </Button>
              <Button type="submit" disabled={isSubmitting} className="flex-1">
                {isSubmitting ? "Đang xử lý..." : "Đăng ký"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
