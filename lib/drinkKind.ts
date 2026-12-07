/** Picks which 3D model to show for a product that has no photo, from its name and category. */
export type DrinkKind = "hot" | "tea" | "iced" | "swirl" | "mock" | "energ";
export function drinkKind(name: string, category = ""): DrinkKind {
  const n = `${name} ${category}`.toLowerCase();
  if (/energi|charge|boost|energy/.test(n)) return "energ";
  if (/mocktail|mojito|lemon|orange|golden|punch|fizz|soda/.test(n)) return "mock";
  if (/\btea\b|chai|matcha|karak/.test(n)) return "tea";
  if (/iced|cold|frapp|shake|latte.*caramel|caramel.*latte/.test(n) && /caramel|mocha|vanilla|frapp|shake|swirl|cream/.test(n)) return "swirl";
  if (/iced|cold|brew/.test(n)) return "iced";
  return "hot";
}
