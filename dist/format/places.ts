/**
 * The places an address can be in: the countries Kairos works in, and the towns
 * of each.
 *
 * One list, so a business, its customers and its suppliers all write "San
 * Fernando" the same way. Add a country here, with its towns, and every address
 * form offers it.
 *
 * The towns are the ones people write on an envelope, not every village.
 * `AddressFields` takes a place the list leaves out as typed.
 */

const TRINIDAD = [
  'Aranguez', 'Arima', 'Arouca', 'Barataria', 'Barrackpore', 'Belmont', 'Biche', 'Blanchisseuse', 'Brasso',
  'Brasso Seco', 'California', 'Carapichaima', 'Carapo', 'Carenage', 'Caroni', 'Cascade', 'Caura', 'Cedros',
  'Chaguanas', 'Chaguaramas', 'Champs Fleurs', 'Charlieville', 'Chase Village', 'Claxton Bay', 'Cocorite', 'Cocoyea',
  'Couva', 'Cumuto', 'Cunupia', 'Curepe', "D'Abadie", 'Debe', 'Diego Martin', 'El Dorado', 'El Socorro',
  'Enterprise', 'Erin', 'Felicity', 'Five Rivers', 'Flanagin Town', 'Freeport', 'Fyzabad', 'Gasparillo', 'Glencoe',
  'Goodwood Park', 'Gran Couva', 'Grande Riviere', 'Granville', 'Guaico', 'Guapo', 'Guayaguayare', 'Hardbargain',
  'Icacos', 'Indian Walk', 'Kelly Village', 'La Brea', 'La Horquetta', 'La Romaine', 'Las Cuevas', 'Las Lomas',
  'Laventille', 'Longdenville', 'Lopinot', 'Macoya', 'Malabar', 'Maloney', 'Manzanilla', 'Marabella', 'Maracas',
  'Maraval', 'Matelot', 'Matura', 'Mayaro', 'Mayo', 'Moruga', 'Morvant', 'Mount Hope', 'Mount Lambert', 'Mucurapo',
  'New Grant', 'Newtown', 'Palmiste', 'Palo Seco', 'Paramin', 'Penal', 'Petit Bourg', 'Petit Valley', 'Piarco',
  'Piparo', 'Pleasantville', 'Point Cumana', 'Point Fortin', 'Point Lisas', 'Pointe-a-Pierre', 'Port of Spain',
  'Preysal', 'Princes Town', 'Rancho Quemado', 'Rio Claro', 'Rousillac', 'San Fernando', 'San Juan', 'San Rafael',
  'Sangre Chiquito', 'Sangre Grande', 'Sans Souci', 'Santa Cruz', 'Santa Flora', 'Siparia', 'South Oropouche',
  "St Ann's", 'St Augustine', 'St Clair', 'St Helena', 'St James', 'St Joseph', "St Mary's", 'Ste Madeleine',
  'Tabaquite', 'Tableland', 'Tacarigua', 'Talparo', 'Tamana', 'Toco', 'Todds Road', 'Tortuga', 'Trincity',
  'Tunapuna', 'Union Hall', 'Valencia', 'Valsayn', 'Vessigny', 'Vistabella', 'Wallerfield', 'Warrenville',
  'Waterloo', 'Westmoorings', 'Whiteland', 'Williamsville', 'Woodbrook',
];

const TOBAGO = [
  'Bacolet', 'Belle Garden', 'Bethel', 'Black Rock', 'Bloody Bay', 'Bon Accord', 'Buccoo', 'Calder Hall', 'Canaan',
  'Carnbee', 'Castara', 'Charlotteville', 'Crown Point', 'Delaford', 'Glamorgan', 'Golden Lane', 'Goodwood', 'Hope',
  "L'Anse Fourmi", 'Lambeau', 'Les Coteaux', 'Lowlands', 'Mason Hall', 'Moriah', 'Mount Pleasant', 'Mount St George',
  'Parlatuvier', 'Patience Hill', 'Pembroke', 'Plymouth', 'Roxborough', 'Runnemede', 'Scarborough', 'Signal Hill',
  'Speyside', 'Studley Park', 'Whim',
];

export interface Country {
  /** ISO 3166, two letters: what an app stores. */
  code: string;
  name: string;
  towns: string[];
}

/** The countries Kairos works in. */
export const COUNTRIES: Country[] = [
  { code: 'TT', name: 'Trinidad and Tobago', towns: [...TRINIDAD, ...TOBAGO].sort((a, b) => a.localeCompare(b, 'en')) },
];

/** A country by its code or its name, as either is what a record holds. */
export function findCountry(country: string | null | undefined): Country | undefined {
  const asked = (country ?? '').trim().toLowerCase();
  return COUNTRIES.find(({ code, name }) => code.toLowerCase() === asked || name.toLowerCase() === asked);
}

/** The towns of a country, by its code or name. Empty for one Kairos does not work in. */
export function townsOf(country: string | null | undefined): string[] {
  return findCountry(country)?.towns ?? [];
}
