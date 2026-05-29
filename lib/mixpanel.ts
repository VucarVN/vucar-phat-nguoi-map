import mixpanel from "mixpanel-browser"

// Initialize Mixpanel
const MIXPANEL_TOKEN = process.env.NEXT_PUBLIC_MIXPANEL_TOKEN

let isInitialized = false

export const initMixpanel = () => {
  if (isInitialized || typeof window === "undefined") return

  if (MIXPANEL_TOKEN) {
    mixpanel.init(MIXPANEL_TOKEN, {
      debug: process.env.NODE_ENV === "development",
      track_pageview: "url-with-path", // Automatically track page views with full URL path
      persistence: "localStorage",
      autocapture: true, // Automatically track clicks, form submissions, and other interactions
      record_sessions_percent: 100, // Record 100% of user sessions for replay
    })
    isInitialized = true
    console.log("[Mixpanel] Initialized with autocapture and session recording enabled")
  } else {
    console.warn("[Mixpanel] Token not found. Tracking disabled.")
  }
}

// Helper to check if Mixpanel is enabled
const isMixpanelEnabled = () => {
  return isInitialized && MIXPANEL_TOKEN
}

// Track event
export const trackEvent = (eventName: string, properties?: Record<string, any>) => {
  if (!isMixpanelEnabled()) {
    console.log("[Mixpanel] Event (disabled):", eventName, properties)
    return
  }

  mixpanel.track(eventName, properties)
  console.log("[Mixpanel] Event tracked:", eventName, properties)
}

// Set user properties
export const setUserProperties = (properties: Record<string, any>) => {
  if (!isMixpanelEnabled()) return

  mixpanel.people.set(properties)
}

// Increment user property
export const incrementUserProperty = (property: string, value = 1) => {
  if (!isMixpanelEnabled()) return

  mixpanel.people.increment(property, value)
}

// Track page view
export const trackPageView = (pageName: string, properties?: Record<string, any>) => {
  trackEvent("Page View", {
    page_name: pageName,
    ...properties,
  })
}

// Session tracking
let sessionStartTime: number | null = null

export const startSession = () => {
  if (sessionStartTime) return // Already started

  sessionStartTime = Date.now()

  const isReturningUser = localStorage.getItem("has_visited") === "true"
  const lastVisit = localStorage.getItem("last_visit")
  const daysSinceLastVisit = lastVisit
    ? Math.floor((Date.now() - Number.parseInt(lastVisit)) / (1000 * 60 * 60 * 24))
    : null

  trackEvent("Session Started", {
    is_returning_user: isReturningUser,
    days_since_last_visit: daysSinceLastVisit,
    device_type: getDeviceType(),
    browser: getBrowser(),
    screen_size: `${window.innerWidth}x${window.innerHeight}`,
  })

  // Update user properties
  setUserProperties({
    "Last Visit Date": new Date().toISOString(),
    "Device Type": getDeviceType(),
    Browser: getBrowser(),
  })

  incrementUserProperty("Total Sessions")

  // Mark as visited
  localStorage.setItem("has_visited", "true")
  localStorage.setItem("last_visit", Date.now().toString())
}

export const endSession = () => {
  if (!sessionStartTime) return

  const sessionDuration = Math.floor((Date.now() - sessionStartTime) / 1000)

  trackEvent("Session Ended", {
    session_duration_seconds: sessionDuration,
  })

  sessionStartTime = null
}

// Helper functions
const getDeviceType = (): string => {
  if (typeof window === "undefined") return "unknown"

  const width = window.innerWidth
  if (width < 768) return "mobile"
  if (width < 1024) return "tablet"
  return "desktop"
}

const getBrowser = (): string => {
  if (typeof window === "undefined") return "unknown"

  const userAgent = window.navigator.userAgent
  if (userAgent.includes("Chrome")) return "Chrome"
  if (userAgent.includes("Safari")) return "Safari"
  if (userAgent.includes("Firefox")) return "Firefox"
  if (userAgent.includes("Edge")) return "Edge"
  return "Other"
}

// Map interactions
export const trackMapLoaded = (loadTime: number, properties?: Record<string, any>) => {
  trackEvent("Map Loaded", {
    load_time_ms: loadTime,
    ...properties,
  })
}

export const trackHotspotPinClicked = (hotspot: any) => {
  trackEvent("Hotspot Pin Clicked", {
    hotspot_id: hotspot.id,
    street_name: hotspot.name,
    district: hotspot.district,
    city: hotspot.city,
    penalty_count: hotspot.penalty_count,
    violation_types: hotspot.violation_types,
    source: "map_pin",
  })

  incrementUserProperty("Total Hotspots Viewed")
}

// Filter interactions
export const trackFilterChanged = (filterType: string, value: string, previousValue: string, resultsCount: number) => {
  trackEvent(`${filterType} Filter Changed`, {
    [`selected_${filterType.toLowerCase()}`]: value,
    [`previous_${filterType.toLowerCase()}`]: previousValue,
    results_count: resultsCount,
  })
}

export const trackLimitChanged = (newLimit: number, previousLimit: number) => {
  trackEvent("Limit Changed", {
    new_limit: newLimit,
    previous_limit: previousLimit,
  })
}

// Hotspot interactions
export const trackHotspotCardClicked = (hotspot: any, positionInList: number, totalResults: number) => {
  trackEvent("Hotspot Card Clicked", {
    hotspot_id: hotspot.id,
    street_name: hotspot.name,
    district: hotspot.district,
    position_in_list: positionInList,
    total_results: totalResults,
    source: "detail_panel",
  })

  incrementUserProperty("Total Hotspots Viewed")
}

export const trackHotspotDetailOpened = (hotspot: any, source: "pin" | "card") => {
  trackEvent("Hotspot Detail Opened", {
    hotspot_id: hotspot.id,
    street_name: hotspot.name,
    district: hotspot.district,
    city: hotspot.city,
    penalty_count: hotspot.penalty_count,
    source,
  })
}

export const trackHotspotDetailClosed = (hotspot: any, timeSpent: number) => {
  trackEvent("Hotspot Detail Closed", {
    hotspot_id: hotspot.id,
    time_spent_viewing_seconds: timeSpent,
  })
}

// Penalty list interactions
export const trackPenaltyListOpened = (hotspot: any) => {
  trackEvent("Penalty List Opened", {
    hotspot_id: hotspot.id,
    penalty_count: hotspot.penalty_count,
    street_name: hotspot.name,
    district: hotspot.district,
  })
}

export const trackPenaltyListClosed = (hotspotId: string, timeSpent: number, penaltiesCount: number) => {
  trackEvent("Penalty List Closed", {
    hotspot_id: hotspotId,
    time_spent_viewing_seconds: timeSpent,
    penalties_count: penaltiesCount,
  })

  incrementUserProperty("Total Penalties Viewed", penaltiesCount)
}

// Feedback interactions
export const trackFeedbackButtonClicked = (sessionDuration: number, hotspotsViewed: number) => {
  trackEvent("Feedback Button Clicked", {
    location: "header",
    session_duration_seconds: sessionDuration,
    hotspots_viewed_count: hotspotsViewed,
  })
}

export const trackFeedbackRatingGiven = (rating: number) => {
  const ratingLabels: Record<number, string> = {
    1: "very_dissatisfied",
    2: "dissatisfied",
    3: "neutral",
    4: "satisfied",
    5: "very_satisfied",
  }

  trackEvent("Feedback Rating Given", {
    rating,
    rating_label: ratingLabels[rating],
  })

  setUserProperties({
    "Last Feedback Rating": rating,
    "Feedback Sentiment": rating >= 4 ? "positive" : rating === 3 ? "neutral" : "negative",
  })
}

export const trackFeedbackSubmitted = (rating: number, feedbackText: string, timeToComplete: number) => {
  trackEvent("Feedback Text Submitted", {
    rating,
    feedback_length_chars: feedbackText.length,
    has_text: feedbackText.length > 0,
    time_to_complete_seconds: timeToComplete,
  })

  setUserProperties({
    "Has Given Feedback": true,
  })

  incrementUserProperty("Total Feedback Given")
}

export const trackFeedbackDialogClosed = (
  completed: boolean,
  ratingGiven: boolean,
  textSubmitted: boolean,
  timeSpent: number,
) => {
  trackEvent("Feedback Dialog Closed", {
    completed,
    rating_given: ratingGiven,
    text_submitted: textSubmitted,
    time_spent_seconds: timeSpent,
  })
}

// Search and discovery
export const trackSearchPerformed = (filters: any, resultsCount: number, loadTime: number) => {
  trackEvent("Search Performed", {
    city: filters.city,
    district: filters.district,
    violation_type: filters.violationType,
    limit: filters.limit,
    results_count: resultsCount,
    load_time_ms: loadTime,
    has_filters: !!(filters.district || filters.violationType !== "all"),
  })
}

export const trackNoResultsFound = (filters: any) => {
  trackEvent("No Results Found", {
    city: filters.city,
    district: filters.district,
    violation_type: filters.violationType,
    limit: filters.limit,
    filter_combination: `${filters.city}-${filters.district || "all"}-${filters.violationType}`,
  })
}

// Error tracking
export const trackError = (errorType: string, errorMessage: string, userAction: string, component: string) => {
  trackEvent("Error Occurred", {
    error_type: errorType,
    error_message: errorMessage,
    user_action: userAction,
    component,
  })
}

// Zalo notification tracking functions
export const trackZaloNotificationCTAClicked = (source: "header_desktop" | "header_mobile") => {
  trackEvent("Zalo Notification CTA Clicked", {
    source,
    location: "header",
  })
}

export const trackZaloNotificationFormOpened = (triggered_source?: string) => {
  trackEvent("Zalo Notification Form Opened", {
    form_type: "subscription",
    triggered_source,
  })
}

export const trackZaloNotificationFormClosed = (
  completed: boolean,
  timeSpent: number,
  phoneEntered: boolean,
  licensePlateEntered: boolean,
) => {
  trackEvent("Zalo Notification Form Closed", {
    completed,
    time_spent_seconds: timeSpent,
    phone_entered: phoneEntered,
    license_plate_entered: licensePlateEntered,
  })
}

export const trackZaloNotificationSubscribed = (
  phoneNumber: string,
  licensePlate: string,
  timeToComplete: number,
  triggered_source?: string,
) => {
  trackEvent("Zalo Notification Subscribed", {
    phone_number: phoneNumber,
    license_plate: licensePlate,
    time_to_complete_seconds: timeToComplete,
    subscription_date: new Date().toISOString(),
    triggered_source,
  })

  // Set user properties for the subscriber
  setUserProperties({
    "Zalo Notification Subscriber": true,
    "Subscription Phone": phoneNumber,
    "Subscription License Plate": licensePlate,
    "Subscription Date": new Date().toISOString(),
  })

  incrementUserProperty("Total Zalo Subscriptions")
}

export const trackZaloNotificationError = (errorType: string, errorMessage: string, fieldName?: string) => {
  trackEvent("Zalo Notification Error", {
    error_type: errorType,
    error_message: errorMessage,
    field_name: fieldName,
  })
}

// Floating action button tracking functions
export const trackVucarButtonClicked = (source: "map_overlay") => {
  trackEvent("Vucar Auction Button Clicked", {
    source,
    destination_url: "https://vucar.vn",
    button_type: "external_link",
  })

  incrementUserProperty("Total Vucar Clicks")
}

export const trackBillboardCheckButtonClicked = (source: "map_overlay") => {
  trackEvent("Billboard Check Button Clicked", {
    source,
    button_type: "dialog_trigger",
  })

  incrementUserProperty("Total Billboard Check Opens")
}

export const trackBillboardCheckDialogOpened = () => {
  trackEvent("Billboard Check Dialog Opened", {
    dialog_type: "penalty_check",
  })
}

export const trackBillboardCheckDialogClosed = (completed: boolean, timeSpent: number) => {
  trackEvent("Billboard Check Dialog Closed", {
    completed,
    time_spent_seconds: timeSpent,
  })
}

// Surprise gift tracking functions
export const trackSurpriseGiftMarkerClicked = (source: "map_marker") => {
  trackEvent("Surprise Gift Marker Clicked", {
    source,
    location: "39 Le Hien Mai",
    coordinates: {
      lat: 10.776759,
      lng: 106.753642,
    },
  })

  incrementUserProperty("Total Surprise Gift Marker Clicks")
}

export const trackSurpriseGiftDialogOpened = () => {
  trackEvent("Surprise Gift Dialog Opened", {
    dialog_type: "gift_offer",
    gift_name: "Sticker Vucar x Troll Xe",
  })
}

export const trackSurpriseGiftAddressCopied = () => {
  trackEvent("Surprise Gift Address Copied", {
    address: "39 Lê Hiến Mai, Phường Thạnh Mỹ Lợi, TP. Thủ Đức, TP. HCM",
  })

  incrementUserProperty("Total Surprise Gift Address Copies")
}

export const trackSurpriseGiftDialogClosed = (timeSpent: number, addressCopied: boolean) => {
  trackEvent("Surprise Gift Dialog Closed", {
    time_spent_seconds: timeSpent,
    address_copied: addressCopied,
  })
}

// Gift claim tracking functions
export const trackGiftListViewed = () => {
  trackEvent("Gift List Viewed", {
    total_gifts: 3,
  })
}

export const trackGiftSelected = (giftId: string, giftName: string) => {
  trackEvent("Gift Selected", {
    gift_id: giftId,
    gift_name: giftName,
  })

  incrementUserProperty("Total Gifts Viewed")
}

export const trackGiftClaimFormOpened = (giftId: string, giftName: string) => {
  trackEvent("Gift Claim Form Opened", {
    gift_id: giftId,
    gift_name: giftName,
  })
}

export const trackGiftClaimSubmitted = (
  giftId: string,
  giftName: string,
  phoneNumber: string,
  timeToComplete: number,
) => {
  trackEvent("Gift Claim Submitted", {
    gift_id: giftId,
    gift_name: giftName,
    phone_number: phoneNumber,
    time_to_complete_seconds: timeToComplete,
    claim_date: new Date().toISOString(),
  })

  setUserProperties({
    "Has Claimed Gift": true,
    "Last Claimed Gift": giftName,
    "Claim Phone": phoneNumber,
    "Claim Date": new Date().toISOString(),
  })

  incrementUserProperty("Total Gifts Claimed")
}

export const trackGiftClaimError = (giftId: string, errorType: string, errorMessage: string) => {
  trackEvent("Gift Claim Error", {
    gift_id: giftId,
    error_type: errorType,
    error_message: errorMessage,
  })
}

export const trackGiftDetailViewed = (giftId: string, giftName: string) => {
  trackEvent("Gift Detail Viewed", {
    gift_id: giftId,
    gift_name: giftName,
  })
}

export const trackGiftBackButtonClicked = (fromView: string, toView: string, giftId?: string) => {
  trackEvent("Gift Back Button Clicked", {
    from_view: fromView,
    to_view: toView,
    gift_id: giftId,
  })
}

export const trackGiftPhoneInputStarted = (giftId: string, giftName: string) => {
  trackEvent("Gift Phone Input Started", {
    gift_id: giftId,
    gift_name: giftName,
  })
}

export const trackGiftValidationError = (giftId: string, errorMessage: string) => {
  trackEvent("Gift Validation Error", {
    gift_id: giftId,
    error_type: "phone_validation",
    error_message: errorMessage,
  })
}

export const trackGiftClaimSuccess = (giftId: string, giftName: string) => {
  trackEvent("Gift Claim Success Viewed", {
    gift_id: giftId,
    gift_name: giftName,
  })
}

export const trackGiftDialogClosedWithContext = (
  timeSpent: number,
  currentView: string,
  giftId?: string,
  completed?: boolean,
) => {
  trackEvent("Gift Dialog Closed", {
    time_spent_seconds: timeSpent,
    current_view: currentView,
    gift_id: giftId,
    completed: completed || false,
  })
}

export const trackElectricCarCampaignClicked = (source: string, location: string) => {
  trackEvent("Electric Car Campaign Clicked", {
    source,
    location,
    campaign_name: "Thu xăng đổi điện trợ giá lên đến 140 triệu",
    destination_url: "https://vucar.vn/ban-xe-xang-len-xe-dien",
  })

  incrementUserProperty("Total Electric Car Campaign Clicks")
}
