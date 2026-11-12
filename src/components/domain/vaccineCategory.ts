import { Baby, Heart, PersonStanding, User, Users, type LucideIcon } from 'lucide-react'
import type { VaccineCategory } from '@/lib/types/enums'

/** Target-group labels. A label, not a status: one calm tone, told apart by icon + text. */
export const CATEGORY: Record<VaccineCategory, { label: string; Icon: LucideIcon }> = {
  CHILD:          { label: 'Trẻ em',           Icon: Baby },
  ADULT:          { label: 'Người lớn',        Icon: User },
  PREGNANT_WOMEN: { label: 'Phụ nữ mang thai', Icon: Heart },
  ELDERLY:        { label: 'Người cao tuổi',   Icon: PersonStanding },
  ALL_AGES:       { label: 'Mọi lứa tuổi',     Icon: Users },
}

/** The groups a person picks from; ALL_AGES vaccines belong to every one of them. */
export const TARGET_GROUPS: Exclude<VaccineCategory, 'ALL_AGES'>[] = ['CHILD', 'ADULT', 'PREGNANT_WOMEN', 'ELDERLY']

export function fitsGroup(category: VaccineCategory, group: VaccineCategory): boolean {
  return category === group || category === 'ALL_AGES'
}
