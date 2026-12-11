import { describe, expect, it } from 'bun:test';
import { CATALOG_TABS } from '../config';
import {
  extractDriveFileId,
  getDriveImageUrl,
  PLACEHOLDER_IMAGE_DATA_URL,
} from './drive';
import { parseBrandInfo, parseCatalogCsv, parsePrice, type CarItem } from './sheets';
import { groupCarsIntoBrandShelves } from './grouping';

describe('drive utils', () => {
  it('extracts file ID from /file/d/ links', () => {
    const url =
      'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz_1234/view?usp=sharing';
    expect(extractDriveFileId(url)).toBe('1AbCdEfGhIjKlMnOpQrStUvWxYz_1234');
    expect(getDriveImageUrl(url, 800)).toBe(
      'https://drive.google.com/thumbnail?id=1AbCdEfGhIjKlMnOpQrStUvWxYz_1234&sz=w800'
    );
    expect(getDriveImageUrl(url, 1200)).toBe(
      'https://drive.google.com/thumbnail?id=1AbCdEfGhIjKlMnOpQrStUvWxYz_1234&sz=w1200'
    );
  });

  it('extracts file ID from ?id= links', () => {
    const url = 'https://drive.google.com/open?id=abc-123_XYZ';
    expect(extractDriveFileId(url)).toBe('abc-123_XYZ');
    expect(getDriveImageUrl(url)).toBe(
      'https://drive.google.com/thumbnail?id=abc-123_XYZ&sz=w800'
    );
  });

  it('returns placeholder for empty links', () => {
    expect(getDriveImageUrl('')).toBe(PLACEHOLDER_IMAGE_DATA_URL);
  });
});

describe('sheets utils', () => {
  it('parses price strings cleanly in both dot and comma decimal formats', () => {
    expect(parsePrice('Q30.00')).toBe(30);
    expect(parsePrice('Q20,00')).toBe(20);
    expect(parsePrice('Q 145,50')).toBe(145.5);
    expect(parsePrice('Q1,200.00')).toBe(1200);
    expect(parsePrice('Q1.200,50')).toBe(1200.5);
    expect(parsePrice('')).toBeNull();
  });

  it('extracts sub-brand from parentheses', () => {
    expect(parseBrandInfo('Hot Wheels (Porsche)')).toEqual({
      manufacturer: 'Hot Wheels',
      vehicleBrand: 'Porsche',
    });
    expect(parseBrandInfo('Matchbox (Volkswagen)')).toEqual({
      manufacturer: 'Matchbox',
      vehicleBrand: 'Volkswagen',
    });
    expect(parseBrandInfo('Hot Wheels')).toEqual({
      manufacturer: 'Hot Wheels',
      vehicleBrand: 'Hot Wheels',
    });
    expect(parseBrandInfo('')).toEqual({
      manufacturer: 'Otros',
      vehicleBrand: 'Otros',
    });
  });

  it('filters only Inventario rows, skips Vendido and Total estimado, and preserves row refs', () => {
    const csv = [
      'marca,modelo,año de producción,precio sugerido quetzales,foto de drive,Estado',
      'Hot Wheels (Porsche),"Porsche 911 Carrera RS 2.7",2024 (modelo 1973),Q30.00,https://drive.google.com/file/d/ID1/view,Inventario',
      'Hot Wheels (Ferrari),"Ferrari FF",2023,Q45.00,https://drive.google.com/file/d/ID2/view,Vendido',
      ',,,,,',
      'Matchbox (Volkswagen),"VW Golf GTI, Mk1",2022,Q35.00,https://drive.google.com/open?id=ID3, inventario ',
      'Total estimado,,,Q110.00,,',
    ].join('\n');

    const cars = parseCatalogCsv(csv);
    expect(cars).toHaveLength(2);

    expect(cars[0].id).toBe(1);
    expect(cars[0].ref).toBe('#1');
    expect(cars[0].vehicleBrand).toBe('Porsche');
    expect(cars[0].price).toBe(30);
    expect(cars[0].imageUrl).toBe(
      'https://drive.google.com/thumbnail?id=ID1&sz=w800'
    );

    expect(cars[1].id).toBe(4);
    expect(cars[1].ref).toBe('#4');
    expect(cars[1].vehicleBrand).toBe('Volkswagen');
    expect(cars[1].model).toBe('VW Golf GTI, Mk1');
    expect(cars[1].price).toBe(35);
  });

  it('detects price column even when its header is blank and summary columns exist', () => {
    const csv = [
      '"marca","modelo","año de producción ","","foto de drive","Estado","","Total estimado","Q2.880,00"',
      '"Hot Wheels (Jeep)","\'57 Jeep FC","2022 (modelo 1957)","Q20,00","https://drive.google.com/file/d/ID1/view","Inventario","","Total en inventario","89"',
      '"Hot Wheels (Porsche)","Porsche 911","2024","Q30,00","https://drive.google.com/file/d/ID2/view","Vendido","","",""',
    ].join('\n');

    const cars = parseCatalogCsv(csv);
    expect(cars).toHaveLength(1);
    expect(cars[0].model).toBe("'57 Jeep FC");
    expect(cars[0].price).toBe(20);
  });

  it('throws descriptive error if HTML is returned instead of CSV', () => {
    expect(() =>
      parseCatalogCsv('<!DOCTYPE html><html><body>Sign in</body></html>')
    ).toThrow();
  });

  it('returns an empty list for empty or header-only sheets (Hoja 2 / Hoja 3)', () => {
    expect(parseCatalogCsv('')).toEqual([]);
    expect(parseCatalogCsv('marca,modelo,año de producción,precio,foto de drive,Estado')).toEqual([]);
  });

  it('configures tabs for Autos 1/64, Piezas especiales (Hoja 2), and Accesorios (Hoja 3)', () => {
    expect(CATALOG_TABS.map((t) => ({ id: t.id, label: t.label, sheetName: t.sheetName }))).toEqual([
      { id: 'autos', label: 'Autos 1/64', sheetName: 'Autos 1/64' },
      { id: 'especiales', label: 'Piezas especiales', sheetName: 'Hoja 2' },
      { id: 'accesorios', label: 'Accesorios', sheetName: 'Hoja 3' },
    ]);
    expect(CATALOG_TABS[1].csvUrl).toContain('sheet=Hoja%202');
    expect(CATALOG_TABS[2].csvUrl).toContain('sheet=Hoja%203');
  });
});

function makeCar(id: number, vehicleBrand: string, model = `Modelo ${id}`): CarItem {
  return {
    id,
    ref: `#${id}`,
    rawBrand: `Hot Wheels (${vehicleBrand})`,
    manufacturer: 'Hot Wheels',
    vehicleBrand,
    model,
    year: '2024',
    price: 30,
    priceRaw: 'Q30.00',
    driveUrl: '',
    imageUrl: '',
    highResImageUrl: '',
    status: 'inventario',
  };
}

describe('brand shelf grouping', () => {
  it('consolidates 1-car tail brands and Otros into a single mixed shelf while sorting top brands by count', () => {
    const cars: CarItem[] = [
      makeCar(1, 'Porsche'),
      makeCar(2, 'Porsche'),
      makeCar(3, 'Porsche'),
      makeCar(4, 'Nissan'),
      makeCar(5, 'Nissan'),
      makeCar(6, 'Ferrari'),
      makeCar(7, 'Ferrari'),
      makeCar(8, 'Honda'),
      makeCar(9, 'Mazda'),
      makeCar(10, 'Subaru'),
      makeCar(11, 'Otros'),
      makeCar(12, 'Otros'),
    ];

    const shelves = groupCarsIntoBrandShelves(cars);
    expect(shelves.map((s) => s.title)).toEqual([
      'Porsche',
      'Ferrari',
      'Nissan',
      'Piezas únicas y otras marcas',
    ]);
    expect(shelves[0].items).toHaveLength(3);
    expect(shelves[0].brandFilter).toBe('Porsche');
    expect(shelves[0].isMixedGroup).toBe(false);

    const mixed = shelves[3];
    expect(mixed.isMixedGroup).toBe(true);
    expect(mixed.brandFilter).toBeNull();
    expect(mixed.items).toHaveLength(5);
    expect(mixed.subtitle).toBe('4 marcas · 5 disponibles');
  });

  it('keeps dedicated shelves when a small tab has 5 or fewer named brands even with 1 car each', () => {
    const cars: CarItem[] = [
      makeCar(1, 'Porsche'),
      makeCar(2, 'Ferrari'),
      makeCar(3, 'Honda'),
    ];

    const shelves = groupCarsIntoBrandShelves(cars);
    expect(shelves.map((s) => s.title)).toEqual(['Ferrari', 'Honda', 'Porsche']);
    expect(shelves.every((s) => !s.isMixedGroup)).toBe(true);
  });

  it('does not label a single leftover brand as Otras marcas', () => {
    const cars: CarItem[] = [
      makeCar(1, 'Porsche'),
      makeCar(2, 'Porsche'),
      makeCar(3, 'Nissan'),
      makeCar(4, 'Nissan'),
      makeCar(5, 'Ferrari'),
      makeCar(6, 'Ferrari'),
      makeCar(7, 'Honda'),
      makeCar(8, 'Honda'),
      makeCar(9, 'BMW'),
      makeCar(10, 'BMW'),
      makeCar(11, 'Mazda'),
    ];

    const shelves = groupCarsIntoBrandShelves(cars);
    expect(shelves.map((s) => s.title)).toEqual([
      'BMW',
      'Ferrari',
      'Honda',
      'Nissan',
      'Porsche',
      'Mazda',
    ]);
    expect(shelves[5].isMixedGroup).toBe(false);
    expect(shelves[5].brandFilter).toBe('Mazda');
  });
});
