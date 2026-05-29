import mixpanel from "mixpanel-browser"

// Initialize Mixpanel if not already initialized
if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_MIXPANEL_TOKEN) {
  mixpanel.init(process.env.NEXT_PUBLIC_MIXPANEL_TOKEN, {
    debug: process.env.NODE_ENV === "development",
    track_pageview: true,
    persistence: "localStorage",
  })
}

interface BillboardClickedProperties {
  billboard_type:
    | "vucar-original"
    | "check-fines"
    | "top3-places"
    | "vucar-hero"
    | "electric-car-conversion-1"
    | "electric-car-conversion-2"
  location: string
  map_zoom?: number
  map_center_lat?: number
  map_center_lng?: number
}

interface BillboardCTAClickedProperties {
  billboard_type: "vucar-original"
  cta_text: string
  destination: string
}

interface BillboardDialogOpenedProperties {
  billboard_type: "check-fines"
  location: string
  triggered_source?: string
}

interface BillboardFormSubmittedProperties {
  billboard_type: "check-fines"
  license_plate: string
  phone_number: string
}

export const trackBillboardClicked = (properties: BillboardClickedProperties) => {
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_MIXPANEL_TOKEN) {
    mixpanel.track("billboard_clicked", properties)
  }
}

export const trackBillboardCTAClicked = (properties: BillboardCTAClickedProperties) => {
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_MIXPANEL_TOKEN) {
    mixpanel.track("billboard_cta_clicked", properties)
  }
}

export const trackBillboardDialogOpened = (properties: BillboardDialogOpenedProperties) => {
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_MIXPANEL_TOKEN) {
    mixpanel.track("billboard_dialog_opened", {
      ...properties,
      triggered_source: properties.location,
      timestamp: new Date().toISOString(),
    })
  }
}

export const trackBillboardFormSubmitted = (properties: BillboardFormSubmittedProperties) => {
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_MIXPANEL_TOKEN) {
    mixpanel.track("billboard_form_submitted", properties)

    mixpanel.people.set({
      "Billboard Check Subscriber": true,
      "Billboard Check Phone": properties.phone_number,
      "Billboard Check License Plate": properties.license_plate,
      "Billboard Check Submission Date": new Date().toISOString(),
    })

    mixpanel.people.increment("Total Billboard Check Submissions")
  }
}

export const trackBillboardCheckButtonClicked = (source: string) => {
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_MIXPANEL_TOKEN) {
    mixpanel.track("billboard_check_button_clicked", {
      source,
      timestamp: new Date().toISOString(),
    })
  }
}
