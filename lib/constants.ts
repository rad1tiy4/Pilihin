import type {
  Budget,
  Category,
  Duration,
  Energy,
  FilterOptions,
  ItemStatusFilter,
  Weather,
} from "@/types/database";

export interface CategoryMeta {
  id: Category;
  label: string;
  shortLabel: string;
  emoji: string;
  pillClass: string;
  activeTabClass: string;
  placeholderExample: string;
}

export const CATEGORIES: readonly CategoryMeta[] = [
  {
    id: "makanan",
    label: "Makanan",
    shortLabel: "Makanan",
    emoji: "🍔",
    pillClass:
      "text-orange-700 bg-orange-500/10 border-orange-500/25 dark:text-orange-400 dark:bg-orange-400/10 dark:border-orange-400/25",
    activeTabClass:
      "bg-orange-500/15 text-orange-700 border-orange-500/50 dark:bg-orange-400/15 dark:text-orange-300 dark:border-orange-400/50",
    placeholderExample: "Misal: Nasi Goreng Kambing / Masak Telur",
  },
  {
    id: "tontonan",
    label: "Tontonan",
    shortLabel: "Tontonan",
    emoji: "🎬",
    pillClass:
      "text-purple-700 bg-purple-500/10 border-purple-500/25 dark:text-purple-400 dark:bg-purple-400/10 dark:border-purple-400/25",
    activeTabClass:
      "bg-purple-500/15 text-purple-700 border-purple-500/50 dark:bg-purple-400/15 dark:text-purple-300 dark:border-purple-400/50",
    placeholderExample: "Misal: Lanjut Anime / Film Action",
  },
  {
    id: "tugas",
    label: "Tugas",
    shortLabel: "Tugas",
    emoji: "📝",
    pillClass:
      "text-sky-700 bg-sky-500/10 border-sky-500/25 dark:text-sky-400 dark:bg-sky-400/10 dark:border-sky-400/25",
    activeTabClass:
      "bg-sky-500/15 text-sky-700 border-sky-500/50 dark:bg-sky-400/15 dark:text-sky-300 dark:border-sky-400/50",
    placeholderExample: "Misal: Beresin Meja / Belajar TypeScript",
  },
  {
    id: "game",
    label: "Main Game",
    shortLabel: "Game",
    emoji: "🎮",
    pillClass:
      "text-emerald-700 bg-emerald-500/10 border-emerald-500/25 dark:text-emerald-400 dark:bg-emerald-400/10 dark:border-emerald-400/25",
    activeTabClass:
      "bg-emerald-500/15 text-emerald-700 border-emerald-500/50 dark:bg-emerald-400/15 dark:text-emerald-300 dark:border-emerald-400/50",
    placeholderExample: "Misal: Push Rank / Game Santai Offline",
  },
] as const;

export const CATEGORY_MAP: Record<Category, CategoryMeta> = {
  makanan: CATEGORIES[0],
  tontonan: CATEGORIES[1],
  tugas: CATEGORIES[2],
  game: CATEGORIES[3],
};

export const BUDGET_OPTIONS: readonly {
  value: Budget;
  label: string;
  description: string;
}[] = [
  { value: "gratis", label: "Gratis", description: "Rp 0 / di rumah" },
  { value: "hemat", label: "Hemat", description: "Ramah dompet" },
  { value: "bebas", label: "Bebas", description: "Lagi santai budget" },
];

export const DURATION_OPTIONS: readonly {
  value: Duration;
  label: string;
  monoLabel: string;
  description: string;
}[] = [
  {
    value: "singkat",
    label: "Singkat",
    monoLabel: "<30m",
    description: "Di bawah 30 menit",
  },
  {
    value: "sedang",
    label: "Sedang",
    monoLabel: "30–60m",
    description: "30 sampai 60 menit",
  },
  {
    value: "lama",
    label: "Lama",
    monoLabel: ">1j",
    description: "Lebih dari 1 jam",
  },
];

export const ENERGY_OPTIONS: readonly {
  value: Energy;
  label: string;
  description: string;
}[] = [
  { value: "low", label: "Mager", description: "Energi rendah" },
  { value: "normal", label: "Normal", description: "Santai cukup" },
  { value: "high", label: "Full Power", description: "Semangat penuh" },
];

export const WEATHER_OPTIONS: readonly {
  value: Weather;
  label: string;
  description: string;
}[] = [
  { value: "cerah", label: "Cerah", description: "Pas cuaca terang" },
  { value: "hujan", label: "Hujan", description: "Pas adem / hujan" },
  { value: "bebas", label: "Bebas", description: "Cocok kapan aja" },
];

export const BUDGET_LABELS: Record<Budget, string> = {
  gratis: "Gratis",
  hemat: "Hemat",
  bebas: "Budget Bebas",
};

export const DURATION_LABELS: Record<Duration, string> = {
  singkat: "<30m",
  sedang: "30–60m",
  lama: ">1j",
};

export const ENERGY_LABELS: Record<Energy, string> = {
  low: "Mager",
  normal: "Energi Normal",
  high: "Full Power",
};

export const WEATHER_LABELS: Record<Weather, string> = {
  cerah: "Cerah",
  hujan: "Hujan",
  bebas: "Cuaca Bebas",
};

export const STATUS_FILTER_OPTIONS: readonly {
  value: ItemStatusFilter;
  label: string;
}[] = [
  { value: "belum", label: "Belum Selesai" },
  { value: "selesai", label: "Selesai" },
  { value: "semua", label: "Semua" },
];

export function createDefaultFilters(
  category: Category = "makanan"
): FilterOptions {
  return {
    category,
    budget: "semua",
    duration: "semua",
    energy: "semua",
    weather: "semua",
    avoidRecent: false,
  };
}

export function formatRelativeTime(isoString: string | null): string | null {
  if (!isoString) {
    return null;
  }
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp)) {
    return null;
  }

  const diffMs = Date.now() - timestamp;
  if (diffMs < 60_000) {
    return "baru aja";
  }

  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 60) {
    return `${diffMinutes}m lalu`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}j lalu`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return `${diffDays}h lalu`;
  }

  return new Date(timestamp).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}
