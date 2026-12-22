// Data shapes for the mock store. A real backend would return the same shapes.
export type Role = 'owner' | 'staff' | 'admin';
/** Consultation D5: dogs and cats first. */
export type Species = 'dog' | 'cat';

export interface NotifPrefs { push: boolean; sms: boolean; email: boolean; appt: boolean; care: boolean; pay: boolean; chat: boolean }
export interface User {
  id: string; name: string; role: Role; email: string; phone: string;
  status: 'active' | 'inactive'; ownerId?: string; pass: string; lastActive: string; prefs?: NotifPrefs;
}
export interface StaffNote { id: string; at: number; by: string; text: string }
export interface Owner {
  id: string; name: string; phone: string; email: string; address: string; since: string;
  /** Internal notes, visible to clinic roles only (consultation P5). Missed visits add a note here (D10). */
  notes: StaffNote[];
}
export interface Pet {
  id: string; ownerId: string; name: string; species: Species; breed: string; sex: 'Male' | 'Female';
  birth: string; weight: number; coat: string; status: 'active' | 'inactive' | 'deceased';
  /** Photo chosen by the owner or clinic (file or data URI). Falls back to the sample photo. */
  photo?: string;
}
export interface Visit {
  id: string; petId: string; date: string; complaint: string; findings: string; diagnosis: string;
  treatment: string; medication: string; weight: number; vet: string; enteredBy?: string;
  /** Saved records can be edited; every edit is logged (consultation D17). */
  edits: { at: number; by: string }[];
}
/** Short notes on how a pet's condition is progressing (manuscript; consultation 2D). */
export interface ProgressNote { id: string; petId: string; date: string; text: string; by: string }
/**
 * Return visits and preventive-care due dates. The client asked that vaccine and deworming due dates be handled
 * through the same reminders instead of a separate module, so they are follow-up kinds here.
 */
export type FollowKind = 'Recheck' | 'Vaccination' | 'Deworming';
export interface FollowUp {
  id: string; petId: string; kind: FollowKind; date: string; reason: string; notes: string; status: 'open' | 'done'; setBy: string;
}
/** Consultation D8: bookings are confirmed automatically when the slot is free, so there is no Pending status. */
export type ApptStatus = 'confirmed' | 'resched' | 'checked_in' | 'completed' | 'cancelled' | 'missed';
export interface Appt {
  id: string; petId: string; ownerId: string; service: string; date: string; time: string;
  status: ApptStatus; reason: string; by: 'owner' | 'staff'; note?: string; offer?: { date: string; time: string };
  handledBy?: string;
}
export interface BillItem { name: string; price: number; qty: number }
export type PayMethod = 'Cash' | 'GCash' | 'Maya' | 'Card' | 'QR Ph' | 'Other e-wallet' | 'Bank transfer';
/** Methods paid through the online gateway. The rest are checked by hand. */
export type OnlineMethod = 'GCash' | 'Maya' | 'Card' | 'QR Ph';
/**
 * pending = manual proof waiting for staff. processing, failed, expired and refunded come from the gateway.
 */
export type PayStatus = 'pending' | 'processing' | 'confirmed' | 'rejected' | 'failed' | 'expired' | 'refunded';
export interface Payment {
  id: string; method: PayMethod; amount: number; ref: string; proof: string;
  status: PayStatus; date: string; by: string; verifiedBy?: string; reason?: string;
  /** The uploaded proof-of-payment screenshot. */
  proofFile?: FileRef;
  /** 'paymongo' for online payments, 'manual' for cash and proof uploads. Missing means manual. */
  provider?: 'paymongo' | 'manual';
  /** Gateway reference, for example pay_xxxx. */
  providerRef?: string;
  /** Gateway fee, and what the clinic receives after the fee. Pesos. */
  fee?: number; net?: number;
  /** When the payment was started, and when the gateway reported the final result (webhook time). */
  createdAt?: number; paidAt?: number;
  refundedAt?: number; refundedBy?: string;
}
export interface Bill {
  id: string; petId: string; ownerId: string; apptId: string | null; date: string; items: BillItem[]; payments: Payment[];
}
/**
 * An uploaded file (objective 2). Accepted types: JPEG and PNG images, and PDF documents, up to 10 MB.
 * `uri` points to the picked file on the device; `sample` names a bundled sample used by the demo data.
 */
export type FileType = 'image' | 'pdf';
export interface FileRef { name: string; size: string; type: FileType; uri?: string; sample?: string }
/** A file kept on a pet's record. `visitId` attaches it to one visit (for example a lab result). */
export interface Doc extends FileRef { id: string; petId: string; kind: string; date: string; by: string; visitId?: string }
export interface Service { id: string; name: string; category: string; price: number; minutes: number; active: boolean }
export interface Notif {
  id: string; at: number; unread: boolean; title: string; body: string; icon: string; tone: '' | 'ok' | 'warn' | 'bad';
  link?: { screen: string; params?: Record<string, string> };
}
export interface Msg { id: string; at: number; from: 'owner' | 'clinic'; by: string; text: string; read: boolean; file?: FileRef }
export interface Activity { id: string; at: number; who: string; text: string }
export interface DayHours { open: boolean; from: number; to: number }
/** Payment accounts the clinic accepts (consultation D12: GCash QR, other e-wallet QR, bank transfer). */
export interface PayAccount { id: string; kind: Exclude<PayMethod, 'Cash'>; provider: string; accountName: string; number: string; on: boolean; qrSeed: number; /** The clinic's own QR image, uploaded by the administrator. */ qrUri?: string }
/** Online payment settings managed by the administrator. */
export interface GatewaySettings { mode: 'test' | 'live'; methods: Record<OnlineMethod, boolean> }
export interface Clinic {
  gateway?: GatewaySettings;
  name: string; address: string; phone: string; mobile: string; email: string; about: string;
  lat: number; lng: number; payUpdated: string; accounts: PayAccount[];
}
export interface Reminder { id: string; name: string; desc: string; on: boolean; when: string[] }
export interface Settings {
  slotMinutes: number; lunch: [number, number]; cancelCutoffHours: number; bookAheadDays: number;
  days: Record<number, DayHours>; reminders: Reminder[]; channels: { push: boolean; sms: boolean; email: boolean };
}
/** Money the clinic spends. Needed for the profit and loss statement. */
export type ExpenseCategory = 'Medicines and vaccines' | 'Supplies' | 'Salaries' | 'Rent' | 'Utilities' | 'Equipment' | 'Marketing' | 'Other';
export interface Expense { id: string; date: string; category: ExpenseCategory; amount: number; note: string; by: string }
/**
 * Clinic stock: medicines, vitamins, vaccines, supplies and food. `reorder` is the quantity at or below which an item
 * counts as low. An item is also a product: pet owners see the ones shown to them on the Products page.
 */
export type StockCategory = 'Vaccine' | 'Medicine' | 'Vitamins' | 'Supply' | 'Food';
export interface InventoryItem {
  id: string; name: string; category: StockCategory; unit: string; qty: number; reorder: number; cost: number; updated: string;
  /** Product details, all optional so items saved before products existed still load. */
  brandId?: string; photo?: string; desc?: string;
  /** Names a bundled sample picture used by the demo data (see data/photos). A chosen `photo` replaces it. */
  sample?: string;
  /** Selling price in pesos. Missing means owners are asked to check with the clinic. */
  price?: number;
  /** Shown on the pet owners' Products page. Missing means the category default (see utils/products). */
  visible?: boolean;
  /** Advertised in the banner at the top of the Products page (while owners can see it and it is in stock). */
  featured?: boolean;
}
export interface Brand { id: string; name: string; logo?: string }
/** One change to the stock of an item: positive when stock comes in, negative when it is used or removed. */
export interface StockMove { id: string; itemId: string; date: string; change: number; note: string; by: string }
export interface DB {
  /** Missing in sessions saved before Inventory existed. */
  inventory?: InventoryItem[]; stockLog?: StockMove[]; brands?: Brand[];
  /** Missing in sessions saved before Statistics existed. */
  expenses?: Expense[];
  clinic: Clinic; settings: Settings; users: User[]; owners: Owner[]; pets: Pet[]; visits: Visit[]; notes: ProgressNote[];
  followups: FollowUp[]; appts: Appt[]; bills: Bill[]; docs: Doc[]; services: Service[];
  notifs: Record<string, Notif[]>; activity: Activity[]; messages: Record<string, Msg[]>;
}
