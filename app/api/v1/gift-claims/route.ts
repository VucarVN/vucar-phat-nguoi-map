import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phoneNumber, giftId, giftName } = body

    // Validate required fields
    if (!phoneNumber || !giftId) {
      return NextResponse.json({ error: "Thiếu thông tin bắt buộc" }, { status: 400 })
    }

    // Validate phone number format (Vietnamese: 10 digits, starts with 0)
    const phoneRegex = /^0\d{9}$/
    if (!phoneRegex.test(phoneNumber)) {
      return NextResponse.json(
        { error: "Số điện thoại không hợp lệ. Vui lòng nhập 10 chữ số bắt đầu bằng 0" },
        { status: 400 },
      )
    }

    // Log the gift claim
    console.log("[Gift Claim] New claim:", {
      phoneNumber,
      giftId,
      giftName,
      timestamp: new Date().toISOString(),
    })

    // Here you would typically:
    // 1. Store the claim in your database
    // 2. Send confirmation SMS/notification
    // 3. Notify sales team for follow-up

    return NextResponse.json({
      success: true,
      message: "Đăng ký thành công! Tư vấn viên sẽ liên hệ với bạn trong thời gian sớm nhất.",
      data: {
        phoneNumber,
        giftId,
        giftName,
        claimedAt: new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error("[Gift Claim] Error:", error)
    return NextResponse.json({ error: "Đã có lỗi xảy ra khi xử lý yêu cầu. Vui lòng thử lại sau." }, { status: 500 })
  }
}
