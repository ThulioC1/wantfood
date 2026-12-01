import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export type Store = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  address: string | null;
  delivery_time: string;
  whatsapp: string;
  is_active: boolean;
  cover_image: string | null;
  logo_url: string | null;
};

export type Category = {
  id: string;
  store_id: string;
  name: string;
  position: number;
};

export type Product = {
  id: string;
  store_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  available_weekdays: number[];
};

export type ProductOptionGroup = {
  id: string;
  store_id: string;
  product_id: string;
  name: string;
  min_choices: number;
  max_choices: number;
  position: number;
};

export type ProductOption = {
  id: string;
  store_id: string;
  group_id: string;
  name: string;
  price_delta: number;
  is_available: boolean;
  position: number;
};

export type Profile = {
  role: "master" | "store_admin";
  store_id: string | null;
};
