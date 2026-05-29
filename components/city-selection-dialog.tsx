"use client"

import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

interface CitySelectionDialogProps {
  open: boolean
  onSelectCity: (city: "hcm" | "hanoi") => void
}

export function CitySelectionDialog({ open, onSelectCity }: CitySelectionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md" hideCloseButton>
        <div className="flex flex-col gap-6 py-4">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-foreground mb-2">Chào mừng bạn đến với</h2>
            <h3 className="text-xl font-semibold text-primary">Bản đồ điểm nóng vi phạm</h3>
            <p className="text-sm text-muted-foreground mt-3">Vui lòng chọn khu vực bạn muốn xem</p>
          </div>

          <div className="flex flex-col gap-3">
            <Button size="lg" className="w-full h-14 text-lg font-semibold" onClick={() => onSelectCity("hanoi")}>
              📍 Hà Nội
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full h-14 text-lg font-semibold bg-transparent"
              onClick={() => onSelectCity("hcm")}
            >
              📍 Hồ Chí Minh
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
