import { Category } from "@/types/expense";

export const defaultCategories: Category[] = [
  { id: "food", name: "Food", color: "#050505", budget: 500 },
  { id: "transport", name: "Transport", color: "#252525", budget: 200 },
  { id: "bills", name: "Bills", color: "#454545", budget: 900 },
  { id: "school", name: "School", color: "#666666", budget: 250 },
  { id: "shopping", name: "Shopping", color: "#858585", budget: 300 },
  { id: "health", name: "Health", color: "#a5a5a5", budget: 150 },
  { id: "subscriptions", name: "Subscriptions", color: "#c8c8c8", budget: 80 },
  { id: "other", name: "Other", color: "#eeeeee", budget: null }
];
