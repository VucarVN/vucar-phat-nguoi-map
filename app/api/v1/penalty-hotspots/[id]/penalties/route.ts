import { type NextRequest, NextResponse } from "next/server"
import { VIOLATION_TYPE_MAP } from "@/lib/types"

// Helper function to anonymize plate number
function anonymizePlateNumber(plateNumber: string): string {
  if (plateNumber.length <= 5) return plateNumber
  const firstPart = plateNumber.slice(0, Math.min(4, plateNumber.length - 2))
  const lastPart = plateNumber.slice(-2)
  return `${firstPart}***${lastPart}`
}

// Helper function to generate random date in the past year
function getRandomDate(): string {
  const now = new Date()
  const pastYear = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())
  const randomTime = pastYear.getTime() + Math.random() * (now.getTime() - pastYear.getTime())
  return new Date(randomTime).toISOString()
}

// Generate mock penalty data
function generateMockPenalties(hotspotId: string, count: number) {
  const violationTypes = Object.keys(VIOLATION_TYPE_MAP).filter(
    (type) => type !== "drunk_driving" && type !== "no_license",
  )
  const plateFormats = ["51K", "59A", "50F", "43C", "29B", "30G"]

  return Array.from({ length: count }, (_, i) => {
    const format = plateFormats[Math.floor(Math.random() * plateFormats.length)]
    const number = String(Math.floor(Math.random() * 90000) + 10000)
    const plateNumber = `${format}${number}`

    return {
      id: `penalty-${hotspotId}-${i}`,
      plate_number: anonymizePlateNumber(plateNumber),
      violation_type: violationTypes[Math.floor(Math.random() * violationTypes.length)],
      violation_timestamp: getRandomDate(),
    }
  })
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { searchParams } = new URL(request.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "20")

    // Generate mock data (in production, this would fetch from database)
    const totalPenalties = Math.floor(Math.random() * 200) + 50 // Random between 50-250
    const allPenalties = generateMockPenalties(params.id, totalPenalties)

    // Paginate
    const startIndex = (page - 1) * limit
    const endIndex = startIndex + limit
    const paginatedData = allPenalties.slice(startIndex, endIndex)

    return NextResponse.json({
      data: paginatedData,
      total: totalPenalties,
      page,
      limit,
      totalPages: Math.ceil(totalPenalties / limit),
    })
  } catch (error) {
    console.error("Error fetching penalty details:", error)
    return NextResponse.json({ error: "Failed to fetch penalty details" }, { status: 500 })
  }
}
