"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface FunnyMarkerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function FunnyMarkerDialog({ open, onOpenChange }: FunnyMarkerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold">Hello con giời</DialogTitle>
        </DialogHeader>
        <div className="flex items-center justify-center py-8">
          <img src="/images/duck-animated.gif" alt="Funny duck" className="w-48 h-48 object-contain" />
        </div>
      </DialogContent>
    </Dialog>
  )
}
