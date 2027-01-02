import { prisma } from "../lib/prisma.js";
import { NoRecordFound } from "../configs/Responses.js";

async function get(req) {
  const { companyId, active } = req.query;

  const data = await prisma.buyer.findMany({
    where: {
      companyId: companyId ? parseInt(companyId) : undefined,
      active: active ? Boolean(active) : undefined,
    },
    include: {
      country: { select: { id: true, name: true } },
      state: { select: { id: true, name: true } },
      city: { select: { id: true, name: true } },
      currency: { select: { id: true, name: true, code: true, symbol: true } },
    },
    orderBy: { id: "desc" },
  });

  return { statusCode: 0, data };
}

async function getOne(id) {
  const data = await prisma.buyer.findUnique({
    where: {
      id: parseInt(id),
    },
    include: {
      country: true,
      state: true,
      city: true,
      currency: true,
    },
  });

  if (!data) return NoRecordFound("Buyer");

  return {
    statusCode: 0,
    data: { ...data, childRecord: 0 },
  };
}

async function getSearch(req) {
  const { searchKey } = req.params;
  const { companyId, active } = req.query;

  const data = await prisma.buyer.findMany({
    where: {
      companyId: companyId ? parseInt(companyId) : undefined,
      active: active ? Boolean(active) : undefined,
      OR: [
        { name: { contains: searchKey, mode: "insensitive" } },
        { code: { contains: searchKey, mode: "insensitive" } },
        { email: { contains: searchKey, mode: "insensitive" } },
        { phone: { contains: searchKey, mode: "insensitive" } },
        { contactPerson: { contains: searchKey, mode: "insensitive" } },
      ],
    },
    include: {
      country: { select: { id: true, name: true } },
      state: { select: { id: true, name: true } },
      city: { select: { id: true, name: true } },
      currency: { select: { id: true, name: true, code: true, symbol: true } },
    },
    orderBy: { id: "desc" },
  });

  return { statusCode: 0, data };
}

async function create(body) {
  const {
    name,
    code,
    address,
    countryId,
    stateId,
    cityId,
    zipCode,
    currencyId,
    phone,
    fax,
    email,
    contactPerson,
    contactPhone,
    contactEmail,
    contactAddress,
    active,
    companyId,
  } = await body;

  const trimmedCode = code ? String(code).trim() : null;

  const data = await prisma.buyer.create({
    data: {
      name: String(name || "").trim(),
      code: trimmedCode || null,
      address: address || null,
      countryId: countryId ? parseInt(countryId) : null,
      stateId: stateId ? parseInt(stateId) : null,
      cityId: cityId ? parseInt(cityId) : null,
      zipCode: zipCode || null,
      currencyId: currencyId ? parseInt(currencyId) : null,
      phone: phone || null,
      fax: fax || null,
      email: email || null,
      contactPerson: contactPerson || null,
      contactPhone: contactPhone || null,
      contactEmail: contactEmail || null,
      contactAddress: contactAddress || null,
      active: active ?? true,
      companyId: companyId ? parseInt(companyId) : null,
    },
  });

  return { statusCode: 0, data };
}

async function update(id, body) {
  const {
    name,
    code,
    address,
    countryId,
    stateId,
    cityId,
    zipCode,
    currencyId,
    phone,
    fax,
    email,
    contactPerson,
    contactPhone,
    contactEmail,
    contactAddress,
    active,
    companyId,
  } = await body;

  const dataFound = await prisma.buyer.findUnique({
    where: { id: parseInt(id) },
  });
  if (!dataFound) return NoRecordFound("Buyer");

  const trimmedCode = code ? String(code).trim() : null;

  const data = await prisma.buyer.update({
    where: { id: parseInt(id) },
    data: {
      name: String(name || "").trim(),
      code: trimmedCode || null,
      address: address || null,
      countryId: countryId ? parseInt(countryId) : null,
      stateId: stateId ? parseInt(stateId) : null,
      cityId: cityId ? parseInt(cityId) : null,
      zipCode: zipCode || null,
      currencyId: currencyId ? parseInt(currencyId) : null,
      phone: phone || null,
      fax: fax || null,
      email: email || null,
      contactPerson: contactPerson || null,
      contactPhone: contactPhone || null,
      contactEmail: contactEmail || null,
      contactAddress: contactAddress || null,
      active: active ?? true,
      companyId: companyId ? parseInt(companyId) : dataFound.companyId,
    },
  });

  return { statusCode: 0, data };
}

async function remove(id) {
  const data = await prisma.buyer.delete({
    where: { id: parseInt(id) },
  });
  return { statusCode: 0, data };
}

export { get, getOne, getSearch, create, update, remove };
