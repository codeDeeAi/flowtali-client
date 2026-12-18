import http from './utils/http'

export interface ISubscriptionPlanPrices {
  monthly: number
  annual: number
  monthly_display: string
  annual_display: string
  annual_per_month: string
}

export interface ISubscriptionPlan {
  id: string
  slug: string
  name: string
  description: string
  is_free: boolean
  features: Record<string, boolean | number | null>
  prices: {
    NGN: ISubscriptionPlanPrices
    USD: ISubscriptionPlanPrices
  }
}

export interface ISavedCard {
  brand: string | null
  last4: string | null
  exp_month: string | null
  exp_year: string | null
  expired?: boolean
}

export interface IUpgradeResult {
  state: 'succeeded' | 'pending' | 'failed'
  reason: string | null
  reference: string | null
  subscription: ISubscription
}

/** What a plan costs today. Amounts are in kobo or cents. */
export interface IPlanQuote {
  /** Starts at the next renewal: nothing is paid today. */
  later: boolean
  starts_at: string
  currency: 'NGN' | 'USD'
  price: number
  /** Unused days of the current plan, taken off the price. */
  credit: number
  amount: number
  needs_card: boolean
  renews_at: string
}

export interface ISubscription {
  id: string
  status: 'trial' | 'active' | 'past_due' | 'cancelled' | 'expired'
  billing_interval: 'monthly' | 'annual'
  billing_currency: 'NGN' | 'USD'
  current_period_start: string | null
  current_period_end: string | null
  cancelled_at: string | null
  is_active: boolean
  has_usable_access: boolean
  free_window_expired: boolean
  free_access_ends_at: string | null
  auto_renew: boolean
  /** A cheaper plan that takes over at the next renewal. */
  next_plan?: { slug: string; name: string; interval: 'monthly' | 'annual' } | null
  card: ISavedCard | null
  /** The card that can pay for an upgrade in each currency, without a checkout. */
  saved_cards?: Record<'NGN' | 'USD', ISavedCard | null>
  plan: {
    id: string
    slug: string
    name: string
    features: Record<string, boolean | number | null>
  } | null
}

export interface ISubscriptionTransaction {
  id: string
  tx_ref: string
  paystack_reference: string | null
  amount: number
  formatted_amount: string
  currency: string
  status: 'pending' | 'completed' | 'failed'
  type: string
  paid_at: string | null
  created_at: string
}

export const SubscriptionService = {
  getPlans(country?: string) {
    return http.get<{ data: { plans: ISubscriptionPlan[]; recommended_currency: 'NGN' | 'USD' } }>(
      '/api/v1/pricing',
      { params: country ? { country } : {} },
    )
  },

  getSubscription(orgId: string) {
    return http.get<{ data: ISubscription }>(`/api/v1/orgs/${orgId}/subscription`)
  },

  // payment_method: 'checkout' = one-off Paystack checkout (renew manually);
  // 'card' = card-only checkout whose saved card is auto-charged on renewal.
  initialize(orgId: string, payload: { plan: string; interval: 'monthly' | 'annual'; currency: 'NGN' | 'USD', redirect_url?: string, payment_method?: 'checkout' | 'card' }) {
    return http.post<{ data: { payment_url: string | null; reference: string | null; amount: number; currency: string, redirect_url?: string } }>(
      `/api/v1/orgs/${orgId}/subscription/initialize`,
      payload,
    )
  },

  quote(orgId: string, params: { plan: string; interval: 'monthly' | 'annual'; currency: 'NGN' | 'USD' }) {
    return http.get<{ data: IPlanQuote }>(`/api/v1/orgs/${orgId}/subscription/quote`, { params })
  },

  changeAtRenewal(orgId: string, payload: { plan: string; interval: 'monthly' | 'annual' }) {
    return http.post<{ data: ISubscription }>(`/api/v1/orgs/${orgId}/subscription/plan-change`, payload)
  },

  keepCurrentPlan(orgId: string) {
    return http.delete<{ data: ISubscription }>(`/api/v1/orgs/${orgId}/subscription/plan-change`)
  },

  // Charges the saved card. The server sets the price and picks the card; the
  // confirmed_* values only prove what the person agreed to.
  upgrade(orgId: string, payload: { plan: string; interval: 'monthly' | 'annual'; currency: 'NGN' | 'USD'; confirmed_amount: number; confirmed_last4: string }) {
    return http.post<{ data: IUpgradeResult }>(`/api/v1/orgs/${orgId}/subscription/upgrade`, payload)
  },

  upgradeStatus(orgId: string, reference: string) {
    return http.get<{ data: IUpgradeResult }>(`/api/v1/orgs/${orgId}/subscription/upgrade/${reference}`)
  },

  verify(orgId: string, reference: string) {
    return http.post<{ data: ISubscription }>(`/api/v1/orgs/${orgId}/subscription/verify`, { reference })
  },

  // Save a card for auto-renewal without changing the plan. Returns a hosted
  // checkout URL (Bachs for USD — no charge; Paystack for NGN — small refunded charge).
  setupCard(orgId: string, redirect_url?: string) {
    return http.post<{ data: { payment_url: string; reference: string } }>(
      `/api/v1/orgs/${orgId}/subscription/card`,
      { redirect_url },
    )
  },

  setAutoRenew(orgId: string, enabled: boolean) {
    return http.patch<{ data: ISubscription }>(`/api/v1/orgs/${orgId}/subscription/auto-renew`, { enabled })
  },

  cancel(orgId: string) {
    return http.delete<{ data: ISubscription }>(`/api/v1/orgs/${orgId}/subscription`)
  },

  getTransactions(orgId: string, page = 1) {
    return http.get<{ data: { data: ISubscriptionTransaction[]; total: number; last_page: number } }>(
      `/api/v1/orgs/${orgId}/subscription/transactions`,
      { params: { page } },
    )
  },

  // Fetches the billing invoice PDF for a transaction as an authenticated blob.
  // `inline` → viewable/printable in a browser tab; `attachment` → download.
  getInvoice(orgId: string, txId: string, disposition: 'inline' | 'attachment' = 'inline') {
    return http.get<Blob>(
      `/api/v1/orgs/${orgId}/subscription/transactions/${txId}/invoice`,
      { params: { disposition }, responseType: 'blob' },
    )
  },
}
