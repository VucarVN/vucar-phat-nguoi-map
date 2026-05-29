"use client"

import { useEffect, useState, useRef } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Loader2, ChevronLeft, ChevronRight, Bell, FileSearch } from "lucide-react"
import { type PenaltyListResponse, VIOLATION_TYPE_MAP } from "@/lib/types"
import { trackPenaltyListOpened, trackPenaltyListClosed, trackElectricCarCampaignClicked } from "@/lib/mixpanel"
import { BillboardCheckDialog } from "@/components/billboard-check-dialog"
import { ZaloNotificationDialog } from "@/components/zalo-notification-dialog"
import { trackBillboardCheckButtonClicked } from "@/lib/billboard-tracking"
import { trackZaloNotificationCTAClicked } from "@/lib/mixpanel"

interface PenaltyListDialogProps {
  hotspotId: string | null
  hotspotName: string
  open: boolean
  onOpenChange: (open: boolean) => void
  hotspot: any
}

export function PenaltyListDialog({ hotspotId, hotspotName, open, onOpenChange, hotspot }: PenaltyListDialogProps) {
  const [data, setData] = useState<PenaltyListResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const openTimeRef = useRef<number | null>(null)
  const [billboardCheckOpen, setBillboardCheckOpen] = useState(false)
  const [zaloNotificationOpen, setZaloNotificationOpen] = useState(false)

  useEffect(() => {
    if (!open || !hotspotId) {
      if (openTimeRef.current && data) {
        const timeSpent = Math.floor((Date.now() - openTimeRef.current) / 1000)
        trackPenaltyListClosed(hotspotId || "", timeSpent, data.total)
        openTimeRef.current = null
      }

      setData(null)
      setCurrentPage(1)
      return
    }

    if (hotspot) {
      trackPenaltyListOpened(hotspot)
      openTimeRef.current = Date.now()
    }

    const fetchPenalties = async () => {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/v1/penalty-hotspots/${hotspotId}/penalties?page=${currentPage}&limit=20`)

        if (!response.ok) {
          throw new Error("Failed to fetch penalties")
        }

        const result = await response.json()
        setData(result)
      } catch (err) {
        console.error("Error fetching penalties:", err)
        setError("Không thể tải danh sách vi phạm. Vui lòng thử lại.")
      } finally {
        setLoading(false)
      }
    }

    fetchPenalties()
  }, [hotspotId, open, currentPage, hotspot])

  const formatDate = (isoString: string) => {
    const date = new Date(isoString)
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const year = date.getFullYear()
    return `${month}/${year}`
  }

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col z-[10000]">
        <DialogHeader>
          <DialogTitle>Danh sách vi phạm - {hotspotName}</DialogTitle>
        </DialogHeader>

        <div className="px-6 pb-4 border-b space-y-2">
          <a
            href="https://vucar.vn/ban-xe-xang-len-xe-dien"
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full p-3 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white rounded-lg text-sm font-medium text-center transition-all"
            onClick={() => trackElectricCarCampaignClicked("penalty_list_dialog", "banner")}
          >
            🎉 Thu xăng đổi điện trợ giá lên đến 140 triệu
          </a>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 justify-start text-sm h-9 bg-transparent"
              onClick={() => {
                trackBillboardCheckButtonClicked("penalty_list_dialog")
                setBillboardCheckOpen(true)
              }}
            >
              <FileSearch className="h-4 w-4 mr-2" />
              Kiểm tra biển số của bạn
            </Button>

            <Button
              size="sm"
              className="flex-1 justify-start text-sm h-9 bg-gradient-to-r from-gray-900 via-gray-800 to-black hover:from-gray-800 hover:via-gray-700 hover:to-gray-900 text-white"
              onClick={() => {
                trackZaloNotificationCTAClicked("penalty_list_dialog")
                setZaloNotificationOpen(true)
              }}
            >
              <Bell className="h-4 w-4 mr-2" />
              Nhận thông báo qua Zalo
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}

          {error && (
            <div className="flex items-center justify-center py-12">
              <p className="text-destructive text-sm">{error}</p>
            </div>
          )}

          {!loading && !error && data && data.data.length === 0 && (
            <div className="flex items-center justify-center py-12">
              <p className="text-muted-foreground text-sm">Không có dữ liệu vi phạm</p>
            </div>
          )}

          {!loading && !error && data && data.data.length > 0 && (
            <div className="space-y-4">
              <div className="rounded-md border">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium">Biển số xe</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Loại vi phạm</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.data.map((penalty) => (
                      <tr key={penalty.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3 text-sm font-mono">{penalty.plate_number}</td>
                        <td className="px-4 py-3 text-sm">{VIOLATION_TYPE_MAP[penalty.violation_type]}</td>
                        <td className="px-4 py-3 text-sm">{formatDate(penalty.violation_timestamp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {data.totalPages > 1 && (
                <div className="flex items-center justify-between px-2">
                  <p className="text-sm text-muted-foreground">
                    Trang {data.page} / {data.totalPages} (Tổng: {data.total} vi phạm)
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Trước
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === data.totalPages}
                    >
                      Sau
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <BillboardCheckDialog
          open={billboardCheckOpen}
          onOpenChange={setBillboardCheckOpen}
          location="penalty_list_dialog"
        />

        <ZaloNotificationDialog
          open={zaloNotificationOpen}
          onOpenChange={setZaloNotificationOpen}
          triggeredSource="penalty_list_dialog"
        />
      </DialogContent>
    </Dialog>
  )
}
