export type Category = "makanan" | "tontonan" | "tugas" | "game";

export type Budget = "gratis" | "hemat" | "bebas";

export type Duration = "singkat" | "sedang" | "lama";

export type Energy = "low" | "normal" | "high";

export type Weather = "cerah" | "hujan" | "bebas";

export type ItemStatusFilter = "belum" | "selesai" | "semua";

export interface FilterOptions {
  category: Category;
  budget: Budget | "semua";
  duration: Duration | "semua";
  energy: Energy | "semua";
  weather: Weather | "semua";
  avoidRecent?: boolean;
}

export type Item = {
  id: string;
  user_id: string;
  title: string;
  notes: string | null;
  category: Category;
  budget: Budget;
  duration: Duration;
  energy: Energy;
  weather: Weather;
  is_completed: boolean;
  last_picked_at: string | null;
  created_at: string;
};

export interface NewItemInput {
  title: string;
  notes?: string | null;
  category: Category;
  budget?: Budget;
  duration?: Duration;
  energy?: Energy;
  weather?: Weather;
}

export interface UpdateItemInput {
  title?: string;
  notes?: string | null;
  category?: Category;
  budget?: Budget;
  duration?: Duration;
  energy?: Energy;
  weather?: Weather;
}

export type Database = {
  public: {
    Tables: {
      items: {
        Row: Item;
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          notes?: string | null;
          category: Category;
          budget?: Budget;
          duration?: Duration;
          energy?: Energy;
          weather?: Weather;
          is_completed?: boolean;
          last_picked_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          notes?: string | null;
          category?: Category;
          budget?: Budget;
          duration?: Duration;
          energy?: Energy;
          weather?: Weather;
          is_completed?: boolean;
          last_picked_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
  };
};
