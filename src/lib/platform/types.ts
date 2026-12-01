export type Role = 'seller' | 'creator';
export interface Account { id: string; email: string; name: string; role: Role }
export interface Campaign {
  id: string; seller_id: string; title: string; description: string; category: string;
  budget_cents: number; requirements: string; status: 'open' | 'contracted' | 'completed' | 'closed'; created_at: string;
}
export interface Application {
  id: string; campaign_id: string; creator_id: string; pitch: string; quote_cents: number;
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn'; creator_name?: string; campaign_title?: string;
}
export type OrderStatus = 'awaiting_payment' | 'in_progress' | 'submitted' | 'revision_requested' | 'completed' | 'refunded' | 'cancelled';
export interface Order {
  id: string; campaign_id: string; seller_id: string; creator_id: string; gross_cents: number;
  fee_cents: number; creator_cents: number; status: OrderStatus; created_at: string;
  campaign_title?: string; creator_name?: string; seller_name?: string;
}
export interface Delivery { id: string; order_id: string; url: string; note: string; created_at: string }
export interface Event { id: number; order_id: string; actor_id: string; action: string; note: string; created_at: string }
export interface Transfer { id: string; order_id: string; kind: string; debit_account: string; credit_account: string; amount_cents: number; created_at: string }
export interface Snapshot {
  user: Account; campaigns: Campaign[]; applications: Application[]; orders: Order[];
  deliveries: Delivery[]; events: Event[]; transfers: Transfer[];
  totals: { paid_cents: number; escrow_cents: number; platform_cents: number; creator_cents: number; refunded_cents: number };
}
