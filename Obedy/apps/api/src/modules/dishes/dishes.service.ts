import { prisma } from '../../prisma/client';

export const getAdminDishes = async () => {
  const dishes = await prisma.dish.findMany({
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
    include: {
      recipe: {
        include: {
          ingredients: {
            include: { ingredient: true },
          },
        },
      },
    },
  });
  return dishes.map((d) => ({
    id: d.id,
    slug: d.slug,
    name: d.name,
    category: d.category,
    price: d.price,
    costPrice: d.costPrice,
    weightGrams: d.weightGrams,
    calories: d.calories,
    lineType: d.lineType,
    isActive: d.isActive,
    recipe: d.recipe
      ? {
          id: d.recipe.id,
          instructions: d.recipe.instructions,
          ingredients: d.recipe.ingredients.map((ri) => ({
            ingredientId: ri.ingredientId,
            ingredientName: ri.ingredient.name,
            unit: ri.ingredient.unit,
            quantityPerPortion: ri.quantityPerPortion,
          })),
        }
      : undefined,
  }));
};

export const getAdminDishById = async (dishId: string) => {
  const dish = await prisma.dish.findUnique({
    where: { id: dishId },
    include: {
      recipe: {
        include: {
          ingredients: {
            include: { ingredient: true },
          },
        },
      },
    },
  });
  if (!dish) return null;
  return {
    id: dish.id,
    slug: dish.slug,
    name: dish.name,
    category: dish.category,
    price: dish.price,
    costPrice: dish.costPrice,
    weightGrams: dish.weightGrams,
    calories: dish.calories,
    lineType: dish.lineType,
    isActive: dish.isActive,
    photoUrl: dish.photoUrl ?? undefined,
    recipe: dish.recipe
      ? {
          id: dish.recipe.id,
          instructions: dish.recipe.instructions,
          ingredients: dish.recipe.ingredients.map((ri) => ({
            ingredientId: ri.ingredientId,
            ingredientName: ri.ingredient.name,
            unit: ri.ingredient.unit,
            quantityPerPortion: ri.quantityPerPortion,
          })),
        }
      : undefined,
  };
};

export const updateAdminDish = async (
  dishId: string,
  data: {
    calories?: number | null;
    photoUrl?: string | null;
    recipeIngredients?: { ingredientId: string; quantityPerPortion: number }[];
  }
) => {
  const dish = await prisma.dish.findUnique({ where: { id: dishId }, include: { recipe: true } });
  if (!dish) return null;

  const updateData: { calories?: number | null; photoUrl?: string | null } = {};
  if (data.calories !== undefined) updateData.calories = data.calories;
  if (data.photoUrl !== undefined) updateData.photoUrl = data.photoUrl;
  if (Object.keys(updateData).length > 0) {
    await prisma.dish.update({
      where: { id: dishId },
      data: updateData,
    });
  }

  if (data.recipeIngredients !== undefined) {
    if (!dish.recipe) {
      const recipe = await prisma.recipe.create({
        data: { dishId },
      });
      for (const ri of data.recipeIngredients) {
        await prisma.recipeIngredient.create({
          data: {
            recipeId: recipe.id,
            ingredientId: ri.ingredientId,
            quantityPerPortion: ri.quantityPerPortion,
          },
        });
      }
    } else {
      await prisma.recipeIngredient.deleteMany({ where: { recipeId: dish.recipe.id } });
      for (const ri of data.recipeIngredients) {
        await prisma.recipeIngredient.create({
          data: {
            recipeId: dish.recipe.id,
            ingredientId: ri.ingredientId,
            quantityPerPortion: ri.quantityPerPortion,
          },
        });
      }
    }
  }

  return getAdminDishById(dishId);
};

export const getAdminIngredients = async () => {
  const list = await prisma.ingredient.findMany({
    orderBy: { name: 'asc' },
  });
  return list.map((i) => ({ id: i.id, name: i.name, unit: i.unit }));
};
