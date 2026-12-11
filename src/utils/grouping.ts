import type { CarItem } from './sheets';

export interface BrandShelf {
  id: string;
  title: string;
  subtitle: string;
  /** Exact vehicleBrand when dedicated to one brand; null when mixed shelf */
  brandFilter: string | null;
  items: CarItem[];
  isMixedGroup: boolean;
}

export interface GroupingOptions {
  maxPrimaryShelves?: number;
  minItemsForDedicatedShelf?: number;
}

const GENERIC_BRAND_NAMES = new Set(['otros', 'sin marca']);

function isGenericBrand(brand: string): boolean {
  return GENERIC_BRAND_NAMES.has(brand.trim().toLowerCase());
}

/**
 * Agrupa el inventario en estanterías horizontales por marca para reducir
 * el scroll vertical: prioriza las marcas con más piezas y consolida las
 * marcas de 1 pieza o excedentes en una sola estantería final.
 */
export function groupCarsIntoBrandShelves(
  cars: CarItem[],
  options: GroupingOptions = {}
): BrandShelf[] {
  if (cars.length === 0) return [];

  const maxPrimaryShelves = options.maxPrimaryShelves ?? 8;
  const byBrand = new Map<string, CarItem[]>();

  for (const car of cars) {
    const brand = car.vehicleBrand?.trim() || 'Otros';
    const list = byBrand.get(brand);
    if (list) {
      list.push(car);
    } else {
      byBrand.set(brand, [car]);
    }
  }

  const sortedEntries = [...byBrand.entries()].sort((a, b) => {
    const aGeneric = isGenericBrand(a[0]);
    const bGeneric = isGenericBrand(b[0]);
    if (aGeneric !== bGeneric) return aGeneric ? 1 : -1;
    if (b[1].length !== a[1].length) return b[1].length - a[1].length;
    return a[0].localeCompare(b[0], 'es');
  });

  const namedBrandCount = sortedEntries.filter(([brand]) => !isGenericBrand(brand)).length;
  const effectiveMinItems =
    namedBrandCount <= 5 ? 1 : (options.minItemsForDedicatedShelf ?? 2);

  const primaryShelves: BrandShelf[] = [];
  const remainderEntries: Array<[string, CarItem[]]> = [];

  for (const [brand, items] of sortedEntries) {
    const canBePrimary =
      !isGenericBrand(brand) &&
      items.length >= effectiveMinItems &&
      primaryShelves.length < maxPrimaryShelves;

    if (canBePrimary) {
      primaryShelves.push({
        id: `brand:${brand}`,
        title: brand,
        subtitle:
          items.length === 1
            ? '1 pieza disponible'
            : `${items.length} piezas disponibles`,
        brandFilter: brand,
        items,
        isMixedGroup: false,
      });
    } else {
      remainderEntries.push([brand, items]);
    }
  }

  if (remainderEntries.length === 1) {
    const [onlyBrand, onlyItems] = remainderEntries[0];
    primaryShelves.push({
      id: `brand:${onlyBrand}`,
      title: onlyBrand,
      subtitle:
        onlyItems.length === 1
          ? '1 pieza disponible'
          : `${onlyItems.length} piezas disponibles`,
      brandFilter: onlyBrand,
      items: onlyItems,
      isMixedGroup: false,
    });
  } else if (remainderEntries.length >= 2) {
    const mixedItems = remainderEntries.flatMap(([, items]) => items);
    primaryShelves.push({
      id: '__mixed_brands__',
      title: 'Piezas únicas y otras marcas',
      subtitle: `${remainderEntries.length} marcas · ${mixedItems.length} disponibles`,
      brandFilter: null,
      items: mixedItems,
      isMixedGroup: true,
    });
  }

  return primaryShelves;
}
