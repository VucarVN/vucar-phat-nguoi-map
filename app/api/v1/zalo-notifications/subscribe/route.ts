import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phoneNumber, licensePlate } = body

    // Validate required fields
    if (!phoneNumber || !licensePlate) {
      return NextResponse.json({ error: "Thiếu thông tin bắt buộc" }, { status: 400 })
    }

    // Validate phone number format (Vietnamese: 10 digits, starts with 0)
    const phoneRegex = /^0\d{9}$/
    if (!phoneRegex.test(phoneNumber)) {
      return NextResponse.json({ error: "Số điện thoại không hợp lệ" }, { status: 400 })
    }

    // Validate license plate format
    const plateRegex = /^\d{2}[A-Z]{1,2}-\d{3,5}(\.\d{2})?$/i
    if (!plateRegex.test(licensePlate)) {
      return NextResponse.json({ error: "Biển số xe không hợp lệ" }, { status: 400 })
    }

    // Here you would typically:
    // 1. Store the subscription in your database
    // 2. Send a confirmation message via Zalo API
    // 3. Set up webhook for penalty notifications

    // For now, we're just tracking in Mixpanel (handled on client side)
    // and returning success

    console.log("[Zalo Subscription] New subscription:", {
      phoneNumber,
      licensePlate,
      timestamp: new Date().toISOString(),
    })

    return NextResponse.json({
      success: true,
      message: "Đăng ký thành công",
      data: {
        phoneNumber,
        licensePlate,
        subscribedAt: new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error("[Zalo Subscription] Error:", error)
    return NextResponse.json({ error: "Đã có lỗi xảy ra khi xử lý yêu cầu" }, { status: 500 })
  }
}
