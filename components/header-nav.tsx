"use client"

import { useState } from "react"
import { Menu, ExternalLink, Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import { FeedbackButton } from "@/components/feedback-button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { ZaloNotificationDialog } from "@/components/zalo-notification-dialog"
import { trackZaloNotificationCTAClicked } from "@/lib/mixpanel"

interface HeaderNavProps {
  hotspotsViewedCount: number
}

export function HeaderNav({ hotspotsViewedCount }: HeaderNavProps) {
  const [open, setOpen] = useState(false)
  const [zaloDialogOpen, setZaloDialogOpen] = useState(false)

  const navigationLinks = [
    { label: "Trở về vucar.vn", href: "https://vucar.vn", external: true },
    { label: "Trở về dinhgiaxe", href: "https://dinhgiaxe.vucar.vn", external: true },
  ]

  const handleZaloCTAClick = (source: "header_desktop" | "header_mobile") => {
    trackZaloNotificationCTAClicked(source)
    setZaloDialogOpen(true)
  }

  return (
    <>
      <div className="flex items-center gap-2">
        <div className="hidden md:flex items-center gap-2">
          

          {navigationLinks.map((link) => (
            <Button key={link.href} variant="ghost" size="sm" asChild className="h-8 gap-2">
              <a href={link.href} target="_blank" rel="noopener noreferrer">
                {link.label}
                <ExternalLink className="h-3 w-3" />
              </a>
            </Button>
          ))}
          <FeedbackButton hotspotsViewedCount={hotspotsViewedCount} />
        </div>

        {/* Mobile Hamburger Menu */}
        <div className="md:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <Menu className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px]">
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-2 mt-6">
                <Button
                  onClick={() => {
                    handleZaloCTAClick("header_mobile")
                    setOpen(false)
                  }}
                  className="justify-start gap-2 bg-gradient-to-r from-gray-900 via-gray-800 to-black text-white hover:from-gray-800 hover:via-gray-700 hover:to-gray-900 shadow-lg"
                >
                  <div className="relative">
                    <Bell className="h-4 w-4" />
                    <span className="absolute -top-1 -right-1 h-2 w-2 bg-red-500 rounded-full" />
                  </div>
                  <span className="text-sm font-medium">Nhận thông báo Zalo</span>
                </Button>

                <div className="border-t border-border my-2" />

                {navigationLinks.map((link) => (
                  <Button
                    key={link.href}
                    variant="ghost"
                    size="sm"
                    asChild
                    className="justify-start gap-2"
                    onClick={() => setOpen(false)}
                  >
                    <a href={link.href} target="_blank" rel="noopener noreferrer">
                      {link.label}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </Button>
                ))}
                <div className="pt-2 border-t border-border">
                  <FeedbackButton hotspotsViewedCount={hotspotsViewedCount} />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <ZaloNotificationDialog open={zaloDialogOpen} onOpenChange={setZaloDialogOpen} />
    </>
  )
}
