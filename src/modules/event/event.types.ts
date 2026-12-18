export interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string; // NUMERIC comes back from pg as a string, e.g. "1500.00"
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventWithOrganizerRow extends EventRow {
  organizer_name: string;
  organizer_email: string;
}

export interface CreateEventData {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
  organizer_id: number;
}

export interface EventUpdateFields {
  title?: string;
  description?: string;
  category?: string;
  date?: string;
  location?: string;
  total_seats?: number;
  available_seats?: number;
  price?: number;
}
