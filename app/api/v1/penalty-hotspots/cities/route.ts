import { NextResponse } from "next/server"
import type { City } from "@/lib/types"

export async function GET() {
  const cities: City[] = [
    { id: "hcm", name: "Hồ Chí Minh" },
    { id: "hanoi", name: "Hà Nội" },
    { id: "danang", name: "Đà Nẵng" },
    { id: "cantho", name: "Cần Thơ" },
  ]

  return NextResponse.json(cities)
}
