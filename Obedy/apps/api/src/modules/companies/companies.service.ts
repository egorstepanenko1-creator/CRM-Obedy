import { BillingModel, UserRole } from '@prisma/client';
import { prisma } from '../../prisma/client';
import { dateKeyToUtcMidnight, dateToDateKey } from '../../utils/date';
import type {
  AdminCreateCompanyInput,
  AdminUpdateCompanyInput,
  JoinCompanyInput,
} from './companies.dto';

export async function getCompanyBySlug(slug: string) {
  const company = await prisma.company.findFirst({
    where: { slug: slug.toLowerCase().trim(), isActive: true },
    include: { city: true },
  });
  if (!company) return null;
  return {
    id: company.id,
    slug: company.slug,
    name: company.name,
    cityId: company.cityId,
    cityName: company.city.name,
    billingModel: company.billingModel,
    minOrdersForBonus: company.minOrdersForBonus,
    bonusPercent: company.bonusPercent,
    companyPaysBaseAmount: company.companyPaysBaseAmount,
  };
}

export async function joinCompany(userId: string, input: JoinCompanyInput) {
  const slug = input.slug.toLowerCase().trim();
  const company = await prisma.company.findFirst({
    where: { slug, isActive: true },
  });
  if (!company) {
    const err = new Error('Company not found');
    (err as any).code = 'COMPANY_NOT_FOUND';
    throw err;
  }

  const existing = await prisma.companyMember.findUnique({
    where: {
      companyId_userId: { companyId: company.id, userId },
    },
  });
  if (existing) {
    if (existing.isActive) {
      return { companyId: company.id, slug: company.slug, alreadyMember: true };
    }
    await prisma.companyMember.update({
      where: { id: existing.id },
      data: { isActive: true },
    });
    return { companyId: company.id, slug: company.slug, joined: true };
  }

  await prisma.companyMember.create({
    data: {
      companyId: company.id,
      userId,
      role: 'EMPLOYEE',
    },
  });
  return { companyId: company.id, slug: company.slug, joined: true };
}

export async function getMyCompany(userId: string) {
  const member = await prisma.companyMember.findFirst({
    where: { userId, isActive: true },
    include: {
      company: {
        include: { city: true },
      },
    },
  });
  if (!member) return null;
  const c = member.company;
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    cityId: c.cityId,
    cityName: c.city.name,
    billingModel: c.billingModel,
    minOrdersForBonus: c.minOrdersForBonus,
    bonusPercent: c.bonusPercent,
    companyPaysBaseAmount: c.companyPaysBaseAmount,
    myRole: member.role,
  };
}

function canAccessCompanyCity(role: UserRole, userCityIds: string[], companyCityId: string): boolean {
  if (role === UserRole.ADMIN) return true;
  return userCityIds.includes(companyCityId);
}

export async function getAdminCompanies(cityId: string | undefined, userId: string, userRole: UserRole) {
  const userCityIds =
    userRole === UserRole.ADMIN
      ? []
      : (
          await prisma.userCity.findMany({
            where: { userId },
            select: { cityId: true },
          })
        ).map((r) => r.cityId);

  const where: any = {};
  if (cityId) where.cityId = cityId;
  else if (userRole !== UserRole.ADMIN && userCityIds.length > 0) {
    where.cityId = { in: userCityIds };
  }

  const list = await prisma.company.findMany({
    where,
    include: { city: true },
    orderBy: { name: 'asc' },
  });

  return list
    .filter((c) => canAccessCompanyCity(userRole, userCityIds, c.cityId))
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      cityId: c.cityId,
      cityName: c.city.name,
      isActive: c.isActive,
      billingModel: c.billingModel,
      minOrdersForBonus: c.minOrdersForBonus,
      bonusPercent: c.bonusPercent,
      companyPaysBaseAmount: c.companyPaysBaseAmount,
    }));
}

export async function getAdminCompanyById(
  id: string,
  userId: string,
  userRole: UserRole,
) {
  const company = await prisma.company.findUnique({
    where: { id },
    include: { city: true, members: { where: { isActive: true }, include: { user: true } } },
  });
  if (!company) return null;

  const userCityIds =
    userRole === UserRole.ADMIN
      ? []
      : (
          await prisma.userCity.findMany({
            where: { userId },
            select: { cityId: true },
          })
        ).map((r) => r.cityId);
  if (!canAccessCompanyCity(userRole, userCityIds, company.cityId)) {
    return null;
  }

  return {
    ...company,
    cityName: company.city.name,
    members: company.members.map((m) => ({
      id: m.id,
      userId: m.userId,
      role: m.role,
      phone: m.user.phone,
    })),
  };
}

export async function createCompany(input: AdminCreateCompanyInput) {
  const slug = input.slug.toLowerCase().trim();
  const existing = await prisma.company.findUnique({ where: { slug } });
  if (existing) {
    const err = new Error('Company slug already exists');
    (err as any).code = 'SLUG_EXISTS';
    throw err;
  }
  return prisma.company.create({
    data: {
      slug,
      name: input.name,
      cityId: input.cityId,
      billingModel: input.billingModel as BillingModel,
      minOrdersForBonus: input.minOrdersForBonus ?? 10,
      bonusPercent: input.bonusPercent ?? 5,
      companyPaysBaseAmount: input.companyPaysBaseAmount ?? null,
    },
    include: { city: true },
  });
}

export async function updateCompany(
  id: string,
  input: AdminUpdateCompanyInput,
  userId: string,
  userRole: UserRole,
) {
  const company = await prisma.company.findUnique({ where: { id } });
  if (!company) return null;

  const userCityIds =
    userRole === UserRole.ADMIN
      ? []
      : (
          await prisma.userCity.findMany({
            where: { userId },
            select: { cityId: true },
          })
        ).map((r) => r.cityId);
  if (!canAccessCompanyCity(userRole, userCityIds, company.cityId)) {
    return null;
  }

  return prisma.company.update({
    where: { id },
    data: {
      ...(input.name != null && { name: input.name }),
      ...(input.isActive != null && { isActive: input.isActive }),
      ...(input.billingModel != null && { billingModel: input.billingModel as BillingModel }),
      ...(input.minOrdersForBonus != null && { minOrdersForBonus: input.minOrdersForBonus }),
      ...(input.bonusPercent != null && { bonusPercent: input.bonusPercent }),
      ...(input.companyPaysBaseAmount !== undefined && { companyPaysBaseAmount: input.companyPaysBaseAmount }),
    },
    include: { city: true },
  });
}

export async function getCompanyLedger(
  companyId: string,
  from: string | undefined,
  to: string | undefined,
  userId: string,
  userRole: UserRole,
) {
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) return null;

  const userCityIds =
    userRole === UserRole.ADMIN
      ? []
      : (
          await prisma.userCity.findMany({
            where: { userId },
            select: { cityId: true },
          })
        ).map((r) => r.cityId);
  if (!canAccessCompanyCity(userRole, userCityIds, company.cityId)) {
    return null;
  }

  const where: any = { companyId };
  if (from || to) {
    where.deliveryDate = {};
    if (from) where.deliveryDate.gte = dateKeyToUtcMidnight(from);
    if (to) where.deliveryDate.lte = dateKeyToUtcMidnight(to);
  }

  const ledgers = await prisma.companyBonusLedger.findMany({
    where,
    orderBy: { deliveryDate: 'desc' },
  });

  return ledgers.map((l) => ({
    id: l.id,
    deliveryDate: dateToDateKey(l.deliveryDate),
    slotId: l.slotId,
    cityId: l.cityId,
    ordersCount: l.ordersCount,
    totalRevenue: l.totalRevenue,
    bonusEarned: l.bonusEarned,
    createdAt: l.createdAt,
  }));
}

export async function getCompanyOrders(
  companyId: string,
  date: string | undefined,
  slotId: string | undefined,
  userId: string,
  userRole: UserRole,
) {
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) return null;

  const userCityIds =
    userRole === UserRole.ADMIN
      ? []
      : (
          await prisma.userCity.findMany({
            where: { userId },
            select: { cityId: true },
          })
        ).map((r) => r.cityId);
  if (!canAccessCompanyCity(userRole, userCityIds, company.cityId)) {
    return null;
  }

  const where: any = { companyId };
  if (date) where.deliveryDate = dateKeyToUtcMidnight(date);
  if (slotId) where.deliverySlotId = slotId;

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: 'asc' },
    include: {
      items: true,
      deliverySlot: true,
      city: true,
    },
  });

  return orders.map((o) => ({
    id: o.id,
    deliveryDate: dateToDateKey(o.deliveryDate),
    slotName: o.deliverySlot.name,
    cityName: o.city.name,
    customerName: o.customerName,
    status: o.status,
    totalPrice: o.totalPrice,
    companyCoveredAmount: o.companyCoveredAmount,
    employeePayAmount: o.employeePayAmount,
    companyBonusEligible: o.companyBonusEligible,
    createdAt: o.createdAt,
    items: o.items,
  }));
}

export async function getInviteLink(companyId: string, userId: string, userRole: UserRole) {
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) return null;

  const userCityIds =
    userRole === UserRole.ADMIN
      ? []
      : (
          await prisma.userCity.findMany({
            where: { userId },
            select: { cityId: true },
          })
        ).map((r) => r.cityId);
  if (!canAccessCompanyCity(userRole, userCityIds, company.cityId)) {
    return null;
  }

  return { invitePath: `/join/${company.slug}`, slug: company.slug };
}

/** Idempotent: recalc ledger for (companyId, deliveryDate, slotId, cityId) and set order.companyBonusEligible. */
export async function recalcCompanyBonusForOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { company: true },
  });
  if (!order?.companyId || !order.company) return;

  const company = order.company;
  const deliveryDate = order.deliveryDate;
  const slotId = order.deliverySlotId;
  const cityId = order.cityId;

  const ordersInScope = await prisma.order.findMany({
    where: {
      companyId: company.id,
      deliveryDate,
      deliverySlotId: slotId,
      cityId,
      status: { in: ['CONFIRMED', 'DELIVERED'] },
    },
    select: { id: true, totalPrice: true },
  });

  const ordersCount = ordersInScope.length;
  const totalRevenue = ordersInScope.reduce((s, o) => s + o.totalPrice, 0);
  const meetsThreshold = ordersCount >= company.minOrdersForBonus;
  const bonusEarned = meetsThreshold
    ? Math.round((totalRevenue * company.bonusPercent) / 100)
    : 0;

  await prisma.companyBonusLedger.upsert({
    where: {
      companyId_deliveryDate_slotId_cityId: {
        companyId: company.id,
        deliveryDate,
        slotId,
        cityId,
      },
    },
    create: {
      companyId: company.id,
      deliveryDate,
      slotId,
      cityId,
      ordersCount,
      totalRevenue,
      bonusEarned,
    },
    update: {
      ordersCount,
      totalRevenue,
      bonusEarned,
    },
  });

  await prisma.order.updateMany({
    where: {
      companyId: company.id,
      deliveryDate,
      deliverySlotId: slotId,
      cityId,
    },
    data: { companyBonusEligible: meetsThreshold },
  });
}
