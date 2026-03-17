import { Request, Response } from 'express';
import { AdminUpdateDishSchema } from './dishes.dto';
import {
  getAdminDishes,
  getAdminDishById,
  updateAdminDish,
  getAdminIngredients,
} from './dishes.service';

export const getDishesHandler = async (_req: Request, res: Response): Promise<void> => {
  const dishes = await getAdminDishes();
  res.json({ ok: true, dishes });
};

export const getDishByIdHandler = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const dish = await getAdminDishById(id);
  if (!dish) {
    res.status(404).json({ ok: false, error: { code: 'DISH_NOT_FOUND', message: 'Dish not found' } });
    return;
  }
  res.json({ ok: true, dish });
};

export const updateDishHandler = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const body = AdminUpdateDishSchema.parse(req.body);
  const dish = await updateAdminDish(id, {
    calories: body.calories,
    photoUrl: body.photoUrl,
    recipeIngredients: body.recipeIngredients,
  });
  if (!dish) {
    res.status(404).json({ ok: false, error: { code: 'DISH_NOT_FOUND', message: 'Dish not found' } });
    return;
  }
  res.json({ ok: true, dish });
};

export const getIngredientsHandler = async (_req: Request, res: Response): Promise<void> => {
  const ingredients = await getAdminIngredients();
  res.json({ ok: true, ingredients });
};
