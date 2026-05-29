"use client"

import { useState, useRef } from "react"
import { MessageCircle, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import {
  trackFeedbackButtonClicked,
  trackFeedbackRatingGiven,
  trackFeedbackSubmitted,
  trackFeedbackDialogClosed,
} from "@/lib/mixpanel"

interface FeedbackButtonProps {
  hotspotsViewedCount: number
}

export function FeedbackButton({ hotspotsViewedCount }: FeedbackButtonProps) {
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState<number | null>(null)
  const [feedback, setFeedback] = useState("")
  const [hoveredStar, setHoveredStar] = useState<number | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const dialogOpenTimeRef = useRef<number | null>(null)
  const sessionStartTimeRef = useRef<number>(Date.now())

  const handleSubmit = async () => {
    if (rating === null) return

    setIsSubmitting(true)

    const feedbackData = {
      rating,
      feedback,
      timestamp: new Date().toISOString(),
      feature: "Bản đồ điểm nóng vi phạm",
    }

    console.log("[v0] Feedback submitted:", feedbackData)

    const timeToComplete = dialogOpenTimeRef.current ? Math.floor((Date.now() - dialogOpenTimeRef.current) / 1000) : 0
    trackFeedbackSubmitted(rating, feedback, timeToComplete)

    // Reset and close
    setTimeout(() => {
      setIsSubmitting(false)
      setOpen(false)
      setRating(null)
      setFeedback("")
    }, 500)
  }

  const getFollowUpQuestion = () => {
    if (rating === null) return ""
    if (rating <= 2) return "Chúng tôi có thể làm gì để cải thiện tính năng này tốt hơn?"
    if (rating === 3) return "Bạn có gợi ý gì để tính năng này trở nên tuyệt vời hơn không?"
    return "Điều gì bạn thích nhất ở tính năng này?"
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      const sessionDuration = Math.floor((Date.now() - sessionStartTimeRef.current) / 1000)
      trackFeedbackButtonClicked(sessionDuration, hotspotsViewedCount)
      dialogOpenTimeRef.current = Date.now()
    } else {
      if (dialogOpenTimeRef.current) {
        const timeSpent = Math.floor((Date.now() - dialogOpenTimeRef.current) / 1000)
        trackFeedbackDialogClosed(
          rating !== null && feedback.length > 0,
          rating !== null,
          feedback.length > 0,
          timeSpent,
        )
        dialogOpenTimeRef.current = null
      }

      // Reset state when closing
      setRating(null)
      setFeedback("")
      setHoveredStar(null)
    }

    setOpen(newOpen)
  }

  const handleRatingClick = (star: number) => {
    setRating(star)
    trackFeedbackRatingGiven(star)
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => handleOpenChange(true)}
        className="h-8 gap-2"
        title="Gửi phản hồi"
      >
        <MessageCircle className="h-4 w-4" />
        <span className="hidden sm:inline">Phản ánh</span>
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md z-[10000]">
          <DialogHeader>
            <DialogTitle>Đánh giá tính năng</DialogTitle>
            <DialogDescription>Ý kiến của bạn giúp chúng tôi cải thiện sản phẩm tốt hơn</DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Layer 1: Star Rating */}
            <div className="space-y-3">
              <p className="text-sm font-medium text-foreground">
                Bạn cảm thấy hài lòng với tính năng Bản đồ điểm nóng vi phạm ở mức độ nào?
              </p>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => handleRatingClick(star)}
                    onMouseEnter={() => setHoveredStar(star)}
                    onMouseLeave={() => setHoveredStar(null)}
                    className="transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded"
                  >
                    <Star
                      className={cn(
                        "h-8 w-8 transition-colors",
                        (hoveredStar !== null ? star <= hoveredStar : star <= (rating || 0))
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-muted-foreground",
                      )}
                    />
                  </button>
                ))}
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Rất không hài lòng</span>
                <span>Rất hài lòng</span>
              </div>
            </div>

            {/* Layer 2: Follow-up Text Input */}
            {rating !== null && (
              <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                <p className="text-sm font-medium text-foreground">{getFollowUpQuestion()}</p>
                <Textarea
                  placeholder="Nhập phản hồi của bạn..."
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  className="min-h-[100px] resize-none"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => handleOpenChange(false)}>
              Đóng
            </Button>
            <Button onClick={handleSubmit} disabled={rating === null || isSubmitting}>
              {isSubmitting ? "Đang gửi..." : "Gửi phản hồi"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
