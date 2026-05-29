// Validation utilities for forms

export function validateVietnamesePhone(phone: string): boolean {
  // Vietnamese phone numbers: 10 digits, starts with 0
  const phoneRegex = /^0\d{9}$/
  return phoneRegex.test(phone)
}

export function validateLicensePlate(plate: string): boolean {
  // Vietnamese license plate format:
  // Format 1: 12A-12345 (old format)
  // Format 2: 12A-123.45 (new format)
  // Format 3: 12AB-12345 (motorcycle)
  const plateRegex = /^\d{2}[A-Z]{1,2}-\d{3,5}(\.\d{2})?$/i
  return plateRegex.test(plate.trim())
}

export function formatPhoneNumber(phone: string): string {
  // Format: 0123456789 -> 0123 456 789
  const cleaned = phone.replace(/\D/g, "")
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`
  }
  return phone
}

export function formatLicensePlate(plate: string): string {
  // Normalize to uppercase and trim
  return plate.trim().toUpperCase()
}
