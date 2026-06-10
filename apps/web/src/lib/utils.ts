import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(
  amount: number,
  currency: string = 'INR',
  compact: boolean = false
): string {
  if (compact && amount >= 100000) {
    const lakhs = amount / 100000
    return `₹${lakhs % 1 === 0 ? lakhs : lakhs.toFixed(1)}L`
  }
  if (compact && amount >= 1000) {
    const thousands = amount / 1000
    return `₹${thousands % 1 === 0 ? thousands : thousands.toFixed(1)}K`
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(new Date(date))
}

export function formatRelativeTime(date: string | Date): string {
  const now = new Date()
  const past = new Date(date)
  const diffMs = now.getTime() - past.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSecs < 60) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatDate(date)
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function generateInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trim() + '…'
}

export function getEventTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    wedding: 'Wedding',
    engagement: 'Engagement',
    birthday: 'Birthday',
    anniversary: 'Anniversary',
    baby_shower: 'Baby Shower',
    housewarming: 'Housewarming',
    graduation: 'Graduation',
    puja: 'Puja',
    naming_ceremony: 'Naming Ceremony',
    thread_ceremony: 'Thread Ceremony',
    religious_gathering: 'Religious Gathering',
    conference: 'Conference',
    product_launch: 'Product Launch',
    corporate_party: 'Corporate Party',
    team_outing: 'Team Outing',
    award_night: 'Award Night',
    college_festival: 'College Festival',
    community_gathering: 'Community Gathering',
    cultural_program: 'Cultural Program',
    custom: 'Custom Event',
  }
  return labels[type] ?? type
}

export const EVENT_TYPES = [
  { value: 'wedding', label: 'Wedding', emoji: '💍' },
  { value: 'engagement', label: 'Engagement', emoji: '💎' },
  { value: 'birthday', label: 'Birthday', emoji: '🎂' },
  { value: 'anniversary', label: 'Anniversary', emoji: '🥂' },
  { value: 'baby_shower', label: 'Baby Shower', emoji: '👶' },
  { value: 'housewarming', label: 'Housewarming', emoji: '🏠' },
  { value: 'graduation', label: 'Graduation', emoji: '🎓' },
  { value: 'puja', label: 'Puja', emoji: '🙏' },
  { value: 'naming_ceremony', label: 'Naming Ceremony', emoji: '✨' },
  { value: 'conference', label: 'Conference', emoji: '🎤' },
  { value: 'product_launch', label: 'Product Launch', emoji: '🚀' },
  { value: 'corporate_party', label: 'Corporate Party', emoji: '🏢' },
  { value: 'college_festival', label: 'College Festival', emoji: '🎊' },
  { value: 'community_gathering', label: 'Community Gathering', emoji: '🤝' },
  { value: 'custom', label: 'Custom Event', emoji: '⭐' },
]

export const INDIAN_CITIES = [
  'Mumbai', 'Delhi', 'Bengaluru', 'Hyderabad', 'Ahmedabad', 'Chennai', 'Kolkata',
  'Surat', 'Pune', 'Jaipur', 'Lucknow', 'Kanpur', 'Nagpur', 'Indore', 'Thane',
  'Bhopal', 'Visakhapatnam', 'Patna', 'Vadodara', 'Ghaziabad', 'Ludhiana',
  'Agra', 'Nashik', 'Faridabad', 'Meerut', 'Rajkot', 'Varanasi', 'Srinagar',
  'Aurangabad', 'Dhanbad', 'Amritsar', 'Navi Mumbai', 'Allahabad', 'Howrah',
  'Ranchi', 'Gwalior', 'Jabalpur', 'Coimbatore', 'Vijayawada', 'Jodhpur',
  'Kochi', 'Chandigarh', 'Guwahati', 'Mysuru', 'Noida', 'Gurugram',
]

export function getInitialBudgetAllocation(
  totalBudget: number,
  eventType: string
): Record<string, number> {
  const allocations: Record<string, Record<string, number>> = {
    wedding: {
      Venue: 0.25, Catering: 0.25, Photography: 0.08, Videography: 0.05,
      Decoration: 0.10, 'Music & Entertainment': 0.05, 'Makeup & Beauty': 0.05,
      Transportation: 0.04, 'Invitations & Stationery': 0.02, 'Attire & Accessories': 0.08,
      Miscellaneous: 0.03,
    },
    birthday: {
      Venue: 0.30, Catering: 0.30, Photography: 0.10, Decoration: 0.15,
      'Music & Entertainment': 0.08, 'Invitations & Stationery': 0.02,
      Miscellaneous: 0.05,
    },
    corporate_party: {
      Venue: 0.35, Catering: 0.35, 'Music & Entertainment': 0.10,
      Decoration: 0.10, 'Sound & Lighting': 0.05, Miscellaneous: 0.05,
    },
  }
  const alloc = allocations[eventType] ?? allocations.birthday
  return Object.fromEntries(
    Object.entries(alloc).map(([k, v]) => [k, Math.round(totalBudget * v)])
  )
}
