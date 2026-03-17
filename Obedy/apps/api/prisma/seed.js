"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const env_1 = require("../src/config/env");
const prisma = new client_1.PrismaClient();
async function main() {
    const cityName = 'Main City';
    const city = await prisma.city.upsert({
        where: { name: cityName },
        update: {},
        create: {
            name: cityName,
            isActive: true,
        },
    });
    const slotsData = [
        { name: 'today_day', cutoffTime: '10:00', startTime: '12:00', endTime: '15:00' },
        { name: 'today_evening', cutoffTime: '15:00', startTime: '18:00', endTime: '21:00' },
        { name: 'tomorrow_day', cutoffTime: '20:00', startTime: '12:00', endTime: '15:00' },
    ];
    const slots = [];
    for (const s of slotsData) {
        const slot = await prisma.deliverySlot.upsert({
            where: {
                cityId_name: {
                    cityId: city.id,
                    name: s.name,
                },
            },
            update: {
                cutoffTime: s.cutoffTime,
                startTime: s.startTime,
                endTime: s.endTime,
                isActive: true,
            },
            create: {
                cityId: city.id,
                name: s.name,
                cutoffTime: s.cutoffTime,
                startTime: s.startTime,
                endTime: s.endTime,
            },
        });
        slots.push(slot);
    }
    // Box pricing for each slot
    for (const slot of slots) {
        await prisma.boxPricing.upsert({
            where: {
                cityId_deliverySlotId: {
                    cityId: city.id,
                    deliverySlotId: slot.id,
                },
            },
            update: {
                price: 300,
            },
            create: {
                cityId: city.id,
                deliverySlotId: slot.id,
                price: 300,
            },
        });
    }
    // Seed dishes: upsert by slug so running seed multiple times does not create duplicates
    const dishesData = [
        {
            slug: 'solyanka-otbornaya',
            name: 'Солянка отборная с вялеными томатами',
            category: client_1.DishCategory.SOUP,
            price: 290,
            costPrice: 200,
            weightGrams: 350,
            lineType: client_1.LineType.BALANCE,
            description: 'Густой суп с мясом и томатами',
            calories: 185,
        },
        {
            slug: 'kurinyj-sup-lapsha',
            name: 'Куриный суп с лапшой и зеленью',
            category: client_1.DishCategory.SOUP,
            price: 250,
            costPrice: 180,
            weightGrams: 350,
            lineType: client_1.LineType.BALANCE,
            description: 'Лёгкий бульон с курицей',
            calories: 165,
        },
        {
            slug: 'myaso-francuzski',
            name: 'Мясо по-французски с картофелем',
            category: client_1.DishCategory.MAIN,
            price: 350,
            costPrice: 200,
            weightGrams: 400,
            lineType: client_1.LineType.MASS,
            description: 'Запечённое мясо под сыром',
            calories: 420,
        },
        {
            slug: 'kurinoe-bedro-ovoshchi',
            name: 'Куриное бедро с овощами и травами',
            category: client_1.DishCategory.MAIN,
            price: 320,
            costPrice: 190,
            weightGrams: 380,
            lineType: client_1.LineType.BALANCE,
            description: 'Запечённая курица с сезонными овощами',
            calories: 310,
        },
        {
            slug: 'salat-kurica-pesto',
            name: 'Салат с курицей и соусом песто',
            category: client_1.DishCategory.SALAD,
            price: 270,
            costPrice: 200,
            weightGrams: 280,
            lineType: client_1.LineType.BALANCE,
            description: 'Свежие овощи, курица, песто',
            calories: 240,
        },
        {
            slug: 'pashtet-pechen-povidlo',
            name: 'Паштет из куриной печени с повидлом из ягод',
            category: client_1.DishCategory.SALAD,
            price: 260,
            costPrice: 200,
            weightGrams: 220,
            lineType: client_1.LineType.BALANCE,
            description: 'Закуска с тостами',
            calories: 195,
        },
        {
            slug: 'mors-05',
            name: 'Морс 0,5 л',
            category: client_1.DishCategory.EXTRA,
            price: 80,
            costPrice: 40,
            weightGrams: 500,
            lineType: client_1.LineType.BALANCE,
            description: 'Ягодный морс',
            calories: 60,
        },
        {
            slug: 'kurnik',
            name: 'Курник',
            category: client_1.DishCategory.MAIN,
            price: 280,
            costPrice: 150,
            weightGrams: 300,
            lineType: client_1.LineType.BALANCE,
            description: 'Пирог с курицей и грибами',
            calories: 320,
        },
        {
            slug: 'porridge',
            name: 'Каша',
            category: client_1.DishCategory.MAIN,
            price: 150,
            costPrice: 80,
            weightGrams: 250,
            lineType: client_1.LineType.BALANCE,
            description: 'Каша на выбор',
            calories: 180,
        },
    ];
    for (const d of dishesData) {
        await prisma.dish.upsert({
            where: { slug: d.slug },
            update: {
                name: d.name,
                category: d.category,
                price: d.price,
                costPrice: d.costPrice,
                weightGrams: d.weightGrams,
                lineType: d.lineType,
                description: d.description,
                calories: d.calories ?? null,
            },
            create: d,
        });
    }
    // Ingredients (idempotent by name)
    const ingredientNames = [
        { name: 'Куриная грудка', unit: 'g' },
        { name: 'Говядина', unit: 'g' },
        { name: 'Лук репчатый', unit: 'g' },
        { name: 'Томаты', unit: 'g' },
        { name: 'Картофель', unit: 'g' },
        { name: 'Сыр', unit: 'g' },
        { name: 'Печень куриная', unit: 'g' },
        { name: 'Зелень', unit: 'g' },
        { name: 'Лапша', unit: 'g' },
    ];
    const ingredients = [];
    for (const ing of ingredientNames) {
        const existing = await prisma.ingredient.findFirst({ where: { name: ing.name } });
        if (existing) {
            ingredients.push(existing);
        }
        else {
            const created = await prisma.ingredient.create({ data: ing });
            ingredients.push(created);
        }
    }
    const byName = (n) => ingredients.find((i) => i.name === n);
    const allDishes = await prisma.dish.findMany({
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
    // Recipes + RecipeIngredient for a few dishes (idempotent)
    const solyanka = allDishes.find((d) => d.slug === 'solyanka-otbornaya');
    const myaso = allDishes.find((d) => d.slug === 'myaso-francuzski');
    const kurinyjSup = allDishes.find((d) => d.slug === 'kurinyj-sup-lapsha');
    if (solyanka) {
        let recipe = await prisma.recipe.findUnique({ where: { dishId: solyanka.id } });
        if (!recipe) {
            recipe = await prisma.recipe.create({
                data: { dishId: solyanka.id, instructions: 'Варить мясо, добавить томаты и лук.' },
            });
            await prisma.recipeIngredient.createMany({
                data: [
                    { recipeId: recipe.id, ingredientId: byName('Говядина').id, quantityPerPortion: 80 },
                    { recipeId: recipe.id, ingredientId: byName('Томаты').id, quantityPerPortion: 60 },
                    { recipeId: recipe.id, ingredientId: byName('Лук репчатый').id, quantityPerPortion: 30 },
                ],
                skipDuplicates: true,
            });
        }
    }
    if (myaso) {
        let recipe = await prisma.recipe.findUnique({ where: { dishId: myaso.id } });
        if (!recipe) {
            recipe = await prisma.recipe.create({
                data: { dishId: myaso.id, instructions: 'Запечь мясо с картофелем и сыром.' },
            });
            await prisma.recipeIngredient.createMany({
                data: [
                    { recipeId: recipe.id, ingredientId: byName('Говядина').id, quantityPerPortion: 120 },
                    { recipeId: recipe.id, ingredientId: byName('Картофель').id, quantityPerPortion: 150 },
                    { recipeId: recipe.id, ingredientId: byName('Сыр').id, quantityPerPortion: 40 },
                ],
                skipDuplicates: true,
            });
        }
    }
    if (kurinyjSup) {
        let recipe = await prisma.recipe.findUnique({ where: { dishId: kurinyjSup.id } });
        if (!recipe) {
            recipe = await prisma.recipe.create({
                data: { dishId: kurinyjSup.id, instructions: 'Бульон, курица, лапша, зелень.' },
            });
            await prisma.recipeIngredient.createMany({
                data: [
                    { recipeId: recipe.id, ingredientId: byName('Куриная грудка').id, quantityPerPortion: 70 },
                    { recipeId: recipe.id, ingredientId: byName('Лапша').id, quantityPerPortion: 50 },
                    { recipeId: recipe.id, ingredientId: byName('Зелень').id, quantityPerPortion: 10 },
                ],
                skipDuplicates: true,
            });
        }
    }
    // Menu.date храним строго как UTC midnight, чтобы GET /public/menu?date=YYYY-MM-DD находил меню по диапазону дня
    const now = new Date();
    const utcToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
    const utcTomorrow = new Date(utcToday.getTime() + 24 * 60 * 60 * 1000);
    const utcYesterday = new Date(utcToday.getTime() - 24 * 60 * 60 * 1000);
    const todaySlots = slots.filter((s) => s.name.includes('today'));
    const tomorrowDaySlot = slots.find((s) => s.name === 'tomorrow_day');
    const menuDays = [
        ...todaySlots.flatMap((slot) => [utcYesterday, utcToday].map((date) => ({ date, slot }))),
        ...(tomorrowDaySlot
            ? [utcYesterday, utcToday, utcTomorrow].map((date) => ({ date, slot: tomorrowDaySlot }))
            : []),
    ];
    for (const { date, slot } of menuDays) {
        if (!slot)
            continue;
        const menu = await prisma.menu.upsert({
            where: {
                cityId_deliverySlotId_date: {
                    cityId: city.id,
                    deliverySlotId: slot.id,
                    date,
                },
            },
            update: {},
            create: {
                cityId: city.id,
                deliverySlotId: slot.id,
                date,
            },
        });
        for (const [index, dish] of allDishes.entries()) {
            await prisma.menuItem.upsert({
                where: {
                    menuId_dishId: {
                        menuId: menu.id,
                        dishId: dish.id,
                    },
                },
                update: {
                    isAvailable: true,
                    sortOrder: index,
                },
                create: {
                    menuId: menu.id,
                    dishId: dish.id,
                    isAvailable: true,
                    sortOrder: index,
                },
            });
        }
    }
    // MenuDay + MenuDayItem: one menu per city per date (for public API and dynamic pricing)
    for (const date of [utcToday, utcTomorrow]) {
        const menuDay = await prisma.menuDay.upsert({
            where: {
                cityId_date: { cityId: city.id, date },
            },
            update: {},
            create: { cityId: city.id, date },
        });
        for (const [position, dish] of allDishes.entries()) {
            await prisma.menuDayItem.upsert({
                where: {
                    menuDayId_dishId: { menuDayId: menuDay.id, dishId: dish.id },
                },
                update: { price: dish.price, position, isAvailable: true },
                create: {
                    menuDayId: menuDay.id,
                    dishId: dish.id,
                    price: dish.price,
                    position,
                    isAvailable: true,
                },
            });
        }
    }
    // Promo banners (idempotent by title)
    const promoBanners = [
        { title: 'Бесплатная доставка от 650 ₽', description: 'Оформите заказ от 650 ₽ — доставка бесплатно.', position: 0 },
        { title: 'Суп + горячее = скидка', description: 'Комбо по выгодной цене.', position: 1 },
    ];
    for (const p of promoBanners) {
        const existing = await prisma.promoBanner.findFirst({ where: { title: p.title } });
        if (!existing) {
            await prisma.promoBanner.create({
                data: { title: p.title, description: p.description, isActive: true, position: p.position },
            });
        }
    }
    // Push templates (idempotent by code)
    const pushTemplates = [
        {
            code: 'MENU_READY',
            title: 'Меню на завтра готово 🍲',
            body: 'Выберите свежий обед на завтра',
        },
        {
            code: 'STREAK_3',
            title: 'Вы 3 дня подряд выбираете свежую еду 🔥',
            body: 'Отличный темп!',
        },
        {
            code: 'NEW_MENU',
            title: 'Сегодня новое меню',
            body: 'Посмотрите, что приготовили сегодня',
        },
        {
            code: 'LAST_CALL',
            title: 'Последний шанс заказать на завтра',
            body: 'Приём заказов до 21:00. Оформите обед сейчас.',
        },
        {
            code: 'LOST_USER',
            title: 'Мы скучаем по вам',
            body: 'Свежие обеды ждут. Закажите обед на сегодня или завтра.',
        },
    ];
    for (const t of pushTemplates) {
        await prisma.pushTemplate.upsert({
            where: { code: t.code },
            update: { title: t.title, body: t.body, isActive: true },
            create: { code: t.code, title: t.title, body: t.body },
        });
    }
    // Admin user
    const adminPhone = env_1.env.SEED_ADMIN_PHONE ?? '+79990000000';
    const adminUser = await prisma.user.upsert({
        where: { phone: adminPhone },
        update: {
            role: client_1.UserRole.ADMIN,
        },
        create: {
            phone: adminPhone,
            role: client_1.UserRole.ADMIN,
        },
    });
    await prisma.customerProfile.upsert({
        where: { userId: adminUser.id },
        update: {},
        create: {
            userId: adminUser.id,
            name: 'Admin User',
            source: client_1.CustomerSource.OFFLINE,
            tags: ['ADMIN'],
        },
    });
    // Example B2B company (idempotent)
    const company = await prisma.company.upsert({
        where: { slug: 'acme' },
        update: {},
        create: {
            slug: 'acme',
            name: 'Acme Corp',
            cityId: city.id,
            isActive: true,
            billingModel: client_1.BillingModel.MIXED,
            minOrdersForBonus: 10,
            bonusPercent: 5,
            companyPaysBaseAmount: 300,
        },
    });
    await prisma.companyMember.upsert({
        where: {
            companyId_userId: { companyId: company.id, userId: adminUser.id },
        },
        update: { isActive: true, role: client_1.CompanyMemberRole.COMPANY_ADMIN },
        create: {
            companyId: company.id,
            userId: adminUser.id,
            role: client_1.CompanyMemberRole.COMPANY_ADMIN,
        },
    });
}
main()
    .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
