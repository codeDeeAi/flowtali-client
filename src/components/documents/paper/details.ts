/** Extra facts single designs print. The API accepts the same keys (DocumentDetails.php). */
type Type = 'text' | 'area' | 'date' | 'month' | 'number'
export interface DetailField { key: string; type: Type }
const f = (type: Type, ...keys: string[]): DetailField[] => keys.map(key => ({ key, type }))

export const DETAIL_FIELDS: Record<string, DetailField[]> = {
  folio: [...f('date', 'arrived', 'left'), ...f('text', 'room')],
  statement: [...f('date', 'period_from', 'period_to'), ...f('text', 'account')],
  stages: f('text', 'bill_title', 'job'),
  export: [...f('area', 'ship_to'), ...f('text', 'origin', 'destination', 'delivery_terms', 'loaded_at', 'unloaded_at', 'carried_by', 'permit', 'gross_weight')],
  ticket: [...f('text', 'event'), ...f('date', 'event_date'), ...f('text', 'event_time', 'event_place')],
  rent: [...f('text', 'rent_home'), ...f('month', 'rent_month', 'card_from')],
  tag: f('date', 'ready_date'),
  spine: f('area', 'recipient'),
  ground: f('area', 'recipient'),
  window: [...f('area', 'recipient'), ...f('date', 'your_message'), ...f('text', 'contact_person')],
}

export const ITEM_FIELDS: Record<string, DetailField[]> = {
  folio: f('date', 'date'),
  statement: f('date', 'date'),
  stages: f('number', 'stage_total', 'stage_before'),
  export: [...f('text', 'hs_code', 'marks'), ...f('number', 'weight')],
}
