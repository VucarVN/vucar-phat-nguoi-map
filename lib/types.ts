export interface City {
  id: string
  name: string
}

export interface Hotspot {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  city: string
  district: string
  violation_types: string[]
  hot_level: number
  penalty_count: number // Added penalty_count field to track total number of penalties
}

export const VIOLATION_TYPE_MAP: Record<string, string> = {
  speeding: "Vượt quá tốc độ",
  red_light: "Vượt đèn đỏ",
  wrong_lane: "Đi sai làn đường",
  no_helmet: "Không đội mũ bảo hiểm",
  phone_use: "Sử dụng điện thoại",
  drunk_driving: "Lái xe sau khi uống rượu",
  no_license: "Không có giấy phép lái xe",
  parking_violation: "Vi phạm quy định đỗ xe",
}

export interface PenaltyDetail {
  id: string
  plate_number: string // Anonymized plate number
  violation_type: string
  violation_timestamp: string // ISO date string
}

export interface PenaltyListResponse {
  data: PenaltyDetail[]
  total: number
  page: number
  limit: number
  totalPages: number
}
