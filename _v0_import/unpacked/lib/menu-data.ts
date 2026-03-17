export type DishCategory = "soup" | "hot" | "salad" | "extra"

export interface Dish {
  id: string
  name: string
  description: string
  weight: string
  price: number
  image: string
  category: DishCategory
  calories?: number
  isPopular?: boolean
}

export interface CartItem {
  dish: Dish
  quantity: number
}

export interface LunchBox {
  soup: Dish | null
  hot: Dish | null
  salad: Dish | null
}

export const CATEGORY_LABELS: Record<DishCategory, string> = {
  soup: "Soups",
  hot: "Hot Dishes",
  salad: "Salads",
  extra: "Extras",
}

export const CATEGORY_EMOJI: Record<DishCategory, string> = {
  soup: "",
  hot: "",
  salad: "",
  extra: "",
}

export const LUNCH_BOX_PRICE = 390
export const FREE_DELIVERY_THRESHOLD = 500
export const MAX_CAPACITY = 60
export const CURRENT_ORDERS = 43

export const TOMORROW_MENU: Dish[] = [
  {
    id: "soup-1",
    name: "Pumpkin Cream Soup",
    description: "Velvety pumpkin with cream, seeds and fresh herbs",
    weight: "350 ml",
    price: 180,
    image: "/images/soup-pumpkin.jpg",
    category: "soup",
    calories: 165,
    isPopular: true,
  },
  {
    id: "soup-2",
    name: "Chicken Noodle Soup",
    description: "Homemade broth with egg noodles, vegetables and dill",
    weight: "350 ml",
    price: 160,
    image: "/images/soup-chicken.jpg",
    category: "soup",
    calories: 195,
  },
  {
    id: "hot-1",
    name: "Grilled Chicken & Mash",
    description: "Juicy chicken breast with creamy mashed potatoes and green beans",
    weight: "320 g",
    price: 280,
    image: "/images/hot-chicken.jpg",
    category: "hot",
    calories: 420,
    isPopular: true,
  },
  {
    id: "hot-2",
    name: "Beef Stroganoff & Rice",
    description: "Tender beef in mushroom cream sauce with steamed rice",
    weight: "340 g",
    price: 320,
    image: "/images/hot-beef.jpg",
    category: "hot",
    calories: 480,
  },
  {
    id: "salad-1",
    name: "Caesar with Chicken",
    description: "Romaine lettuce, grilled chicken, croutons and parmesan",
    weight: "250 g",
    price: 220,
    image: "/images/salad-caesar.jpg",
    category: "salad",
    calories: 310,
    isPopular: true,
  },
  {
    id: "salad-2",
    name: "Greek Salad",
    description: "Tomatoes, cucumbers, olives, feta cheese and herbs",
    weight: "230 g",
    price: 200,
    image: "/images/salad-greek.jpg",
    category: "salad",
    calories: 220,
  },
  {
    id: "extra-1",
    name: "Fresh Bread Rolls",
    description: "Warm freshly baked rolls with butter",
    weight: "100 g",
    price: 60,
    image: "/images/extra-bread.jpg",
    category: "extra",
    calories: 260,
  },
  {
    id: "extra-2",
    name: "Homemade Lemonade",
    description: "Fresh lemon, mint and a touch of honey",
    weight: "300 ml",
    price: 120,
    image: "/images/extra-lemonade.jpg",
    category: "extra",
    calories: 85,
  },
]
